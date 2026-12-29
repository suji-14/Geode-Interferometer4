# Geode Interferometer — Phase XX (Final Edition)

A 2D strategy/puzzle game built with **HTML5 Canvas**, **CSS3**, and vanilla **JavaScript** (zero build tools or external dependencies).

## How to Play (Quick Guide)
1. **Split Waves**: Click or drag **Wave Splitters** (`V-Fork`, `T-Split`, `Wide Y` via `F` or Double-Click) to divide incoming beams into two paths toward the **Target Geodes**.
2. **Cancel Destructive Ripples**: Route split waves across red **Destructive Ripple** channels to cancel them mid-flight (`+100` pts). Cancel all required ripples to **Win**!
3. **Time Color-Coded Barriers**: Watch **Red (`BLOCKED`) → Amber (`WARNING`) → Cyan (`OPEN`)** gates and adjust your splitters in rhythm.
4. **Avoid Moving Crystal Hazards**: In **Level 2 (`L2`)**, patrolling **Resonant Crystal Shards** disturb wave patterns and lock nearby nodes—reposition your splitters around them or converge 2+ beams to stabilize them.
5. **Watch Your Lives & Timer**: If too many ripples reach the target (`Lives = 0`) or the `90s` timer runs out, you **Lose**—click **Restart** (`R`) or **Main Menu** (`Menu`) anytime.

## Phase XIX Highlights (Restart & Level Navigation)
- **Restart Button**: **`Restart`** button in the bottom dock (`R`) and outcome banner to immediately restart the current level.
- **Main Menu**: **`Menu`** button and post-level **`Main Menu`** button opening a level selection overlay for **Level 1** and **Level 2**.
- **Next Level**: **`Next Level →`** button appears upon completing Level 1 (and subsequent levels) to advance directly to the next level.

## Phase XVIII Highlights (Win & Lose Conditions)
- **Win Condition**: Displays a **Victory!** banner when all required destructive ripples are cancelled (`requiredCancelled`) or all target geodes are harmonized, with **`Next Chamber →`** and **`Retry`** actions.
- **Lose Condition**: Displays a **Defeat!** banner when too many destructive ripples reach the target (`Lives = 0`) or when the chamber timer runs out (`Time = 0s`).

## Phase XVII Highlights (Score & HUD)
- **Focused Top-Bar HUD**: Displays **Current Level (`Level`)**, **Player Score (`Score`)**, **Remaining Time (`Time`)**, **Waves Successfully Cancelled (`Cancelled`)**, **Active Barrier Colour (`Barrier`)**, and **Remaining Lives (`Lives` `♥♥♥`)**.
- **Live Scoring, Timer & Lives**: Cancelling destructive ripples awards `+100` points and harmonizing a chamber awards `+500` points; ripple breaches or timer expiry cost 1 life.

## Phase XVI Highlights (Moving Crystal Hazards)
- **Patrolling Resonant Crystal Shards (`js/shards.js`)**: Shards can now patrol smoothly along horizontal or vertical tracks, dynamically disturbing wave patterns in real time and forcing players to reposition their Wave Splitters.
- **Activated in Level 2 (`L2 · Harmonic Labyrinth`)**: 3 moving Resonant Crystal Shards (`h1`, `h2`, `h3`) patrol the North, Center, and South wave lanes with visible dashed patrol tracks.

## Phase XV Highlights (Level 2 · Harmonic Labyrinth)
- **Advanced Multi-Splitter Level (`L2`)**: Features **4 Wave Splitters** (`s1`–`s4`), **10 interconnected wave channels (`W1`–`W10`)**, dual opposing-phase emitters (`0°` & `180°`), timed color-coded barriers (`b1`, `b2`), 2 destructive ripple channels (`R1`, `R2`), and a central Resonant Crystal Shard (`h1`).
- **4 Target Geodes (`c1`–`c4`)**: Requires coordinating split modes (`V-Fork` / `T-Split`), crystal node shifting, and barrier timing simultaneously.

## Phase XIV Highlights (Level 1 · Split & Cancel)
- **Beginner-Friendly Starting Level (`L1`)**: Designed to teach players how to split waves and cancel destructive ripples with zero barriers and **no active crystal shards**.
- **Two Wave Splitter Nodes (`s1`, `s2`)**: `s1` divides the starter beam into upper and lower paths; rotating or shifting `s2` splits the lower wave to cancel the incoming `R1` ripple and energize `c2`.
- **Simple Wave Channels (`W1`–`W4`)**: Clean, readable conduits guiding players directly from the emitter to both target geodes.

