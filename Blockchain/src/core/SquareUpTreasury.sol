// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

import {Types_Errors} from "../types/Types.sol";

contract SquareUpTreasury is Ownable, ReentrancyGuard {
    event SquareUpTreasury__FeeCollected(address indexed payer, uint256 amount, uint256 timestamp);
    event SquareUpTreasury__Withdraw(address indexed collector, uint256 amount, uint256 timestamp);

    constructor(address _owner) Ownable(_owner) {}

    function withdraw(uint256 ethAmount) external onlyOwner nonReentrant {
        require(ethAmount > 0, "Cannot Withdraw Zero Amount");
        if (ethAmount > address(this).balance) revert Types_Errors.TransferFailed();

        (bool success,) = payable(owner()).call{value: ethAmount}("");

        if (!success) revert Types_Errors.TransferFailed();

        emit SquareUpTreasury__Withdraw(msg.sender, address(this).balance, block.timestamp);
    }

    function withdrawAll() external onlyOwner nonReentrant {
        require(address(this).balance > 0, "Cannot Withdraw Zero Amount");

        (bool success,) = payable(owner()).call{value: address(this).balance}("");

        if (!success) revert Types_Errors.TransferFailed();

        emit SquareUpTreasury__Withdraw(msg.sender, address(this).balance, block.timestamp);
    }

    function totalFeeCollected() external view returns (uint256) {
        return address(this).balance;
    }

    fallback() external payable {
        if (msg.value > 0) {
            emit SquareUpTreasury__FeeCollected(msg.sender, msg.value, block.timestamp);
        }
    }

    receive() external payable {
        if (msg.value > 0) {
            emit SquareUpTreasury__FeeCollected(msg.sender, msg.value, block.timestamp);
        }
    }
}
