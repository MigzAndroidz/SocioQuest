# SocioQuest Official Branding Assets

Place the official high-resolution SocioQuest assets in this directory (`public/assets/branding/`).

## Logo Replacement Guide

- **`socioquest-logo.png`** — Currently a temporary `444x244` crop from `board-reference.jpg` preserving the original emblem, typography, colors, compass symbol, and proportions.
  - Replace this file directly with the official high-resolution **transparent PNG** logo (keeping the filename `socioquest-logo.png`).
  - The UI `<BrandLogo />` component uses `object-contain` and never stretches, crops, or alters the logo's proportions.
- **`board-reference.jpg`** — Visual reference artwork used only to establish the Philippine historical atmosphere and color palette (parchment, deep navy blue, revolutionary red, antique gold, warm brown). Not reproduced as the game board.
- **`compass-watermark.svg`** & **`archipelago-watermark.svg`** — Subtle cartographic background accents used at low opacity behind the parchment UI so they never interfere with gameplay or readability.
