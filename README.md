# SocioQuest — Philippine Revolution Educational Timeline Card Game

**SocioQuest** is a minimalist, mobile-first digital timeline puzzle card game built for learning the **Philippine Revolution (1869–1901)** across four historical chapters. Designed around tactile card placement, deterministic daily puzzles, adaptive AI opponents, and real-time classroom multiplayer races.

---

## Core Features

- **Daily Quest:** Seeded 9-card daily puzzle balanced across all 4 chapters (`YYYY-MM-DD`), with `localStorage` daily streaks and emoji-grid sharing.
- **Chapter Study (Chapters 1–4):** Focused 52-event historical deck divided into 4 chapters with cumulative difficulty tiers (`Core`, `Standard`, `Deep`) and post-round missed-card review:
  - **Chapter 1:** *Cavite Mutiny & Gomburza (1869–1872)*
  - **Chapter 2:** *Propaganda & La Liga (1882–1892)*
  - **Chapter 3:** *Katipunan & Pugad Lawin (1892–1896)*
  - **Chapter 4:** *Biak-na-Bato & Independence (1896–1901)*
- **Vs AI ("Paunahan" Race):** 2-player 4-card hand race against **Easy** (*Katipunero Bot*), **Medium** (*Ilustrado Scholar*), or **Hard** (*Archivist Supremo*) AI scoped by Chapter or **Quick Blitz (12 Cards)**.
- **2–4 Player Multiplayer:** Host-authoritative room lobby with 5-character room codes, 30s turn clock, 20s reconnect grace, cross-tab `LocalTransport` fallback, and Supabase Realtime Broadcast + Presence (`SupabaseTransport`).
- **Optional Auth & Profile Sync:** 100% playable as a guest without any login wall. Optional Google OAuth or Email/Password sign-in merges local streaks and chapter mastery into Supabase (`profiles`), unlocks verified badges on Class Leagues, and syncs across devices.
- **Offline PWA Support:** Installs cleanly via `src/app/manifest.ts` and caches the app shell via `public/sw.js` for offline Daily Quest, Chapter Study, and Vs AI play.
- **Instructor Gradebook (`/gradebook`):** Direct, unlinked passcode-protected dashboard (`NEXT_PUBLIC_RESEARCHER_PASSCODE`) exporting `gradebook.csv` with a 70% completion / 30% placement-accuracy formula.

---

## Architecture Summary

```text
src/
├── engine/                 # Pure TypeScript rules, RNG, deck builder & mode reducers (zero DOM/React imports)
│   ├── modes/              # solo.ts, versusAI.ts, multiplayer.ts
│   ├── ai.ts               # Calibrated Easy / Medium / Hard AI move selection
│   ├── deck.ts             # Daily, Chapter & capped Race deck builders
│   └── rules.ts            # Chronological validation, auto-insertion & host adjudication
├── data/                   # Native strongly-typed historical dataset (cards.json + cards.schema.ts)
├── state/                  # Zustand stores (gameStore, versusAiStore, multiplayerStore, leaderboardStore, authStore)
├── transport/              # Transport abstraction (LocalTransport cross-tab + SupabaseTransport)
├── lib/                    # Supabase Auth helpers & profile synchronization (supabaseAuth.ts)
├── gradebook/              # Cohort ranking & RFC 4180 CSV generator (export.ts)
├── ui/                     # Parchment/Archival React components, Timeline track, Auth & Leaderboard modals
└── app/                    # Next.js App Router pages (/, /play, /vs-ai, /multiplayer, /gradebook, manifest.ts)
```

---

## Local Development (Windows PowerShell 5.1)

> **Note:** In Windows PowerShell 5.1, chain multiple commands with `;` rather than `&&`.

```powershell
# 1. Install dependencies
npm install

# 2. Validate native historical cards dataset (schema & anti-spoiler checks)
npm run validate:cards

# 3. Run TypeScript typecheck, ESLint (oxlint), and Vitest test suites
npm run typecheck; npm run lint; npm test

# 4. Start the local development server
npm run dev
```

---

## Environment Setup, Supabase & Vercel Deployment

SocioQuest works **100% offline out-of-the-box** without `.env.local` using `LocalTransport`, `localStorage`, and offline student profile fallback. To enable cloud leaderboards, Google/Email authentication, and online multiplayer rooms:

1. **Configure Environment Variables (`.env.local` or Vercel Project Settings):**
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
   NEXT_PUBLIC_RESEARCHER_PASSCODE=your-instructor-passcode
   ```

2. **Run Supabase Migrations (SQL Editor):**
   - Execute [`supabase/migrations/001_socioquest_schema.sql`](supabase/migrations/001_socioquest_schema.sql) for `leaderboard_entries`.
   - Execute [`supabase/migrations/002_user_profiles.sql`](supabase/migrations/002_user_profiles.sql) for `profiles`, RLS policies, auth trigger, and verified leaderboard columns.
   - Enable Google OAuth (optional) and Email auth under **Authentication → Providers** in your Supabase Dashboard, adding your Vercel/localhost URL to Redirect URLs.

3. **Build & Deploy to Vercel:**
   ```powershell
   npm run build; npm run start
   ```
   Connect your repository to Vercel, add the environment variables above, and deploy with the default Next.js preset.
