import { create } from "zustand";
import { Action, MatchState, MAX_ROUNDS } from "@/lib/contracts";
import type {
  RoundSettledEvent,
  MatchCompletedEvent,
  WinnerPaidEvent,
  TieRefundedEvent,
} from "@/hooks/useMatchEvents";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type RoundRecord = {
  round: number;
  p1Action: Action;
  p2Action: Action;
  p1Points: number; // cumulative at end of that round
  p2Points: number;
};

export type MatchOutcome =
  | { kind: "win"; winner: `0x${string}`; amount: bigint }
  | { kind: "tie"; amount: bigint } // amount = per-player refund
  | null;

export type MatchPhase =
  | "idle"         // not in a match
  | "waiting"      // created, awaiting opponent
  | "active"       // both joined, rounds in progress
  | "revealing"    // both committed this round — tx in flight / awaiting RoundSettled
  | "complete";    // MatchCompleted event received

// ---------------------------------------------------------------------------
// State shape
// ---------------------------------------------------------------------------

export type MatchStore = {
  // Identity
  matchId: `0x${string}` | null;
  player1: `0x${string}` | null;
  player2: `0x${string}` | null;
  /** The connected wallet address — set by the app when wallet connects */
  selfAddress: `0x${string}` | null;

  // Match lifecycle
  phase: MatchPhase;
  state: MatchState;

  // Round tracking
  currentRound: number;
  roundHistory: RoundRecord[];
  p1TotalPoints: number;
  p2TotalPoints: number;

  /** Whether I (selfAddress) have committed action for the current round */
  selfCommitted: boolean;
  /** Whether the opponent has committed action for the current round */
  opponentCommitted: boolean;

  // My pending action (selected but not yet submitted)
  pendingAction: Action | null;

  // Settlement
  outcome: MatchOutcome;

  // UI animation queue — components consume and clear these
  animationQueue: AnimationEvent[];

  // ---------------------------------------------------------------------------
  // Actions
  // ---------------------------------------------------------------------------

  /** Called when wallet connects / changes */
  setSelfAddress: (addr: `0x${string}` | null) => void;

  /** Called when player creates a match */
  setWaiting: (matchId: `0x${string}`, player1: `0x${string}`) => void;

  /** Hydrate from contract reads on page load — no-op if match already live */
  hydrateFromChain: (
    matchId: `0x${string}`,
    player1: `0x${string}`,
    player2: `0x${string}` | null,
    state: MatchState,
    currentRound: number,
    p1TotalPoints: number,
    p2TotalPoints: number,
  ) => void;

  /** Called when MatchStarted fires */
  onMatchStarted: (
    matchId: `0x${string}`,
    player1: `0x${string}`,
    player2: `0x${string}`
  ) => void;

  /** Selected but not yet submitted action */
  selectAction: (action: Action) => void;

  /** Called when ActionCommitted fires for a player */
  onActionCommitted: (player: `0x${string}`) => void;

  /** Called when RoundSettled fires */
  onRoundSettled: (e: RoundSettledEvent) => void;

  /** Called when MatchCompleted fires */
  onMatchCompleted: (e: MatchCompletedEvent) => void;

  /** Called when WinnerPaid fires */
  onWinnerPaid: (e: WinnerPaidEvent) => void;

  /** Called when TieRefunded fires */
  onTieRefunded: (e: TieRefundedEvent) => void;

  /** Pop one animation event off the queue */
  shiftAnimationEvent: () => void;

  /** Full reset — back to idle */
  reset: () => void;
};

// ---------------------------------------------------------------------------
// Animation event union
// Components listen for these and play the corresponding animation.
// ---------------------------------------------------------------------------

export type AnimationEvent =
  | { type: "ROUND_RESULT"; round: number; p1Action: Action; p2Action: Action }
  | { type: "MATCH_WIN" }
  | { type: "MATCH_LOSS" }
  | { type: "MATCH_TIE" };

// ---------------------------------------------------------------------------
// Initial state
// ---------------------------------------------------------------------------

const INITIAL: Omit<
  MatchStore,
  | "setSelfAddress"
  | "setWaiting"
  | "hydrateFromChain"
  | "onMatchStarted"
  | "selectAction"
  | "onActionCommitted"
  | "onRoundSettled"
  | "onMatchCompleted"
  | "onWinnerPaid"
  | "onTieRefunded"
  | "shiftAnimationEvent"
  | "reset"
> = {
  matchId: null,
  player1: null,
  player2: null,
  selfAddress: null,
  phase: "idle",
  state: MatchState.Open,
  currentRound: 1,
  roundHistory: [],
  p1TotalPoints: 0,
  p2TotalPoints: 0,
  selfCommitted: false,
  opponentCommitted: false,
  pendingAction: null,
  outcome: null,
  animationQueue: [],
};

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

