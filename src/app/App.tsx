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
import { CampaignSummary } from "./screens/CampaignSummary";
import { PauseModal } from "./screens/PauseModal";
import { DocumentaryAnomaly } from "./chapters/ch1-1872/DocumentaryAnomaly";
import { TemporalAnomaly } from "./chapters/ch1-1872/TemporalAnomaly";
import { loadSave, saveGame } from "./game/persistence";
import { getChapterStory, type ChapterId } from "./game/story";
import type { GameState, ScreenId } from "./game/progress";

export default function App() {
  const [save] = useState<GameState>(() => loadSave());

  const [screen, setScreen] = useState<ScreenId>("title");
  const [prevScreen, setPrevScreen] = useState<ScreenId>("title");
  const [currentChapter, setCurrentChapter] = useState<ChapterId>(save.currentChapter || 1);
  const [unlockedChapters, setUnlockedChapters] = useState<ChapterId[]>(
    save.unlockedChapters && save.unlockedChapters.length > 0 ? save.unlockedChapters : [1]
  );
  const [chapterCompletion, setChapterCompletion] = useState<Record<ChapterId, boolean>>(
    save.chapterCompletion || { 1: false, 2: false, 3: false, 4: false }
  );
  const [campaignCompleted, setCampaignCompleted] = useState<boolean>(save.campaignCompleted || false);

  const [threatLevel, setThreatLevel] = useState<number>(save.threatLevel);
  const [anomaliesRestored, setAnomaliesRestored] = useState<number>(save.anomaliesRestored);
  const [unlockedCodex, setUnlockedCodex] = useState<string[]>(save.unlockedCodex);
  const [isDialogueOpen, setIsDialogueOpen] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [codexTab, setCodexTab] = useState<"verified" | "anomaly">("verified");

  const story = getChapterStory(currentChapter);

  // Read URL query params or hash on load & hashchange for direct testing & capture
  useEffect(() => {
    const handleUrlSync = () => {
      const params = new URLSearchParams(window.location.search);
      const hash = window.location.hash.replace(/^#/, "");
      const screenTarget =
        params.get("screen") || (hash.startsWith("screen=") ? hash.split("=")[1] : hash);
      const chapterTarget = params.get("chapter");

      if (chapterTarget) {
        const ch = parseInt(chapterTarget, 10);
        if (ch >= 1 && ch <= 4) {
          setCurrentChapter(ch as ChapterId);
          setUnlockedChapters((prev) => (prev.includes(ch as ChapterId) ? prev : [...prev, ch as ChapterId]));
        }
      }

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
        setScreen("codex");
        setIsPaused(false);
        setIsDialogueOpen(false);
      } else if (screenTarget === "codex_facts" || screenTarget === "codex") {
        setCodexTab("verified");
        setScreen("codex");
        setIsPaused(false);
        setIsDialogueOpen(false);
      } else if (screenTarget === "completion" || screenTarget === "completion_summary") {
        setAnomaliesRestored(2);
        setScreen("completion_summary");
        setIsPaused(false);
        setIsDialogueOpen(false);
      } else if (screenTarget === "campaign_summary") {
        setScreen("campaign_summary");
        setIsPaused(false);
        setIsDialogueOpen(false);
      } else if (
        screenTarget === "title" ||
        screenTarget === "timeline_map" ||
        screenTarget === "exploration" ||
        screenTarget === "puzzle_doc" ||
        screenTarget === "puzzle_temporal"
      ) {
        setScreen(screenTarget as ScreenId);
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
      currentChapter,
      unlockedChapters,
      chapterCompletion,
      campaignCompleted,
      ch1Completed: chapterCompletion[1],
    });
  }, [
    threatLevel,
    anomaliesRestored,
    unlockedCodex,
    currentChapter,
    unlockedChapters,
    chapterCompletion,
    campaignCompleted,
  ]);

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
    // Unlock chapter's specific anomaly entry
    const anomalyMap: Record<ChapterId, string> = {
      1: "cdx_anomaly_burgos",
      2: "cdx_anomaly_propaganda_weapons",
      3: "cdx_anomaly_kkk_bandits",
      4: "cdx_anomaly_lyrics_1898",
    };
    unlockCodex(anomalyMap[currentChapter]);
    setScreen("puzzle_temporal");
  };

  const handleTemporalSuccess = () => {
    setAnomaliesRestored(2);
    // Unlock chapter's specific verified entry
    const verifiedMap: Record<ChapterId, string> = {
      1: "cdx_rizal_impact",
      2: "cdx_liga_filipina",
      3: "cdx_cry_pugadlawin",
      4: "cdx_ph_flag_symbols",
    };
    unlockCodex(verifiedMap[currentChapter]);

    // Mark current chapter as completed and unlock next chapter
    setChapterCompletion((prev) => ({ ...prev, [currentChapter]: true }));

    if (currentChapter < 4) {
      const nextCh = (currentChapter + 1) as ChapterId;
      setUnlockedChapters((prev) => (prev.includes(nextCh) ? prev : [...prev, nextCh]));
    } else {
      setCampaignCompleted(true);
    }

    setScreen("completion_summary");
  };

  const handleProceedFromSummary = () => {
    if (currentChapter < 4) {
      const nextCh = (currentChapter + 1) as ChapterId;
      setCurrentChapter(nextCh);
      setThreatLevel(0);
      setAnomaliesRestored(0);
      setScreen("exploration");
    } else {
      setScreen("campaign_summary");
    }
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
                setCurrentChapter(1);
                setScreen("timeline_map");
              }}
              onContinue={() => setScreen("timeline_map")}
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
              currentChapter={currentChapter}
              unlockedChapters={unlockedChapters}
              completedChapters={chapterCompletion}
              onBackToMenu={() => setScreen("title")}
              onEnterChapter={(ch) => {
                setCurrentChapter(ch);
                setThreatLevel(0);
                setAnomaliesRestored(0);
                setScreen("exploration");
              }}
              onOpenCodex={() => {
                setPrevScreen("timeline_map");
                setCodexTab("verified");
                setScreen("codex");
              }}
              onViewCampaignSummary={() => setScreen("campaign_summary")}
            />
          )}

          {/* SCREEN: 03 - 2D Side-Scrolling Gameplay & HUD */}
          {screen === "exploration" && (
            <div style={{ position: "relative", width: 1280, height: 720 }}>
              <Hud
                threatLevel={threatLevel}
                objective={anomaliesRestored === 0 ? story.objectiveDoc : story.objectiveTemporal}
                subtask={anomaliesRestored === 0 ? story.subtaskDoc : story.subtaskTemporal}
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
                chapterId={currentChapter}
                onTalkToWitness={() => setIsDialogueOpen(true)}
                onInspectAnomaly={() => {
                  if (anomaliesRestored === 0) setScreen("puzzle_doc");
                  else setScreen("puzzle_temporal");
                }}
              />

              {/* SCREEN: 04 - NPC Dialogue Overlay */}
              {isDialogueOpen && (
                <DialogueOverlay
                  chapterId={currentChapter}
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
              chapterId={currentChapter}
              threatLevel={threatLevel}
              onAddThreat={addThreat}
              onSuccess={handleDocumentarySuccess}
              onCancel={() => setScreen("exploration")}
            />
          )}

          {/* SCREEN: 06 - Puzzle B: Temporal Anomaly */}
          {screen === "puzzle_temporal" && (
            <TemporalAnomaly
              chapterId={currentChapter}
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
              initialChapter={currentChapter}
              onClose={() => setScreen(prevScreen)}
            />
          )}

          {/* SCREEN: 07B - Chapter Completion Summary */}
          {screen === "completion_summary" && (
            <CompletionSummary
              chapterId={currentChapter}
              threatLevel={threatLevel}
              anomaliesRestored={anomaliesRestored}
              onProceed={handleProceedFromSummary}
              onViewCampaignSummary={() => setScreen("campaign_summary")}
            />
          )}

          {/* SCREEN: Grand Campaign Completion Summary */}
          {screen === "campaign_summary" && (
            <CampaignSummary
              onReturnToMap={() => setScreen("timeline_map")}
              onMainMenu={() => setScreen("title")}
              onOpenCodex={() => {
                setPrevScreen("campaign_summary");
                setCodexTab("verified");
                setScreen("codex");
              }}
            />
          )}
        </div>
      </DeviceFrame>
    </PrefsProvider>
  );
}
