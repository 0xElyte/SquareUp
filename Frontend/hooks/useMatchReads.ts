"use client";

import { useReadContract, useReadContracts } from "wagmi";
import { CONTRACTS, MatchState } from "@/lib/contracts";

const ZERO_BYTES32 = "0x" + "0".repeat(64) as `0x${string}`;

// ---------------------------------------------------------------------------
// useMinStake
// ---------------------------------------------------------------------------
export function useMinStake() {
  return useReadContract({
    ...CONTRACTS.core,
    functionName: "minStake",
  });
}

// ---------------------------------------------------------------------------
// usePlayerOpenMatch
// Returns the active matchId for a given address, or bytes32(0) if none.
// ---------------------------------------------------------------------------
export function usePlayerOpenMatch(address: `0x${string}` | undefined) {
  return useReadContract({
    ...CONTRACTS.core,
    functionName: "playerOpenMatch",
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  });
}

// ---------------------------------------------------------------------------
// useMatchInfo
// Immutable match data: matchId, player1, player2, stake, createdAt
// ---------------------------------------------------------------------------
export function useMatchInfo(matchId: `0x${string}` | undefined) {
  return useReadContract({
    ...CONTRACTS.core,
    functionName: "matchInfo",
    args: matchId ? [matchId] : undefined,
    query: { enabled: !!matchId && matchId !== ZERO_BYTES32 },
  });
}

// ---------------------------------------------------------------------------
// useMatchStatus
// Mutable lifecycle: state, winner, winnerHasBeenPaid, pot
// ---------------------------------------------------------------------------
export function useMatchStatus(matchId: `0x${string}` | undefined) {
  return useReadContract({
    ...CONTRACTS.core,
    functionName: "matchStatus",
    args: matchId ? [matchId] : undefined,
    query: { enabled: !!matchId && matchId !== ZERO_BYTES32 },
  });
}

// ---------------------------------------------------------------------------
// useRoundStatus
// Per-round counters: currentRound, player1Points, player2Points
// ---------------------------------------------------------------------------
export function useRoundStatus(matchId: `0x${string}` | undefined) {
  return useReadContract({
    ...CONTRACTS.core,
    functionName: "roundStatus",
    args: matchId ? [matchId] : undefined,
    query: { enabled: !!matchId && matchId !== ZERO_BYTES32 },
  });
}

// ---------------------------------------------------------------------------
// useAllMatchIds
// Reads up to 50 entries from allMatchesId[].
// Returns the raw wagmi result — process outside if needed.
// ---------------------------------------------------------------------------
export function useAllMatchIds(limit = 50) {
  const indices = Array.from({ length: limit }, (_, i) => BigInt(i));

  return useReadContracts({
    contracts: indices.map((i) => ({
      address: CONTRACTS.core.address,
      abi: CONTRACTS.core.abi,
      functionName: "allMatchesId" as const,
      args: [i] as const,
    })),
  });
}

// ---------------------------------------------------------------------------
// useMatchDetails
// Batches matchInfo + matchStatus + roundStatus for a list of matchIds.
// Returns raw wagmi results — caller indexes as:
//   [i*3]   = matchInfo
//   [i*3+1] = matchStatus
//   [i*3+2] = roundStatus
// ---------------------------------------------------------------------------
export function useMatchDetailsBatch(matchIds: `0x${string}`[]) {
  return useReadContracts({
    contracts: matchIds.flatMap((id) => [
      {
        address: CONTRACTS.core.address,
        abi: CONTRACTS.core.abi,
        functionName: "matchInfo" as const,
        args: [id] as const,
      },
      {
        address: CONTRACTS.core.address,
        abi: CONTRACTS.core.abi,
        functionName: "matchStatus" as const,
        args: [id] as const,
      },
      {
        address: CONTRACTS.core.address,
        abi: CONTRACTS.core.abi,
        functionName: "roundStatus" as const,
        args: [id] as const,
      },
    ]),
    query: { enabled: matchIds.length > 0, refetchInterval: 4_000 },
  });
}

// ---------------------------------------------------------------------------
// useOpenMatches
// Convenience: returns only Open matches with full info + status.
// ---------------------------------------------------------------------------
export function useOpenMatches() {
  const { data: rawIds, isLoading: idsLoading } = useAllMatchIds();

  const matchIds: `0x${string}`[] = (rawIds ?? [])
    .map((r) => r.result as `0x${string}` | undefined)
    .filter((id): id is `0x${string}` => !!id && id !== ZERO_BYTES32);

  const { data: rawDetails, isLoading: detailsLoading } =
    useMatchDetailsBatch(matchIds);

  const openMatches = matchIds
    .map((matchId, i) => {
      const info = rawDetails?.[i * 3]?.result as
        | readonly [`0x${string}`, `0x${string}`, `0x${string}`, bigint, bigint]
        | undefined;
      const status = rawDetails?.[i * 3 + 1]?.result as
        | readonly [number, `0x${string}`, boolean, bigint]
        | undefined;
      return { matchId, info, status };
    })
    .filter((m) => m.status && m.status[0] === MatchState.Open);

  return {
    data: openMatches,
    isLoading: idsLoading || detailsLoading,
  };
}
