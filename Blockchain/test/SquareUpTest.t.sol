// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Test} from "forge-std/Test.sol";

import {SquareUpCore} from "../src/core/SquareUpCore.sol";
import {SquareUpTreasury} from "../src/core/SquareUpTreasury.sol";
import {Types_Errors, Types_Enums} from "../src/types/Types.sol";

contract SquareUpTest is Test {
    SquareUpCore squareUp;
    SquareUpTreasury treasury;

    address owner = makeAddr("owner");
    address player1 = makeAddr("player1");
    address player2 = makeAddr("player2");

    uint256 minStake;

    function setUp() public {
        vm.startPrank(owner);

        treasury = new SquareUpTreasury(owner);
        squareUp = new SquareUpCore(address(treasury));

        vm.stopPrank();

        deal(owner, 10 ether);
        deal(player1, 1 ether);
        deal(player2, 1 ether);

        minStake = squareUp.minStake();
    }

    function test__TreasurySetsUpCorrectly() public view {
        assertEq(treasury.owner(), owner);
        assertEq(treasury.totalFeeCollected(), 0);
    }

    // -------------------------------------------------------------------------
    // Treasury — receive / fallback
    // -------------------------------------------------------------------------

    function test__Treasury_ReceiveEth() public {
        assertEq(treasury.totalFeeCollected(), 0);

        vm.deal(player1, 1 ether);
        vm.prank(player1);
        (bool ok,) = payable(address(treasury)).call{value: 0.5 ether}("");
        assertTrue(ok);

        assertEq(treasury.totalFeeCollected(), 0.5 ether);
    }

    function test__Treasury_FallbackEth() public {
        // Send ETH with non-empty calldata to trigger fallback
        vm.deal(player1, 1 ether);
        vm.prank(player1);
        (bool ok,) = payable(address(treasury)).call{value: 0.3 ether}("somedata");
        assertTrue(ok);

        assertEq(treasury.totalFeeCollected(), 0.3 ether);
    }

    function test__Treasury_ReceiveZeroValue() public {
        // receive with zero value should not emit event but must not revert
        vm.prank(player1);
        (bool ok,) = payable(address(treasury)).call{value: 0}("");
        assertTrue(ok);

        assertEq(treasury.totalFeeCollected(), 0);
    }

    // -------------------------------------------------------------------------
    // Treasury — withdraw
    // -------------------------------------------------------------------------

    function test__Treasury_Withdraw_Success() public {
        // Fund the treasury
        vm.deal(address(treasury), 1 ether);

        uint256 ownerBalanceBefore = owner.balance;

        vm.prank(owner);
        treasury.withdraw(0.4 ether);

        assertEq(owner.balance, ownerBalanceBefore + 0.4 ether);
        assertEq(address(treasury).balance, 0.6 ether);
    }

    function test__Treasury_Withdraw_All_Balance() public {
        vm.deal(address(treasury), 1 ether);

        uint256 ownerBalanceBefore = owner.balance;

        vm.prank(owner);
        treasury.withdraw(1 ether);

        assertEq(owner.balance, ownerBalanceBefore + 1 ether);
        assertEq(address(treasury).balance, 0);
    }

    function test__Treasury_Withdraw_RevertsOnZeroAmount() public {
        vm.deal(address(treasury), 1 ether);

        vm.prank(owner);
        vm.expectRevert("Cannot Withdraw Zero Amount");
        treasury.withdraw(0);
    }

    function test__Treasury_Withdraw_RevertsWhenExceedsBalance() public {
        vm.deal(address(treasury), 0.1 ether);

        vm.prank(owner);
        vm.expectRevert(Types_Errors.TransferFailed.selector);
        treasury.withdraw(1 ether);
    }

    function test__Treasury_Withdraw_RevertsForNonOwner() public {
        vm.deal(address(treasury), 1 ether);

        vm.prank(player1);
        vm.expectRevert();
        treasury.withdraw(0.5 ether);
    }

    // -------------------------------------------------------------------------
    // Treasury — withdrawAll
    // -------------------------------------------------------------------------

    function test__Treasury_WithdrawAll_Success() public {
        vm.deal(address(treasury), 2 ether);

        uint256 ownerBalanceBefore = owner.balance;

        vm.prank(owner);
        treasury.withdrawAll();

        assertEq(owner.balance, ownerBalanceBefore + 2 ether);
        assertEq(address(treasury).balance, 0);
    }

    function test__Treasury_WithdrawAll_RevertsOnZeroBalance() public {
        assertEq(address(treasury).balance, 0);

        vm.prank(owner);
        vm.expectRevert("Cannot Withdraw Zero Amount");
        treasury.withdrawAll();
    }

    function test__Treasury_WithdrawAll_RevertsForNonOwner() public {
        vm.deal(address(treasury), 1 ether);

        vm.prank(player1);
        vm.expectRevert();
        treasury.withdrawAll();
    }

    // -------------------------------------------------------------------------
    // Treasury — totalFeeCollected reflects live balance
    // -------------------------------------------------------------------------

    function test__Treasury_TotalFeeCollected_UpdatesAfterFee() public {
        // Simulate a game fee forwarded from SquareUpCore
        vm.deal(address(squareUp), 0.05 ether);
        vm.prank(address(squareUp));
        (bool ok,) = payable(address(treasury)).call{value: 0.05 ether}("");
        assertTrue(ok);

        assertEq(treasury.totalFeeCollected(), 0.05 ether);
    }

    function test__SquareUpSetsUpCorrectly() public view {
        assertEq(squareUp.owner(), owner);
        assertEq(squareUp.minStake(), 0.1 ether);
    }

    function test__AdminPriviledges() public {
        // Min Stake
        vm.prank(player1);
        vm.expectRevert();
        squareUp.adjustMinStake(1);

        vm.prank(owner);
        squareUp.adjustMinStake(minStake);
        assertEq(squareUp.minStake(), minStake);

        // Treasury
        vm.prank(owner);
        vm.expectRevert("Zero treasury");
        squareUp.setTreasury(address(0));

        vm.prank(player1);
        vm.expectRevert();
        squareUp.setTreasury(address(treasury));

        vm.prank(owner);
        squareUp.setTreasury(address(treasury));
        assertEq(address(squareUp.treasury()), address(treasury));
    }

    function test__CreateMatch() public {
        // CREATE MATCH
        // Min Stake
        vm.expectRevert(Types_Errors.InvalidStake.selector);
        squareUp.createMatch{value: 1}();

        // Create Success
        uint256 balanceBefore = player1.balance;

        vm.prank(player1);
        bytes32 matchId = squareUp.createMatch{value: minStake}();

        uint256 balanceAfter = player1.balance;

        assertEq(squareUp.playerOpenMatch(player1), matchId);
        assertEq(balanceAfter, balanceBefore - minStake);

        // Rejoin
        vm.prank(player1);
        vm.expectRevert(Types_Errors.ActiveMatchExists.selector);
        squareUp.createMatch{value: minStake}();

        // Cancel Match
        vm.prank(player2);
        vm.expectRevert(Types_Errors.NotAPlayer.selector);
        squareUp.cancelMatch(matchId);

        vm.prank(player1);
        vm.expectRevert(Types_Errors.MatchNotCancellable.selector);
        squareUp.cancelMatch(matchId);

        // Camcel Success
        uint256 balanceBeforeCancel = player1.balance;

        skip(squareUp.CANCEL_WINDOW() + 1);
        vm.prank(player1);
        squareUp.cancelMatch(matchId);

        uint256 balanceAfterCancel = player1.balance;

        assertEq(squareUp.playerOpenMatch(player1), bytes32(0));
        assertEq(balanceAfterCancel, balanceBeforeCancel + minStake);
    }

    function test__JoinMatch() public {
        vm.prank(player1);
        bytes32 matchId = squareUp.createMatch{value: minStake}();

        vm.prank(player1);
        vm.expectRevert(Types_Errors.ActiveMatchExists.selector);
        squareUp.joinMatch(matchId);

        vm.prank(player2);
        vm.expectRevert(Types_Errors.InvalidStake.selector);
        squareUp.joinMatch(matchId);

        // Join Success
        vm.prank(player2);
        squareUp.joinMatch{value: minStake}(matchId);

        assertEq(squareUp.playerOpenMatch(player2), matchId);

        // TestRevert -> Cancel A Playing Match
        vm.prank(player1);
        vm.expectRevert(Types_Errors.MatchNotCancellable.selector);
        squareUp.cancelMatch(matchId);
    }

    function test__GameLoop() public {
        vm.prank(player1);
        bytes32 matchId = squareUp.createMatch{value: minStake}();

        vm.prank(player2);
        squareUp.joinMatch{value: minStake}(matchId);

        // START GAME — all rounds: Attack (p1) vs Defense (p2) → p2 earns 10 per round

        // Round 1
        vm.prank(player1);
        squareUp.commitAction(matchId, Types_Enums.Action.Attack);
        vm.prank(player2);
        squareUp.commitAction(matchId, Types_Enums.Action.Defense);

        assertEq(squareUp.getRoundInfoPlayer1Points(matchId), 0);
        assertEq(squareUp.getRoundInfoPlayer2Points(matchId), 10);
        assertEq(squareUp.getRoundInfoCurrentRound(matchId), 2);

        // Round 2
        vm.prank(player1);
        squareUp.commitAction(matchId, Types_Enums.Action.Attack);
        vm.prank(player2);
        squareUp.commitAction(matchId, Types_Enums.Action.Defense);

        assertEq(squareUp.getRoundInfoPlayer1Points(matchId), 0);
        assertEq(squareUp.getRoundInfoPlayer2Points(matchId), 20);
        assertEq(squareUp.getRoundInfoCurrentRound(matchId), 3);

        // Round 3
        vm.prank(player1);
        squareUp.commitAction(matchId, Types_Enums.Action.Attack);
        vm.prank(player2);
        squareUp.commitAction(matchId, Types_Enums.Action.Defense);

        assertEq(squareUp.getRoundInfoPlayer1Points(matchId), 0);
        assertEq(squareUp.getRoundInfoPlayer2Points(matchId), 30);
        assertEq(squareUp.getRoundInfoCurrentRound(matchId), 4);

        // Round 4
        vm.prank(player1);
        squareUp.commitAction(matchId, Types_Enums.Action.Attack);
        vm.prank(player2);
        squareUp.commitAction(matchId, Types_Enums.Action.Defense);

        assertEq(squareUp.getRoundInfoPlayer1Points(matchId), 0);
        assertEq(squareUp.getRoundInfoPlayer2Points(matchId), 40);
        assertEq(squareUp.getRoundInfoCurrentRound(matchId), 5);

        // Round 5
        vm.prank(player1);
        squareUp.commitAction(matchId, Types_Enums.Action.Attack);
        vm.prank(player2);
        squareUp.commitAction(matchId, Types_Enums.Action.Defense);

        assertEq(squareUp.getRoundInfoPlayer1Points(matchId), 0);
        assertEq(squareUp.getRoundInfoPlayer2Points(matchId), 50);
        assertEq(squareUp.getRoundInfoCurrentRound(matchId), 6);

        // Round 6
        vm.prank(player1);
        squareUp.commitAction(matchId, Types_Enums.Action.Attack);
        vm.prank(player2);
        squareUp.commitAction(matchId, Types_Enums.Action.Defense);

        assertEq(squareUp.getRoundInfoPlayer1Points(matchId), 0);
        assertEq(squareUp.getRoundInfoPlayer2Points(matchId), 60);
        assertEq(squareUp.getRoundInfoCurrentRound(matchId), 7);

        // Round 7
        vm.prank(player1);
        squareUp.commitAction(matchId, Types_Enums.Action.Attack);
        vm.prank(player2);
        squareUp.commitAction(matchId, Types_Enums.Action.Defense);

        assertEq(squareUp.getRoundInfoPlayer1Points(matchId), 0);
        assertEq(squareUp.getRoundInfoPlayer2Points(matchId), 70);
        assertEq(squareUp.getRoundInfoCurrentRound(matchId), 8);

        // Round 8
        vm.prank(player1);
        squareUp.commitAction(matchId, Types_Enums.Action.Attack);
        vm.prank(player2);
        squareUp.commitAction(matchId, Types_Enums.Action.Defense);

        assertEq(squareUp.getRoundInfoPlayer1Points(matchId), 0);
        assertEq(squareUp.getRoundInfoPlayer2Points(matchId), 80);
        assertEq(squareUp.getRoundInfoCurrentRound(matchId), 9);

        // Round 9
        vm.prank(player1);
        squareUp.commitAction(matchId, Types_Enums.Action.Attack);
        vm.prank(player2);
        squareUp.commitAction(matchId, Types_Enums.Action.Defense);

        assertEq(squareUp.getRoundInfoPlayer1Points(matchId), 0);
        assertEq(squareUp.getRoundInfoPlayer2Points(matchId), 90);
        assertEq(squareUp.getRoundInfoCurrentRound(matchId), 10);

        // Round 10 — MATCH END
        uint256 p2BalanceBefore = player2.balance;

        vm.prank(player1);
        squareUp.commitAction(matchId, Types_Enums.Action.Attack);
        vm.prank(player2);
        squareUp.commitAction(matchId, Types_Enums.Action.Defense);

        // Final scores — currentRound stays at 10 (not incremented on match end)
        assertEq(squareUp.getRoundInfoPlayer1Points(matchId), 0);
        assertEq(squareUp.getRoundInfoPlayer2Points(matchId), 100);
        assertEq(squareUp.getRoundInfoCurrentRound(matchId), 10);

        // Match is complete, player2 won
        (Types_Enums.MatchState matchState, address matchWinner, , ) = squareUp.matchStatus(matchId);
        assertEq(uint8(matchState), uint8(Types_Enums.MatchState.Complete));
        assertEq(matchWinner, player2);

        // player2 received pot minus 10% fee (fee = 10% of one stake = 0.01 ether)
        uint256 fee = (minStake * 1_000) / 10_000;
        uint256 expectedPayout = minStake * 2 - fee;
        assertEq(player2.balance, p2BalanceBefore + expectedPayout);
        assertEq(address(treasury).balance, fee);
    }

    function test__GameLoopTie() public {
        vm.prank(player1);
        bytes32 matchId = squareUp.createMatch{value: minStake}();

        vm.prank(player2);
        squareUp.joinMatch{value: minStake}(matchId);

        uint256 p1BalanceBefore = player1.balance;
        uint256 p2BalanceBefore = player2.balance;

        // All 10 rounds: Defense vs Defense → +5 to both per round → 50 each (equal → tie)
        for (uint8 i = 1; i <= 10; i++) {
            vm.prank(player1);
            squareUp.commitAction(matchId, Types_Enums.Action.Defense);
            vm.prank(player2);
            squareUp.commitAction(matchId, Types_Enums.Action.Defense);
        }

        // Final scores equal
        assertEq(squareUp.getRoundInfoPlayer1Points(matchId), 50);
        assertEq(squareUp.getRoundInfoPlayer2Points(matchId), 50);

        // Match complete, no winner
        (Types_Enums.MatchState matchState, address matchWinner, , ) = squareUp.matchStatus(matchId);
        assertEq(uint8(matchState), uint8(Types_Enums.MatchState.Complete));
        assertEq(matchWinner, address(0));

        // Both players fully refunded, treasury receives nothing
        assertEq(player1.balance, p1BalanceBefore + minStake);
        assertEq(player2.balance, p2BalanceBefore + minStake);
        assertEq(address(treasury).balance, 0);

        // Neither player has an open match anymore
        assertEq(squareUp.playerOpenMatch(player1), bytes32(0));
        assertEq(squareUp.playerOpenMatch(player2), bytes32(0));
    }
}
