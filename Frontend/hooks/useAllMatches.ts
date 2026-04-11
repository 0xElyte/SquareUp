"use client";

import { useCallback } from "react";
import { useAllMatchIds, useMatchDetailsBatch } from "./useMatchReads";
import {
  useWatchMatchCreated,
  useWatchMatchJoined,
  useWatchMatchCancelled,
  useWatchMatchStartedGlobal,
  useWatchRoundSettledGlobal,
  useWatchMatchCompletedGlobal,
} from "./useMatchEvents";
import { MatchState } from "@/lib/contracts";

const ZERO_BYTES32 = ("0x" + "0".repeat(64)) as `0x${string}`;

export type MatchRow = {
  matchId: `0x${string}`;
  player1: `0x${string}`;
  player2: `0x${string}` | null;
  stake: bigint;
  state: MatchState;
  currentRound: number;
  p1Score: number;
  p2Score: number;
};

/**
 * Fetches all on-chain matches and subscribes to MatchCreated events
 * to auto-refresh the table when a new match is opened.
 */
export function useAllMatches() {
  const {
    data: rawIds,
    isLoading: idsLoading,
    refetch: refetchIds,
  } = useAllMatchIds(100);

  const matchIds: `0x${string}`[] = (rawIds ?? [])
    .map((r) => r.result as `0x${string}` | undefined)
    .filter((id): id is `0x${string}` => !!id && id !== ZERO_BYTES32);

  const {
    data: rawDetails,
    isLoading: detailsLoading,
    refetch: refetchDetails,
  } = useMatchDetailsBatch(matchIds);

  const refetch = useCallback(() => {
    refetchIds().then(() => refetchDetails());
  }, [refetchIds, refetchDetails]);

  // MatchCreated → new matchId added to list, need full refetch
  useWatchMatchCreated(useCallback(() => { refetch(); }, [refetch]));

  // All other events only change existing match data → refetch details only
  useWatchMatchJoined(useCallback(() => { refetchDetails(); }, [refetchDetails]));
  useWatchMatchCancelled(useCallback(() => { refetchDetails(); }, [refetchDetails]));
  useWatchMatchStartedGlobal(useCallback(() => { refetchDetails(); }, [refetchDetails]));
  useWatchRoundSettledGlobal(useCallback(() => { refetchDetails(); }, [refetchDetails]));
  useWatchMatchCompletedGlobal(useCallback(() => { refetchDetails(); }, [refetchDetails]));

  const matches: MatchRow[] = matchIds
    .map((matchId, i) => {
      const info = rawDetails?.[i * 3]?.result as
        | readonly [`0x${string}`, `0x${string}`, `0x${string}`, bigint, bigint]
        | undefined;
      const status = rawDetails?.[i * 3 + 1]?.result as
        | readonly [number, `0x${string}`, boolean, bigint]
        | undefined;
      const round = rawDetails?.[i * 3 + 2]?.result as
        | readonly [number, number, number]
        | undefined;
      if (!info || !status) return null;
      const ZERO_ADDR = "0x0000000000000000000000000000000000000000";
      return {
        matchId,
        player1: info[1],
        player2: info[2] !== ZERO_ADDR ? info[2] : null,
        stake: info[3],
        state: status[0] as MatchState,
        currentRound: round?.[0] ?? 0,
        p1Score: round?.[1] ?? 0,
        p2Score: round?.[2] ?? 0,
      };
    })
    .filter((m): m is MatchRow => m !== null);

  return {
    matches,
    isLoading: idsLoading || detailsLoading,
    refetch,
  };
}
