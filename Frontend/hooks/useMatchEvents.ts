"use client";

import { useWatchContractEvent } from "wagmi";
import { CONTRACTS, Action } from "@/lib/contracts";

// ---------------------------------------------------------------------------
// Event payload types
// ---------------------------------------------------------------------------
export type MatchCreatedEvent = {
  matchId: `0x${string}`;
  creator: `0x${string}`;
  stake: bigint;
};

export type MatchJoinedEvent = {
  matchId: `0x${string}`;
  player2: `0x${string}`;
  stake: bigint;
};

export type MatchStartedEvent = {
  matchId: `0x${string}`;
  player1: `0x${string}`;
  player2: `0x${string}`;
  pot: bigint;
};

export type MatchCancelledEvent = {
  matchId: `0x${string}`;
  creator: `0x${string}`;
};

export type ActionCommittedEvent = {
  matchId: `0x${string}`;
  player: `0x${string}`;
  round: number;
};

export type RoundSettledEvent = {
  matchId: `0x${string}`;
  round: number;
  p1Action: Action;
  p2Action: Action;
  p1Points: number;
  p2Points: number;
};

export type MatchCompletedEvent = {
  matchId: `0x${string}`;
  winner: `0x${string}`; // address(0) on tie
  p1Points: number;
  p2Points: number;
};

export type WinnerPaidEvent = {
  matchId: `0x${string}`;
  winner: `0x${string}`;
  amount: bigint;
};

export type TieRefundedEvent = {
  matchId: `0x${string}`;
  player1: `0x${string}`;
  player2: `0x${string}`;
  amount: bigint;
};

// ---------------------------------------------------------------------------
// Queue-level events — used on the lobby screen
// ---------------------------------------------------------------------------

export function useWatchMatchCreated(onLog: (e: MatchCreatedEvent) => void) {
  useWatchContractEvent({
    ...CONTRACTS.core,
    eventName: "MatchCreated",
    onLogs: (logs) => {
      for (const log of logs) {
        const args = (log as unknown as { args: MatchCreatedEvent }).args;
        onLog(args);
      }
    },
  });
}

export function useWatchMatchJoined(onLog: (e: MatchJoinedEvent) => void) {
  useWatchContractEvent({
    ...CONTRACTS.core,
    eventName: "MatchJoined",
    onLogs: (logs) => {
      for (const log of logs) {
        const args = (log as unknown as { args: MatchJoinedEvent }).args;
        onLog(args);
      }
    },
  });
}

export function useWatchMatchCancelled(onLog: (e: MatchCancelledEvent) => void) {
  useWatchContractEvent({
    ...CONTRACTS.core,
    eventName: "MatchCancelled",
    onLogs: (logs) => {
      for (const log of logs) {
        const args = (log as unknown as { args: MatchCancelledEvent }).args;
        onLog(args);
      }
    },
  });
}

// ---------------------------------------------------------------------------
// Match-level events — used on the live match screen
// Scoped to a specific matchId to avoid noise from other matches.
// ---------------------------------------------------------------------------

export function useWatchMatchStarted(
  matchId: `0x${string}` | undefined,
  onLog: (e: MatchStartedEvent) => void
) {
  useWatchContractEvent({
    ...CONTRACTS.core,
    eventName: "MatchStarted",
    enabled: !!matchId,
    onLogs: (logs) => {
      for (const log of logs) {
        const args = (log as unknown as { args: MatchStartedEvent }).args;
        if (matchId && args.matchId !== matchId) continue;
        onLog(args);
      }
    },
  });
}

export function useWatchActionCommitted(
  matchId: `0x${string}` | undefined,
  onLog: (e: ActionCommittedEvent) => void
) {
  useWatchContractEvent({
    ...CONTRACTS.core,
    eventName: "ActionCommitted",
    enabled: !!matchId,
    onLogs: (logs) => {
      for (const log of logs) {
        const args = (log as unknown as { args: ActionCommittedEvent }).args;
        if (matchId && args.matchId !== matchId) continue;
        onLog(args);
      }
    },
  });
}

