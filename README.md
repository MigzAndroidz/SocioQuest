# SocioQuest

> **Cinematic 2D Side-Scrolling Historical Puzzle-Adventure Game**  
> Covering the Full Philippine Revolution Campaign (1872–1898) across 4 Eras

---

## ⚡ Quick Setup

Make sure you have [Node.js](https://nodejs.org/) installed (v18+ recommended).

```bash
# 1. Install dependencies
npm install

# 2. Start the local development server
npm run dev
```

Open your browser at **`http://localhost:3000`** (or the port shown in your terminal).

To test a production build:
```bash
npm run build
npm run preview
```

---

## 🇵🇭 The 4-Chapter Campaign

1. **Chapter 1: The Cavite Mutiny & GOMBURZA (1872)**
   * *Setting*: Archival Vault, Manila & Cavite Puerto
   * *Witness*: Sacristan Mateo
   * *Core Tasks*: Disprove falsified Izquierdo conspiracy docket; sequence 1872 mutiny and Bagumbayan martyrdom.
2. **Chapter 2: The Propaganda Movement (1880s–1892)**
   * *Setting*: Reformist Printing House, Barcelona & Madrid
   * *Witness*: Mariano Ponce (Typesetter & Reformist)
   * *Core Tasks*: Expose fake armed sedition claim against *La Solidaridad*; sequence publication of *Noli Me Tangere* (1887), *La Solidaridad* (1889), *El Filibusterismo* (1891), and *La Liga Filipina* (1892).
3. **Chapter 3: The Katipunan & Revolution (1892–1896)**
   * *Setting*: Underground Assembly Hall, Tondo
   * *Witness*: Hermano Julian (Katipunan Courier)
   * *Core Tasks*: Disprove colonial banditry smear against the KKK; sequence the July 7 1892 founding, *Kalayaan* printing, August 19 discovery, and the Cry of Pugad Lawin.
4. **Chapter 4: Independence at Kawit (1898)**
   * *Setting*: Ancestral Balcony of Kawit, Cavite
   * *Witness*: Maestro Julian Felipe (Composer)
   * *Core Tasks*: Authenticate the June 12 declaration author (Ambrosio Rianzares Bautista) and flag symbols; sequence May 19 return, Battle of Alapan, June 12 Kawit proclamation, and September 15 Malolos Congress.

---

## 📖 Writer & Content Contributor Guide

All story, witness dialogue, puzzle evidence, and codex entries are completely data-driven and centralized in a single file:

### Central Content File: `src/app/game/story.ts`
* **`CHAPTER_CONFIGS[chapterId]`**:
  * `era`, `title`, `location`, `synopsis`
  * `objectiveDoc`, `objectiveTemporal`: HUD quest objectives
  * `documentTitle`, `documentType`, `documentSubtitle`: Investigation dossier header
  * `witness`: Name, title, prompt, and dialogue branching choices (`verified`, `caution`, `neutral`), including suspicion threat points and codex unlock triggers.
  * `evidenceCards`: 6 cards (3 true historical facts, 3 colonial fabrications) with slot tags and scholarly citations.
  * `temporalAnchor` & `temporalCards`: Timeline continuum cards (dates, event titles, descriptions, and sequence stages 1 to 4).
  * `summary`: Chapter completion plaque texts and historical epilogues.
* **`ALL_CODEX_ENTRIES`**: 20 comprehensive primary dossiers classified into:
  * `category: 'verified'` (Forest Green `#315B43`) — primary historical facts and documents
  * `category: 'anomaly'` (Wax Seal Red `#C92E35`) — purged colonial disinformation records

---

## 🎮 Game Controls & Touch Support

| Control | Action |
| :--- | :--- |
| `A` / `D` or `←` / `→` | Walk Left / Right |
| `E` / `Space` / `Enter` | Interact (Inspect Anomaly / Speak with Witness) |
| `C` | Toggle Historical Codex (with Chapter Filter) |
| `Esc` | Open Timeline Map / Pause / Return |
| **Mobile / Touch** | On-screen movement arrows (pointer capture) & Tap-to-Walk floor plane |
| **Puzzles** | Tap-to-Select ➔ Tap-to-Slot / Tap-to-Swap with Pointer Drag support |

---

## 📁 Project Architecture

```
src/
├── app/
│   ├── components/       # DeviceFrame, Pixel UI, Hud, ThreatMeter, StreetScene
│   ├── game/             # story.ts (all 4 chapters), palette.ts, persistence.ts, progress.ts
│   ├── chapters/ch1-1872/# Modular DocumentaryAnomaly & TemporalAnomaly puzzle engines
│   ├── screens/          # TitleScreen, TimelineMap, DialogueOverlay, HistoricalCodex,
│   │                     # CompletionSummary, CampaignSummary, PauseModal
│   └── App.tsx           # Chapter router, progression coordinator, URL sync
├── assets/               # Sprites, character PNGs, archival backgrounds
└── styles/               # Retro pixel font imports, candle flicker & pulse animations
```

---

## 🌿 Git Collaboration

* **`main`**: Production campaign build (Chapters 1–4).
* **`story-updates`**: Content iteration branch for story, dialogue, and historical citations.
