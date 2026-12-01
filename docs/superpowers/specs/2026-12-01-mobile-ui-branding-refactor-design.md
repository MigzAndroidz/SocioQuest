# Mobile UI, Branding & Spacing Refactor Design

**Date:** 2026-12-01
**Scope:** Mobile PWA ergonomics, auth gating, header/VS AI layout compression, card sizing, standardized safe-area spacing, and bespoke Philippine historical SVG branding.

## Goals
1. Eliminate broken OAuth errors and touch-drag text-selection popups on mobile PWAs (iOS Safari & Android Chrome).
2. Keep round feedback ("Correct" / "Wrong") compact and ensure the "Continue" button is always anchored above `env(safe-area-inset-bottom)`.
3. Consolidate gameplay headers into at most 2 rows on mobile viewports by placing "Sign In" / profile beside "Home / Menu" in the top bar, and keep the Chapters dropdown inside viewport bounds.
4. Compress the VS AI setup/scoreboard chrome once a match begins so the Timeline Track and Mystery Card stay above the fold.
5. Standardize mobile safe-area container padding, widen placed timeline cards with non-truncating category + status badges, unclip home menu chapter subtitles, and replace the raster hero logo with a bespoke Philippine historical SVG emblem and wordmark.

## Non-Goals
- No changes to pure TypeScript engine rules (`src/engine/`), card datasets (`src/data/cards.json`), or Supabase schema.
- No addition of research/consent gates or non-game chrome.

## Approaches Considered
1. **In-place responsive UI refactor (Recommended):** Update the existing shared UI components (`AuthModal`, `BrandLogo`, `Card`, `Slot`, `Hand`, `RevealPanel`, `MysteryStage`), CSS utilities (`base.css`), and screen layouts (`MainMenu`, `SoloBoard`, `VsAiBoard`, `MultiplayerBoard`). Preserves all `@dnd-kit/core` drag-and-drop and tap-to-place flows with minimal diff surface.
2. **Separate mobile route/component tree (Rejected):** Duplicates drag-and-drop sensors, state subscriptions, and test surface for no functional gain.

## Design Decisions

### 1. Auth & Touch Fixes
- **Google OAuth Gate:** Add `isGoogleOAuthEnabled()` in `src/lib/supabaseAuth.ts` returning `process.env.NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH === 'true'`. In `src/ui/components/AuthModal.tsx`, render the "Continue with Google" button and its `"or with email"` / `"or local student profile"` divider only when `isGoogleOAuthEnabled()` is `true`.
- **Touch Callout & Selection Suppression:** Add `.sq-no-callout` in `src/ui/styles/base.css` (`-webkit-touch-callout: none; -webkit-user-select: none; user-select: none;`) and apply `select-none sq-no-callout` to `PlacedTimelineCard`, `DraggableMysteryCard`, `SharedMysteryCard`, `Slot`, and `Hand` buttons.
- **Compact Feedback & Safe-Area "Continue":** Tighten `CorrectFeedbackToast` and `HistoricalNotePanel` spacing in `src/ui/components/RevealPanel.tsx` and the feedback strip in `VsAiBoard.tsx`. In `HistoricalNotePanel`, anchor the footer containing `"Continue"` / `"View Results"` with sticky bottom positioning above `env(safe-area-inset-bottom)` (`sticky bottom-[max(0.5rem,env(safe-area-inset-bottom))]`) and full-width mobile tap target (`min-h-[44px] w-full sm:w-auto`).

### 2. Header & VS AI Layout Compression
- **Max 2-Row Gameplay Header:** Structure `<header>` in `SoloBoard.tsx`, `VsAiBoard.tsx`, and `MultiplayerBoard.tsx` into two explicit rows on mobile (`< md`) that flow inline on desktop:
  - **Row 1:** `BrandLogo` (left), `Home / Menu` + `ProfileMenu` (`Sign In` / avatar) + mobile quick-actions menu (`⋯` on `< sm` for secondary utilities `Leaderboard`, `Sound`, `Theme`, `Help`, keeping all 4 inline on `sm+`).
  - **Row 2:** Mode switcher (`Daily Quest` / `Chapters` / `Vs AI` / `Race`) + primary match status (`Hearts` + `ScoreBar` on Solo; `New Race` on Vs AI; `Leave` on Multiplayer).
- **Chapters Dropdown Bounds:** Position the Chapters menu relative to the Row 2 bar on mobile (`relative sm:static` on the Row 2 wrapper, `sm:relative` on `chapterMenuRef`) with `w-[calc(100vw-2rem)] max-w-sm left-0 right-0 mx-auto sm:mx-0 sm:right-auto` and unclipped chapter titles.
- **VS AI Compression:** Render Human and AI scorecards in `grid-cols-2 gap-2`. Collapse the difficulty and chapter selector strips into a compact 1-row summary bar (`Skill · Scope · Penalty count` + `Change` toggle button) once a match starts (`game.turnNumber > 1 || game.timeline.length > 1 || game.status === 'finished'`), while keeping `Change` interactive to expand/switch anytime.

### 3. Padding, Card Sizing & Custom SVG Logo
- **Standardized Mobile Padding:** Apply `px-5 pt-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))]` on mobile containers (`MainMenu`, `SoloBoard`, `VsAiBoard`, `MultiplayerBoard`, `MysteryStage`) with desktop overrides (`sm:px-6`).
- **Home Menu Cards & Subtitles:** Upgrade `MainMenu` mode cards and Chapter Study card to `p-4`, and display the active chapter's full unclipped `subtitle` (`CHAPTERS`).
- **Timeline Card Sizing & Badges:** Set placed timeline cards (`Card.tsx`) to `min-w-[168px]` (standard `w-[168px] sm:w-[196px]`, compacted `w-[168px] sm:w-[172px]`) and map categories to concise non-truncating badges: `Policy`, `Uprising`, `Literature`, `Katipunan` paired with status (`Uprising · OK`, `Policy · MISS`, `Katipunan · SEED`), plus optional compact owner tag (`You`/`AI`).
- **Bespoke Philippine Historical SVG Logo:** Replace `/images/socioquest-logo.png` in `MainMenu.tsx` and update `BrandLogo.tsx` + `public/assets/branding/archival-seal.svg` with an inline SVG 8-rayed Philippine heritage sun & vintage card-crest medallion in antique gold `#D4A84F`, paired with a two-tone Cinzel serif `SOCIOQUEST` wordmark (`SOCIO` + `QUEST`) and `PHILIPPINE HISTORY TIMELINE DUEL` subtitle on the home screen.
