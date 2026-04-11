"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { formatEther } from "viem";
import { useAccount } from "wagmi";
import { useAllMatches, type MatchRow } from "@/hooks/useAllMatches";
import { useJoinMatch, useCreateMatch } from "@/hooks/useMatchWrites";
import { MatchState } from "@/lib/contracts";
import { Header } from "@/components/Header";

// ─── Floating icon data (mirrors the reference exactly) ──────────────────
const D = "/assets/splash/dice.png";
const G = "/assets/splash/gamepad.png";
const J = "/assets/splash/joystick.png";
const M = "/assets/splash/golden_music.png";
const V = "/assets/splash/vending.png";

const LEFT_ICONS = [
  { src: D, top: "1%",  left: "-18px", size: 87,  delay: 0.0, dur: 5.2, glow: "#cc44ff", rotate: -18 },
  { src: M, top: "8%",  left: "34px",  size: 58,  delay: 0.7, dur: 4.3, glow: "#ffaa00", rotate: 12  },
  { src: M, top: "14%", left: "62px",  size: 51,  delay: 1.1, dur: 3.9, glow: "#ffaa00", rotate: -10 },
  { src: G, top: "24%", left: "6px",   size: 80,  delay: 1.4, dur: 6.0, glow: "#aa88ff", rotate: -6  },
  { src: D, top: "36%", left: "72px",  size: 101, delay: 0.3, dur: 4.8, glow: "#cc44ff", rotate: 16  },
  { src: J, top: "46%", left: "-10px", size: 76,  delay: 2.1, dur: 5.5, glow: "#22aaff", rotate: -8  },
  { src: M, top: "54%", left: "48px",  size: 61,  delay: 1.0, dur: 4.2, glow: "#ffaa00", rotate: 18  },
  { src: M, top: "60%", left: "76px",  size: 52,  delay: 1.6, dur: 3.7, glow: "#ffaa00", rotate: -5  },
  { src: G, top: "68%", left: "4px",   size: 78,  delay: 2.8, dur: 5.0, glow: "#aa88ff", rotate: -14 },
  { src: D, top: "78%", left: "80px",  size: 69,  delay: 1.9, dur: 4.6, glow: "#cc44ff", rotate: 10  },
  { src: J, top: "89%", left: "-16px", size: 74,  delay: 3.2, dur: 5.8, glow: "#22aaff", rotate: -20 },
];

const RIGHT_ICONS = [
  { src: D, top: "0%",  right: "-22px", size: 83,  delay: 0.4, dur: 5.0, glow: "#cc44ff", rotate: 20  },
  { src: D, top: "7%",  right: "12px",  size: 69,  delay: 0.9, dur: 4.4, glow: "#cc44ff", rotate: -12 },
  { src: J, top: "16%", right: "54px",  size: 72,  delay: 1.2, dur: 4.8, glow: "#22aaff", rotate: 8   },
  { src: V, top: "27%", right: "0px",   size: 87,  delay: 2.0, dur: 6.2, glow: "#ff44cc", rotate: -4  },
  { src: D, top: "38%", right: "-14px", size: 71,  delay: 1.5, dur: 4.5, glow: "#cc44ff", rotate: 14  },
  { src: M, top: "47%", right: "44px",  size: 60,  delay: 0.6, dur: 4.0, glow: "#ffaa00", rotate: -16 },
  { src: M, top: "54%", right: "70px",  size: 52,  delay: 1.3, dur: 3.8, glow: "#ffaa00", rotate: 6   },
  { src: D, top: "63%", right: "-8px",  size: 72,  delay: 2.4, dur: 5.2, glow: "#cc44ff", rotate: 10  },
  { src: G, top: "73%", right: "58px",  size: 78,  delay: 1.8, dur: 5.8, glow: "#aa88ff", rotate: -10 },
  { src: J, top: "84%", right: "10px",  size: 72,  delay: 3.0, dur: 4.6, glow: "#22aaff", rotate: 18  },
];

