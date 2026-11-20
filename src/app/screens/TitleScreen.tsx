import React from "react";
import { C, rpgBorder } from "../game/palette";
import { Header, Text, Mono, PixelButton } from "../components/Pixel";
import { usePrefs } from "../prefs";
import { Volume2, VolumeX, Sparkles, BookOpen, Settings, Play } from "lucide-react";

export function TitleScreen({
  onNewGame,
  onContinue,
  onOpenCodex,
  onOpenSettings,
}: {
  onNewGame: () => void;
  onContinue: () => void;
  onOpenCodex: () => void;
  onOpenSettings?: () => void;
}) {
  const { prefs, toggleBgm } = usePrefs();

  return (
    <div
      style={{
        width: 1280,
        height: 720,
        position: "relative",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: `radial-gradient(circle at 50% 45%, ${C.capizNavy} 0%, ${C.capizNavyDark} 60%, ${C.mahogany} 100%)`,
        overflow: "hidden",
      }}
    >
      {/* Outer Archival Border */}
      <div
        style={{
          position: "absolute",
          inset: 16,
          border: `2px solid ${C.woodBrown}`,
          boxShadow: `inset 0 0 0 1px ${C.nearBlack}, 0 0 0 2px ${C.nearBlack}`,
          pointerEvents: "none",
        }}
      />

      {/* Warm Gilded Candlelight Glow behind Header */}
      <div
        className="sq-candle-flicker"
        style={{
          position: "absolute",
          top: "16%",
          width: 500,
          height: 240,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(232, 168, 56, 0.28) 0%, rgba(18, 35, 62, 0) 70%)",
          pointerEvents: "none",
        }}
      />

      {/* Main Branding Block */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 8,
          zIndex: 10,
          marginBottom: 32,
        }}
      >
        {/* National 8-Ray Crest Motif */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            padding: "4px 14px",
            backgroundColor: C.mahogany92,
            ...rpgBorder(true, 3),
            marginBottom: 4,
          }}
        >
          <Sparkles size={14} color={C.gold} />
          <Mono size={12} color={C.goldLight}>
            CHRONO-HISTORICAL ARCHIVE • 1872–1898 CAMPAIGN
          </Mono>
          <Sparkles size={14} color={C.gold} />
        </div>

        <Header size={48} color={C.gold} style={{ letterSpacing: "0.08em" }}>
          SOCIOQUEST
        </Header>

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 48, height: 1, backgroundColor: C.goldShadow }} />
          <Text size={13} weight={600} color={C.ivoryText} style={{ letterSpacing: "0.06em" }}>
            CHRONICLES OF THE PHILIPPINE REVOLUTION (1872–1898)
          </Text>
          <div style={{ width: 48, height: 1, backgroundColor: C.goldShadow }} />
        </div>
      </div>

      {/* Menu Action Stack */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 12,
          width: 340,
          zIndex: 10,
        }}
      >
        <PixelButton
          variant="gold"
          onClick={onNewGame}
          icon={<Play size={16} />}
          style={{ padding: "12px 20px", fontSize: 14 }}
        >
          NEW GAME
        </PixelButton>

        <PixelButton
          variant="mahogany"
          onClick={onContinue}
          style={{ padding: "10px 18px", fontSize: 13 }}
        >
          CONTINUE • Fort San Felipe (1872)
        </PixelButton>

        <PixelButton
          variant="mahogany"
          onClick={onOpenCodex}
          icon={<BookOpen size={15} />}
          style={{ padding: "10px 18px", fontSize: 13 }}
        >
          HISTORICAL CODEX
        </PixelButton>

        {onOpenSettings && (
          <PixelButton
            variant="mahogany"
            onClick={onOpenSettings}
            icon={<Settings size={15} />}
            style={{ padding: "10px 18px", fontSize: 13 }}
          >
            SETTINGS &amp; OPTIONS
          </PixelButton>
        )}
      </div>

      {/* Footer Metadata */}
      <div
        style={{
          position: "absolute",
          bottom: 24,
          left: 36,
          right: 36,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          zIndex: 10,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Text size={11} color={C.sepiaMuted}>
            Archival Historical Research Dept. • Manila, 1872
          </Text>
        </div>

        {/* Audio Toggle */}
        <button
          type="button"
          onClick={toggleBgm}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            padding: "4px 10px",
            backgroundColor: C.mahogany92,
            ...rpgBorder(false, 3),
            cursor: "pointer",
            color: C.goldLight,
          }}
        >
          {prefs.bgm ? <Volume2 size={14} color={C.gold} /> : <VolumeX size={14} color={C.sepiaMuted} />}
          <Mono size={12} color={prefs.bgm ? C.gold : C.sepiaMuted}>
            BGM: {prefs.bgm ? "ON" : "OFF"}
          </Mono>
        </button>
      </div>
    </div>
  );
}
