# Mobile UI, Branding & Spacing Refactor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refactor SocioQuest's mobile PWA layout, touch selection handling, auth modal, gameplay headers, VS AI layout compression, timeline card sizing/badges, and bespoke Philippine historical SVG branding.

**Architecture:** All changes stay within the UI layer (`src/ui/`, `src/lib/supabaseAuth.ts`, and `public/assets/branding/archival-seal.svg`), preserving `src/engine/` as pure TypeScript and keeping dual input (`@dnd-kit/core` + one-click slots). A shared `HeaderUtilityMenu` component avoids duplicating mobile overflow utility controls across `SoloBoard`, `VsAiBoard`, and `MultiplayerBoard`.

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Framer Motion, Lucide Icons, Vitest (`react-dom/server` `renderToStaticMarkup` for UI tests).

**Spec:** `docs/superpowers/specs/2026-12-01-mobile-ui-branding-refactor-design.md`

## Global Constraints
- `select-none` plus `-webkit-touch-callout: none` (`.sq-no-callout`) on all timeline cards, placement slots, hand cards, and draggable mystery cards.
- Standardized mobile container padding: `px-5 pt-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))]`.
- Placed timeline cards: `min-w-[168px]` with non-truncating badges (`Policy · OK`, `Uprising · MISS`, etc.).
- Chapters dropdown on mobile: `w-[calc(100vw-2rem)] max-w-sm`.
- Bespoke logo: 8-rayed heritage sun & vintage card-crest medallion in antique gold `#D4A84F` + two-tone serif `SOCIOQUEST` + `PHILIPPINE HISTORY TIMELINE DUEL` subtitle.
- Preserve 44px minimum touch targets and both light parchment & dark archival themes (`tokens.css`).

## Review Focus
1. Chapters dropdown at 360px–390px viewport width: verify positioning anchor does not push `w-[calc(100vw-2rem)]` off the right edge or clip inside `backdrop-blur-md` header.
2. `HistoricalNotePanel` on short mobile viewports: verify `Continue` button remains pinned above `env(safe-area-inset-bottom)` even with long explanations.
3. VS AI summary collapse: verify selectors remain visible before the first move (`timeline.length <= 1`), collapse to 1 row once a move is made, and can still be expanded via `Change`.
4. `AuthModal` when `NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH` is unset vs `'true'`: verify no orphaned `"or with email"` divider remains when Google is hidden.
5. `HeaderUtilityMenu` click-outside / Escape dismissal and `ProfileMenu` coexistence in Row 1 at 360px width without wrapping to Row 3.

---

### Task 1: Auth Google OAuth Gate & Touch Callout Suppression

**Files:**
- Modify: `src/lib/supabaseAuth.ts:37-40`
- Modify: `src/ui/components/AuthModal.tsx:19-33,132-167`
- Modify: `src/ui/styles/base.css:1-26`
- Test: `src/tests/mobileUiComponents.test.tsx`

**Interfaces:**
- Produces: `isGoogleOAuthEnabled(): boolean` in `src/lib/supabaseAuth.ts`; `.sq-no-callout` utility class in `src/ui/styles/base.css`.

- [ ] **Step 1: Write the failing test**

Create `src/tests/mobileUiComponents.test.tsx` mocking `framer-motion` (pass-through elements) and `next/navigation`, then assert:
- `isGoogleOAuthEnabled()` returns `false` when `NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH` is unset and `true` when `'true'`.
- `renderToStaticMarkup(<AuthModal />)` (with `authModalOpen: true`) does not contain `Continue with Google` or `or with email` when `NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH` is unset, and renders `Continue with Google` when `'true'`.
- `src/ui/styles/base.css` contains `.sq-no-callout` with `-webkit-touch-callout: none` and `user-select: none`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/tests/mobileUiComponents.test.tsx`
Expected: FAIL (`isGoogleOAuthEnabled` not exported / `Continue with Google` still rendered).

- [ ] **Step 3: Implement `isGoogleOAuthEnabled()`, conditional `AuthModal` Google button, and `.sq-no-callout`**

- In `src/lib/supabaseAuth.ts`, export `isGoogleOAuthEnabled(): boolean` returning `process.env.NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH === 'true'`.
- In `src/ui/components/AuthModal.tsx`, gate the Google OAuth `<button>` and following divider block behind `isGoogleOAuthEnabled()`.
- In `src/ui/styles/base.css`, add `.sq-no-callout { -webkit-touch-callout: none; -webkit-user-select: none; user-select: none; }`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/tests/mobileUiComponents.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/lib/supabaseAuth.ts src/ui/components/AuthModal.tsx src/ui/styles/base.css src/tests/mobileUiComponents.test.tsx
git commit -m "fix(auth,touch): gate Google OAuth button and add touch callout suppression"
```

