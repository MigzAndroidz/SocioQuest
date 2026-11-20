// SocioQuest Progress and Scoring Model
import type { ChapterId } from "./story";

export type ScreenId =
  | "title"
  | "timeline_map"
  | "exploration"
  | "dialogue"
  | "puzzle_doc"
  | "puzzle_temporal"
  | "codex"
  | "completion_summary"
  | "campaign_summary";

export type GameState = {
  threatLevel: number; // 0 to 100%
  anomaliesRestored: number; // 0 to 2 for current chapter
  currentChapter: ChapterId;
  unlockedChapters: ChapterId[];
  chapterCompletion: Record<ChapterId, boolean>;
  campaignCompleted: boolean;
  unlockedCodex: string[];
  activeScreen: ScreenId;
  prevScreen: ScreenId;
  ch1Completed?: boolean;
};

export const INITIAL_GAME_STATE: GameState = {
  threatLevel: 0,
  anomaliesRestored: 0,
  currentChapter: 1,
  unlockedChapters: [1],
  chapterCompletion: {
    1: false,
    2: false,
    3: false,
    4: false,
  },
  campaignCompleted: false,
  unlockedCodex: [
    "cdx_mutiny",
    "cdx_anomaly_burgos",
    "cdx_la_solidaridad",
    "cdx_kkk_founding",
    "cdx_act_declaration",
  ],
  activeScreen: "title",
  prevScreen: "title",
  ch1Completed: false,
};
