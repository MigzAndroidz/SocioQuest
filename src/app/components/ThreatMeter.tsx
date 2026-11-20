import React from "react";
import { C, rpgBorder } from "../game/palette";
import { Text, Mono } from "./Pixel";
import { ShieldAlert } from "lucide-react";

export function ThreatMeter({
  value = 0, // 0 to 100
  width = 180,
}: {
  value: number;
  width?: number;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const isHigh = clamped >= 60;
  const isCritical = clamped >= 85;

  return (
    <div
      style={{
        width,
        display: "flex",
        flexDirection: "column",
        gap: 4,
        padding: "4px 8px",
        backgroundColor: C.mahogany92,
        ...rpgBorder(isCritical, 3),
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
          <ShieldAlert size={14} color={isHigh ? C.redWax : C.gold} />
          <Text size={10} weight={700} color={isHigh ? C.redWax : C.gold}>
            THREAT LEVEL
          </Text>
        </div>
        <Mono size={12} color={isHigh ? C.redWax : C.ivoryText}>
          {clamped}% {clamped === 0 ? "LOW" : isCritical ? "CRITICAL" : isHigh ? "SUSPECT" : "ELEVATED"}
        </Mono>
      </div>

      {/* Stepped Threat Gauge Track */}
      <div
        style={{
          width: "100%",
          height: 8,
          backgroundColor: C.nearBlack,
          borderRadius: 2,
          overflow: "hidden",
          border: `1px solid ${C.woodDark}`,
          position: "relative",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${clamped}%`,
            backgroundColor: isHigh ? C.redWax : C.goldSunrise,
            boxShadow: `inset 0 1px 0 0 ${isHigh ? "#FF6B6B" : C.goldLight}`,
            transition: "width 0.4s ease-out, background-color 0.3s ease",
          }}
        />
      </div>
    </div>
  );
}
