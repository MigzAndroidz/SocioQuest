# SocioQuest

> **Cinematic 2D Side-Scrolling Historical Puzzle-Adventure Game**  
> Covering the Philippine Revolution (1872–1898) • **Chapter 1: GOMBURZA (1872)**

---

## ⚡ Quick Setup

Make sure you have [Node.js](https://nodejs.org/) installed (v18+ recommended).

```bash
# 1. Install dependencies
npm install

# 2. Start the local development server
npm run dev
```

Open your browser at **`http://localhost:3000`** (or the URL shown in your terminal).

To test a production build:
```bash
npm run build
npm run preview
```

---

## 📖 Writer & Content Contributor Guide

You can easily modify dialogue, historical facts, puzzle cards, and narrative without touching the core game engine. All story and puzzle content is centralized in human-readable TypeScript data structures.

### 1. Story, Puzzle Clues & Codex Entries
Edit: **`src/app/game/story.ts`**
* **`CH1_LORE`**: Chapter title, era description, and synopsis.
* **`CH1_EVIDENCE_CARDS`**: Documentary Anomaly puzzle (Puzzle A) cards. Each card defines:
  * `slot`: `'location' | 'date' | 'figures'`
  * `text`: The claim displayed on the card
  * `correct`: `true` for historical evidence, `false` for Spanish colonial fabrications
  * `citation`: Historical document reference
* **`CH1_TEMPORAL_CARDS`**: Chronological Anomaly puzzle (Puzzle B) cards (dates, event titles, and stage descriptions).
* **`CH1_CODEX_ENTRIES`**: All Historical Codex dossiers shown in the binder:
  * `category`: `'verified'` (Forest Green) or `'anomaly'` (Wax Seal Red)
  * `title`, `subtitle`, `date`, `body` paragraphs, and `citation`

### 2. NPC Dialogue & Witness Testimonies
Edit: **`src/app/screens/DialogueOverlay.tsx`**
* Locate the `choices` array to change:
  * Witness text spoken by Sacristan Mateo
  * Dialogue option text chosen by the player
  * `response`: The dialogue spoken upon selection
  * `threat`: Threat points incurred (e.g. `0` for safe inquiry, `15` for reckless confrontation)

### 3. Quest Objectives & HUD Labels
Edit: **`src/app/App.tsx`**
* Look for the `<Hud>` component inside the `"exploration"` screen to update the active objective or subtask copy.

---

## 🎮 Game Controls

| Control | Action |
| :--- | :--- |
| `A` / `D` or `←` / `→` | Walk Left / Right |
| `E` / `Space` / `Enter` | Interact (Inspect Anomaly / Speak with Witness) |
| `C` | Toggle Historical Codex |
| `Esc` | Open Timeline Map / Pause / Return |
| **Mobile / Touch** | On-screen movement arrows & tap-to-interact badges |

---

## 📁 Project Architecture

```
src/
├── app/
│   ├── components/       # Viewport scaling (DeviceFrame), RPG UI (Pixel), HUD & ThreatMeter
│   ├── game/             # Story data (story.ts), palette tokens (palette.ts), save system
│   ├── chapters/ch1-1872/# Chapter 1 Puzzles (DocumentaryAnomaly, TemporalAnomaly)
│   ├── screens/          # Main Menu, Timeline Map, Exploration, Dialogue, Codex, Summary
│   └── App.tsx           # Game router & state coordinator
├── assets/               # Sprites, character PNGs, backgrounds
└── styles/               # Tailwind v4, retro pixel font imports, and animations
```

---

## 🌿 Branch Workflow

* **`main`**: Stable vertical slice.
* **`story-updates`**: Branch for writing, dialogue adjustments, and new codex entries.