---

### Task 2: Timeline Card Sizing (`min-w-[168px]`), Non-Truncating Badges & Touch Select-None

**Files:**
- Modify: `src/ui/components/Card.tsx:11-288`
- Modify: `src/ui/components/Slot.tsx:69-123`
- Modify: `src/ui/components/Hand.tsx:44-74`
- Modify: `src/ui/components/SharedMysteryCard.tsx:45-94`
- Test: `src/tests/mobileUiComponents.test.tsx`

**Interfaces:**
- Consumes: `.sq-no-callout` from `src/ui/styles/base.css`.
- Produces: `getShortCategoryLabel(category: CardCategory): string` and `formatCardStatusBadge(category: CardCategory, isSeed: boolean, wasCorrect: boolean): string` in `src/ui/components/Card.tsx`.

- [ ] **Step 1: Write the failing tests**

In `src/tests/mobileUiComponents.test.tsx`, add tests asserting:
- `formatCardStatusBadge('Uprising & Conflict', false, true)` returns `'Uprising · OK'` and `formatCardStatusBadge('Colonial Policy', false, false)` returns `'Policy · MISS'`.
- `renderToStaticMarkup(<PlacedTimelineCard ... />)` includes `min-w-[168px]`, `select-none`, `sq-no-callout`, `Uprising · OK`, and no `truncate` class on the category badge.
- `renderToStaticMarkup` for `DraggableMysteryCard`, `SharedMysteryCard`, `Slot` (both `between` and `earlier`), and `Hand` all include `select-none` and `sq-no-callout`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/tests/mobileUiComponents.test.tsx`
Expected: FAIL (`formatCardStatusBadge` missing / `min-w-[168px]` and `sq-no-callout` missing).

- [ ] **Step 3: Implement card width, non-truncating badges, and `select-none sq-no-callout`**

- In `src/ui/components/Card.tsx`, add `getShortCategoryLabel` (`Policy`, `Uprising`, `Literature`, `Katipunan`) and `formatCardStatusBadge` (`${short} · ${isSeed ? 'SEED' : wasCorrect ? 'OK' : 'MISS'}`). Widen `PlacedTimelineCard` button to `min-w-[168px]` (`w-[168px] sm:w-[176px]` compacted, `w-[168px] sm:w-[196px]` normal), remove `truncate` from category badge, render `formatCardStatusBadge(...)`, show `ownerLabel` cleanly when present, and add `select-none sq-no-callout` to `PlacedTimelineCard` and `DraggableMysteryCard`.
- Add `select-none sq-no-callout` to `Slot.tsx` (both variants), `Hand.tsx` buttons, and `SharedMysteryCard.tsx` draggable container.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/tests/mobileUiComponents.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/ui/components/Card.tsx src/ui/components/Slot.tsx src/ui/components/Hand.tsx src/ui/components/SharedMysteryCard.tsx src/tests/mobileUiComponents.test.tsx
git commit -m "feat(cards): widen timeline cards with non-truncating badges and touch selection guards"
```

---

### Task 3: Compact Round Feedback Banner & Safe-Area Anchored Continue Button

**Files:**
- Modify: `src/ui/components/RevealPanel.tsx:13-115`
- Modify: `src/ui/components/MysteryStage.tsx:44-111`
- Test: `src/tests/mobileUiComponents.test.tsx`

**Interfaces:**
- Preserves existing props on `CorrectFeedbackToast`, `HistoricalNotePanel`, and `MysteryStage`.

- [ ] **Step 1: Write the failing test**

In `src/tests/mobileUiComponents.test.tsx`, add tests asserting:
- `HistoricalNotePanel` renders a compact card with a sticky safe-area footer (`bottom-[max(0.5rem,env(safe-area-inset-bottom))]`) containing the `Continue` button (`min-h-[44px]`).
- `CorrectFeedbackToast` renders compact padding (`py-1.5`) and concise text.
- `MysteryStage` applies standardized padding `px-5 pt-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))]`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/tests/mobileUiComponents.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement compact `RevealPanel` and safe-area `MysteryStage`**

