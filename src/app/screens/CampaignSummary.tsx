import React from "react";
import { C, rpgBorder } from "../game/palette";
import { Header, Text, Mono, PixelButton } from "../components/Pixel";
import { Award, CheckCircle2, ShieldCheck, BookOpen, Compass, RotateCcw, Home } from "lucide-react";
import { CHAPTER_CONFIGS, type ChapterId } from "../game/story";

export function CampaignSummary({
  onReturnToMap,
  onMainMenu,
  onOpenCodex,
}: {
  onReturnToMap: () => void;
  onMainMenu: () => void;
  onOpenCodex: () => void;
}) {
  const chapters: ChapterId[] = [1, 2, 3, 4];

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
        padding: 24,
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Decorative Gold Radiant Waves */}
      <div
        className="sq-candle-flicker"
        style={{
          position: "absolute",
          width: 750,
          height: 750,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(232, 168, 56, 0.28) 0%, rgba(18, 35, 62, 0) 70%)",
          pointerEvents: "none",
        }}
      />

      {/* Main Ornate Gilded Campaign Plaque */}
      <div
        style={{
          width: 960,
          backgroundColor: C.mahogany92,
          padding: "28px 40px",
          ...rpgBorder(true, 4),
          boxShadow: `0 16px 40px rgba(0,0,0,0.95), 0 0 0 3px ${C.nearBlack}`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 16,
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
            boxShadow: `0 0 20px rgba(232, 168, 56, 0.7)`,
          }}
        >
          <Award size={36} color={C.gold} />
        </div>

        {/* Header Block */}
        <div style={{ textAlign: "center" }}>
          <Mono size={12} color={C.goldLight}>
            CHRONO-HISTORICAL ARCHIVE • FULL CAMPAIGN RESTORED
          </Mono>
          <Header size={28} color={C.gold} style={{ marginTop: 4 }}>
            TRIUMPH OF THE PHILIPPINE REVOLUTION (1872–1898)
          </Header>
          <Text size={13} color={C.ivoryText} style={{ display: "block", marginTop: 4, maxWidth: 800 }}>
            Every colonial falsehood and chronological corruption across the four pivotal eras of Philippine
            Independence has been cleansed. The timeline of the Filipino nation stands authentic and unyielding.
          </Text>
        </div>

        {/* 4 Chapter Milestone Badges */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: 12,
            width: "100%",
          }}
        >
          {chapters.map((id) => {
            const ch = CHAPTER_CONFIGS[id];
            return (
              <div
                key={id}
                style={{
                  padding: 12,
                  backgroundColor: C.woodDark,
                  border: `2px solid ${C.gold}`,
                  borderRadius: 3,
                  display: "flex",
                  flexDirection: "column",
                  gap: 4,
                  alignItems: "center",
                  textAlign: "center",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <CheckCircle2 size={14} color={C.greenArchival} />
                  <Mono size={10} color={C.goldLight}>
                    CHAPTER {id}
                  </Mono>
                </div>
                <Header size={15} color={C.gold}>
                  {ch.era}
                </Header>
                <Text size={11} weight={600} color={C.ivoryText}>
                  {ch.title}
                </Text>
                <Mono size={9} color={C.greenArchival}>
                  2/2 ANOMALIES PURGED
                </Mono>
              </div>
            );
          })}
        </div>

        {/* 3 Campaign Stat Cards */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: 14,
            width: "100%",
          }}
        >
          <div
            style={{
              padding: 12,
              backgroundColor: C.greenArchivalBg,
              border: `2px solid ${C.greenArchival}`,
              borderRadius: 3,
              display: "flex",
              flexDirection: "column",
              gap: 4,
              alignItems: "center",
            }}
          >
            <CheckCircle2 size={16} color={C.greenArchival} />
            <Mono size={10} color={C.greenArchival}>
              TOTAL ANOMALIES PURGED
            </Mono>
            <Text size={16} weight={700} color="#FFFFFF">
              8 / 8 (100% COMPLETE)
            </Text>
          </div>

          <div
            style={{
              padding: 12,
              backgroundColor: "rgba(232, 168, 56, 0.12)",
              border: `2px solid ${C.gold}`,
              borderRadius: 3,
              display: "flex",
              flexDirection: "column",
              gap: 4,
              alignItems: "center",
            }}
          >
            <ShieldCheck size={16} color={C.gold} />
            <Mono size={10} color={C.goldLight}>
              CHRONO-HISTORICAL RANK
            </Mono>
            <Text size={16} weight={700} color={C.goldLight}>
              MASTER CHRONICLER
            </Text>
          </div>

          <div
            style={{
              padding: 12,
              backgroundColor: C.woodDark,
              border: `2px solid ${C.woodBrown}`,
              borderRadius: 3,
              display: "flex",
              flexDirection: "column",
              gap: 4,
              alignItems: "center",
            }}
          >
            <BookOpen size={16} color={C.ivoryText} />
            <Mono size={10} color={C.sepiaMuted}>
              CODEX DOSSIERS SECURED
            </Mono>
            <Text size={16} weight={700} color={C.ivoryText}>
              20 HISTORICAL RECORDS
            </Text>
          </div>
        </div>

        {/* Commemorative Inscription */}
        <div
          style={{
            width: "100%",
            backgroundColor: C.parchment,
            padding: "12px 18px",
            borderRadius: 3,
            border: `2px solid ${C.nearBlack}`,
            boxShadow: `inset 0 1px 0 0 #FFFFFF`,
            textAlign: "center",
          }}
        >
          <Text size={12} color={C.sepiaInk} style={{ fontStyle: "italic", lineHeight: 1.6 }}>
            “Ang di lumingon sa pinanggalingan ay di makararating sa paroroonan.”
            <br />
            <span style={{ fontWeight: 600, color: C.woodBrown }}>
              From the sacrifice of GOMBURZA in 1872, the writings of the Ilustrados, the courage of the Katipunan, to the proclamation at Kawit in 1898—history lives in truth.
            </span>
          </Text>
        </div>

        {/* Action Buttons */}
        <div style={{ display: "flex", gap: 14, marginTop: 4 }}>
          <PixelButton variant="wood" onClick={onMainMenu} icon={<Home size={15} />}>
            MAIN MENU
          </PixelButton>

          <PixelButton variant="wood" onClick={onOpenCodex} icon={<BookOpen size={15} />}>
            EXPLORE FULL CODEX
          </PixelButton>

          <PixelButton variant="gold" onClick={onReturnToMap} icon={<Compass size={15} />}>
            RETURN TO TIMELINE MAP ➔
          </PixelButton>
        </div>
      </div>
    </div>
  );
}
