"use client";

import Image from "next/image";
import Link from "next/link";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { useAccount, useBalance } from "wagmi";
import { formatEther } from "viem";
import Button from "./Button";

export function Header() {
  const { address } = useAccount();
  const { data: balanceData } = useBalance({
    address,
    query: { refetchInterval: 4_000 },
  });

  const preciseBalance = balanceData
    ? `${formatEther(balanceData.value)} ${balanceData.symbol}`
    : null;

  return (
    <header className="absolute top-0 left-0 right-0 z-50 flex items-center px-6 py-3">
      {/* Logo — left, links to root */}
      <Link href="/" style={{ display: "inline-flex", flexShrink: 0 }}>
        <Image
          src="/assets/ui/square_up.png"
          alt="Square Up"
          width={220}
          height={64}
          priority
          style={{
            height: "auto",
            objectFit: "contain",
            animation: "bounce-scale-in 0.9s cubic-bezier(0.34,1.56,0.64,1) both",
            userSelect: "none",
          }}
        />
      </Link>

      {/* Connect Wallet */}
      <div style={{ marginLeft: "auto" }}>
      <ConnectButton.Custom>
        {({ account, chain, openAccountModal, openChainModal, openConnectModal, mounted }) => {
          const ready = mounted;
          const connected = ready && account && chain;

          return (
            <div
              {...(!ready && {
                "aria-hidden": true,
                style: { opacity: 0, pointerEvents: "none", userSelect: "none" },
              })}
              style={{ display: "flex", alignItems: "center", gap: "1rem" }}
            >
              {/* Balance badge — center of header when connected */}
              {connected && !chain.unsupported && (
                <span
                  style={{
                    position: "absolute",
                    left: "50%",
                    top: "50%",
                    transform: "translate(-50%, -50%)",
                    fontSize: "0.95rem",
                    color: "#e9d5ff",
                    letterSpacing: "0.05em",
                    background: "rgba(88,28,135,0.45)",
                    border: "1px solid rgba(168,85,247,0.4)",
                    borderRadius: "0.4rem",
                    padding: "0.2rem 0.75rem",
                    backdropFilter: "blur(6px)",
                    whiteSpace: "nowrap",
                    pointerEvents: "none",
                    animation: "fade-in 0.4s ease forwards",
                  }}
                >
                  Balance: {preciseBalance ?? "…"}
                </span>
              )}
              {!connected ? (
                <Button
                  text="Connect Wallet"
                  icon="/assets/ui/wallet_svg.png"
                  onClick={openConnectModal}
                />
              ) : chain.unsupported ? (
                <Button
                  text="Wrong Network"
                  onClick={openChainModal}
                  danger
                />
              ) : (
                <Button
                  text={account.displayName}
                  icon="/assets/ui/wallet_svg.png"
                  onClick={openAccountModal}
                />
              )}
            </div>
          );
        }}
      </ConnectButton.Custom>
      </div>
    </header>
  );
}

