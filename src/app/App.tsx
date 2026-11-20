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
import { PauseModal } from "./screens/PauseModal";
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
  const [isPaused, setIsPaused] = useState(false);
  const [codexTab, setCodexTab] = useState<"verified" | "anomaly">("verified");

  // Read URL query params or hash on load & hashchange for direct testing & capture
  useEffect(() => {
    const handleUrlSync = () => {
      const params = new URLSearchParams(window.location.search);
      const hash = window.location.hash.replace(/^#/, "");
      const screenTarget = params.get("screen") || (hash.startsWith("screen=") ? hash.split("=")[1] : hash);

      if (!screenTarget) return;

      if (screenTarget === "pause") {
        setScreen("exploration");
        setIsPaused(true);
        setIsDialogueOpen(false);
      } else if (screenTarget === "dialogue") {
        setScreen("exploration");
        setIsPaused(false);
        setIsDialogueOpen(true);
      } else if (screenTarget === "codex_anomalies") {
        setCodexTab("anomaly");
        setUnlockedCodex(["cdx_mutiny", "cdx_gomburza", "cdx_rizal_impact", "cdx_anomaly_burgos"]);
        setScreen("codex");
        setIsPaused(false);
        setIsDialogueOpen(false);
      } else if (screenTarget === "codex_facts" || screenTarget === "codex") {
        setCodexTab("verified");
        setUnlockedCodex(["cdx_mutiny", "cdx_gomburza", "cdx_rizal_impact", "cdx_anomaly_burgos"]);
        setScreen("codex");
        setIsPaused(false);
        setIsDialogueOpen(false);
      } else if (screenTarget === "completion" || screenTarget === "completion_summary") {
        setAnomaliesRestored(2);
        setScreen("completion_summary");
        setIsPaused(false);
        setIsDialogueOpen(false);
      } else if (
        screenTarget === "title" ||
        screenTarget === "timeline_map" ||
        screenTarget === "exploration" ||
        screenTarget === "puzzle_doc" ||
        screenTarget === "puzzle_temporal"
      ) {
        setScreen(screenTarget as GameState["activeScreen"]);
        setIsPaused(false);
        setIsDialogueOpen(false);
      }
    };

    handleUrlSync();
    window.addEventListener("hashchange", handleUrlSync);
    window.addEventListener("popstate", handleUrlSync);
    return () => {
      window.removeEventListener("hashchange", handleUrlSync);
      window.removeEventListener("popstate", handleUrlSync);
    };
  }, []);

  // Sync to persistence
  useEffect(() => {
    saveGame({
      threatLevel,
      anomaliesRestored,
      unlockedCodex,
      ch1Completed: anomaliesRestored >= 2,
    });
  }, [threatLevel, anomaliesRestored, unlockedCodex]);

  // Keyboard shortcuts: 'c' for Codex, 'Escape' to pause/return
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "c" || e.key === "C") {
        if (screen !== "codex" && screen !== "title") {
          setPrevScreen(screen);
          setCodexTab("verified");
          setScreen("codex");
        } else if (screen === "codex") {
          setScreen(prevScreen);
        }
      }
      if (e.key === "Escape") {
        if (isPaused) {
          setIsPaused(false);
        } else if (screen === "codex") {
          setScreen(prevScreen);
        } else if (isDialogueOpen) {
          setIsDialogueOpen(false);
        } else if (screen === "puzzle_doc" || screen === "puzzle_temporal") {
          setScreen("exploration");
        } else if (screen === "exploration") {
          setIsPaused(true);
        }
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [screen, prevScreen, isDialogueOpen, isPaused]);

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
                setCodexTab("verified");
                setScreen("codex");
              }}
              onOpenSettings={() => {
                setPrevScreen("title");
                setIsPaused(true);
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
                setCodexTab("verified");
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
                  setCodexTab("verified");
                  setScreen("codex");
                }}
                onOpenMap={() => setScreen("timeline_map")}
                onPause={() => setIsPaused(true)}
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

              {/* SCREEN: 08 - Pause / Settings Modal */}
              {isPaused && (
                <PauseModal
                  threatLevel={threatLevel}
                  onResume={() => setIsPaused(false)}
                  onRestartChapter={() => {
                    setThreatLevel(0);
                    setAnomaliesRestored(0);
                    setIsPaused(false);
                  }}
                  onReturnToMap={() => {
                    setIsPaused(false);
                    setScreen("timeline_map");
                  }}
                  onMainMenu={() => {
                    setIsPaused(false);
                    setScreen("title");
                  }}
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
              initialTab={codexTab}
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