const DOTS = [
  { top: "7%",  left: "44%", color: "#ff69b4", size: 13, delay: 0.0, dur: 3.5 },
  { top: "14%", left: "37%", color: "#00d4a8", size: 7,  delay: 0.8, dur: 2.8 },
  { top: "21%", left: "58%", color: "#ff8c00", size: 10, delay: 1.5, dur: 4.0 },
  { top: "29%", left: "50%", color: "#ff00cc", size: 5,  delay: 0.3, dur: 3.2 },
  { top: "36%", left: "63%", color: "#00e5ff", size: 8,  delay: 1.2, dur: 2.5 },
  { top: "43%", left: "34%", color: "#ff4488", size: 14, delay: 2.0, dur: 3.8 },
  { top: "50%", left: "55%", color: "#44ffaa", size: 8,  delay: 0.6, dur: 3.0 },
  { top: "57%", left: "47%", color: "#ff8c00", size: 11, delay: 1.8, dur: 4.2 },
  { top: "63%", left: "66%", color: "#ff44aa", size: 6,  delay: 1.1, dur: 2.7 },
  { top: "69%", left: "39%", color: "#00ccff", size: 12, delay: 0.4, dur: 3.5 },
  { top: "76%", left: "52%", color: "#ffaa00", size: 6,  delay: 2.3, dur: 2.9 },
  { top: "82%", left: "33%", color: "#ff69b4", size: 9,  delay: 1.7, dur: 3.6 },
  { top: "24%", left: "52%", color: "#bb88ff", size: 5,  delay: 0.9, dur: 2.6 },
  { top: "46%", left: "74%", color: "#ff69b4", size: 7,  delay: 1.4, dur: 3.1 },
  { top: "72%", left: "61%", color: "#00ffe7", size: 5,  delay: 2.6, dur: 3.3 },
];

// ─── JoinButton ───────────────────────────────────────────────────────────
function JoinButton({ matchId, stake, isOwner }: { matchId: `0x${string}`; stake: bigint; isOwner: boolean }) {
  const { address } = useAccount();
  const router = useRouter();
  const { joinMatch, isPending, isConfirming, isSuccess } = useJoinMatch();
  const busy = isPending || isConfirming;
  const disabled = !address || busy || isOwner;

  useEffect(() => {
    if (isSuccess) router.push(`/battle?matchId=${matchId}`);
  }, [isSuccess, router, matchId]);

  return (
    <button
      disabled={disabled}
      onClick={() => joinMatch(matchId, stake)}
      style={{
        cursor: address && !busy ? "pointer" : "not-allowed",
        opacity: !address || busy || isOwner ? 0.45 : 1,
        padding: "0.3rem 1.1rem",
        fontSize: "0.78rem",
        letterSpacing: "0.1em",
        fontFamily: "inherit",
        color: disabled ? "#888" : "#dcfce7",
        background: disabled
          ? "linear-gradient(135deg, #1c1c1c, #111)"
          : "linear-gradient(135deg, #166534, #14532d)",
        border: `1.5px solid ${disabled ? "#444" : "#22c55e"}`,
        borderRadius: "0.35rem",
        boxShadow: disabled ? "none" : "0 0 8px rgba(34,197,94,0.45)",
        transition: "background 0.15s, box-shadow 0.15s, transform 0.08s",
        animation: disabled ? "none" : "fade-in 0.4s ease forwards, join-pulse 2.2s ease-in-out infinite",
        whiteSpace: "nowrap",
      }}
      onMouseEnter={(e) => {
        if (!disabled) {
          (e.currentTarget as HTMLButtonElement).style.boxShadow = "0 0 16px rgba(34,197,94,0.75)";
          (e.currentTarget as HTMLButtonElement).style.borderColor = "#4ade80";
        }
      }}
      onMouseLeave={(e) => {
        if (!disabled) {
          (e.currentTarget as HTMLButtonElement).style.boxShadow = "0 0 8px rgba(34,197,94,0.45)";
          (e.currentTarget as HTMLButtonElement).style.borderColor = "#22c55e";
        }
      }}
      onMouseDown={(e) => { (e.currentTarget as HTMLButtonElement).style.transform = "scale(0.95)"; }}
      onMouseUp={(e) => { (e.currentTarget as HTMLButtonElement).style.transform = "scale(1)"; }}
    >
      {busy ? "…" : "JOIN"}
    </button>
  );
}