export function useWatchRoundSettled(
  matchId: `0x${string}` | undefined,
  onLog: (e: RoundSettledEvent) => void
) {
  useWatchContractEvent({
    ...CONTRACTS.core,
    eventName: "RoundSettled",
    enabled: !!matchId,
    onLogs: (logs) => {
      for (const log of logs) {
        const args = (log as unknown as { args: RoundSettledEvent }).args;
        if (matchId && args.matchId !== matchId) continue;
        onLog(args);
      }
    },
  });
}

export function useWatchMatchCompleted(
  matchId: `0x${string}` | undefined,
  onLog: (e: MatchCompletedEvent) => void
) {
  useWatchContractEvent({
    ...CONTRACTS.core,
    eventName: "MatchCompleted",
    enabled: !!matchId,
    onLogs: (logs) => {
      for (const log of logs) {
        const args = (log as unknown as { args: MatchCompletedEvent }).args;
        if (matchId && args.matchId !== matchId) continue;
        onLog(args);
      }
    },
  });
}

export function useWatchWinnerPaid(
  matchId: `0x${string}` | undefined,
  onLog: (e: WinnerPaidEvent) => void
) {
  useWatchContractEvent({
    ...CONTRACTS.core,
    eventName: "WinnerPaid",
    enabled: !!matchId,
    onLogs: (logs) => {
      for (const log of logs) {
        const args = (log as unknown as { args: WinnerPaidEvent }).args;
        if (matchId && args.matchId !== matchId) continue;
        onLog(args);
      }
    },
  });
}

export function useWatchTieRefunded(
  matchId: `0x${string}` | undefined,
  onLog: (e: TieRefundedEvent) => void
) {
  useWatchContractEvent({
    ...CONTRACTS.core,
    eventName: "TieRefunded",
    enabled: !!matchId,
    onLogs: (logs) => {
      for (const log of logs) {
        const args = (log as unknown as { args: TieRefundedEvent }).args;
        if (matchId && args.matchId !== matchId) continue;
        onLog(args);
      }
    },
  });
}

// ---------------------------------------------------------------------------
// useWatchAllMatchEvents
// Convenience: subscribes to all in-match events at once.
// Pass handlers only for the events you care about.
// ---------------------------------------------------------------------------
export function useWatchAllMatchEvents(
  matchId: `0x${string}` | undefined,
  handlers: {
    onActionCommitted?: (e: ActionCommittedEvent) => void;
    onRoundSettled?: (e: RoundSettledEvent) => void;
    onMatchCompleted?: (e: MatchCompletedEvent) => void;
    onWinnerPaid?: (e: WinnerPaidEvent) => void;
    onTieRefunded?: (e: TieRefundedEvent) => void;
  }
) {
  useWatchActionCommitted(matchId, handlers.onActionCommitted ?? (() => {}));
  useWatchRoundSettled(matchId, handlers.onRoundSettled ?? (() => {}));
  useWatchMatchCompleted(matchId, handlers.onMatchCompleted ?? (() => {}));
  useWatchWinnerPaid(matchId, handlers.onWinnerPaid ?? (() => {}));
  useWatchTieRefunded(matchId, handlers.onTieRefunded ?? (() => {}));
}

// ---------------------------------------------------------------------------
// Global (lobby-level) event watchers — no matchId filter, fire for any match
// ---------------------------------------------------------------------------

export function useWatchMatchStartedGlobal(onLog: () => void) {
  useWatchContractEvent({
    ...CONTRACTS.core,
    eventName: "MatchStarted",
    onLogs: onLog,
  });
}

export function useWatchRoundSettledGlobal(onLog: () => void) {
  useWatchContractEvent({
    ...CONTRACTS.core,
    eventName: "RoundSettled",
    onLogs: onLog,
  });
}

export function useWatchMatchCompletedGlobal(onLog: () => void) {
  useWatchContractEvent({
    ...CONTRACTS.core,
    eventName: "MatchCompleted",
    onLogs: onLog,
  });
}
