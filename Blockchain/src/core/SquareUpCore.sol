// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

import {SquareUpTreasury} from "./SquareUpTreasury.sol";
import {Types_Errors, Types_Enums, Types_Structs, Types_Events} from "../types/Types.sol";

contract SquareUpCore is Ownable, ReentrancyGuard {
    SquareUpTreasury public treasury;

    uint256 public minStake;

    uint256 public constant BPS_DENOMINATOR = 10_000;
    uint256 public constant PROTOCOL_FEE_BPS = 1_000; // 10% of loser stake
    uint8 public constant MAX_ROUNDS = 10;
    uint256 public constant CANCEL_WINDOW = 10 seconds;

    mapping(bytes32 => Types_Structs.MatchInfo) public matchInfo;
    mapping(bytes32 => Types_Structs.MatchStatus) public matchStatus;
    mapping(bytes32 => Types_Structs.RoundStatus) public roundStatus;

    // round data — (matchId => round => player => value)
    mapping(bytes32 => mapping(uint8 => mapping(address => Types_Enums.Action))) private _actionForRound;

    mapping(address => bytes32) public playerOpenMatch;
    mapping(address => uint256) private _matchNonces;

    bytes32[] public allMatchesId;

    constructor(address _treasury) Ownable(msg.sender) {
        require(_treasury != address(0), "Zero treasury");
        treasury = SquareUpTreasury(payable(_treasury));
        minStake = 0.1 ether;
    }

    modifier isValidMatchId(bytes32 matchId) {
        _isValidMatchId(matchId);
        _;
    }

    function _isValidMatchId(bytes32 matchId) internal view {
        if (matchId == bytes32(0)) revert Types_Errors.InvalidMatchId();
        if (matchInfo[matchId].player1 == address(0)) revert Types_Errors.InvalidMatchId();
    }

    function adjustMinStake(uint256 newMinStake) external onlyOwner {
        emit Types_Events.MinStakeUpdated(minStake, newMinStake);
        minStake = newMinStake;
    }

    function setTreasury(address newTreasury) external onlyOwner {
        require(newTreasury != address(0), "Zero treasury");
        emit Types_Events.TreasuryUpdated(address(treasury), newTreasury);
        treasury = SquareUpTreasury(payable(newTreasury));
    }

    function createMatch() external payable nonReentrant returns (bytes32) {
        if (msg.value < minStake) revert Types_Errors.InvalidStake();
        if (playerOpenMatch[msg.sender] != bytes32(0)) revert Types_Errors.ActiveMatchExists();

        uint256 nonce = _matchNonces[msg.sender];
        bytes32 matchId = _generateMatchId(msg.sender, nonce);
        _matchNonces[msg.sender] = nonce + 1;

        Types_Structs.MatchInfo storage info = matchInfo[matchId];
        info.matchId = matchId;
        info.player1 = msg.sender;
        info.stake = msg.value;
        info.createdAt = block.timestamp;

        matchStatus[matchId].state = Types_Enums.MatchState.Open;

        playerOpenMatch[msg.sender] = matchId;
        allMatchesId.push(matchId);

        emit Types_Events.MatchCreated(matchId, msg.sender, msg.value);

        return matchId;
    }

    function cancelMatch(bytes32 matchId) external nonReentrant isValidMatchId(matchId) {
        Types_Structs.MatchInfo storage info = matchInfo[matchId];
        Types_Structs.MatchStatus storage status = matchStatus[matchId];

        if (info.player1 != msg.sender) revert Types_Errors.NotAPlayer();
        if (status.state != Types_Enums.MatchState.Open) revert Types_Errors.MatchNotCancellable();
        if (block.timestamp < info.createdAt + CANCEL_WINDOW) revert Types_Errors.MatchNotCancellable();

        status.state = Types_Enums.MatchState.Cancelled;
        playerOpenMatch[msg.sender] = bytes32(0);

        uint256 refund = info.stake;
        info.stake = 0;

        (bool ok,) = payable(msg.sender).call{value: refund}("");
        if (!ok) revert Types_Errors.TransferFailed();

        emit Types_Events.MatchCancelled(matchId, msg.sender);
    }

    function joinMatch(bytes32 matchId) external payable nonReentrant isValidMatchId(matchId) {
        if (playerOpenMatch[msg.sender] != bytes32(0)) revert Types_Errors.ActiveMatchExists();

        Types_Structs.MatchInfo storage info = matchInfo[matchId];
        Types_Structs.MatchStatus storage status = matchStatus[matchId];

        if (status.state != Types_Enums.MatchState.Open) revert Types_Errors.MatchNotOpen();
        if (info.player1 == msg.sender) revert Types_Errors.CannotJoinOwnMatch();
        if (msg.value != info.stake) revert Types_Errors.InvalidStake();

        info.player2 = msg.sender;
        status.state = Types_Enums.MatchState.Active;
        status.pot = info.stake * 2;

        Types_Structs.RoundStatus storage round = roundStatus[matchId];
        round.currentRound = 1;

        playerOpenMatch[msg.sender] = matchId;

        emit Types_Events.MatchJoined(matchId, msg.sender, msg.value);
        emit Types_Events.MatchStarted(matchId, info.player1, msg.sender, status.pot);
    }

    // -------------------------------------------------------------------------
    // Round
    // -------------------------------------------------------------------------

    function commitAction(bytes32 matchId, Types_Enums.Action action) external nonReentrant isValidMatchId(matchId) {
        if (action == Types_Enums.Action.None) revert Types_Errors.InvalidAction();

        Types_Structs.MatchStatus storage status = matchStatus[matchId];
        if (status.state != Types_Enums.MatchState.Active) revert Types_Errors.MatchNotActive();

        Types_Structs.MatchInfo storage info = matchInfo[matchId];
        if (msg.sender != info.player1 && msg.sender != info.player2) revert Types_Errors.NotAPlayer();

        Types_Structs.RoundStatus storage round = roundStatus[matchId];
        uint8 currRound = round.currentRound;

        if (_actionForRound[matchId][currRound][msg.sender] != Types_Enums.Action.None) {
            revert Types_Errors.AlreadyCommitted();
        }

        _actionForRound[matchId][currRound][msg.sender] = action;

        emit Types_Events.ActionCommitted(matchId, msg.sender, currRound);

        if (
            _actionForRound[matchId][currRound][info.player1] != Types_Enums.Action.None
                && _actionForRound[matchId][currRound][info.player2] != Types_Enums.Action.None
        ) {
            _settleCurrentRound(
                matchId,
                _actionForRound[matchId][currRound][info.player1],
                _actionForRound[matchId][currRound][info.player2]
            );
        }
    }

    function _settleCurrentRound(bytes32 matchId, Types_Enums.Action p1Action, Types_Enums.Action p2Action) private {
        Types_Structs.RoundStatus storage round = roundStatus[matchId];

        _applyRoundPoints(round, p1Action, p2Action);

        emit Types_Events.RoundSettled(
            matchId, round.currentRound, p1Action, p2Action, round.player1Points, round.player2Points
        );

        Types_Structs.MatchStatus storage status = matchStatus[matchId];

        if (round.currentRound == MAX_ROUNDS) {
            status.state = Types_Enums.MatchState.Complete;
            _settleMatch(matchId);
            emit Types_Events.MatchCompleted(
                matchId,
                matchStatus[matchId].winner,
                round.player1Points,
                round.player2Points
            );
        } else {
            round.currentRound++;
        }
    }

    // Points matrix:
    //   Attack  + Attack  = 0 to both
    //   Attack  + Defense = 10 to Defender
    //   Attack  + Wait    = 10 to Attacker
    //   Defense + Defense = 5 to both
    //   Defense + Wait    = 5 to Defender, 10 to Wait-er
    //   Wait    + Wait    = 10 to both
    function _applyRoundPoints(
        Types_Structs.RoundStatus storage round,
        Types_Enums.Action p1Action,
        Types_Enums.Action p2Action
    ) private {
        if (p1Action == Types_Enums.Action.Attack && p2Action == Types_Enums.Action.Attack) {
            // 0 to both — no-op
        } else if (p1Action == Types_Enums.Action.Attack && p2Action == Types_Enums.Action.Defense) {
            round.player2Points += 10;
        } else if (p1Action == Types_Enums.Action.Attack && p2Action == Types_Enums.Action.Wait) {
            round.player1Points += 10;
        } else if (p1Action == Types_Enums.Action.Defense && p2Action == Types_Enums.Action.Attack) {
            round.player1Points += 10;
        } else if (p1Action == Types_Enums.Action.Defense && p2Action == Types_Enums.Action.Defense) {
            round.player1Points += 5;
            round.player2Points += 5;
        } else if (p1Action == Types_Enums.Action.Defense && p2Action == Types_Enums.Action.Wait) {
            round.player1Points += 5;
            round.player2Points += 10;
        } else if (p1Action == Types_Enums.Action.Wait && p2Action == Types_Enums.Action.Attack) {
            round.player2Points += 10;
        } else if (p1Action == Types_Enums.Action.Wait && p2Action == Types_Enums.Action.Defense) {
            round.player1Points += 10;
            round.player2Points += 5;
        } else if (p1Action == Types_Enums.Action.Wait && p2Action == Types_Enums.Action.Wait) {
            round.player1Points += 10;
            round.player2Points += 10;
        } else {
            revert Types_Errors.SettlementError();
        }
    }

    function _settleMatch(bytes32 matchId) private {
        Types_Structs.MatchInfo storage info = matchInfo[matchId];
        Types_Structs.MatchStatus storage status = matchStatus[matchId];
        Types_Structs.RoundStatus storage round = roundStatus[matchId];

        playerOpenMatch[info.player1] = bytes32(0);
        playerOpenMatch[info.player2] = bytes32(0);

        if (round.player1Points == round.player2Points) {
            _settleTie(matchId);
        } else {
            status.winner = (round.player1Points > round.player2Points) ? info.player1 : info.player2;
            _rewardWinner(matchId);
        }
    }

    function _settleTie(bytes32 matchId) private {
        Types_Structs.MatchInfo storage info = matchInfo[matchId];
        Types_Structs.MatchStatus storage status = matchStatus[matchId];

        status.winnerHasBeenPaid = true;

        address p1 = info.player1;
        address p2 = info.player2;
        uint256 refund = info.stake;

        info.stake = 0;
        status.pot = 0;

        (bool ok1,) = payable(p1).call{value: refund}("");
        (bool ok2,) = payable(p2).call{value: refund}("");
        if (!ok1 || !ok2) revert Types_Errors.TransferFailed();

        emit Types_Events.TieRefunded(matchId, p1, p2, refund);
    }

    function _rewardWinner(bytes32 matchId) private {
        Types_Structs.MatchInfo storage info = matchInfo[matchId];
        Types_Structs.MatchStatus storage status = matchStatus[matchId];

        if (status.winnerHasBeenPaid) revert Types_Errors.WinnerHasBeenPaid();

        uint256 fee = (info.stake * PROTOCOL_FEE_BPS) / BPS_DENOMINATOR;
        uint256 reward = status.pot - fee;
        address winner = status.winner;

        status.winnerHasBeenPaid = true;
        status.pot = 0;
        info.stake = 0;

        (bool ok,) = payable(winner).call{value: reward}("");
        if (!ok) revert Types_Errors.TransferFailed();

        (bool feeOk,) = payable(treasury).call{value: fee}("");
        if (!feeOk) revert Types_Errors.TransferFailed();

        emit Types_Events.WinnerPaid(matchId, winner, reward);
    }

    function _generateMatchId(address creator, uint256 nonce) private view returns (bytes32) {
        return keccak256(abi.encode(creator, block.timestamp, nonce));
    }

    function getRoundInfoCurrentRound(bytes32 matchId) external view returns (uint8) {
        return roundStatus[matchId].currentRound;
    }

    function getRoundInfoPlayer1Points(bytes32 matchId) external view returns (uint16) {
        return roundStatus[matchId].player1Points;
    }
    function getRoundInfoPlayer2Points(bytes32 matchId) external view returns (uint16) {
        return roundStatus[matchId].player2Points;
    }
}
