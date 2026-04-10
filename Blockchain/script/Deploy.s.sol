// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Script, console} from "forge-std/Script.sol";

import {SquareUpTreasury} from "../src/core/SquareUpTreasury.sol";
import {SquareUpCore} from "../src/core/SquareUpCore.sol";

/**
 * @title Deploy
 * @notice Deploys SquareUpTreasury and SquareUpCore to the target network.
 *
 * Required env vars:
 *   DEPLOYER_PRIVATE_KEY  — private key of the deploying wallet
 *
 * Optional env vars:
 *   MIN_STAKE_WEI         — minimum match stake in wei (defaults to 0.1 ether)
 *
 * Usage:
 *   forge script script/Deploy.s.sol --rpc-url <rpc> --broadcast --verify
 */
contract Deploy is Script {
    function run() external returns (SquareUpTreasury treasury, SquareUpCore core) {
        uint256 deployerKey = vm.envUint("PRIVATE_KEY");
        address deployer = vm.addr(deployerKey);
        uint256 minStake = 0.001 ether;

        console.log("=== SquareUp Deployment ===");
        console.log("Deployer :", deployer);
        console.log("Min stake:", minStake);
        console.log("Chain ID :", block.chainid);

        vm.startBroadcast(deployerKey);

        // 1. Deploy treasury — owner is the deployer wallet
        treasury = new SquareUpTreasury(deployer);
        console.log("Treasury :", address(treasury));

        // 2. Deploy core
        core = new SquareUpCore(address(treasury));
        console.log("Core     :", address(core));

        vm.stopBroadcast();

        console.log("=== Deployment complete ===");
        console.log("Treasury :", address(treasury));
        console.log("Core     :", address(core));
    }
}
