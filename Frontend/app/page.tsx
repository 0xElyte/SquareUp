"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/Button";

const D = "/assets/splash/dice.png";
const G = "/assets/splash/gamepad.png";
const J = "/assets/splash/joystick.png";
const M = "/assets/splash/golden_music.png";
const V = "/assets/splash/vending.png";

type TextSegment = { text: string; color?: string };

const LOADING_TEXTS: TextSegment[][] = [
  // Game tip — always included, colored by action
  [
    { text: ">> " },
    { text: "Attack", color: "#ff5555" },
    { text: " beats " },
    { text: "Stay", color: "#55ff88" },
    { text: ",  " },
    { text: "Defense", color: "#5599ff" },
    { text: " beats " },
    { text: "Attack", color: "#ff5555" },
    { text: ",  " },
    { text: "Stay", color: "#55ff88" },
    { text: " beats " },
    { text: "Defense", color: "#5599ff" },
  ],
  // Monad facts
  [{ text: ">> Monad is an EVM-compatible Layer 1 blockchain targeting 10,000 TPS." }],
  [{ text: ">> Monad executes transactions in parallel — no more sequential bottlenecks." }],
  [{ text: ">> MonadBFT delivers single-slot finality in under one second." }],
  [{ text: ">> Monad uses deferred execution to separate validation from processing." }],
  [{ text: ">> Any Ethereum smart contract deploys on Monad with zero code changes." }],
  [{ text: ">> Monad block time is ~500ms — roughly 24x faster than Ethereum L1." }],
  [{ text: ">> MON is Monad's native token, used for gas fees and validator staking." }],
  [{ text: ">> MonadDb is a custom storage engine built for high-throughput async I/O." }],
  [{ text: ">> Monad testnet processed hundreds of millions of transactions in testing." }],
  [{ text: ">> Monad supports Hardhat, Foundry, Viem and all standard Ethereum tooling." }],
  [{ text: ">> Monad's parallel EVM handles complex DeFi interactions at web-scale speed." }],
  [{ text: ">> Monad achieves EVM equivalence without sacrificing throughput or finality." }],
];

const LOADING_TEXT_CHANGE_TIME = 2200;
const QUEUE_SIZE = 4;

function totalChars(segments: TextSegment[]): number {
  return segments.reduce((sum, seg) => sum + seg.text.length, 0);
}

function renderSegments(segments: TextSegment[], charsToShow: number) {
  let remaining = charsToShow;
  return segments.map((seg, i) => {
    if (remaining <= 0) return null;
    const visible = seg.text.slice(0, remaining);
    remaining -= seg.text.length;
    return (
      <span key={i} style={seg.color ? { color: seg.color } : undefined}>
        {visible}
      </span>
    );
  });
}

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

