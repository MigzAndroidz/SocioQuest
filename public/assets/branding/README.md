# SocioQuest Official Branding Assets

The master logo is `socioquest-logo-master.jpg` (1536×1024, black background): a Katipunero, the Philippine flag, the sun, a stone church, and the SocioQuest wordmark with a compass in the Q. Commit replacements of that file as-is. Do not re-encode it.

## Where the logo is used

- **Wide logo** (`socioquest-logo-master.jpg`) — multiplayer loading state.
- **Welcome cover** (`public/assets/branding/cover/welcome-{640,960,1280,1920}.{avif,webp}`) — full-bleed painting on the welcome gate, the home menu, and the sign-in panel. Letterbox bars are cropped off. Live HTML draws the wordmark and buttons; these files contain no type.
- **Square mark** (`public/icons/`) — favicon, apple touch icon, PWA icons, and the compact header mark. The mark is a crop of the Katipunero, flag, and sun so it stays recognizable at 32px.
- **Open Graph / Twitter** — `public/og-image.png` (1200×630), the welcome mockup (artwork plus the designed cover type). `npm run icons` does not rewrite this file.
- **Android launcher** — `android/app/src/main/res/`. This repository has no Capacitor, TWA, Expo, or Gradle app. The installed Android surface is the PWA. The `res/` tree is the launcher set to copy into a future native project: densities `mdpi`–`xxxhdpi`, adaptive icon (transparent foreground inside the safe zone plus black `@color/ic_launcher_background`), round icon, and `drawable-nodpi/splash.png`.

`board-reference.jpg` is atmosphere reference only. `compass-watermark.svg` and `archipelago-watermark.svg` are low-opacity background textures.

## Regenerate icons

After replacing `socioquest-logo-master.jpg`:

```powershell
npm run icons
```

`scripts/generate-brand-icons.mjs` reads the master and rewrites the web icons, favicon, Open Graph image, and Android `res` files. Pass `--preview path.png` to also write a contact sheet. The square crop is `MARK_CROP` at the top of that script.
