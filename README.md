# Geode Interferometer — Phase II: Single-Screen Game Layout

A 2D strategy/puzzle game environment built with **HTML5 Canvas**, **CSS3**, and vanilla **JavaScript** (zero build tools or external dependencies).

## Phase II Highlights (Single-Screen Layout)
- **Locked Single-Screen Layout**: Zero-scroll `100vw × 100vh` CSS Grid with a compact top telemetry bar, collapsible left **Arena Legend & Target Readout** panel, clearly framed central playing area (`PLAY AREA · 1064 × 576`), and bottom action dock.
- **Wave Channels**: Explicit curved and straight energy conduits (`W1`–`W12`) carved into the arena floor with flowing sinusoidal wave crests and photon beads.
- **Crystal Nodes**: Distinct pedestal silhouettes and outgoing aim chevrons for emitters, deflectors, splitters, amplifiers, and collector geodes.
- **Strategic Barriers**:
  - **Stone Barriers** — bevelled basalt walls that block wave paths.
  - **Dampener Barriers** — translucent crystalline shields that absorb wave energy on contact with a crimson flare.
- **Tactical Alignment Grid**: Toggleable 40px alignment grid inside the framed play area (`Grid` button or `G`).

## Phase I Highlights
- **Dark Subterranean Crystal Cave**: Procedurally sculpted basalt cavern contour, layered cliff terraces, stone floor cracks, rune rings, and ambient bioluminescent dust motes rendered on an offscreen-cached HiDPI `<canvas>`.
- **Glowing Quartz Crystals**: Multi-faceted hexagonal crystal clusters with additive bloom and pulsing cores across cyan, violet, amber, rose, and emerald families.
- **Live Interferometer Beams**: Real-time optical ray tracing with standing-wave ripples and constructive interference rings where beams cross.
- **3 Playable Chambers**:
  - **I. Resonance Entry**
  - **II. Twin Fault**
  - **III. Heart of the Geode**
- **Optional Procedural Audio**: Web Audio API crystalline chimes and subtle cavern harmonic bed (off by default; toggle with `Sound` or `M`).

## Controls
- **Click** a crystal: Rotate +45°
- **Right-Click** / **Shift + Click** / **Mouse Wheel**: Rotate −45° / fine tune
- **Q / E** or **Left / Right Arrows**: Rotate selected/hovered crystal
- **1 / 2 / 3**: Switch mode (`Rotate` / `Place Prism` / `Reclaim`)
- **G**: Toggle tactical alignment grid
- **C**: Toggle wave channel highlights
- **L**: Toggle side legend panel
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
