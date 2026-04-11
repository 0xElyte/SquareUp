"use client";

import { Suspense, useEffect, useCallback, useRef } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { formatEther } from "viem";
import { toast } from "react-toastify";
import { useAccount } from "wagmi";
import { useMatchSync } from "@/hooks/useMatchSync";
import { useMatchInfo, useMatchStatus, useRoundStatus } from "@/hooks/useMatchReads";
import {
  useMatchStore,
  selectIsPlayer1,
  selectMyPoints,
  selectOpponentPoints,
  selectOpponent,
} from "@/store/matchStore";
import { useCommitAction } from "@/hooks/useMatchWrites";
import { Action, MatchState, MAX_ROUNDS } from "@/lib/contracts";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function actionName(a: Action): string {
  if (a === Action.Attack)  return "Attack";
  if (a === Action.Defense) return "Defend";
  if (a === Action.Wait)    return "Wait";
  return "—";
}

function shortAddr(addr: string | null | undefined): string {
  if (!addr) return "—";
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

function getStatusText(
  phase: string,
  selfCommitted: boolean,
  oppCommitted: boolean,
  txBusy: boolean,
  contractState: MatchState | undefined,
): string {
  if (phase === "idle" || contractState === undefined) return "Loading match…";
  if (phase === "waiting" || contractState === MatchState.Open) return "Waiting for Player 2…";
  if (phase === "complete" || contractState === MatchState.Complete) return "Match complete.";
  if (phase === "revealing") return "Resolving round…";
  if (txBusy) return "Submitting action…";
  if (selfCommitted && !oppCommitted) return "Action locked in — waiting for opponent…";
  if (!selfCommitted && oppCommitted) return "Opponent ready — choose your action!";
  return "Select your action.";
}

// ---------------------------------------------------------------------------
// FistIcon — inline SVG so fill colour is fully controllable
// ---------------------------------------------------------------------------

function FistIcon({ size, fill, style }: { size: number; fill: string; style?: React.CSSProperties }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 512 512"
      style={style}
    >
      <path
        fill={fill}
        d="m329.8 235.69l62.83-82.71l42.86 32.56l-62.83 82.75zm-12.86-9.53l66.81-88l-45-34.15l-66.81 88zm-27.48-97.78l-19.3 39.57l57-75l-42.51-32.3l-36.24 47.71zm-20.74-73.24l-46.64-35.43l-42 55.31l53.67 26.17zm107 235.52l-139-102.71l-9.92.91l4.56 2l62.16 138.43l-16.52 2.25l-57.68-128.5l-40-17.7l-4-30.84l39.41 19.42l36.36-3.33l17-34.83l-110.9-54.09l-80.68 112.51L177.6 346.67l-22.7 145.62H341V372.62l35.29-48.93L387 275.77z"
      />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// CommitBadge
// ---------------------------------------------------------------------------

function CommitBadge({ committed }: { committed: boolean }) {
  if (!committed) return null;
  return (
    <div style={{
      background: "rgba(168,85,247,0.25)",
      border: "1px solid #a855f7",
      borderRadius: 6,
      padding: "2px 10px",
      fontSize: "0.7rem",
      color: "#d8b4fe",
      letterSpacing: "0.1em",
      marginBottom: 6,
    }}>
      ✓ COMMITTED
    </div>
  );
}

// ---------------------------------------------------------------------------
// WaitingOverlay
// ---------------------------------------------------------------------------

function WaitingOverlay({ loading = false }: { loading?: boolean }) {
  return (
    <div style={{
      position: "absolute", inset: 0, zIndex: 20,
      display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
      background: "rgba(5,1,20,0.78)", backdropFilter: "blur(4px)",
    }}>
      <div style={{ fontSize: "1.6rem", color: "#c8b8ff", letterSpacing: "0.12em", marginBottom: "0.5rem" }}>
        {loading ? "LOADING MATCH…" : "WAITING FOR PLAYER 2"}
      </div>
      {!loading && (
        <div style={{ color: "#9988cc", fontSize: "0.8rem", letterSpacing: "0.06em", marginBottom: "1rem" }}>
          Share the match ID with your opponent
        </div>
      )}
      <div style={{ display: "flex", gap: "0.6rem" }}>
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="dot-pulse"
            style={{
              width: 11, height: 11, borderRadius: "50%",
              background: "#a855f7", display: "inline-block",
              ["--delay" as string]: `${i * 0.3}s`,
            }}
          />
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// OutcomeOverlay
// ---------------------------------------------------------------------------

function OutcomeOverlay({
  outcome,
  myAddr,
  onExit,
}: {
  outcome: NonNullable<ReturnType<typeof useMatchStore.getState>["outcome"]>;
  myAddr: `0x${string}` | null;
  onExit: () => void;
}) {
  const iWon = outcome.kind === "win" && outcome.winner.toLowerCase() === myAddr?.toLowerCase();
  const isTie = outcome.kind === "tie";
  const label  = isTie ? "TIE" : iWon ? "VICTORY" : "DEFEAT";
  const color  = isTie ? "#facc15" : iWon ? "#22c55e" : "#ef4444";
  const payout = outcome.amount;

  return (
    <div style={{
      position: "absolute", inset: 0, zIndex: 30,
      display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
      background: "rgba(5,1,20,0.88)", backdropFilter: "blur(6px)",
    }}>
      <div style={{
        fontSize: "clamp(3rem, 8vw, 5rem)", fontWeight: 700,
        color, letterSpacing: "0.15em",
        textShadow: `0 0 40px ${color}, 0 0 80px ${color}66`,
        marginBottom: "1rem",
      }}>
        {label}
      </div>
      {payout > 0n && (
        <div style={{ color: "#c8b8ff", fontSize: "1rem", marginBottom: "1.5rem", letterSpacing: "0.06em" }}>
          {isTie ? "Refunded" : "Payout"}: {formatEther(payout)} ETH
        </div>
      )}
      <button
        onClick={onExit}
        style={{
          background: "linear-gradient(135deg, #7c3aed, #a855f7)",
          border: "1.5px solid #a855f7",
          borderRadius: 10,
          color: "#fff",
          padding: "0.6rem 2.2rem",
          fontSize: "1rem",
          letterSpacing: "0.1em",
          cursor: "pointer",
          boxShadow: "0 0 18px rgba(168,85,247,0.4)",
        }}
      >
        BACK TO LOBBY
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// BattleInner — main page logic
// ---------------------------------------------------------------------------

function BattleInner() {
  const router  = useRouter();
  const params  = useSearchParams();
  const matchId = (params.get("matchId") ?? undefined) as `0x${string}` | undefined;
  const { address } = useAccount();

  useMatchSync(matchId);

  // Contract reads
  const { data: rawInfo }   = useMatchInfo(matchId);
  const { data: rawStatus } = useMatchStatus(matchId);
  const { data: rawRound  } = useRoundStatus(matchId);

  // Store selectors
  const phase           = useMatchStore((s) => s.phase);
  const selfAddress     = useMatchStore((s) => s.selfAddress);
  const player1         = useMatchStore((s) => s.player1);
  const player2         = useMatchStore((s) => s.player2);
  const isP1            = useMatchStore(selectIsPlayer1);
  const myPoints        = useMatchStore(selectMyPoints);
  const oppPoints       = useMatchStore(selectOpponentPoints);
  const opponent        = useMatchStore(selectOpponent);
  const selfCommitted   = useMatchStore((s) => s.selfCommitted);
  const oppCommitted    = useMatchStore((s) => s.opponentCommitted);
  const pendingAction   = useMatchStore((s) => s.pendingAction);
  const outcome         = useMatchStore((s) => s.outcome);
  const roundHistory    = useMatchStore((s) => s.roundHistory);
  const storeCurRound   = useMatchStore((s) => s.currentRound);
  const hydrateFromChain = useMatchStore((s) => s.hydrateFromChain);

  const { commitAction, isPending, isConfirming, error: txError } = useCommitAction();

  // ── Toast failed tx errors ──────────────────────────────────────────────
  const lastTxError = useRef<typeof txError>(null);
  useEffect(() => {
    if (txError && txError !== lastTxError.current) {
      lastTxError.current = txError;
      toast.error(txError instanceof Error ? (txError as Error & { shortMessage?: string }).shortMessage ?? txError.message : "Transaction failed.");
    }
  }, [txError]);

  // ── Auth guard — redirect if not a player of this match ─────────────────
  useEffect(() => {
    if (!rawInfo || !address) return;
    const info = rawInfo as readonly [`0x${string}`, `0x${string}`, `0x${string}`, bigint, bigint];
    const ZERO = "0x0000000000000000000000000000000000000000";
    // If player1 is zero address, the match doesn't exist on-chain
    if (!info[1] || info[1].toLowerCase() === ZERO) {
      toast.error("Match not found.");
      router.replace("/home");
      return;
    }
    const p1 = info[1].toLowerCase();
    const p2 = info[2].toLowerCase();
    const me = address.toLowerCase();
    const isPlayer = me === p1 || (p2 !== ZERO && me === p2);
    if (!isPlayer) {
      toast.error("You are not an authorized player of that match.");
      router.replace("/home");
    }
  }, [rawInfo, address, router]);

  // ── Hydrate store from contract reads on mount ───────────────────────────
  useEffect(() => {
    if (!matchId || !rawInfo || !rawStatus) return;
    const info   = rawInfo   as readonly [`0x${string}`, `0x${string}`, `0x${string}`, bigint, bigint];
    const status = rawStatus as readonly [number, `0x${string}`, boolean, bigint];
    const round  = rawRound  as readonly [number, number, number] | undefined;
    const ZERO   = "0x0000000000000000000000000000000000000000";
    hydrateFromChain(
      matchId,
      info[1],
      info[2] !== ZERO ? info[2] : null,
      status[0] as MatchState,
      round?.[0] ?? 1,
      round?.[1] ?? 0,
      round?.[2] ?? 0,
    );
  }, [matchId, rawInfo, rawStatus, rawRound, hydrateFromChain]);

  const contractState = rawStatus
    ? (rawStatus as readonly [number, `0x${string}`, boolean, bigint])[0] as MatchState
    : undefined;

  const pot = rawStatus
    ? (rawStatus as readonly [number, `0x${string}`, boolean, bigint])[3]
    : 0n;

  const txBusy  = isPending || isConfirming;
  const canAct  = phase === "active" && !selfCommitted && !txBusy && contractState === MatchState.Active;

  const isContractLoading = contractState === undefined;
  const showWaiting =
    phase === "waiting" ||
    contractState === MatchState.Open ||
    (isContractLoading && phase === "idle");
  const showOutcome = (phase === "complete" || contractState === MatchState.Complete) && !!outcome;

  const handleAction = useCallback(async (action: Action) => {
    if (!canAct || !matchId) return;
    useMatchStore.getState().selectAction(action);
    await commitAction(matchId, action);
  }, [canAct, matchId, commitAction]);

  // Derive left/right layout — I am always on the left
  const leftAddr   = selfAddress;
  const rightAddr  = opponent;
  const leftScore  = myPoints;
  const rightScore = oppPoints;
  const leftSprite = isP1 ? "/assets/battle/player1.png" : "/assets/battle/player2.png";
  const rightSprite = isP1 ? "/assets/battle/player2.png" : "/assets/battle/player1.png";

  if (!matchId) {
    return (
      <div style={{
        display: "flex", flexDirection: "column", alignItems: "center",
        justifyContent: "center", height: "100vh", gap: "1rem",
        background: "#0a0120", color: "#c8b8ff",
      }}>
        <div style={{ fontSize: "1.2rem" }}>No match ID specified.</div>
        <Link href="/home" style={{ color: "#a855f7", textDecoration: "underline" }}>
          ← Back to Lobby
        </Link>
      </div>
    );
  }

  return (
    <div style={{
      position: "relative", width: "100vw", height: "100vh",
      overflow: "hidden", background: "#0a0120",
    }}>
      {/* Background */}
      <Image
        src="/assets/battle/bg.png"
        alt=""
        fill
        style={{ objectFit: "cover", opacity: 0.45, zIndex: 0 }}
        priority
      />

      {/* Content layer */}
      <div style={{
        position: "relative", zIndex: 1,
        display: "flex", flexDirection: "column",
        width: "100%", height: "100%",
      }}>

        {/* ── HUD bar ─────────────────────────────────────────────────────── */}
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "0.7rem 1.5rem",
          background: "rgba(10,1,32,0.72)",
          borderBottom: "1px solid rgba(168,85,247,0.18)",
          backdropFilter: "blur(6px)",
        }}>
          <Link href="/home" style={{
            color: "#a855f7", fontSize: "0.82rem", letterSpacing: "0.08em",
            textDecoration: "none", opacity: 0.85,
          }}>
            ← LOBBY
          </Link>

          <div style={{
            display: "flex", flexDirection: "column", alignItems: "center", gap: "0.1rem",
          }}>
            <div style={{ fontSize: "0.9rem", color: "#c8b8ff", letterSpacing: "0.12em" }}>
              ROUND {storeCurRound} / {MAX_ROUNDS}
            </div>
            <div style={{ fontSize: "0.6rem", color: "#7060a0", letterSpacing: "0.05em" }}>
              {matchId ? `${matchId.slice(0, 10)}…${matchId.slice(-6)}` : ""}
            </div>
          </div>

          <div style={{
            fontSize: "0.82rem", color: "#c8b8ff", letterSpacing: "0.08em",
            background: "rgba(168,85,247,0.12)",
            border: "1px solid rgba(168,85,247,0.25)",
            borderRadius: 8, padding: "0.25rem 0.8rem",
          }}>
            POT: {pot > 0n ? `${formatEther(pot)} ETH` : "—"}
          </div>
        </div>

        {/* ── Score bar ───────────────────────────────────────────────────── */}
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "0.5rem 2rem",
          background: "rgba(5,1,18,0.6)",
        }}>
          {/* Left player */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 2 }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
              <span style={{
                background: "#22d3ee22", border: "1px solid #22d3ee",
                borderRadius: 4, padding: "1px 7px",
                fontSize: "0.65rem", color: "#22d3ee", letterSpacing: "0.1em",
              }}>YOU</span>
              <span style={{ color: "#9980cc", fontSize: "0.72rem" }}>{shortAddr(leftAddr)}</span>
            </div>
            <div style={{ fontSize: "2.5rem", color: "#fff", lineHeight: 1, letterSpacing: "0.05em" }}>
              {leftScore}
            </div>
          </div>

          <div style={{ fontSize: "1.1rem", color: "#7060a0", letterSpacing: "0.2em" }}>VS</div>

          {/* Right player */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 2 }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
              <span style={{ color: "#9980cc", fontSize: "0.72rem" }}>{shortAddr(rightAddr)}</span>
              <span style={{
                background: "#f9731622", border: "1px solid #f97316",
                borderRadius: 4, padding: "1px 7px",
                fontSize: "0.65rem", color: "#f97316", letterSpacing: "0.1em",
              }}>OPP</span>
            </div>
            <div style={{ fontSize: "2.5rem", color: "#fff", lineHeight: 1, letterSpacing: "0.05em" }}>
              {rightScore}
            </div>
          </div>
        </div>

        {/* ── Arena ───────────────────────────────────────────────────────── */}
        <div style={{
          flex: 1, position: "relative",
          display: "flex", alignItems: "flex-end", justifyContent: "space-between",
          padding: "0 4% 2%",
        }}>
          {/* Left sprite */}
          <div style={{
            display: "flex", flexDirection: "column", alignItems: "center",
            position: "absolute", left: "35%", bottom: "55%",
            transform: "translateX(-50%)",
          }}>
            <CommitBadge committed={selfCommitted} />
            <div
              className="icon-float"
              style={{ ["--dur" as string]: "4s", ["--delay" as string]: "0s" }}
            >
              <Image
                src={leftSprite}
                alt="You"
                width={270}
                height={270}
                style={{ objectFit: "contain" }}
              />
            </div>
          </div>

          {/* Right sprite */}
          <div style={{
            display: "flex", flexDirection: "column", alignItems: "center",
            position: "absolute", left: "65%", bottom: "55%",
            transform: "translateX(-50%)",
          }}>
            <CommitBadge committed={oppCommitted} />
            <div
              className="icon-float"
              style={{ ["--dur" as string]: "4.5s", ["--delay" as string]: "0.5s" }}
            >
              <Image
                src={rightSprite}
                alt="Opponent"
                width={270}
                height={270}
                style={{ objectFit: "contain" }}
              />
            </div>
          </div>

        </div>

        {/* ── Round Result ────────────────────────────────────────────────── */}
        {(() => {
          const lastRound = roundHistory.length > 0 ? roundHistory[roundHistory.length - 1] : null;
          const myAction  = lastRound ? (isP1 ? lastRound.p1Action : lastRound.p2Action) : null;
          const oppAction = lastRound ? (isP1 ? lastRound.p2Action : lastRound.p1Action) : null;
          const myPts     = lastRound ? (isP1 ? lastRound.p1Points : lastRound.p2Points) : null;
          const oppPts    = lastRound ? (isP1 ? lastRound.p2Points : lastRound.p1Points) : null;
          return (
            <div style={{
              background: "rgba(5,1,18,0.88)",
              borderTop: "1px solid rgba(168,85,247,0.18)",
              borderBottom: "1px solid rgba(168,85,247,0.18)",
              padding: "0.65rem 1.5rem",
              display: "flex", alignItems: "center", gap: "1rem",
            }}>
              {/* Label */}
              <span style={{
                fontSize: "0.65rem", letterSpacing: "0.14em",
                color: "#7060a0", whiteSpace: "nowrap", minWidth: "5.5rem",
              }}>
                ROUND RESULT
              </span>
              <span style={{ color: "#4a3a6a", fontSize: "0.7rem" }}>│</span>
              {!lastRound ? (
                <span style={{ color: "#4a3a6a", fontSize: "0.82rem", letterSpacing: "0.06em" }}>—</span>
              ) : (
                <div style={{ display: "flex", alignItems: "center", gap: "0.9rem", flexWrap: "wrap" }}>
                  <span style={{ color: "#7060a0", fontSize: "0.75rem", letterSpacing: "0.08em" }}>R{lastRound.round}</span>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.1rem" }}>
                    <span style={{ fontSize: "0.6rem", color: "#7060a0", letterSpacing: "0.08em" }}>YOU</span>
                    <span style={{ fontSize: "1rem", color: "#22d3ee", letterSpacing: "0.06em" }}>{actionName(myAction!)}</span>
                  </div>
                  <span style={{ color: "#4a3a6a", fontSize: "0.8rem" }}>vs</span>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.1rem" }}>
                    <span style={{ fontSize: "0.6rem", color: "#7060a0", letterSpacing: "0.08em" }}>OPP</span>
                    <span style={{ fontSize: "1rem", color: "#f97316", letterSpacing: "0.06em" }}>{actionName(oppAction!)}</span>
                  </div>
                  <span style={{ color: "#4a3a6a", fontSize: "0.7rem" }}>│</span>
                  <div style={{ display: "flex", alignItems: "baseline", gap: "0.4rem" }}>
                    <span style={{ fontSize: "1.3rem", color: "#fff", letterSpacing: "0.04em" }}>{myPts}</span>
                    <span style={{ fontSize: "0.75rem", color: "#4a3a6a" }}>—</span>
                    <span style={{ fontSize: "1.3rem", color: "#fff", letterSpacing: "0.04em" }}>{oppPts}</span>
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* ── Action panel ────────────────────────────────────────────────── */}
        <div style={{
          display: "flex", flexDirection: "column", alignItems: "center",
          padding: "1rem 1rem 1.2rem",
          background: "rgba(5,1,18,0.88)",
          borderTop: "1px solid rgba(168,85,247,0.12)",
          backdropFilter: "blur(10px)",
          gap: "0.7rem",
        }}>
          <div style={{ display: "flex", gap: "2rem", alignItems: "flex-end" }}>
            {([
              { action: Action.Attack,  src: null,                          label: "ATTACK",  sub: "High risk · High reward", cls: "action-btn action-btn-red",  delay: "0s"    },
              { action: Action.Defense, src: "/assets/battle/defense.png", label: "DEFEND",  sub: "Reduce incoming damage",  cls: "action-btn action-btn-blue", delay: "0.4s"  },
              { action: Action.Wait,    src: "/assets/battle/wait.png",    label: "WAIT",    sub: "Recover and observe",     cls: "action-btn action-btn-org",  delay: "0.8s"  },
            ] as const).map(({ action, src, label, sub, cls, delay }: { action: Action; src: string | null; label: string; sub: string; cls: string; delay: string }) => {
              const selected = pendingAction === action;
              const disabled = !canAct;
              return (
                <button
                  key={action}
                  onClick={() => handleAction(action)}
                  disabled={disabled}
                  className={`${cls}${selected ? " act-selected" : ""}`}
                  style={{
                    width: 118,
                    minHeight: 162,
                    padding: "1rem 0.7rem 0.9rem",
                    display: "flex", flexDirection: "column",
                    alignItems: "center", justifyContent: "center",
                    gap: "0.4rem",
                    ["--btn-delay" as string]: delay,
                  }}
                >
                  {/* Shine sweep overlay */}
                  <div className="action-btn-shine" />

                  {/* Top-right pearl dot */}
                  <div style={{
                    position: "absolute", top: 10, right: 12,
                    width: 7, height: 7, borderRadius: "50%",
                    background: selected ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.35)",
                    boxShadow: selected ? "0 0 8px 3px rgba(255,255,255,0.6)" : "none",
                  }} />

                  {/* Icon */}
                  <div
                    className={disabled ? "" : "icon-float"}
                    style={{ ["--dur" as string]: "3.8s", ["--delay" as string]: delay }}
                  >
                    {src === null ? (
                      <FistIcon
                        size={78}
                        fill={disabled ? "#4a2020" : "rgba(255,200,200,0.92)"}
                        style={{
                          filter: selected
                            ? "drop-shadow(0 0 10px rgba(255,100,100,0.9)) drop-shadow(0 0 22px rgba(255,80,80,0.5))"
                            : "drop-shadow(0 3px 8px rgba(0,0,0,0.6))",
                          transition: "filter 0.2s ease",
                        }}
                      />
                    ) : (
                      <Image
                        src={src} alt={label} width={74} height={74}
                        style={{
                          objectFit: "contain",
                          filter: selected
                            ? "brightness(1.25) drop-shadow(0 0 10px rgba(255,255,255,0.7))"
                            : "drop-shadow(0 3px 8px rgba(0,0,0,0.55))",
                        }}
                      />
                    )}
                  </div>

                  {/* Label */}
                  <span style={{
                    fontSize: "0.88rem", letterSpacing: "0.18em", fontWeight: 900,
                    color: "rgba(255,255,255,0.96)",
                    textShadow: "0 2px 6px rgba(0,0,0,0.6)",
                  }}>{label}</span>

                  {/* Sub-label */}
                  <span style={{
                    fontSize: "0.52rem", letterSpacing: "0.05em",
                    color: "rgba(255,255,255,0.48)",
                    textAlign: "center", lineHeight: 1.3, maxWidth: 88,
                  }}>{sub}</span>
                </button>
              );
            })}
          </div>

          {/* Status line */}
          <div style={{
            color: "#c8b8ff", fontSize: "0.82rem", letterSpacing: "0.08em",
            minHeight: "1.2rem", textAlign: "center",
            textShadow: "0 1px 6px rgba(0,0,0,0.8)",
          }}>
            {getStatusText(phase, selfCommitted, oppCommitted, txBusy, contractState)}
          </div>
        </div>
      </div>

      {/* Waiting overlay */}
      {showWaiting && <WaitingOverlay loading={isContractLoading} />}

      {/* Outcome overlay */}
      {showOutcome && (
        <OutcomeOverlay
          outcome={outcome!}
          myAddr={selfAddress}
          onExit={() => { useMatchStore.getState().reset(); router.push("/home"); }}
        />
      )}
    </div>
  );
}

export default function BattlePage() {
  return (
    <Suspense>
      <BattleInner />
    </Suspense>
  );
}
