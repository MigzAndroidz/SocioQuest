// SocioQuest Persistence Layer
import { INITIAL_GAME_STATE, type GameState } from "./progress";

const SAVE_KEY = "sq:save:v2";

export function loadSave(): GameState {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) {
      // Check legacy v1 key
      const legacyRaw = localStorage.getItem("sq:save:v1");
      if (legacyRaw) {
        const legacyParsed = JSON.parse(legacyRaw);
        const unlocked: (1 | 2 | 3 | 4)[] = legacyParsed.ch1Completed ? [1, 2] : [1];
        return {
          ...INITIAL_GAME_STATE,
          threatLevel: legacyParsed.threatLevel ?? 0,
          anomaliesRestored: legacyParsed.anomaliesRestored ?? 0,
          unlockedCodex: Array.isArray(legacyParsed.unlockedCodex)
            ? Array.from(new Set([...INITIAL_GAME_STATE.unlockedCodex, ...legacyParsed.unlockedCodex]))
            : INITIAL_GAME_STATE.unlockedCodex,
          currentChapter: 1,
          unlockedChapters: unlocked,
          chapterCompletion: {
            1: !!legacyParsed.ch1Completed,
            2: false,
            3: false,
            4: false,
          },
          activeScreen: "title",
        };
      }
      return INITIAL_GAME_STATE;
    }
    const parsed = JSON.parse(raw);
    return {
      ...INITIAL_GAME_STATE,
      ...parsed,
      activeScreen: "title", // Always restart at title or map cleanly
    };
  } catch {
    return INITIAL_GAME_STATE;
  }
}

export function saveGame(state: Partial<GameState>): void {
  try {
    const current = loadSave();
    const updated = { ...current, ...state };
    localStorage.setItem(SAVE_KEY, JSON.stringify(updated));
  } catch {}
}

export function clearSave(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem("sq:save:v1");
  } catch {}
}