// ─── State label ─────────────────────────────────────────────────────────
const STATE_LABEL: Record<MatchState, { label: string; color: string }> = {
  [MatchState.Open]:      { label: "Open",      color: "#22f5d0" },
  [MatchState.Active]:    { label: "Active",     color: "#ffd700" },
  [MatchState.Complete]:  { label: "Complete",   color: "#88ff88" },
  [MatchState.Cancelled]: { label: "Cancelled",  color: "#666" },
};

// ─── CreateMatchForm ──────────────────────────────────────────────────────
function CreateMatchForm() {
  const { address } = useAccount();
  const { createMatch, isPending, isConfirming } = useCreateMatch();
  const [stake, setStake] = useState("");
  const busy = isPending || isConfirming;
  const disabled = !address || busy || !stake || isNaN(Number(stake)) || Number(stake) <= 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (disabled) return;
    await createMatch(stake);
    setStake("");
  }

  return (
    <form
      onSubmit={handleSubmit}
      style={{
        display: "flex",
        alignItems: "center",
        gap: "0.75rem",
        width: "min(900px, 90vw)",
        marginBottom: "1.25rem",
        animation: "fade-in 0.5s ease forwards",
        animationDelay: "0.1s",
        opacity: 0,
      }}
    >
      <div style={{ position: "relative", flex: 1 }}>
        <span
          style={{
            position: "absolute",
            left: "0.9rem",
            top: "50%",
            transform: "translateY(-50%)",
            color: "#9988cc",
            fontSize: "0.75rem",
            letterSpacing: "0.06em",
            pointerEvents: "none",
            userSelect: "none",
          }}
        >
          Stake (MON)
        </span>
        <input
          type="number"
          min="0"
          step="any"
          placeholder="0.01"
          value={stake}
          onChange={(e) => setStake(e.target.value)}
          disabled={!address || busy}
          style={{
            width: "100%",
            boxSizing: "border-box",
            paddingLeft: "7.2rem",
            paddingRight: "1rem",
            paddingTop: "0.6rem",
            paddingBottom: "0.6rem",
            fontSize: "0.9rem",
            fontFamily: "monospace",
            color: "#e8e0ff",
            background: "rgba(10,1,32,0.75)",
            border: "1.5px solid rgba(200,150,255,0.3)",
            borderRadius: "0.5rem",
            outline: "none",
            backdropFilter: "blur(8px)",
            transition: "border-color 0.15s, box-shadow 0.15s",
          }}
          onFocus={(e) => {
            e.currentTarget.style.borderColor = "#a855f7";
            e.currentTarget.style.boxShadow = "0 0 10px rgba(168,85,247,0.35)";
          }}
          onBlur={(e) => {
            e.currentTarget.style.borderColor = "rgba(200,150,255,0.3)";
            e.currentTarget.style.boxShadow = "none";
          }}
        />
      </div>
      <button
        type="submit"
        disabled={disabled}
        style={{
          flexShrink: 0,
          padding: "0.6rem 1.5rem",
          fontSize: "0.8rem",
          letterSpacing: "0.12em",
          fontFamily: "inherit",
          fontWeight: "bold",
          cursor: disabled ? "not-allowed" : "pointer",
          opacity: disabled ? 0.45 : 1,
          color: disabled ? "#888" : "#f0e6ff",
          background: disabled
            ? "linear-gradient(135deg, #1c1c1c, #111)"
            : "linear-gradient(135deg, #6b21a8, #3b0764)",
          border: `1.5px solid ${disabled ? "#444" : "#a855f7"}`,
          borderRadius: "0.5rem",
          boxShadow: disabled ? "none" : "0 0 12px rgba(168,85,247,0.45)",
          transition: "box-shadow 0.15s, border-color 0.15s, transform 0.08s",
          whiteSpace: "nowrap",
        }}
        onMouseEnter={(e) => {
          if (!disabled) {
            e.currentTarget.style.boxShadow = "0 0 20px rgba(168,85,247,0.7)";
            e.currentTarget.style.borderColor = "#c084fc";
          }
        }}
        onMouseLeave={(e) => {
          if (!disabled) {
            e.currentTarget.style.boxShadow = "0 0 12px rgba(168,85,247,0.45)";
            e.currentTarget.style.borderColor = "#a855f7";
          }
        }}
        onMouseDown={(e) => { e.currentTarget.style.transform = "scale(0.96)"; }}
        onMouseUp={(e) => { e.currentTarget.style.transform = "scale(1)"; }}
      >
        {busy ? "…" : "+ CREATE MATCH"}
      </button>
    </form>
  );
}