- Tighten `CorrectFeedbackToast` padding (`px-3 py-1.5 mb-1.5`) and typography (`text-[11.5px] leading-snug`).
- Tighten `HistoricalNotePanel` (`p-3.5 sm:p-4`, compact title/explanation) and wrap the footer/button in a sticky bottom bar `sticky bottom-[max(0.5rem,env(safe-area-inset-bottom))] mt-3 border-t border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)]/95 pt-2.5 pb-0.5 backdrop-blur-xs` with `w-full sm:w-auto min-h-[44px]` button.
- Update `MysteryStage` `<section>` padding to `px-5 pt-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:px-6 sm:pb-6`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/tests/mobileUiComponents.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/ui/components/RevealPanel.tsx src/ui/components/MysteryStage.tsx src/tests/mobileUiComponents.test.tsx
git commit -m "fix(feedback): compact round feedback and anchor Continue above bottom safe area"
```

---

### Task 4: Bespoke Philippine Historical SVG Logo & MainMenu Card/Padding Refactor

**Files:**
- Modify: `public/assets/branding/archival-seal.svg`
- Modify: `src/ui/components/BrandLogo.tsx:1-48`
- Modify: `src/ui/screens/MainMenu.tsx:57-260`
- Test: `src/tests/mobileUiComponents.test.tsx`

**Interfaces:**
- Produces: `HeritageSunEmblem`, `BrandLogo`, and `HeroBrandLogo` in `src/ui/components/BrandLogo.tsx`.

- [ ] **Step 1: Write the failing test**

In `src/tests/mobileUiComponents.test.tsx`, add tests asserting:
- `HeroBrandLogo` renders an inline `<svg>` using antique gold `#D4A84F` (8-rayed heritage sun + vintage card-crest medallion), two-tone serif `SOCIOQUEST` wordmark (`SOCIO` + `QUEST`), and `PHILIPPINE HISTORY TIMELINE DUEL` subtitle.
- `MainMenu` renders `px-5 pt-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))]`, does not render `/images/socioquest-logo.png`, renders `PHILIPPINE HISTORY TIMELINE DUEL`, uses `p-4` on menu cards, and renders the active chapter's unclipped `subtitle` (`Liberal Reforms, Arsenal Uprising, and Bagumbayan Martyrdom`).

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/tests/mobileUiComponents.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement bespoke SVG logo, `archival-seal.svg`, and `MainMenu` refactor**