export const useMatchStore = create<MatchStore>((set, get) => ({
  ...INITIAL,

  setSelfAddress: (addr) => set({ selfAddress: addr }),

  setWaiting: (matchId, player1) =>
    set({
      matchId,
      player1,
      phase: "waiting",
      state: MatchState.Open,
      currentRound: 1,
      roundHistory: [],
      p1TotalPoints: 0,
      p2TotalPoints: 0,
      selfCommitted: false,
      opponentCommitted: false,
      pendingAction: null,
      outcome: null,
      animationQueue: [],
    }),

  hydrateFromChain: (matchId, player1, player2, state, currentRound, p1TotalPoints, p2TotalPoints) =>
    set((s) => {
      // Already holding live event data for this match — skip overwrite
      if (s.matchId === matchId && s.phase !== "idle") return {};
      const phase: MatchPhase =
        state === MatchState.Open      ? "waiting"
        : state === MatchState.Active  ? "active"
        : "complete";
      return {
        matchId,
        player1,
        player2,
        phase,
        state,
        currentRound: currentRound || 1,
        p1TotalPoints,
        p2TotalPoints,
      };
    }),

  onMatchStarted: (matchId, player1, player2) =>
    set((s) => ({
      matchId,
      player1,
      player2,
      phase: "active",
      state: MatchState.Active,
      // If we already called setWaiting, preserve accumulated data
      currentRound: s.currentRound || 1,
    })),

  selectAction: (action) => set({ pendingAction: action }),

  onActionCommitted: (player) =>
    set((s) => {
      const isSelf = player.toLowerCase() === s.selfAddress?.toLowerCase();
      const updated = isSelf
        ? { selfCommitted: true }
        : { opponentCommitted: true };

      const bothCommitted =
        (isSelf ? true : s.selfCommitted) &&
        (!isSelf ? true : s.opponentCommitted);

      return {
        ...updated,
        phase: bothCommitted ? "revealing" : s.phase,
      };
    }),

  onRoundSettled: (e) =>
    set((s) => {
      const record: RoundRecord = {
        round: e.round,
        p1Action: e.p1Action,
        p2Action: e.p2Action,
        p1Points: e.p1Points,
        p2Points: e.p2Points,
      };

      const isLastRound = e.round >= MAX_ROUNDS;

      return {
        roundHistory: [...s.roundHistory, record],
        p1TotalPoints: e.p1Points,
        p2TotalPoints: e.p2Points,
        currentRound: isLastRound ? e.round : e.round + 1,
        // Reset per-round commit flags for next round
        selfCommitted: false,
        opponentCommitted: false,
        pendingAction: null,
        phase: isLastRound ? "revealing" : "active",
        animationQueue: [
          ...s.animationQueue,
          {
            type: "ROUND_RESULT",
            round: e.round,
            p1Action: e.p1Action,
            p2Action: e.p2Action,
          },
        ],
      };
    }),

  onMatchCompleted: (e) =>
    set({ phase: "complete", state: MatchState.Complete }),

  onWinnerPaid: (e) =>
    set((s) => {
      const iWon =
        e.winner.toLowerCase() === s.selfAddress?.toLowerCase();
      return {
        outcome: { kind: "win", winner: e.winner, amount: e.amount },
        animationQueue: [
          ...s.animationQueue,
          { type: iWon ? "MATCH_WIN" : "MATCH_LOSS" },
        ],
      };
    }),

  onTieRefunded: (e) =>
    set((s) => ({
      outcome: { kind: "tie", amount: e.amount },
      animationQueue: [
        ...s.animationQueue,
        { type: "MATCH_TIE" },
      ],
    })),

  shiftAnimationEvent: () =>
    set((s) => ({ animationQueue: s.animationQueue.slice(1) })),

  reset: () =>
    set((s) => ({ ...INITIAL, selfAddress: s.selfAddress })),
}));

// ---------------------------------------------------------------------------
// Selectors — memoisation-friendly
// ---------------------------------------------------------------------------

/** True if I am player1 */
export const selectIsPlayer1 = (s: MatchStore) =>
  !!s.selfAddress &&
  s.player1?.toLowerCase() === s.selfAddress.toLowerCase();

/** The opponent address from my perspective */
export const selectOpponent = (s: MatchStore): `0x${string}` | null =>
  selectIsPlayer1(s) ? s.player2 : s.player1;

/** My total score */
export const selectMyPoints = (s: MatchStore) =>
  selectIsPlayer1(s) ? s.p1TotalPoints : s.p2TotalPoints;

/** Opponent's total score */
export const selectOpponentPoints = (s: MatchStore) =>
  selectIsPlayer1(s) ? s.p2TotalPoints : s.p1TotalPoints;

/** Rounds remaining */
export const selectRoundsLeft = (s: MatchStore) =>
  MAX_ROUNDS - s.currentRound + 1;
