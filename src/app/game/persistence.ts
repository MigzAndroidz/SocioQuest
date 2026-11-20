// SocioQuest Persistence Layer
import { INITIAL_GAME_STATE, type GameState } from "./progress";

const SAVE_KEY = "sq:save:v1";

export function loadSave(): GameState {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return INITIAL_GAME_STATE;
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
  } catch {}
}
