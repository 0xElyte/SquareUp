// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

library Types_Errors {
    error InvalidMatchId();
    error InvalidStake();
    error MatchNotOpen();
    error MatchNotActive();
    error MatchComplete();
    error AlreadyCommitted();
    error NotAPlayer();
    error ActiveMatchExists();
    error CannotSubmitAction();
    error SettlementError();
    error InvalidAction();
    error MatchNotCompleted();
    error WinnerHasBeenPaid();
    error CannotJoinOwnMatch();
    error MatchNotCancellable();
    error TransferFailed();
}

library Types_Enums {
    enum Action {
        None,
        Wait,
        Attack,
        Defense
    }

    enum MatchState {
        Open,
        Active,
        Complete,
        Cancelled
    }
}

library Types_Events {
    event MatchCreated(bytes32 indexed matchId, address indexed creator, uint256 stake);
    event MatchJoined(bytes32 indexed matchId, address indexed player2, uint256 stake);
    event MatchStarted(bytes32 indexed matchId, address indexed player1, address indexed player2, uint256 pot);
    event MatchCancelled(bytes32 indexed matchId, address indexed creator);
    event MatchCompleted(bytes32 indexed matchId, address indexed winner, uint16 p1Points, uint16 p2Points);
    event ActionCommitted(bytes32 indexed matchId, address indexed player, uint8 round);
    event RoundSettled(
        bytes32 indexed matchId,
        uint8 round,
        Types_Enums.Action p1Action,
        Types_Enums.Action p2Action,
        uint16 p1Points,
        uint16 p2Points
    );
    event WinnerPaid(bytes32 indexed matchId, address indexed winner, uint256 amount);
    event TieRefunded(bytes32 indexed matchId, address indexed player1, address indexed player2, uint256 amount);
    event MinStakeUpdated(uint256 oldValue, uint256 newValue);
    event TreasuryUpdated(address indexed oldTreasury, address indexed newTreasury);
}

library Types_Structs {
    // Immutable match data — written once at creation.
    // stake is zeroed at settlement to prevent double-pay.
    struct MatchInfo {
        bytes32 matchId;
        address player1;
        address player2;
        uint256 stake;
        uint256 createdAt;
    }

    // Mutable lifecycle state — changes as the match progresses.
    struct MatchStatus {
        Types_Enums.MatchState state;
        address winner;
        bool winnerHasBeenPaid;
        uint256 pot;
    }

    // Per-round counters and points — updated every round.
    struct RoundStatus {
        uint8 currentRound;
        uint16 player1Points;
        uint16 player2Points;
    }
}
