// SocioQuest Progress and Scoring Model

export type GameState = {
  threatLevel: number; // 0 to 100%
  anomaliesRestored: number; // 0 to 2
  unlockedCodex: string[];
  ch1Completed: boolean;
  activeScreen:
    | "title"
    | "timeline_map"
    | "exploration"
    | "dialogue"
    | "puzzle_doc"
    | "puzzle_temporal"
    | "codex"
    | "completion_summary";
  prevScreen: string;
};

export const INITIAL_GAME_STATE: GameState = {
  threatLevel: 0,
  anomaliesRestored: 0,
  unlockedCodex: ["cdx_mutiny", "cdx_anomaly_burgos"],
  ch1Completed: false,
  activeScreen: "title",
  prevScreen: "title",
};