## Phase XIII Highlights (Player Controls)
- **Mouse Selection & Direct Node-to-Node Movement**:
  - **Click** any Wave Splitter to select it, then **click any open Crystal Node** to move it there immediately (works in both **Rotate** and **Move** modes, in addition to **Drag & Drop**).
  - **Double-Click** a Wave Splitter to cycle its split pattern (`V-Fork` / `T-Split` / `Wide Y`), or **Double-Click** an emitter to flip its phase (`0°` / `180°`).
- **Expanded Keyboard Actions**:
  - **`Tab` / `Shift+Tab`**: Cycle forward/backward through Wave Splitters.
  - **`W A S D` / `Shift + Arrows`**: Shift selected Wave Splitter between Crystal Nodes.
  - **`Q / E` / `Left / Right`**: Rotate crystal `−45°` / `+45°`.
  - **`F` / `P`**: Cycle split mode / flip emitter phase.
  - **`X` / `Delete` / `Backspace`**: Reclaim selected placed prism or splitter (`+1 shard`).
  - **`[` / `]`**: Switch to previous / next chamber.
  - **`H` / `?`** (or **`Controls`** button): Open the in-game Mouse & Keyboard Reference modal (`Esc` to close).

## Phase XII Highlights (Crystal Collision & Placement Safety)
- **Crystal Collision Rules (`js/shards.js`, `js/game.js`)**: Wave Splitters and player-controlled prisms physically collide with dangerous **Resonant Crystal Shards** and cannot be placed or shifted onto occupied or hazard-locked Crystal Nodes.
- **Dangerous Node Lock Indicators**: Crystal Nodes overlapping a dangerous Resonant Crystal Shard render with a crimson lock frame (`✕` + `LOCK`) and `not-allowed` cursor, rejecting invalid placement or `WASD`/drag shifts with a collision spark and audio clink.
- **Live Drag Collision Feedback**: Dragging a Wave Splitter over a dangerous Crystal Shard displays a crimson `COLLISION · BLOCKED` ring and prevents dropping onto the hazard.

## Phase XI Highlights (Dangerous Resonant Crystal Shards)
- **Dedicated `ShardSystem` Engine** (`js/shards.js`): Adds unstable **Resonant Crystal Shards** inside the playing area with rotating interference auras (`auraRadius`).
- **Wave Pattern Disturbance**: Beams striking an active shard are deflected off-course (`±32°`) and phase-scrambled (`+180°`), while beams passing through its interference aura exhibit crackling magenta phase noise.
- **Tactical Counter-Play**: Route your Wave Splitters around the interference zones using the surrounding Crystal Nodes, or converge **2+ simultaneous beams** onto a shard to **stabilize** it (`STABILIZED`).
- **Chamber IX — *Shard Storm***: Features 3 dangerous Resonant Crystal Shards blocking the direct North, South, and Center wave lanes.
- **HUD & Legend**: Added top-bar **`Hazards`** metric (`active/total`), Chamber **`IX`** tab, **`Resonant Shard`** legend swatch, and live Target Readout details on hover.

## Phase X Highlights (Regular-Interval Barrier Timing)
- **Synchronized Regular-Interval Switching**: Color-coded barriers switch cleanly at regular intervals (`3.0s` default) through **Red (`BLOCKED`) → Amber (`WARNING`) → Cyan (`OPEN`) → Red (`BLOCKED`)**, giving players a predictable rhythm to adjust their **Wave Splitters** (`Q/E`, `F`, `Drag`, or `WASD`).
- **On-Barrier Countdown Badges & `Shift` Telemetry**: Every timed barrier displays its live remaining countdown (`2.4s`) right above the gate, paired with a top-bar **`Shift`** timer chip.
- **Adjustable Timing Cadence (`T` or `Timing` button)**: Cycle the regular barrier switch interval between `3.0s` (Standard), `2.0s` (Fast), and `4.5s` (Slow).
- **Chamber VIII — *Chrono Prism***: Staggered North/South/Center timed gates switch in regular `3.0s` cadence, challenging players to tune and shift Wave Splitters in rhythm with the opening Cyan gates.

