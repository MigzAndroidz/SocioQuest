import React from "react";
import { C, rpgBorder, speckle } from "../game/palette";
import { Header, Text, Mono, PixelButton, IconButton } from "../components/Pixel";
import { Lock, CheckCircle2, BookOpen, Compass, ArrowLeft } from "lucide-react";

export function TimelineMap({
  anomaliesRestored = 0,
  onBackToMenu,
  onEnterChapter1,
  onOpenCodex,
}: {
  anomaliesRestored: number;
  onBackToMenu: () => void;
  onEnterChapter1: () => void;
  onOpenCodex: () => void;
}) {
  const chapters = [
    {
      id: 1,
      era: "1872",
      title: "The Cavite Mutiny & GOMBURZA",
      unlocked: true,
      active: true,
    },
    {
      id: 2,
      era: "1880s",
      title: "The Propaganda Movement",
      unlocked: false,
      active: false,
    },
    {
      id: 3,
      era: "1892–1896",
      title: "The Katipunan & Revolution",
      unlocked: false,
      active: false,
    },
    {
      id: 4,
      era: "1898",
      title: "Independence at Kawit",
      unlocked: false,
      active: false,
    },
  ];

  return (
    <div
      style={{
        width: 1280,
        height: 720,
        position: "relative",
        display: "flex",
        flexDirection: "column",
        backgroundColor: C.woodDark,
        background: `radial-gradient(circle at 50% 50%, ${C.woodDark} 0%, ${C.mahogany} 70%, ${C.nearBlack} 100%)`,
        overflow: "hidden",
      }}
    >
      {/* Top Nav Bar */}
      <div
        style={{
          height: 56,
          padding: "0 24px",
          backgroundColor: C.mahogany92,
          borderBottom: `2px solid ${C.nearBlack}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          zIndex: 20,
        }}
      >
        <PixelButton variant="mahogany" onClick={onBackToMenu} icon={<ArrowLeft size={16} />}>
          MAIN MENU
        </PixelButton>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Header size={16} color={C.gold}>
            PHILIPPINE REVOLUTION TIMELINE (1872–1898)
          </Header>
          <Mono size={11} color={C.sepiaMuted}>
            TEMPORAL CARTOGRAPHY • ERA RESTORATION MATRIX
          </Mono>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div
            style={{
              padding: "4px 12px",
              backgroundColor: C.woodDark,
              ...rpgBorder(false, 3),
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <Compass size={14} color={C.gold} />
            <Mono size={12} color={C.goldLight}>
              Anomalies Restored: {anomaliesRestored}/2
            </Mono>
          </div>
          <IconButton icon={<BookOpen size={16} />} label="Codex" onClick={onOpenCodex} />
        </div>
      </div>

      {/* Cartographer's Desk & Parchment Map Surface */}
      <div
        style={{
          flex: 1,
          margin: "18px 24px",
          backgroundColor: C.parchment,
          borderRadius: 4,
          border: `2px solid ${C.nearBlack}`,
          boxShadow: `inset 0 0 20px rgba(81, 54, 41, 0.4), 0 4px 16px rgba(0,0,0,0.8)`,
          position: "relative",
          display: "flex",
          flexDirection: "column",
          padding: 24,
          overflow: "hidden",
        }}
      >
        {/* Subtle Map Topography / Compass Watermark */}
        <div
          style={{
            position: "absolute",
            top: 20,
            right: 40,
            opacity: 0.12,
            pointerEvents: "none",
          }}
        >
          <Compass size={180} color={C.woodBrown} />
        </div>

        {/* 4 Chapter Medallions along a Brass Timeline Track */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: 20,
            marginTop: 40,
            zIndex: 10,
          }}
        >
          {chapters.map((ch) => {
            return (
              <div
                key={ch.id}
                onClick={ch.unlocked ? onEnterChapter1 : undefined}
                style={{
                  padding: 18,
                  backgroundColor: ch.active ? C.mahogany : C.woodDark,
                  ...rpgBorder(ch.active, 4),
                  cursor: ch.unlocked ? "pointer" : "not-allowed",
                  opacity: ch.unlocked ? 1 : 0.65,
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                  position: "relative",
                  transition: "transform 0.2s ease",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span
                    style={{
                      padding: "2px 8px",
                      backgroundColor: ch.active ? C.gold : C.woodBrown,
                      borderRadius: 2,
                    }}
                  >
                    <Mono size={12} color={ch.active ? C.mahogany : C.ivoryText}>
                      CHAPTER {ch.id}
                    </Mono>
                  </span>
                  {ch.unlocked ? (
                    <CheckCircle2 size={16} color={C.gold} />
                  ) : (
                    <Lock size={16} color={C.sepiaMuted} />
                  )}
                </div>

                <Header size={20} color={ch.active ? C.gold : C.sepiaMuted}>
                  {ch.era}
                </Header>

                <Text size={13} weight={600} color={ch.active ? C.ivoryText : C.sepiaMuted}>
                  {ch.title}
                </Text>

                <div style={{ marginTop: "auto", paddingTop: 8 }}>
                  <Mono size={11} color={ch.active ? C.goldLight : C.sepiaMuted}>
                    {ch.unlocked ? "ERA UNLOCKED • ACTIVE" : "LOCKED PREVIEW"}
                  </Mono>
                </div>
              </div>
            );
          })}
        </div>

        {/* Floating Chapter 1 Briefing Drawer */}
        <div
          style={{
            marginTop: "auto",
            backgroundColor: C.mahogany92,
            padding: "16px 22px",
            ...rpgBorder(true, 4),
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            zIndex: 10,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 4, maxWidth: 800 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ padding: "2px 6px", backgroundColor: C.gold, borderRadius: 2 }}>
                <Mono size={11} color={C.mahogany}>
                  ACTIVE DOSSIER
                </Mono>
              </span>
              <Text size={14} weight={700} color={C.gold}>
                Chapter 1: The Cavite Mutiny &amp; GOMBURZA (1872)
              </Text>
            </div>
            <Text size={12} color={C.ivoryText} style={{ lineHeight: 1.5 }}>
              Infiltrate colonial Manila archival records. Identify falsified reports engineered to frame Fathers Gomez, Burgos, and Zamora for the Fort San Felipe shipyard revolt.
            </Text>
            <div style={{ display: "flex", gap: 12, marginTop: 4 }}>
              <Mono size={11} color={C.parchmentLight}>
                • Objectives: 2 Historical Anomalies
              </Mono>
              <Mono size={11} color={C.parchmentLight}>
                • Codex Records: 5 Historical Dossiers
              </Mono>
            </div>
          </div>

          <PixelButton variant="gold" onClick={onEnterChapter1} style={{ padding: "12px 28px", fontSize: 14 }}>
            ENTER 1872 ➔
          </PixelButton>
        </div>
      </div>
    </div>
  );
}
