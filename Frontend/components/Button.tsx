"use client";

import Image from "next/image";

interface ButtonProps {
  text: string;
  icon?: string;
  onClick: () => void;
  /** Danger/error variant — red glow */
  danger?: boolean;
  /** Animation delay for the fade-in entrance */
  animationDelay?: string;
}

export default function Button({
  text,
  icon,
  onClick,
  danger = false,
  animationDelay = "0.3s",
}: ButtonProps) {
  const accentColor = danger ? "#e05252" : "#a855f7";
  const glowColor   = danger ? "rgba(224,82,82,0.45)" : "rgba(168,85,247,0.45)";
  const gradTop     = danger ? "#4a1010" : "#2d0a6e";
  const gradBot     = danger ? "#1e0808" : "#130434";

  return (
    <button
      onClick={onClick}
      style={{
        /* layout */
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "0.5rem",
        padding: "0 1.75rem",
        height: "3rem",
        minWidth: "10rem",
        /* chrome */
        background: `linear-gradient(180deg, ${gradTop} 0%, ${gradBot} 100%)`,
        border: `2px solid ${accentColor}`,
        borderRadius: "0.5rem",
        boxShadow: `0 0 12px ${glowColor}, inset 0 1px 0 rgba(255,255,255,0.08)`,
        cursor: "pointer",
        userSelect: "none",
        /* entrance */
        opacity: 0,
        animation: "fade-in 0.5s ease forwards",
        animationDelay,
        /* transitions */
        transition: "box-shadow 0.15s, transform 0.1s, border-color 0.15s",
      }}
      onMouseEnter={(e) => {
        const el = e.currentTarget;
        el.style.boxShadow = `0 0 22px ${glowColor}, inset 0 1px 0 rgba(255,255,255,0.12)`;
        el.style.borderColor = danger ? "#f07070" : "#c084fc";
      }}
      onMouseLeave={(e) => {
        const el = e.currentTarget;
        el.style.boxShadow = `0 0 12px ${glowColor}, inset 0 1px 0 rgba(255,255,255,0.08)`;
        el.style.borderColor = accentColor;
      }}
      onMouseDown={(e) => { e.currentTarget.style.transform = "scale(0.95)"; }}
      onMouseUp={(e)   => { e.currentTarget.style.transform = ""; }}
    >
      {icon && (
        <Image
          src={icon}
          alt=""
          width={24}
          height={24}
          style={{ objectFit: "contain", flexShrink: 0 }}
        />
      )}
      <span
        style={{
          fontFamily: "inherit",
          fontSize: "1rem",
          fontWeight: "normal",
          color: "#ffffff",
          letterSpacing: "0.06em",
          textShadow: `0 0 8px ${glowColor}`,
          whiteSpace: "nowrap",
        }}
      >
        {text}
      </span>
    </button>
  );
}