// ─── MatchesTable ─────────────────────────────────────────────────────────
function MatchesTable({ matches, isLoading, address }: { matches: MatchRow[]; isLoading: boolean; address?: string }) {
  const center: React.CSSProperties = {
    display: "flex", alignItems: "center", justifyContent: "center",
    padding: "3rem 0", color: "#aaa", fontSize: "0.9rem", letterSpacing: "0.06em",
  };

  if (isLoading) return <div style={center} className="animate-pulse">Loading matches…</div>;
  if (matches.length === 0) return <div style={center}>No matches on-chain yet.</div>;

  const th: React.CSSProperties = {
    padding: "0.7rem 1.2rem", color: "#9988cc", fontSize: "0.7rem",
    letterSpacing: "0.12em", textTransform: "uppercase", fontWeight: "normal",
    borderBottom: "1px solid rgba(255,255,255,0.08)", textAlign: "left",
  };
  const td: React.CSSProperties = {
    padding: "0.75rem 1.2rem", borderBottom: "1px solid rgba(255,255,255,0.05)",
    fontSize: "0.85rem",
  };

  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr>
            <th style={th}>Match ID</th>
            <th style={th}>Player 1</th>
            <th style={th}>Player 2</th>
            <th style={th}>Stake</th>
            <th style={th}>State</th>
            <th style={th}>Round</th>
            <th style={th}>P1 Score</th>
            <th style={th}>P2 Score</th>
            <th style={th}></th>
          </tr>
        </thead>
        <tbody>
          {matches.map((m) => {
            const sl = STATE_LABEL[m.state] ?? { label: String(m.state), color: "#aaa" };
            const isOwner = !!address && m.player1.toLowerCase() === address.toLowerCase();
            return (
              <tr
                key={m.matchId}
                style={{ transition: "background 0.15s" }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLTableRowElement).style.background = "rgba(255,255,255,0.04)"; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLTableRowElement).style.background = ""; }}
              >
                <td style={{ ...td, fontFamily: "monospace", color: "#c8b8ff" }}>
                  {m.matchId.slice(0, 8)}…{m.matchId.slice(-6)}
                </td>
                <td style={{ ...td, fontFamily: "monospace", color: "#ddd" }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem" }}>
                    {address && m.player1.toLowerCase() === address.toLowerCase() && (
                      <span style={{
                        fontSize: "0.65rem",
                        letterSpacing: "0.08em",
                        color: "#a5f3fc",
                        background: "rgba(6,182,212,0.15)",
                        border: "1px solid rgba(6,182,212,0.4)",
                        borderRadius: "0.25rem",
                        padding: "0.05rem 0.35rem",
                        fontFamily: "inherit",
                        flexShrink: 0,
                      }}>You</span>
                    )}
                    {m.player1.slice(0, 6)}…{m.player1.slice(-4)}
                  </span>
                </td>
                <td style={{ ...td, fontFamily: "monospace", color: "#ddd" }}>
                  {m.player2
                    ? (
                      <span style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem" }}>
                        {address && m.player2.toLowerCase() === address.toLowerCase() && (
                          <span style={{
                            fontSize: "0.65rem",
                            letterSpacing: "0.08em",
                            color: "#a5f3fc",
                            background: "rgba(6,182,212,0.15)",
                            border: "1px solid rgba(6,182,212,0.4)",
                            borderRadius: "0.25rem",
                            padding: "0.05rem 0.35rem",
                            fontFamily: "inherit",
                            flexShrink: 0,
                          }}>You</span>
                        )}
                        {m.player2.slice(0, 6)}…{m.player2.slice(-4)}
                      </span>
                    )
                    : <span style={{ color: "#555" }}>—</span>
                  }
                </td>
                <td style={{ ...td, color: "#fff", fontWeight: "bold" }}>
                  {formatEther(m.stake)} ETH
                </td>
                <td style={{ ...td, color: sl.color, fontWeight: "bold" }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}>
                    {m.state === MatchState.Active && <span className="live-dot" />}
                    {sl.label}
                  </span>
                </td>
                <td style={{ ...td, color: m.state === MatchState.Active ? "#ffd700" : "#666", textAlign: "center" }}>
                  {m.state === MatchState.Active ? m.currentRound : "—"}
                </td>
                <td style={{ ...td, color: m.state === MatchState.Active ? "#22f5d0" : "#666", textAlign: "center", fontWeight: m.state === MatchState.Active ? "bold" : "normal" }}>
                  {m.state === MatchState.Active ? m.p1Score : "—"}
                </td>
                <td style={{ ...td, color: m.state === MatchState.Active ? "#ff88cc" : "#666", textAlign: "center", fontWeight: m.state === MatchState.Active ? "bold" : "normal" }}>
                  {m.state === MatchState.Active ? m.p2Score : "—"}
                </td>
                <td style={{ ...td, paddingRight: "1.5rem" }}>
                  {m.state === MatchState.Open && isOwner && (
                    <Link
                      href={`/battle?matchId=${m.matchId}`}
                      style={{
                        display: "inline-block",
                        padding: "0.3rem 1rem",
                        fontSize: "0.78rem",
                        letterSpacing: "0.1em",
                        color: "#c8b8ff",
                        background: "linear-gradient(135deg, #2d0a6e, #130434)",
                        border: "1.5px solid #7c3aed",
                        borderRadius: "0.35rem",
                        textDecoration: "none",
                        whiteSpace: "nowrap",
                      }}
                    >
                      GO →
                    </Link>
                  )}
                  {m.state === MatchState.Open && !isOwner && (
                    <JoinButton
                      matchId={m.matchId}
                      stake={m.stake}
                      isOwner={isOwner}
                    />
                  )}
                  {m.state === MatchState.Active && address &&
                    (m.player1.toLowerCase() === address.toLowerCase() ||
                      m.player2?.toLowerCase() === address.toLowerCase()) && (
                    <Link
                      href={`/battle?matchId=${m.matchId}`}
                      style={{
                        display: "inline-block",
                        padding: "0.3rem 1rem",
                        fontSize: "0.78rem",
                        letterSpacing: "0.1em",
                        color: "#dcfce7",
                        background: "linear-gradient(135deg, #166534, #14532d)",
                        border: "1.5px solid #22c55e",
                        borderRadius: "0.35rem",
                        textDecoration: "none",
                        whiteSpace: "nowrap",
                      }}
                    >
                      RESUME →
                    </Link>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// ─── HomePage ─────────────────────────────────────────────────────────────
export default function Home() {
  const { matches, isLoading } = useAllMatches();
  const { address } = useAccount();

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        overflow: "hidden",
        background:
          "radial-gradient(ellipse 80% 60% at 50% 15%, #6a18c8 0%, #3b0a9e 30%, #1a044a 60%, #0a0120 100%)",
      }}
    >
      {/* Vignette */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "radial-gradient(ellipse at 50% 50%, transparent 35%, rgba(5,1,20,0.55) 100%)",
          pointerEvents: "none",
        }}
      />

      {/* Left floating icons */}
      {LEFT_ICONS.map((icon, i) => (
        <div
          key={`l-${i}`}
          className="icon-float"
          style={{
            position: "absolute",
            top: icon.top,
            left: icon.left,
            width: icon.size,
            height: icon.size,
            transform: `rotate(${icon.rotate}deg)`,
            filter: `drop-shadow(0 0 8px ${icon.glow}99)`,
            ["--dur" as string]: `${icon.dur}s`,
            ["--delay" as string]: `${icon.delay}s`,
            userSelect: "none",
            pointerEvents: "none",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={icon.src} alt="" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
        </div>
      ))}

      {/* Right floating icons */}
      {RIGHT_ICONS.map((icon, i) => (
        <div
          key={`r-${i}`}
          className="icon-float"
          style={{
            position: "absolute",
            top: icon.top,
            right: icon.right,
            width: icon.size,
            height: icon.size,
            transform: `rotate(${icon.rotate}deg)`,
            filter: `drop-shadow(0 0 8px ${icon.glow}99)`,
            ["--dur" as string]: `${icon.dur}s`,
            ["--delay" as string]: `${icon.delay}s`,
            userSelect: "none",
            pointerEvents: "none",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={icon.src} alt="" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
        </div>
      ))}

      {/* Center pulsing dots */}
      {DOTS.map((dot, i) => (
        <div
          key={`d-${i}`}
          className="dot-pulse"
          style={{
            position: "absolute",
            top: dot.top,
            left: dot.left,
            width: dot.size,
            height: dot.size,
            borderRadius: "50%",
            background: dot.color,
            boxShadow: `0 0 ${dot.size * 1.8}px ${dot.size * 1.2}px ${dot.color}66`,
            ["--dur" as string]: `${dot.dur}s`,
            ["--delay" as string]: `${dot.delay}s`,
            pointerEvents: "none",
          }}
        />
      ))}

      {/* Header */}
      <Header />

      {/* Main content */}
      <main
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          paddingTop: "80px",
          paddingBottom: "2rem",
          overflowY: "auto",
        }}
      >
        {/* Title */}
        <div
          style={{
            textAlign: "center",
            marginBottom: "1.5rem",
            animation: "bounce-scale-in 0.9s cubic-bezier(0.34,1.56,0.64,1) both",
          }}
        >
          <h1
            style={{
              fontSize: "clamp(1.8rem, 4vw, 2.8rem)",
              letterSpacing: "0.06em",
              background: "linear-gradient(90deg, #22f5d0, #cc44ff)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              margin: 0,
            }}
          >
            All Matches
          </h1>
          <p style={{ color: "#9988cc", fontSize: "0.8rem", marginTop: "0.4rem", letterSpacing: "0.08em" }}>
            Live from contract · auto-updates on new match events
          </p>
        </div>

        {/* Create match form */}
        <CreateMatchForm />

        {/* Table card */}
        <div
          style={{
            width: "min(900px, 90vw)",
            borderRadius: "1rem",
            border: "1px solid rgba(200,150,255,0.2)",
            background: "rgba(10,1,32,0.75)",
            backdropFilter: "blur(12px)",
            boxShadow: "0 0 40px rgba(120,40,220,0.25)",
            animation: "fade-in 0.6s ease forwards",
            animationDelay: "0.2s",
            opacity: 0,
          }}
        >
          <MatchesTable matches={matches} isLoading={isLoading} address={address} />
        </div>
      </main>
    </div>
  );
}

