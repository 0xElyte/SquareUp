"use client";

/**
 * useMatchSync
 *
 * Drop this hook once inside the active match page/layout.
 * It subscribes to all on-chain events for the given matchId and
 * funnels them into the Zustand match store — keeping the store as
 * the single source of truth for UI state.
 */

import { useEffect } from "react";
import { useAccount } from "wagmi";
import { useMatchStore } from "@/store/matchStore";
import {
  useWatchMatchStarted,
  useWatchActionCommitted,
  useWatchRoundSettled,
  useWatchMatchCompleted,
  useWatchWinnerPaid,
  useWatchTieRefunded,
} from "@/hooks/useMatchEvents";

export function useMatchSync(matchId: `0x${string}` | undefined) {
  const { address } = useAccount();

  const setSelfAddress = useMatchStore((s) => s.setSelfAddress);
  const onMatchStarted = useMatchStore((s) => s.onMatchStarted);
  const onActionCommitted = useMatchStore((s) => s.onActionCommitted);
  const onRoundSettled = useMatchStore((s) => s.onRoundSettled);
  const onMatchCompleted = useMatchStore((s) => s.onMatchCompleted);
  const onWinnerPaid = useMatchStore((s) => s.onWinnerPaid);
  const onTieRefunded = useMatchStore((s) => s.onTieRefunded);

  // Keep selfAddress in sync with connected wallet
  useEffect(() => {
    setSelfAddress(address ?? null);
  }, [address, setSelfAddress]);

  useWatchMatchStarted(matchId, (e) => {
    onMatchStarted(e.matchId, e.player1, e.player2);
  });

  useWatchActionCommitted(matchId, (e) => {
    onActionCommitted(e.player);
  });

  useWatchRoundSettled(matchId, (e) => {
    onRoundSettled(e);
  });

  useWatchMatchCompleted(matchId, (e) => {
    onMatchCompleted(e);
  });

  useWatchWinnerPaid(matchId, (e) => {
    onWinnerPaid(e);
  });

  useWatchTieRefunded(matchId, (e) => {
    onTieRefunded(e);
  });
}
