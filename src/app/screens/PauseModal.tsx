import React from "react";
import { C, rpgBorder } from "../game/palette";
import { Header, Text, Mono, PixelButton } from "../components/Pixel";
import { usePrefs } from "../prefs";
import { Play, Volume2, VolumeX, Globe, Eye, ArrowLeft, RotateCcw, Home, Maximize, Minimize } from "lucide-react";
import { useIsFullscreen, toggleFullscreenAndOrientation } from "../components/DeviceFrame";

export function PauseModal({
  threatLevel,
  onResume,
  onRestartChapter,
  onReturnToMap,
  onMainMenu,
}: {
  threatLevel: number;
  onResume: () => void;
  onRestartChapter: () => void;
  onReturnToMap: () => void;
  onMainMenu: () => void;
}) {
  const { prefs, setPrefs, toggleBgm, toggleLang } = usePrefs();
  const isFs = useIsFullscreen();

  const toggleSfx = () => setPrefs((p) => ({ ...p, sfx: !p.sfx }));
  const toggleMotion = () => setPrefs((p) => ({ ...p, reducedMotion: !p.reducedMotion }));

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        backgroundColor: "rgba(10, 6, 4, 0.82)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 50,
      }}
    >
      {/* Modal Container */}
      <div
        style={{
          width: 580,
          backgroundColor: C.mahogany92,
          padding: "28px 32px",
          ...rpgBorder(true, 4),
          boxShadow: `0 16px 40px rgba(0,0,0,0.9), 0 0 0 3px ${C.nearBlack}`,
          display: "flex",
          flexDirection: "column",
          gap: 20,
        }}
      >
        {/* Title Banner */}
        <div
          style={{
            textAlign: "center",
            paddingBottom: 12,
            borderBottom: `2px solid ${C.woodBorder}`,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10 }}>
            <span style={{ color: C.gold, fontSize: 16 }}>✦</span>
            <Header size={22} color={C.gold}>
              CHRONICLES PAUSED
            </Header>
            <span style={{ color: C.gold, fontSize: 16 }}>✦</span>
          </div>
          <Text size={12} color={C.ivoryMuted}>
            Chapter 1: 1872 Cavite Mutiny & GOMBURZA · Investigation Standstill
          </Text>
        </div>

        {/* Status Snapshot */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "8px 16px",
            backgroundColor: C.woodDark,
            ...rpgBorder(false, 3),
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Mono size={11} color={C.ivoryMuted}>
              CURRENT THREAT:
            </Mono>
            <span
              style={{
                fontFamily: "monospace",
                fontWeight: "bold",
                fontSize: 12,
                color: threatLevel > 50 ? C.redFlag : threatLevel > 25 ? C.gold : C.greenArchival,
              }}
            >
              {threatLevel}% ({threatLevel > 50 ? "CRITICAL" : threatLevel > 25 ? "ELEVATED" : "LOW"})
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Mono size={11} color={C.ivoryMuted}>
              VIEWPORT:
            </Mono>
            <Mono size={11} color={C.gold}>
              1280 × 720 (16:9 HD)
            </Mono>
          </div>
        </div>

        {/* Settings Controls */}
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <Mono size={11} color={C.gold} bold>
            AUDIO & DISPLAY PREFERENCES
          </Mono>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            {/* BGM Toggle */}
            <button
              type="button"
              onClick={toggleBgm}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "10px 14px",
                backgroundColor: C.woodDark,
                color: C.ivoryText,
                ...rpgBorder(prefs.bgm, 3),
                cursor: "pointer",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                {prefs.bgm ? <Volume2 size={16} color={C.gold} /> : <VolumeX size={16} color={C.ivoryMuted} />}
                <Text size={12} bold>Music (BGM)</Text>
              </div>
              <Mono size={11} color={prefs.bgm ? C.gold : C.ivoryMuted} bold>
                {prefs.bgm ? "ON" : "MUTED"}
              </Mono>
            </button>

            {/* SFX Toggle */}
            <button
              type="button"
              onClick={toggleSfx}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "10px 14px",
                backgroundColor: C.woodDark,
                color: C.ivoryText,
                ...rpgBorder(prefs.sfx, 3),
                cursor: "pointer",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Volume2 size={16} color={prefs.sfx ? C.gold : C.ivoryMuted} />
                <Text size={12} bold>Sound Effects</Text>
              </div>
              <Mono size={11} color={prefs.sfx ? C.gold : C.ivoryMuted} bold>
                {prefs.sfx ? "ON" : "MUTED"}
              </Mono>
            </button>

            {/* Language Toggle */}
            <button
              type="button"
              onClick={toggleLang}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "10px 14px",
                backgroundColor: C.woodDark,
                color: C.ivoryText,
                ...rpgBorder(false, 3),
                cursor: "pointer",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Globe size={16} color={C.gold} />
                <Text size={12} bold>Language</Text>
              </div>
              <Mono size={11} color={C.gold} bold>
                {prefs.lang === "fil" ? "FILIPINO" : "ENGLISH"}
              </Mono>
            </button>

            {/* Reduced Motion Toggle */}
            <button
              type="button"
              onClick={toggleMotion}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "10px 14px",
                backgroundColor: C.woodDark,
                color: C.ivoryText,
                ...rpgBorder(prefs.reducedMotion, 3),
                cursor: "pointer",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Eye size={16} color={prefs.reducedMotion ? C.gold : C.ivoryMuted} />
                <Text size={12} bold>Motion FX</Text>
              </div>
              <Mono size={11} color={prefs.reducedMotion ? C.gold : C.ivoryMuted} bold>
                {prefs.reducedMotion ? "REDUCED" : "FULL"}
              </Mono>
            </button>
          </div>
        </div>

        {/* Keyboard Quick Reference */}
        <div
          style={{
            padding: "10px 14px",
            backgroundColor: "rgba(14, 8, 5, 0.6)",
            borderRadius: 3,
            border: `1px solid ${C.woodBorder}`,
            display: "flex",
            justifyContent: "space-around",
          }}
        >
          <div style={{ textAlign: "center" }}>
            <Mono size={10} color={C.gold}>A / D or ← / →</Mono>
            <div style={{ fontSize: 10, color: C.ivoryMuted }}>Walk Explorer</div>
          </div>
          <div style={{ textAlign: "center" }}>
            <Mono size={10} color={C.gold}>E or SPACE</Mono>
            <div style={{ fontSize: 10, color: C.ivoryMuted }}>Interact / Talk</div>
          </div>
          <div style={{ textAlign: "center" }}>
            <Mono size={10} color={C.gold}>C KEY</Mono>
            <div style={{ fontSize: 10, color: C.ivoryMuted }}>Open Codex</div>
          </div>
          <div style={{ textAlign: "center" }}>
            <Mono size={10} color={C.gold}>ESC KEY</Mono>
            <div style={{ fontSize: 10, color: C.ivoryMuted }}>Pause Game</div>
          </div>
        </div>

        {/* Modal Action Buttons */}
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <PixelButton
            variant="gold"
            onClick={onResume}
            icon={<Play size={16} />}
            style={{ width: "100%", justifyContent: "center", height: 42 }}
          >
            RESUME INVESTIGATION
          </PixelButton>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
            <PixelButton
              variant="mahogany"
              onClick={toggleFullscreenAndOrientation}
              icon={isFs ? <Minimize size={15} /> : <Maximize size={15} />}
              style={{ justifyContent: "center" }}
            >
              {isFs ? "WINDOWED" : "FULLSCREEN"}
            </PixelButton>

            <PixelButton
              variant="mahogany"
              onClick={onReturnToMap}
              icon={<ArrowLeft size={15} />}
              style={{ justifyContent: "center" }}
            >
              TIMELINE MAP
            </PixelButton>

            <PixelButton
              variant="mahogany"
              onClick={onMainMenu}
              icon={<Home size={15} />}
              style={{ justifyContent: "center" }}
            >
              MAIN MENU
            </PixelButton>
          </div>
        </div>
      </div>
    </div>
  );
}
