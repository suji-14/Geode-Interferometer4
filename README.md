# Geode Interferometer — Phase I: Crystal Cave Environment

A 2D strategy/puzzle game environment built with **HTML5 Canvas**, **CSS3**, and vanilla **JavaScript** (zero build tools or external dependencies).

## Phase I Highlights
- **Dark Subterranean Crystal Cave**: Procedurally sculpted basalt cavern contour, layered cliff terraces, stone floor cracks, rune rings, stalagmite pillars, and ambient bioluminescent dust motes rendered on an offscreen-cached HiDPI `<canvas>`.
- **Glowing Quartz Crystals**: Multi-faceted hexagonal crystal clusters with specular ridges, additive bloom, and pulsing cores across harmonic quartz families:
  - **Aether Emitter** (Cyan) — emits coherent light beams.
  - **Amethyst Splitter** (Violet) — bifurcates incoming beams into ±45° rays.
  - **Citrine Amplifier** (Amber) — boosts beam intensity and standing-wave amplitude.
  - **Quartz Deflector** (Cyan/Rose) — redirects incoming energy along its tuned axis.
  - **Collector Geode** (Emerald/Cyan) — locks into resonance when energized.
- **Magical Energy Channels & Live Interferometer Beams**:
  - Recessed ley-line trenches with flowing dashed filaments and traveling photon beads.
  - Real-time optical ray tracing with standing-wave ripples and constructive interference rings where beams cross.
- **3 Playable Chambers**:
  - **I. Resonance Entry**
  - **II. Twin Fault**
  - **III. Heart of the Geode**
- **Optional Procedural Audio**: Web Audio API crystalline chimes and subtle cavern harmonic bed (off by default; toggle with the `Sound` button or `M`).

## Controls
- **Click** a crystal: Rotate +45°
- **Right-Click** / **Shift + Click** / **Mouse Wheel**: Rotate −45° / fine tune
- **Q / E** or **Left / Right Arrows**: Rotate selected/hovered crystal
- **1 / 2 / 3**: Switch mode (`Rotate` / `Place Prism` / `Reclaim`)
- **R**: Reset current chamber
- **M**: Toggle harmonic sound

## Running Locally
Open `index.html` directly in any modern browser, or serve the folder with any static HTTP server.

## Project Structure
```
├── index.html       # Semantic markup and glassmorphic HUD
├── styles.css       # Dark cavern styling and responsive layout
├── js/
│   ├── utils.js     # Seeded PRNG, ray/segment geometry, color helpers
│   ├── audio.js     # Optional Web Audio crystal chime synthesizer
│   ├── levels.js    # Procedural cave contours, channels, and 3 chambers
│   ├── renderer.js  # Cached cave terrain + additive glowing Canvas 2D renderer
│   └── game.js      # Beam tracer, interference detection, input & game loop
└── README.md
```
