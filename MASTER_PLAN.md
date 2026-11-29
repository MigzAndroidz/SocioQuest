# SocioQuest: Master Plan (`URDO-RF-2026-001`)

> **Research Title:** *SocioQuest: A Digital Educational Timeline Card Game for Learning the Philippine Revolution and Its Continued Use Among First-Year Social Studies Students* (`URDO-RF-2026-001`)  
> **Reference Mechanics:** Timdle (`timdle.com/daily`) + Chronology (`chronologygame.com`)  
> **Target Audience:** First-year BSED Major in Social Studies students (mobile-first Android & laptop touchpad usability over intermittent connections).

---

## 1. Core Design Principles & Technical Stack
- **Native TypeScript/JSON Content (`src/data/cards.json`):** 52+ Philippine Revolution events (`1869–1901`) across Chapters 1–4 (`ch1`–`ch4`) validated by `src/data/cards.schema.ts` and `npm run validate:cards` (zero CSV/Excel deck upload utilities).
- **Pure Engine Isolation (`src/engine/`):** 100% pure TypeScript with zero React, DOM, `window`, `localStorage`, or network imports. Daily Quest, Chapter Study, Vs AI, and Multiplayer all execute through `createGame` and `applyMove`.
- **Dual Input & Accessibility:** `@dnd-kit/core` (pointer, touch, keyboard sensors) paired with one-click `< Earlier` / `+` / `Later >` buttons, `ArrowLeft`/`ArrowRight`/`Enter` keyboard slot picking, ARIA live announcements, `44 × 44 px` touch targets, `prefers-reduced-motion`, and zero horizontal overflow down to `320 px`.
- **Stack:** Next.js App Router + TypeScript, Tailwind CSS + CSS tokens (`tokens.css` light parchment & dark archival navy), Framer Motion, Zustand (`src/state/`), Vitest (`src/tests/`), and Supabase (`Transport` abstraction with `LocalTransport` offline fallback).

---

## 2. Faculty-Recommended Enhancements (Phases 3–5)
1. **2-Player Timeline Race Emphasis (Phases 3 & 4):**
   - Preserve the **4-card Hand Race** rule where 2 players (or 2–4 in lobby races) race to empty their hand first on the shared timeline (`+1` penalty card drawn on wrong placement; misplaced cards still auto-insert at their true chronological position).
   - Track cumulative placement response time (`totalTimeMs`) per player as a speed metric and tie-breaker.
2. **Leaderboard System (Phases 4 & 5):**
   - Add a `Leaderboard` component/modal accessible from both the top HUD and Result screen.
   - Display rankings per chapter and mode sorted by:
     1. `score` descending
     2. `accuracy` descending
     3. `totalTimeMs` ascending
   - Persist via Supabase Postgres in Phase 4+ with an offline `localStorage` fallback.
3. **Optional Instructor Gradebook Export (Phase 5, RA 10173-Compliant):**
   - Keep the pre-game Consent screen strictly anonymous: researcher/instructor-assigned `participantCode` + optional `sectionCode` (**zero** names or emails stored).
   - On the passcode-protected `/researcher` screen, add an **"Export Gradebook CSV"** button alongside `moves.csv`, `tests.csv`, and `surveys.csv` exporting:
     `participantCode, sectionCode, chapter, score, maxScore, accuracyPct, completionTimeSec, leaderboardRank, computedPercentageGrade`.

---

## 3. Phased Execution Roadmap (`Phase 0` – `Phase 6`)

### Phase 0 — Foundation, Tooling & Data Contract *(Completed)*
- Git baseline, Section 3 dependencies (`@dnd-kit/core`, `zustand`, `@supabase/supabase-js`), `.env.example`.
- `src/data/cards.json` (`52` cards, `1869–1901`), `cards.schema.ts`, `scripts/validate-cards.ts`.
- Draft 10-item Pre/Post-Tests (`src/data/tests.json`), RA 10173 + SUS + CUI definitions (`src/research/instruments.ts`).
- Design tokens (`tokens.css`, `base.css`, `board.css`), `i18n/dictionary.ts`, `Transport` + `LocalTransport`, and `docs/GDD.md`.

