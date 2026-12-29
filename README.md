# Chronicle Planisphere

An antique astronomy-inspired HTML5 Canvas puzzle game styled in **midnight navy** and **celestial gold**. Rotate concentric star-wheel rings, toggle mechanical mirror switches by exact 45° increments, reveal glowing constellations, and awaken the celestial portal before the marginalia ink fades.

## Features
- **Five Progressive Levels** (`Level I` → `Level V — Grand Celestial Portal`) with persistent `localStorage` unlock and completion tracking (`js/data/progress.js`).
- **Interactive Multi-Layer Star Wheel** with mouse/touch clockwise & anticlockwise rotation detection, smooth detent snapping, and visual direction feedback (`js/canvas/starWheel.js`).
- **Mechanical Mirror Switches** (`NW`, `NE`, `SE`, `SW`) with animated toggle levers and exact 45° (`Math.PI / 4`) mirror rotation (`js/canvas/mirrors.js`).
- **Glowing Constellations** (`Ursa`, `Cygnus`, `Cassiopeia`, `Orion`) with alignment detection and animated reveal halos (`js/data/celestialData.js`).
- **Marginalia Ink System** that gradually fades illuminated manuscript borders and marginalia as the countdown runs out (`js/canvas/ornaments.js`).
- **Celestial Portal & Particles** with ambient floating stardust and burst sparkles on discoveries and portal activation (`js/canvas/particles.js`).
- **Synthesized Web Audio SFX & Ambience** with mute control and zero external audio files (`js/audio/sound.js`).
- **Antique Astronomy UI**: Main Menu, illustrated **How to Play**, **Settings**, **Credits**, **Pause** (`P`), **Victory**, and **Game Over** overlays.

## Controls
- **Drag a ring**: Rotate clockwise or anticlockwise; release to snap to the nearest symbol detent.
- **Click a mirror or switch**: Toggle its active state and rotate the mirror by 45°.
- **P**: Pause / Resume.
- **Esc**: Close open modals or return to the main menu.

## Local Development
Because this project uses native ES modules, serve it via any local HTTP server:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Deploy to GitHub Pages
This repository uses pure static assets with relative paths and requires **no build step**:
1. Push all files to your GitHub repository (e.g., `main` branch).
2. Open **Settings → Pages**.
3. Under **Source**, select **Deploy from a branch**, choose `main` and `/ (root)`, then click **Save**.
4. Visit the published GitHub Pages URL once deployment completes.
