import React, { useState, useEffect } from "react";
import { DeviceFrame } from "./components/DeviceFrame";
import { PrefsProvider } from "./prefs";
import { Hud } from "./components/Hud";
import { StreetScene } from "./components/StreetScene";
import { TitleScreen } from "./screens/TitleScreen";
import { TimelineMap } from "./screens/TimelineMap";
import { DialogueOverlay } from "./screens/DialogueOverlay";
import { HistoricalCodex } from "./screens/HistoricalCodex";
import { CompletionSummary } from "./screens/CompletionSummary";
import { DocumentaryAnomaly } from "./chapters/ch1-1872/DocumentaryAnomaly";
import { TemporalAnomaly } from "./chapters/ch1-1872/TemporalAnomaly";
import { loadSave, saveGame } from "./game/persistence";
import type { GameState } from "./game/progress";

export default function App() {
  const [save] = useState<GameState>(() => loadSave());

  const [screen, setScreen] = useState<GameState["activeScreen"]>("title");
  const [prevScreen, setPrevScreen] = useState<GameState["activeScreen"]>("title");
  const [threatLevel, setThreatLevel] = useState<number>(save.threatLevel);
  const [anomaliesRestored, setAnomaliesRestored] = useState<number>(save.anomaliesRestored);
  const [unlockedCodex, setUnlockedCodex] = useState<string[]>(save.unlockedCodex);
  const [isDialogueOpen, setIsDialogueOpen] = useState(false);

  // Sync to persistence
  useEffect(() => {
    saveGame({
      threatLevel,
      anomaliesRestored,
      unlockedCodex,
      ch1Completed: anomaliesRestored >= 2,
    });
  }, [threatLevel, anomaliesRestored, unlockedCodex]);

  // Silent keyboard shortcuts: 'c' for Codex, 'Escape' to pause/return
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "c" || e.key === "C") {
        if (screen !== "codex" && screen !== "title") {
          setPrevScreen(screen);
          setScreen("codex");
        } else if (screen === "codex") {
          setScreen(prevScreen);
        }
      }
      if (e.key === "Escape") {
        if (screen === "codex") {
          setScreen(prevScreen);
        } else if (isDialogueOpen) {
          setIsDialogueOpen(false);
        } else if (screen === "puzzle_doc" || screen === "puzzle_temporal") {
          setScreen("exploration");
        } else if (screen === "exploration") {
          setScreen("timeline_map");
        }
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [screen, prevScreen, isDialogueOpen]);

  const addThreat = (amount: number) => {
    setThreatLevel((t) => Math.min(100, t + amount));
  };

  const unlockCodex = (id: string) => {
    setUnlockedCodex((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const handleDocumentarySuccess = () => {
    setAnomaliesRestored((n) => Math.max(n, 1));
    unlockCodex("cdx_anomaly_burgos");
    setScreen("puzzle_temporal");
  };

  const handleTemporalSuccess = () => {
    setAnomaliesRestored(2);
    unlockCodex("cdx_rizal_impact");
    setScreen("completion_summary");
  };

  return (
    <PrefsProvider>
      <DeviceFrame>
        <div style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden" }}>
          {/* SCREEN: 01 - Title & Main Menu */}
          {screen === "title" && (
            <TitleScreen
              onNewGame={() => {
                setThreatLevel(0);
                setAnomaliesRestored(0);
                setScreen("timeline_map");
              }}
              onContinue={() => setScreen("exploration")}
              onOpenCodex={() => {
                setPrevScreen("title");
                setScreen("codex");
              }}
            />
          )}

          {/* SCREEN: 02 - Interactive Timeline Map */}
          {screen === "timeline_map" && (
            <TimelineMap
              anomaliesRestored={anomaliesRestored}
              onBackToMenu={() => setScreen("title")}
              onEnterChapter1={() => setScreen("exploration")}
              onOpenCodex={() => {
                setPrevScreen("timeline_map");
                setScreen("codex");
              }}
            />
          )}

          {/* SCREEN: 03 - 2D Side-Scrolling Gameplay & HUD */}
          {screen === "exploration" && (
            <div style={{ position: "relative", width: 1280, height: 720 }}>
              <Hud
                threatLevel={threatLevel}
                objective={
                  anomaliesRestored === 0
                    ? "Investigate the Falsified 1872 Cavite Report"
                    : "Restore the Chronological Sequence of 1872"
                }
                subtask={
                  anomaliesRestored === 0
                    ? "Speak with Sacristan Mateo & inspect anomalous decree"
                    : "Chronological anomaly open at pedestal"
                }
                completedSubtasks={anomaliesRestored}
                onOpenCodex={() => {
                  setPrevScreen("exploration");
                  setScreen("codex");
                }}
                onOpenMap={() => setScreen("timeline_map")}
                onPause={() => setScreen("timeline_map")}
              />

              <StreetScene
                onTalkToWitness={() => setIsDialogueOpen(true)}
                onInspectAnomaly={() => {
                  if (anomaliesRestored === 0) setScreen("puzzle_doc");
                  else setScreen("puzzle_temporal");
                }}
              />

              {/* SCREEN: 04 - NPC Dialogue Overlay */}
              {isDialogueOpen && (
                <DialogueOverlay
                  threatLevel={threatLevel}
                  onAddThreat={addThreat}
                  onUnlockCodex={unlockCodex}
                  onProceedToPuzzle={() => {
                    setIsDialogueOpen(false);
                    setScreen("puzzle_doc");
                  }}
                  onClose={() => setIsDialogueOpen(false)}
                />
              )}
            </div>
          )}

          {/* SCREEN: 05 - Puzzle A: Documentary Anomaly */}
          {screen === "puzzle_doc" && (
            <DocumentaryAnomaly
              threatLevel={threatLevel}
              onAddThreat={addThreat}
              onSuccess={handleDocumentarySuccess}
              onCancel={() => setScreen("exploration")}
            />
          )}

          {/* SCREEN: 06 - Puzzle B: Temporal Anomaly */}
          {screen === "puzzle_temporal" && (
            <TemporalAnomaly
              threatLevel={threatLevel}
              onAddThreat={addThreat}
              onSuccess={handleTemporalSuccess}
              onCancel={() => setScreen("exploration")}
            />
          )}

          {/* SCREEN: 07A - Historical Codex */}
          {screen === "codex" && (
            <HistoricalCodex
              unlockedIds={unlockedCodex}
              onClose={() => setScreen(prevScreen)}
            />
          )}

          {/* SCREEN: 07B - Chapter 1 Completion Summary */}
          {screen === "completion_summary" && (
            <CompletionSummary
              threatLevel={threatLevel}
              anomaliesRestored={anomaliesRestored}
              onProceed={() => setScreen("timeline_map")}
            />
          )}
        </div>
      </DeviceFrame>
    </PrefsProvider>
  );
}