## Phase IX Highlights (Color-Coded Dynamic Barriers)
- **Dedicated `BarrierSystem` Engine** (`js/barriers.js`): Introduces dynamic color-coded barriers that cycle live during gameplay through three distinct states:
  - **Red (`BLOCKED`)**: Solid crimson barrier that blocks incoming wave beams.
  - **Amber (`WARNING`)**: Pulsing caution-striped barrier with a countdown bar warning that a state transition is imminent (still blocks beams).
  - **Cyan (`OPEN`)**: Translucent dashed energy gate allowing wave beams to pass freely.
- **Automatic Live Re-Routing**: Whenever a barrier cycles between **Red/Amber** and **Cyan**, optical beams update immediately in real time.
- **Chamber VII — *Chromatic Gate***: Dedicated timing & routing puzzle featuring 5 synchronized color-coded gates guarding 3 collector geodes.
- **Live Legend & Telemetry**: Added `Red · Blocked`, `Amber · Warning`, and `Cyan · Open` legend swatches, `open/total` count in the top-bar `Barriers` chip, and live state + countdown readouts on hover.

## Phase VIII Highlights (Crystal Nodes)
- **Expanded Crystal Node Network (`N1`–`N10` per chamber)**: Every chamber now features 10 strategically positioned **Crystal Nodes** distributed across the upper, center, lower, left, and right lanes of the playing area.
- **Hexagonal Quartz Anchor Pads**: Each open Crystal Node renders as a glowing faceted hexagonal anchor with mineral affinity tinting (`cyan`, `violet`, `amber`, `emerald`, `rose`), magnetic shift halos, and `N1`–`N10` labels when placing or shifting.
- **Seamless Wave Splitter Placement & Shifting**: Players can place new Wave Splitters (`4`) or shift existing Wave Splitters (`Drag & Drop`, `Move (5)` mode, or `Tab` + `WASD`) across any Crystal Node in the arena.
- **Live Node Telemetry**: The top-bar `Nodes` chip displays active nodes plus available Crystal Node anchors (`+open`), and hovering any Crystal Node displays its ID and readiness in the Target Readout card.

## Phase VII Highlights (Destructive Ripples)
- **Dedicated `RippleSystem` Engine** (`js/ripples.js`): Spawns crimson spiked **Destructive Ripples** that travel down hazard fault channels (`R1`, `R2`) toward target Collector Geodes.
- **Wave Splitter Interception**: Players must place or move **Wave Splitters** so their outgoing split beams sweep across the fault channels, cancelling destructive ripples mid-flight with a cyan `CANCELLED` burst before they reach the targets.
- **Target Breach & Recovery**: Uncancelled ripples temporarily disrupt the target Collector Geode (`BREACHED · RIPPLE`), dropping its resonance until incoming ripples are intercepted.
- **Chamber VI — *Ripple Breach***: Dedicated defense puzzle featuring dual fault channels (`R1`, `R2`) targeting `c1` and `c2`. Place or move Wave Splitters onto the rune sockets at `(520, 280)` and `(520, 440)` to both sustain the geodes and cancel every destructive ripple.
- **Live Telemetry**: Added a top-bar **`Ripples`** metric (`active/cancelled`) and **`Destructive Ripple`** legend swatch.

## Phase VI Highlights (Wave Interference & Cancellation)
- **Dedicated `InterferenceSystem` Engine** (`js/interference.js`): Simulates two opposing waves entering opposite ends of narrow channels and meeting cleanly at the center junction (`t = 0.5`).
- **Opposite-Phase Cancellation (Destructive Interference, `180°`)**: When opposing waves meet with opposite phases (`+` / `−`), they flatten to zero amplitude at a dark **Cancel Node (`⊘`)** with a dashed rose ring, and trapped collector geodes lose power until phase alignment is restored.
- **In-Phase Amplification (Constructive Interference, `0°`)**: When opposing waves share the same phase (`+` / `+`), they double into a bright golden-emerald **Boost Antinode (`⊕`)**.
- **Interactive Phase Flip (`P` or `Phase` button)**: Select any emitter crystal and toggle its polarity between `0° (+)` and `180° (−)` to switch live between cancellation and amplification.
- **Chamber V — *Null Junction***: Showcases three parallel narrow interference channels—North (`180°` cancellation), Center (collector geode trapped in opposing cancellation until you flip one emitter phase), and South (`0°` constructive boost).
- **Live Telemetry**: Added a top-bar **`Cancel`** counter chip, legend swatches for `Boost (⊕)` and `Cancel (⊘)`, and channel-hover phase-delta readouts (`Δ180°` / `Δ0°`).