- Update `public/assets/branding/archival-seal.svg` and export `HeritageSunEmblem` in `src/ui/components/BrandLogo.tsx`: an 8-rayed Philippine heritage sun (`8` alternating major/minor rays at 45° intervals) framing a vintage card-crest medallion in `#D4A84F` with subtle inner archival border and crimson accent star/seal center.
- Update `BrandLogo` to use `<HeritageSunEmblem />` + two-tone Cinzel `SOCIOQUEST` wordmark; export `HeroBrandLogo` displaying the larger crest, two-tone `SOCIOQUEST` heading (`text-3xl sm:text-4xl tracking-[0.12em]`), gold divider, and `PHILIPPINE HISTORY TIMELINE DUEL` subtitle.
- Update `MainMenu.tsx`: standardized outer padding `px-5 pt-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:px-6 sm:py-5`, render `<HeroBrandLogo />`, set `p-4` on all 4 mode cards, and render the selected chapter's full unclipped `subtitle` inside the Chapter Study card.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/tests/mobileUiComponents.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add public/assets/branding/archival-seal.svg src/ui/components/BrandLogo.tsx src/ui/screens/MainMenu.tsx src/tests/mobileUiComponents.test.tsx
git commit -m "feat(branding,menu): add bespoke Philippine sun crest SVG logo and p-4 home cards"
```

---

### Task 5: Gameplay Header Consolidation (Max 2 Rows), Chapters Dropdown Width & VS AI Compression

**Files:**
- Create: `src/ui/components/HeaderUtilityMenu.tsx`
- Modify: `src/ui/screens/SoloBoard.tsx:355-680`
- Modify: `src/ui/screens/VsAiBoard.tsx:240-680`
- Modify: `src/ui/screens/MultiplayerBoard.tsx:305-415,770-935`
- Test: `src/tests/mobileUiComponents.test.tsx`

**Interfaces:**
- Produces: `HeaderUtilityMenu` (`onOpenLeaderboard`, `onOpenHowToPlay`, `theme`, `onToggleTheme`) in `src/ui/components/HeaderUtilityMenu.tsx`.

- [ ] **Step 1: Write the failing tests**

In `src/tests/mobileUiComponents.test.tsx`, add tests asserting:
- `SoloBoard` places `ProfileMenu` (`Sign In`) in the same top bar row (`data-testid="gameplay-header-row-1"`) right next to `Home / Menu`, keeps `<header>` structured into 2 explicit rows (`gameplay-header-row-1`, `gameplay-header-row-2`), and sets `w-[calc(100vw-2rem)] max-w-sm` on the Chapters dropdown when open (or verified via a helper/render check).
- `VsAiBoard`:
  - Renders `ProfileMenu` (`Sign In`) next to `Home / Menu` in `gameplay-header-row-1`.
  - Renders Human and AI scorecards inside `grid-cols-2 gap-2`.
  - Before the first move (`timeline.length <= 1 && turnNumber <= 1`), shows `aria-label="AI Difficulty"` and `aria-label="Chapter Deck Scope"`.
  - Once a match starts (`timeline.length > 1` or `turnNumber > 1`), collapses selectors into a 1-row summary bar (`data-testid="vsai-config-summary"`) with a `Change` button.
  - Uses standardized mobile padding `px-5 pt-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))]`.
- `MultiplayerBoard` renders `ProfileMenu` (`Sign In`) next to `Home / Menu` in `gameplay-header-row-1` and uses `px-5 pt-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))]` on mobile main/bottom containers.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/tests/mobileUiComponents.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement `HeaderUtilityMenu` and refactor `SoloBoard`, `VsAiBoard`, `MultiplayerBoard`**

- Create `src/ui/components/HeaderUtilityMenu.tsx`: renders Leaderboard, SoundToggleButton, Theme toggle, and How-to-Play inline on `sm+` (`hidden sm:inline-flex items-center gap-1.5`) and a single `44x44` `SlidersHorizontal` menu button + popover on `< sm` (`sm:hidden`) with outside-click & Escape handling.
- Refactor `SoloBoard.tsx`:
  - `<header>` inner wrapper `px-5 py-2 sm:px-6`:
    - Row 1 (`data-testid="gameplay-header-row-1"`, `flex items-center justify-between gap-2`): `BrandLogo` on left; `Home / Menu` + `ProfileMenu` + `HeaderUtilityMenu` on right.
    - Row 2 (`data-testid="gameplay-header-row-2"`, `relative flex items-center justify-between gap-1.5 sm:static`): Mode switcher (`Daily`/`Chapters`/`Vs AI`/`Race`, compact labels on `< sm`) on left; `Hearts` + `ScoreBar` + optional `Results` on right.
  - Chapters menu positioned `left-0 right-0 mx-auto w-[calc(100vw-2rem)] max-w-sm sm:left-0 sm:right-auto sm:mx-0` with unclipped wrapping chapter titles.
  - Standardized mobile `px-5` on `<main>` subtitle strip and `pb-[calc(1.5rem+env(safe-area-inset-bottom))]` on mobile containers.
- Refactor `VsAiBoard.tsx`:
  - `<header>` with Row 1 (`BrandLogo` | `Home / Menu` + `ProfileMenu` + `HeaderUtilityMenu`) and Row 2 (Mode switcher | `New Race` + optional `Results`).
  - Scorecards container: `grid grid-cols-2 gap-2` with compact scorecard padding (`p-2.5 sm:px-3.5`).
  - Collapse difficulty & chapter selectors once `hasMatchStarted = game.turnNumber > 1 || game.timeline.length > 1 || game.status === 'finished'` unless `configExpanded` is toggled open; when collapsed, render a compact 1-row `vsai-config-summary` bar showing skill, chapter/Blitz, penalty pile count, and a `Change` button.
  - Compact `lastFeedback` strip and apply `px-5 pt-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))]` on mobile board containers.
- Refactor `MultiplayerBoard.tsx`:
  - `<header>` with Row 1 (`BrandLogo` | `Home / Menu` + `ProfileMenu` + `HeaderUtilityMenu`) and Row 2 (Mode switcher | `Leave` if in room).
  - Apply `px-5 pt-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))]` on mobile containers.

- [ ] **Step 4: Run tests, typecheck, lint, and production build**

Run: `npm test ; npm run typecheck ; npm run lint ; npm run build`
Expected: All tests pass, 0 typecheck errors, 0 lint errors, Next.js build succeeds.

- [ ] **Step 5: Commit**

```powershell
git add src/ui/components/HeaderUtilityMenu.tsx src/ui/screens/SoloBoard.tsx src/ui/screens/VsAiBoard.tsx src/ui/screens/MultiplayerBoard.tsx src/tests/mobileUiComponents.test.tsx
git commit -m "feat(layout): consolidate gameplay headers to 2 rows, compress Vs AI, standardize mobile padding"
```
