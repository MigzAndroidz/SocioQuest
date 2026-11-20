import React from "react";
import { C, rpgBorder } from "../game/palette";
import { Text, Mono, IconButton } from "./Pixel";
import { ThreatMeter } from "./ThreatMeter";
import { Compass, BookOpen, Pause, Map, CheckCircle2, Maximize, Minimize } from "lucide-react";
import { useIsFullscreen, toggleFullscreenAndOrientation } from "./DeviceFrame";

export function Hud({
  threatLevel = 0,
  objective = "Investigate the Falsified 1872 Cavite Report",
  subtask = "Cross-examine Sacristan Mateo & inspect anomalous decree",
  completedSubtasks = 0,
  onOpenCodex,
  onOpenMap,
  onPause,
}: {
  threatLevel: number;
  objective?: string;
  subtask?: string;
  completedSubtasks?: number;
  onOpenCodex?: () => void;
  onOpenMap?: () => void;
  onPause?: () => void;
}) {
  const isFs = useIsFullscreen();

  return (
    <div
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        padding: "16px 20px",
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "space-between",
        pointerEvents: "none",
        zIndex: 50,
      }}
    >
      {/* Top-Left: Quest Tracker */}
      <div
        style={{
          display: "flex",
          backgroundColor: C.mahogany92,
          padding: "8px 12px",
          maxWidth: 380,
          pointerEvents: "auto",
          ...rpgBorder(false, 3),
        }}
      >
        <div
          style={{
            width: 3,
            backgroundColor: C.gold,
            borderRadius: 2,
            marginRight: 10,
            alignSelf: "stretch",
          }}
        />
        <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
            <Compass size={14} color={C.goldLight} />
            <Text size={10} weight={700} color={C.goldLight}>
              CHAPTER 1 • HISTORICAL INVESTIGATION
            </Text>
          </div>
          <Text size={13} weight={600} color={C.ivoryText}>
            {objective}
          </Text>
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 2 }}>
            <CheckCircle2 size={12} color={completedSubtasks > 0 ? C.greenArchival : C.sepiaMuted} />
            <Text size={11} color={completedSubtasks > 0 ? C.ivoryText : C.sepiaMuted}>
              {subtask}
            </Text>
          </div>
        </div>
      </div>

      {/* Top-Right: Threat Meter & Utility Buttons */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          pointerEvents: "auto",
        }}
      >
        <ThreatMeter value={threatLevel} width={190} />

        <div style={{ display: "flex", gap: 6 }}>
          {onOpenCodex && (
            <IconButton
              icon={<BookOpen size={16} />}
              label="Historical Codex"
              onClick={onOpenCodex}
            />
          )}
          {onOpenMap && (
            <IconButton
              icon={<Map size={16} />}
              label="Timeline Map"
              onClick={onOpenMap}
            />
          )}
          <IconButton
            icon={isFs ? <Minimize size={16} /> : <Maximize size={16} />}
            label={isFs ? "Exit Fullscreen" : "Enter Fullscreen"}
            onClick={toggleFullscreenAndOrientation}
          />
          {onPause && (
            <IconButton
              icon={<Pause size={16} />}
              label="Pause Game"
              onClick={onPause}
            />
          )}
        </div>
      </div>
    </div>
  );
}