## Phase V Highlights (Wave Splitter Movement)
- **Mouse Drag & Drop + Click-to-Move**: Drag any Wave Splitter directly onto an empty rune socket (works in both **Rotate** and **Move** modes), or select a splitter in **Move (`5`)** mode and click any highlighted destination socket. Dragging or clicking onto another Wave Splitter swaps both positions.
- **Keyboard Movement (`WASD` / `Shift+Arrows`)**: Press **`Tab`** to cycle between Wave Splitters, then press **`W` / `A` / `S` / `D`** (or **`Shift + Arrow`**) to glide the selected splitter to the nearest available crystal node or rune socket in that direction.
- **Reusable Vacated Sockets**: Whenever a Wave Splitter leaves a position, that anchor automatically becomes an available rune socket so splitters can always move back or swap freely.
- **Smooth Glide & Visual Feedback**: Animated position easing (`visualX`/`visualY`), dashed preview tether, ghost Y-splitter snap target, magnetic emerald halos around valid destination sockets, particle movement trails, and a live **`Moves`** counter in the top bar.

## Phase IV Highlights (Wave Splitters)
- **Special Dual-Path Wave Splitters**: Divide incoming energy waves into two distinct, color-coded outgoing paths (**Path A** cyan harmonic, **Path B** violet harmonic).
- **3 Switchable Split Patterns (`F` or `Split` button)**:
  - **V-Fork (±45°)** — 90° diverging pair.
  - **T-Split (±90°)** — 180° orthogonal split ideal for routing around central barriers.
  - **Wide Y (±60°)** — 120° wide-angle split.
- **Placeable Wave Splitters (`4` / `Splitter` mode)**: Mount new dual-path Wave Splitters onto any empty rune socket using available shards (reclaimable anytime with `3` / `Reclaim`).
- **Chamber IV — Prism Fork**: Dedicated showcase featuring a `1 → 2 → 4` wave-splitting cascade (orthogonal `T-Splitter` feeding dual `V-Fork` splitters around central basalt and dampener barriers).
- **Live Splitter Feedback**: Rotating harmonic prism ring, bifurcation flash core, dual directional chevrons, split-angle arc, and diverging spark bursts when wave pulses enter a splitter.

## Phase III Highlights (Wave System)
- **Dedicated WaveSystem Engine** (`js/waves.js`): Simulates harmonic wave packets and moving light particles tightly bounded inside each narrow carved wave channel (`W1`–`W12`).
- **Dual Glowing Sine Ribbons**: Each narrow channel renders oscillating counter-phased glowing wave lines with soft confinement glow hugging the trench walls.
- **Velocity-Aligned Moving Light Particles**: Streaming photon particles with tangent-aligned comet motion trails oscillate along every channel and beam segment, fading cleanly into/out of crystal nodes and spawning arrival sparks.
- **Live Channel Synchronization**: Channels linked to active interferometer beams shift automatically from slow `AMBIENT` trickle flow to bright `SURGING` harmonic resonance.
- **Interactive Wave Controls**:
  - **Emit Wave (`Space`)**: Launches a synchronized high-energy wave burst across all channels.
  - **Speed Toggle (`V`)**: Cycles wave travel speed (`1×`, `1.6×`, `0.5×`).
  - **Hover Channel Readout**: Hovering any narrow channel displays its ID, state, length, and frequency in the Target Readout card.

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
- **1 / 2 / 3 / 4 / 5**: Switch mode (`Rotate` / `Place Prism` / `Reclaim` / `Place Splitter` / `Move`)
- **Drag** Wave Splitter: Move to any empty rune socket or swap with another splitter
- **WASD** / **Shift + Arrows**: Move selected Wave Splitter to nearest available socket in that direction
- **Tab**: Cycle selection through Wave Splitters
- **P**: Flip selected emitter wave phase (`0° (+)` ↔ `180° (−)`)
- **F**: Cycle selected Wave Splitter mode (`V-Fork ±45°` / `T-Split ±90°` / `Wide Y ±60°`)
- **G**: Toggle tactical alignment grid
- **C**: Toggle wave channel highlights
- **L**: Toggle side legend panel
- **Space**: Emit synchronized energy wave surge
- **V**: Cycle wave speed (`1×` / `1.6×` / `0.5×`)
- **T**: Cycle regular barrier timing interval (`3.0s` / `2.0s` / `4.5s`)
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