export default function SplashScreen() {
  const router = useRouter();
  const [queue, setQueue] = useState<number[]>([]);
  const [textIndex, setTextIndex] = useState(0);
  const [displayed, setDisplayed] = useState(0);
  const [isReady, setIsReady] = useState(false);
  const [progress, setProgress] = useState(0);
  const stallPoints = useRef<number[]>([]);
  const stallsUsed = useRef<Set<number>>(new Set());

  // Build randomised queue on client mount only (avoids SSR hydration mismatch).
  // Index 0 (game tip) is always included; remaining slots filled from Monad facts.
  useEffect(() => {
    const rest = Array.from({ length: LOADING_TEXTS.length - 1 }, (_, i) => i + 1);
    for (let i = rest.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [rest[i], rest[j]] = [rest[j], rest[i]];
    }
    const selected = [0, ...rest.slice(0, QUEUE_SIZE - 1)];
    for (let i = selected.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [selected[i], selected[j]] = [selected[j], selected[i]];
    }
    setQueue(selected);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (queue.length === 0) return;
    const current = LOADING_TEXTS[queue[textIndex]];
    const charCount = totalChars(current);
    if (displayed < charCount) {
      const t = setTimeout(() => setDisplayed((d) => d + 1), 55);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => {
      setTextIndex((i) => (i + 1) % queue.length);
      setDisplayed(0);
    }, LOADING_TEXT_CHANGE_TIME);
    return () => clearTimeout(t);
  }, [textIndex, displayed, queue]);

  // Pick 4 random stall points on mount (client-only to avoid SSR mismatch)
  useEffect(() => {
    const pts = new Set<number>();
    while (pts.size < 4) pts.add(8 + Math.floor(Math.random() * 78));
    stallPoints.current = [...pts].sort((a, b) => a - b);
  }, []);

  useEffect(() => {
    if (progress >= 100) {
      setIsReady(true);
      return;
    }
    if (stallPoints.current.includes(progress) && !stallsUsed.current.has(progress)) {
      stallsUsed.current.add(progress);
      const pause = 500 + Math.floor(Math.random() * 900);
      const t = setTimeout(() => setProgress((p) => p + 1), pause);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setProgress((p) => p + 1), 150);
    return () => clearTimeout(t);
  }, [progress]);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        overflow: "hidden",
        backgroundImage: "url('/assets/splash/splash_screen_main.png')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      }}
    >
      {/* Dark overlay to keep elements readable over the bg */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "rgba(5, 1, 20, 0.4)",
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

      {/* Pulsing dots */}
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

      {/* Center content */}
      <main
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          gap: "1.5rem",
        }}
      >
        {/* Logo */}
        {/* <span
          style={{
            fontFamily: "inherit",
            fontSize: "clamp(3rem, 8vw, 6rem)",
            fontWeight: "normal",
            fontStyle: "italic",
            letterSpacing: "0.08em",
            background: "linear-gradient(90deg, #40e0d0 0%, #a855f7 55%, #ec4899 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            backgroundClip: "text",
            filter: "drop-shadow(2px 4px 0px rgba(0,0,0,0.9))",
            animation: "bounce-scale-in 1s cubic-bezier(0.34,1.56,0.64,1) both",
            animationDelay: "0.2s",
            opacity: 0,
            userSelect: "none",
          }}
        >
          SQUARE UP
        </span> */}

        {/* Progress bar */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "0.5rem",
          }}
        >
          {/* Sliced progress bar */}
          <div style={{ display: "flex", position: "relative" }}>
            {/* Background track */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/splash/progress_bg_left.png"   alt="" style={{ height: 56, width: "auto" }} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/splash/progress_bg_center.png" alt="" style={{ height: 56, width: 380 }} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/splash/progress_bg_right.png"  alt="" style={{ height: 56, width: "auto" }} />

            {/* Filled overlay */}
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  display: "flex",
                  width: `${progress}%`,
                  transition: "width 0.14s linear",
                  overflow: "hidden",
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/assets/splash/progress_filled_left.png"   alt="" style={{ height: 56, width: "auto", flexShrink: 0 }} />
                <div style={{ position: "relative", height: 56, flex: 1, minWidth: 0 }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/assets/splash/progress_filled_center.png" alt="" style={{ height: 56, width: "100%", objectFit: "fill" }} />
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/assets/splash/progress_filled_right.png"  alt="" style={{ height: 56, width: "auto", flexShrink: 0 }} />
              </div>
            </div>
          </div>

          {/* Typewriter text */}
          <p
            style={{
              fontSize: "1rem",
              color: "#c4b5fd",
              fontWeight: "normal",
              minHeight: "1.5rem",
              letterSpacing: "0.06em",
              margin: 0,
              textShadow: "0 0 10px rgba(168,85,247,0.8)",
            }}
          >
            {queue.length > 0 && renderSegments(LOADING_TEXTS[queue[textIndex]], displayed)}
            <span style={{ opacity: displayed % 2 === 0 ? 1 : 0 }}>_</span>
          </p>
        </div>

        {/* Play button — shown after loading */}
        {isReady && (
          <div style={{ marginTop: "0.5rem" }}>
            <Button
              text="PLAY"
              onClick={() => router.push("/home")}
              animationDelay="0s"
            />
          </div>
        )}
      </main>
    </div>
  );
}
