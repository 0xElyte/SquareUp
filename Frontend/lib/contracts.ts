import { type Abi } from "viem";
import SquareUpCoreABIJson from "@/data/SquareUpCoreABI.json";
import SquareUpTreasuryABIJson from "@/data/SquareUpTreasuryABI.json";

const SquareUpCoreABI = SquareUpCoreABIJson as Abi;
const SquareUpTreasuryABI = SquareUpTreasuryABIJson as Abi;

export const CONTRACTS = {
  core: {
    address: "0x25C632DdA7C2C22e8BdbAc6226e084b118EB6dbb" as `0x${string}`,
    abi: SquareUpCoreABI,
  },
  treasury: {
    address: "0xfdE3Ac8291bc71EA25ebE391126c3d1D9C8DA957" as `0x${string}`,
    abi: SquareUpTreasuryABI,
  },
} as const;

// Action enum — mirrors Types_Enums.Action in the contract
export enum Action {
  None = 0,
  Wait = 1,
  Attack = 2,
  Defense = 3,
}

// MatchState enum — mirrors Types_Enums.MatchState in the contract
export enum MatchState {
  Open = 0,
  Active = 1,
  Complete = 2,
  Cancelled = 3,
}

// Immutable contract constants — hardcoded to avoid extra RPC reads
export const PROTOCOL_FEE_BPS = 1_000; // 10%
export const BPS_DENOMINATOR = 10_000;
export const MAX_ROUNDS = 10;
export const CANCEL_WINDOW_SECONDS = 10;
