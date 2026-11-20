import React from "react";
import { C, rpgBorder } from "../game/palette";
import { Header, Text, Mono, PixelButton } from "../components/Pixel";
import { Award, CheckCircle2, ShieldCheck, BookOpen, ArrowRight } from "lucide-react";

export function CompletionSummary({
  threatLevel,
  anomaliesRestored,
  onProceed,
}: {
  threatLevel: number;
  anomaliesRestored: number;
  onProceed: () => void;
}) {
  return (
    <div
      style={{
        width: 1280,
        height: 720,
        backgroundColor: C.nearBlack,
        background: `radial-gradient(circle at 50% 50%, ${C.capizNavy} 0%, ${C.capizNavyDark} 60%, ${C.mahogany} 100%)`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 32,
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Decorative Gold Radial Glow */}
      <div
        className="sq-candle-flicker"
        style={{
          position: "absolute",
          width: 600,
          height: 600,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(232, 168, 56, 0.25) 0%, rgba(18, 35, 62, 0) 70%)",
          pointerEvents: "none",
        }}
      />

      {/* Main Ornate Gold-Trimmed Plaque */}
      <div
        style={{
          width: 820,
          backgroundColor: C.mahogany92,
          padding: "36px 48px",
          ...rpgBorder(true, 4),
          boxShadow: `0 12px 32px rgba(0,0,0,0.9), 0 0 0 3px ${C.nearBlack}`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 20,
          zIndex: 10,
        }}
      >
        {/* Sunburst Crest Icon */}
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: "50%",
            backgroundColor: C.woodDark,
            border: `3px solid ${C.gold}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: `0 0 16px rgba(232, 168, 56, 0.6)`,
          }}
        >
          <Award size={36} color={C.gold} />
        </div>

        {/* Header & Subtitle */}
        <div style={{ textAlign: "center" }}>
          <Mono size={13} color={C.goldLight}>
            TIMELINE INTEGRITY RESTORED
          </Mono>
          <Header size={28} color={C.gold} style={{ marginTop: 4 }}>
            CHAPTER 1: GOMBURZA (1872)
          </Header>
          <Text size={13} color={C.ivoryText} style={{ display: "block", marginTop: 4 }}>
            The colonial disinformation framing secular clergy for the Cavite Mutiny has been purged.
          </Text>
        </div>

        {/* 3 Metric Cards */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: 16,
            width: "100%",
            marginTop: 8,
          }}
        >
          {/* Anomalies Card */}
          <div
            style={{
              padding: 14,
              backgroundColor: C.greenArchivalBg,
              border: `2px solid ${C.greenArchival}`,
              borderRadius: 3,
              display: "flex",
              flexDirection: "column",
              gap: 4,
              alignItems: "center",
            }}
          >
            <CheckCircle2 size={18} color={C.greenArchival} />
            <Mono size={11} color={C.greenArchival}>
              ANOMALIES PURGED
            </Mono>
            <Text size={18} weight={700} color="#FFFFFF">
              {anomaliesRestored} / 2 (100%)
            </Text>
          </div>

          {/* Threat Card */}
          <div
            style={{
              padding: 14,
              backgroundColor: "rgba(232, 168, 56, 0.12)",
              border: `2px solid ${C.gold}`,
              borderRadius: 3,
              display: "flex",
              flexDirection: "column",
              gap: 4,
              alignItems: "center",
            }}
          >
            <ShieldCheck size={18} color={C.gold} />
            <Mono size={11} color={C.goldLight}>
              FINAL THREAT LEVEL
            </Mono>
            <Text size={18} weight={700} color={C.goldLight}>
              {threatLevel}% (DISCREET)
            </Text>
          </div>

          {/* Codex Card */}
          <div
            style={{
              padding: 14,
              backgroundColor: C.woodDark,
              border: `2px solid ${C.woodBrown}`,
              borderRadius: 3,
              display: "flex",
              flexDirection: "column",
              gap: 4,
              alignItems: "center",
            }}
          >
            <BookOpen size={18} color={C.ivoryText} />
            <Mono size={11} color={C.sepiaMuted}>
              CODEX DOSSIERS
            </Mono>
            <Text size={18} weight={700} color={C.ivoryText}>
              5 / 5 UNLOCKED
            </Text>
          </div>
        </div>

        {/* Historical Epilogue Parchment Card */}
        <div
          style={{
            width: "100%",
            backgroundColor: C.parchment,
            padding: "16px 20px",
            borderRadius: 3,
            border: `2px solid ${C.nearBlack}`,
            boxShadow: `inset 0 1px 0 0 #FFFFFF`,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
            <Mono size={11} color={C.woodBrown}>
              HISTORICAL SIGNIFICANCE:
            </Mono>
          </div>
          <Text size={12} color={C.sepiaInk} style={{ lineHeight: 1.6 }}>
            “Without 1872 there would not now be any Plaridel, or Jaena, or Sanciangco, nor would the generous associations of Filipinos in Europe exist. Without 1872 Rizal would now be a Jesuit and instead of writing Noli Me Tangere would have written the opposite.” — Dr. Jose Rizal (Letter to Mariano Ponce, 1889).
          </Text>
        </div>

        {/* Proceed Action Button */}
        <div style={{ marginTop: 12 }}>
          <PixelButton variant="gold" onClick={onProceed} icon={<ArrowRight size={16} />} style={{ padding: "12px 32px", fontSize: 14 }}>
            PROCEED TO CHAPTER 2: PROPAGANDA MOVEMENT ➔
          </PixelButton>
        </div>
      </div>
    </div>
  );
}
