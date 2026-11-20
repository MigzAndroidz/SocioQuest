import React, { useState } from "react";
import { C, FONT, rpgBorder, rpgButton, speckle } from "../game/palette";

/* ------------------------------------------------------------------ Typography */

export function Header({
  children,
  size = 20,
  color = C.gold,
  style,
  className,
}: {
  children: React.ReactNode;
  size?: number;
  color?: string;
  style?: React.CSSProperties;
  className?: string;
}) {
  return (
    <h2
      className={className}
      style={{
        fontFamily: FONT.header,
        fontSize: size,
        fontWeight: 700,
        color,
        letterSpacing: "0.04em",
        margin: 0,
        textShadow: `1px 1px 0px ${C.nearBlack}`,
        ...style,
      }}
    >
      {children}
    </h2>
  );
}

export function Text({
  children,
  size = 13,
  color = C.ivoryText,
  weight = 400,
  style,
  className,
}: {
  children: React.ReactNode;
  size?: number;
  color?: string;
  weight?: number;
  style?: React.CSSProperties;
  className?: string;
}) {
  return (
    <span
      className={className}
      style={{
        fontFamily: FONT.ui,
        fontSize: size,
        fontWeight: weight,
        color,
        lineHeight: 1.4,
        ...style,
      }}
    >
      {children}
    </span>
  );
}

export function Mono({
  children,
  size = 14,
  color = C.goldLight,
  style,
  className,
}: {
  children: React.ReactNode;
  size?: number;
  color?: string;
  style?: React.CSSProperties;
  className?: string;
}) {
  return (
    <span
      className={className}
      style={{
        fontFamily: FONT.mono,
        fontSize: size,
        color,
        letterSpacing: "0.06em",
        ...style,
      }}
    >
      {children}
    </span>
  );
}

/* ------------------------------------------------------------------ Panels */

export function Panel({
  children,
  tone = "mahogany",
  active = false,
  radius = 3,
  style,
  className,
  onClick,
}: {
  children?: React.ReactNode;
  tone?: "mahogany" | "parchment" | "wood" | "navy";
  active?: boolean;
  radius?: number;
  style?: React.CSSProperties;
  className?: string;
  onClick?: () => void;
}) {
  const baseTones: Record<string, React.CSSProperties> = {
    mahogany: {
      backgroundColor: C.mahogany92,
      ...rpgBorder(active, radius),
    },
    parchment: {
      ...speckle(C.parchment, C.parchmentLight, 4),
      border: `2px solid ${C.nearBlack}`,
      borderRadius: radius,
      boxShadow: `inset 0 1px 0 0 #FFFFFF, 0 2px 0 0 ${C.nearBlack}`,
    },
    wood: {
      backgroundColor: C.woodDark,
      ...rpgBorder(active, radius),
    },
    navy: {
      backgroundColor: C.capizNavy,
      ...rpgBorder(active, radius),
    },
  };

  return (
    <div
      className={className}
      onClick={onClick}
      style={{
        padding: 8,
        ...baseTones[tone],
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ Buttons */

export function PixelButton({
  children,
  variant = "gold",
  icon,
  onClick,
  disabled = false,
  style,
  className,
}: {
  children: React.ReactNode;
  variant?: "gold" | "mahogany" | "wood" | "parchment";
  icon?: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  style?: React.CSSProperties;
  className?: string;
}) {
  const [down, setDown] = useState(false);

  return (
    <button
      type="button"
      disabled={disabled}
      onMouseDown={() => setDown(true)}
      onMouseUp={() => setDown(false)}
      onMouseLeave={() => setDown(false)}
      onTouchStart={() => setDown(true)}
      onTouchEnd={() => setDown(false)}
      onClick={onClick}
      className={className}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 6,
        padding: "6px 14px",
        borderRadius: 3,
        cursor: disabled ? "not-allowed" : "pointer",
        fontFamily: FONT.ui,
        fontSize: 13,
        fontWeight: 600,
        letterSpacing: "0.04em",
        opacity: disabled ? 0.5 : 1,
        ...rpgButton(variant, down),
        ...style,
      }}
    >
      {icon && <span style={{ display: "inline-flex", alignItems: "center" }}>{icon}</span>}
      {children}
    </button>
  );
}

export function IconButton({
  icon,
  label,
  onClick,
  active = false,
  style,
}: {
  icon: React.ReactNode;
  label?: string;
  onClick?: () => void;
  active?: boolean;
  style?: React.CSSProperties;
}) {
  const [down, setDown] = useState(false);

  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onPointerDown={() => setDown(true)}
      onPointerUp={() => setDown(false)}
      onPointerLeave={() => setDown(false)}
      onPointerCancel={() => setDown(false)}
      onClick={onClick}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: 36,
        height: 36,
        borderRadius: 3,
        cursor: "pointer",
        backgroundColor: active ? C.gold : down ? C.woodDark : C.mahogany,
        color: active ? C.mahogany : C.ivoryText,
        border: `2px solid ${C.nearBlack}`,
        boxShadow: active
          ? `inset 0 1px 0 0 ${C.goldLight}, 0 2px 0 0 ${C.goldShadow}`
          : down
          ? `inset 0 0 0 1px ${C.woodDark}`
          : `inset 0 0 0 1px ${C.woodBrown}, 0 2px 0 0 ${C.nearBlack}`,
        transform: down ? "translateY(1px)" : "none",
        touchAction: "manipulation",
        ...style,
      }}
    >
      {icon}
    </button>
  );
}
