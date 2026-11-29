# SocioQuest — Game Design Document (GDD)

> **Capstone Research:** *SocioQuest: A Digital Educational Timeline Card Game for Learning the Philippine Revolution and Its Continued Use Among First-Year Social Studies Students* (`URDO-RF-2026-001`)
> **Structure:** Adapted from Scott Rogers' *Level Up! The Guide to Great Video Game Design*

---

## 1. High Concept & Vision Statement
**SocioQuest** is a mobile-first educational timeline card game modeled after **Timdle** (`timdle.com/daily`) and **Chronology** (`chronologygame.com`). Players inspect undated historical event cards from the **Philippine Revolution (1869–1901)** and place them into an expanding chronological track. Every placement—whether right or wrong—reveals the verified historical date and a concise cause-and-effect explanation, transforming rote date memorization into active chronological reasoning.

## 2. Target Audience & Accessibility Constraints
- **Primary Audience:** First-year Bachelor of Secondary Education (BSED) Major in Social Studies students.
- **Device & Network Profile:** Mid-range Android smartphones (portrait and compact viewports) and student laptops with touchpads over intermittent campus Wi-Fi or mobile data.
- **Design Implications:**
  - Dual input: `@dnd-kit/core` drag-and-drop (pointer, touch, keyboard sensors) paired with zero-misclick directional buttons (`< Earlier`, `+`, `Later >`).
  - Offline-resilient Solo and Vs AI gameplay plus local telemetry queuing when disconnected.
  - Respects `prefers-reduced-motion` and offers light parchment (`:root`) and dark archival navy (`[data-theme="dark"]`) themes.

## 3. Core Gameplay Loop
1. **Observe Anchor:** A round begins with one pinned seed card revealing its date on the horizontal timeline track.
2. **Read Clues:** The player examines the active mystery card's title, category, and 1–2 sentence clue (with zero date digits).
3. **Place Card:** The player clicks or drags the card onto `< Earlier`, an inter-card `+` slot, or `Later >`.
4. **Immediate Reveal & Correction:**
   - **Correct:** The `?` pill flips into an emerald-green date badge; the historical explanation appears; score/streak increments.
   - **Wrong:** The card shakes (`-1 ♥` in Solo or `+1` penalty draw in Race modes), slides automatically into its **true chronological position**, and presents a dismissible **Historical Note** so the student retains the true sequence.
5. **Reflect & Review:** At round completion, players inspect the full chronological review list, copy a Timdle-style emoji grid, and record telemetry for research evaluation.

## 4. Engine Modes & Play Experiences
A single deterministic pure-TypeScript engine (`src/engine/`) powers three engine modes across four user-facing experiences:

| Experience | Engine Mode | Setup | Win / End Condition |
|---|---|---|---|
| **Daily Quest** | `solo` | Local `YYYY-MM-DD` seeded 9 cards (1 anchor + 8 mystery) across Chapters 1–4 | Place all 8 cards or lose 3 hearts; tracks daily streak & emoji grid |
| **Chapter Study** | `solo` | Any selected Chapter 1–4 (12–16 cards: 1 anchor + remaining mystery) | Place all chapter cards or lose 3 hearts; end-of-round review |
| **Vs AI** | `versusAI` | 1 anchor card; Human & Filipino-themed AI bot start with **4-card hands** | Wrong move inserts card at true position & draws +1 penalty card; first empty hand wins; tracks cumulative `totalTimeMs` tie-breaker |
| **Multiplayer** | `multiplayer` | 2–4 players (2-player Timeline Race focus) via 5-char room code over `Transport` | 30s turn timer, 20s reconnect grace period, 4-card hand race, ranked leaderboard (`score`, `accuracy`, `totalTimeMs`) |

## 5. Historical Curriculum & Native Card Schema
All cards are stored natively in `src/data/cards.json` and validated at build/CLI time (`npm run validate:cards`) via `src/data/cards.schema.ts`:
- **Chapter 1 (1869–1891):** *The Cavite Mutiny & Gomburza* (12 cards)
- **Chapter 2 (1882–1892):** *The Propaganda Movement & La Liga Filipina* (12 cards)
- **Chapter 3 (1892–1896):** *The Katipunan & Cry of Pugad Lawin* (12 cards)
- **Chapter 4 (1897–1901):** *Biak-na-Bato, Malolos & Philippine-American War* (16 cards; 1899–1901 additions flagged `verified: false` for faculty review)

## 6. Visual & Aesthetic Direction
- **Light Theme (Default):** Warm archival parchment (`#FAF6EE`), crisp paper cards (`#FFFDF8`), slate ink (`#1E293B`), antique gold (`#C59B27`), Katipunan crimson (`#B91C1C`), and emerald (`#16A34A`).
- **Dark Theme:** Deep archival navy (`#0F172A`), slate cards (`#1E293B`), parchment ink (`#FAF6EE`), and muted gold (`#D4AF37`).
- **Typography:** Cinzel serif for headings/branding paired with Inter sans-serif for high legibility on small mobile viewports.

## 7. Technical Architecture
- **Pure Engine (`src/engine/`):** Zero React, DOM, `window`, `localStorage`, or network dependencies; deterministic seeded PRNG (`Mulberry32`) enables exact Vitest simulation.
- **Transport Abstraction (`src/transport/`):** `Transport` interface cleanly separates `LocalTransport` (offline) from `SupabaseTransport` (Realtime Broadcast + Presence).
- **State (`src/state/`):** Zustand stores coordinating UI views, active game state, theme, and research queue.

## 8. Research Instrumentation & Ethics (RA 10173)
- **Informed Consent:** Plain-language RA 10173 disclosure prior to testing; zero PII collected (anonymous researcher/instructor-assigned `participantCode` and optional `sectionCode` only — never names or emails).
- **Assessments (`src/data/tests.json`):** Parallel 10-item Pre-Test and 10-item Post-Test mapped across Chapters 1–4.
- **Telemetry, Leaderboard & Gradebook (`src/research/`):** Per-move accuracy & latency logger (`totalTimeMs`) with offline `localStorage` queue, Brooke's 10-item SUS, 4-item Continuance Usage Intention (CUI) scale, chapter/mode Leaderboard, and passcode-gated CSV exports (`moves.csv`, `tests.csv`, `surveys.csv`, plus optional `gradebook.csv`) at `/researcher`.
