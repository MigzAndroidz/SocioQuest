# SocioQuest: Master Plan

> **Game:** A Philippine Revolution timeline card game for first-year social studies students.  
> **Reference Mechanics:** Timdle (`timdle.com/daily`) + Chronology (`chronologygame.com`)  
> **Play surfaces:** Mobile-first Android and laptop touchpads. Every player-facing screen is the game itself: no research consent gates, pre/post-tests, survey forms, or URDO labels.

---

## 1. Core Design Principles & Technical Stack

- **Native TypeScript/JSON Content (`src/data/cards.json`):** 52+ Philippine Revolution events (`1869–1901`) across Chapters 1–4 (`ch1`–`ch4`), validated by `src/data/cards.schema.ts` and `npm run validate:cards`.
- **Pure Engine Isolation (`src/engine/`):** 100% pure TypeScript. Zero React, DOM, `window`, `localStorage`, or network imports. Daily Quest, Chapter Study, Vs AI, and Multiplayer all run through `createGame` and `applyMove`.
- **Pure Game UI:** Boards, menus, and results stay inside the match. Leaderboards rank play; they do not collect research instruments.
- **Dual Input & Accessibility:** `@dnd-kit/core` (pointer, touch, keyboard sensors) paired with one-click `< Earlier` / `+` / `Later >` buttons, `ArrowLeft` / `ArrowRight` / `Enter` slot picking, ARIA live announcements, `44 × 44 px` touch targets, `prefers-reduced-motion`, and no horizontal overflow down to `320 px`.
- **Stack:** Next.js App Router + TypeScript, Tailwind CSS + `tokens.css` (light parchment and dark archival navy), Framer Motion, Zustand (`src/state/`), Vitest (`src/tests/`), and Supabase behind a `Transport` abstraction with `LocalTransport` offline fallback.

---

## 2. Simultaneous Shared-Card Duel

Multiplayer is a **Simultaneous Shared-Card Duel**, not a turn-based hand race.

1. **Shared Round State.** Both players see the exact same mystery card and the exact same timeline for 8 chapter-scoped rounds (or 8 Quick Blitz cards drawn across Chapters 1–4). The mystery card shows a prominent `CategoryIcon` and subtle parchment edge wear. The match opens with one chronological anchor; each resolved card is inserted into its true date order, so every client’s timeline stays identical.
2. **Hidden Lock-In.** Each player submits once per round on a `20s` clock, by dragging the shared card onto a slot or tapping `< Earlier`, `+`, or `Later >`. The player HUD shows `Locked In ✓`. `slotIndex` stays hidden from opponents until every connected player locks in or the clock expires.
3. **Scoring.** A correct placement scores `+100 pts`. The fastest correct player also receives a `+50 pt` Speed Bonus (`150` total). A wrong placement or a timeout scores `0 pts`. When two correct times match, the lower cumulative `totalTimeMs` wins the bonus; if that is also tied, the earlier roster seat wins it.
4. **Verdict Banner.** Reveal shows an archival parchment banner, then the card is already sitting in its true chronological slot:
   - `Both Correct! +50 Speed Bonus ⚡` when at least two players are correct
   - `Player 1 Only!` (using that player’s name) when exactly one player is correct
   - `Both Missed` when nobody is correct
5. **Advance.** After the `3s` reveal (or an immediate host “Next Card”), the next shared mystery card begins. After round 8, players are ranked by points, then correct count, then `totalTimeMs`.

Vs AI remains a separate 4-card hand race (`+1` penalty draw on a miss, misplaced cards still auto-insert). Solo Daily Quest and Chapter Study are unchanged.

---

## 3. Phased Execution Roadmap

### Phase 0 — Foundation, Tooling & Data Contract *(Completed)*

- Git baseline, `@dnd-kit/core`, Zustand, `@supabase/supabase-js`, `.env.example`.
- `src/data/cards.json` (`52` cards, `1869–1901`), `cards.schema.ts`, `scripts/validate-cards.ts`.
- Design tokens (`tokens.css`, `base.css`, `board.css`), `i18n/dictionary.ts`, `Transport` + `LocalTransport`, and `docs/GDD.md`.

### Phase 1 — Pure TypeScript Game Engine *(Completed)*

- `src/engine/`: `types.ts`, `rng.ts` (Mulberry32), `deck.ts`, `rules.ts` (`createGame`, `applyMove`, equal ISO dates, true-position insertion), `ai.ts`, `modes/solo.ts`, `modes/versusAI.ts`, `modes/multiplayer.ts`.
- Vitest coverage for purity, determinism, equal ISO dates, hearts, penalty draws, and headless simulations.

### Phase 2 — Timdle Solo UI (`Daily Quest` + `Chapter Study`) *(Completed)*

- Zustand `themeStore.ts` + `gameStore.ts`, `soloPersistence.ts` (local daily streaks and snapshots).
- Shared UI in `src/ui/components/` (`Card`, `Slot`, `Timeline`, `MysteryStage`, `Hearts`, `ScoreBar`, `EraRuler`, `RevealPanel`, `Result`, `HowToPlayModal`).
- Dual drag and one-click placement, difficulty filter `1–3`, missed-card review, parchment / archival navy themes.

### Phase 3 — Vs AI Hand Race *(Completed)*

- `Hand.tsx`, `versusAiStore.ts`, `VsAiBoard.tsx`, and `/vs-ai`.
- Easy, Medium, and Hard opponents, All-Era or Chapter 1–4 races, penalty draws, and `totalTimeMs` ranking.
- 200-game difficulty simulation for win-rate separation.

### Phase 4 — Simultaneous Shared-Card Duel & Leaderboard *(Active)*

- `SupabaseTransport` (Realtime Broadcast + Presence), 5-character room codes, 2–4 player lobbies, host-authoritative picks, `20s` round clock, and `20s` disconnect/rejoin recovery.
- Shared 8-round deck, hidden lock-ins, `+100` / `+50` scoring, parchment Verdict Banner, and true-slot insertion before the next round.
- Leaderboard modal from the HUD and the result screen (`score` desc, `accuracy` desc, `totalTimeMs` asc), with Supabase Postgres and a `localStorage` fallback.

### Phase 5 — Hardening & Deployment

- Mobile and desktop QA from `320 px` upward, accessibility and `prefers-reduced-motion` audit, `npm test ; npm run lint ; npm run build`, and the Vercel deployment guide.