### Phase 1 — Pure TypeScript Game Engine *(Completed)*
- `src/engine/`: `types.ts`, `rng.ts` (Mulberry32), `deck.ts`, `rules.ts` (`createGame`, `applyMove`, equal ISO dates, true-position insertion), `ai.ts` (`chooseSlot`), `modes/solo.ts`, `modes/versusAI.ts`, `modes/multiplayer.ts`.
- Unit test suite in `src/tests/` verifying purity, determinism, equal ISO dates, 3-heart survival, penalty draws, AI skill separation, and headless simulations.

### Phase 2 — Timdle Solo UI (`Daily Quest` + `Chapter Study`) *(Completed)*
- Zustand `themeStore.ts` + `gameStore.ts`, `soloPersistence.ts` (`localStorage` daily streaks & snapshots).
- Shared UI primitives in `src/ui/components/` (`Card`, `Slot`, `Timeline`, `MysteryStage`, `Hearts`, `ScoreBar`, `EraRuler`, `RevealPanel`, `Result`, `HowToPlayModal`).
- Dual pointer/touch/keyboard drag + one-click placement, difficulty filter `1–3`, missed-card review tab, light/dark themes.

### Phase 3 — Vs AI Mode (2-Player 4-Card Hand Race) *(Active)*
- Track cumulative placement response time (`totalTimeMs`) in `src/engine/` and rank race players cleanly.
- Build reusable `Hand.tsx` (`src/ui/components/Hand.tsx`), `versusAiStore.ts` (`src/state/versusAiStore.ts`), `VsAiBoard.tsx` (`src/ui/screens/VsAiBoard.tsx`), and `/vs-ai` route without altering Phase 2 Solo/Daily UI.
- Support `Easy`, `Medium`, and `Hard` Filipino-themed AI opponents across All-Era or Chapter 1–4 races, `+1` penalty draws, and end-of-match race telemetry.
- Add a **200-game Vitest difficulty simulation** verifying win-rate separation, mistake profiles, and `totalTimeMs` accounting.

### Phase 4 — Multiplayer Mode (`SupabaseTransport`) & Leaderboard
- Implement `SupabaseTransport` (Realtime Broadcast + Presence) with 5-character room codes, 2–4 player lobby (2-player Timeline Race emphasized), host-authoritative state sync, `30s` turn timer, and `20s` disconnect/rejoin recovery.
- Build the `Leaderboard` component/modal accessible from the top HUD and Result screen (`score` desc, `accuracy` desc, `totalTimeMs` asc) backed by Supabase Postgres + `localStorage` fallback.
- Provide Supabase SQL table & RLS migration scripts.

### Phase 5 — Research Instrumentation, Surveys & Gradebook Export (`/researcher`)
- Plain-language RA 10173 Consent gate accepting anonymous `participantCode` + optional `sectionCode` (zero names/emails).
- Interactive 10-item Pre-Test & Post-Test flows (`tests.json`), per-move `logger.ts` with offline `localStorage` queue, and SUS + Continuance Usage Intention survey screen.
- Passcode-protected `/researcher` export dashboard generating `moves.csv`, `tests.csv`, `surveys.csv`, and **Gradebook CSV** (`participantCode`, `sectionCode`, `chapter`, `score`, `maxScore`, `accuracyPct`, `completionTimeSec`, `leaderboardRank`, `computedPercentageGrade`).

### Phase 6 — Hardening, Verification & Vercel Deployment
- Mobile & desktop E2E QA (`320 px` to desktop), accessibility & `prefers-reduced-motion` audit, production build checks, and Vercel deployment guide.
