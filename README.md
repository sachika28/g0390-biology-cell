# G0390: Biology Cell

An educational single-screen 2D HTML5 Canvas & JavaScript game where you steer **your probe** inside a virtual eukaryotic cell and repair cellular systems by identifying organelle functions.

## How to Open & Play

Because the game uses plain HTML, CSS, and JavaScript with no build step or external dependencies, you can open it in either of two ways:

1. **Open directly in your browser (fastest)**
   - Navigate to the project folder and double-click `index.html` (or right-click → **Open with** → Chrome / Edge / Firefox).
2. **Run via a local web server**
   ```bash
   python -m http.server 8000
   ```
   Then open `http://localhost:8000` in your browser.

## Gameplay & Levels

- **Core Mechanic**: Read the **Question** banner at the top and steer your probe into the organelle responsible for that biological function. Hold inside the organelle for **0.5 seconds** (filling the lock-in ring) to submit your answer.
  - A **1.5-second grace period** follows each new question, and any organelle the probe is already inside is ignored until the probe exits.
  - **Wrong picks** reduce **Cell Health** by **5%**, flash red, explain that organelle's role alongside the correct answer, pulse the correct organelle after one miss, and grant **1 second** of invulnerability.
  - Collect floating **ATP** capsules inside the cytoplasm for **+5% Cell Health** and **+40 bonus points**.
- **Level 1 — Structured Tutorial**:
  - Untimed tutorial with 4 guided repairs (`Mitochondria`, `Nucleus`, `Ribosomes`, `Lysosome`).
  - Organelle labels remain visible, proximity role tooltips appear nearby, and early prompts include tutorial hints.
- **Level 2 — Pathogen Surge**:
  - 105-second timer, 6 shuffled repairs across all 6 organelles (`Nucleus`, `Mitochondria`, `Ribosomes`, `Endoplasmic Reticulum`, `Golgi Apparatus`, `Lysosome`).
  - Labels stay hidden until discovered (or enable **Study Mode** in the Field Guide), while patrolling **viral pathogens** and telegraphed **oxidative stress zones** appear.
- **Level 3 — Cellular Crisis**:
  - 95-second timer, 8 multi-scenario repairs, faster pathogen lanes, and 3 cyclical stress zones.
  - Completing Level 3 awards an **S / A / B / C** mastery grade, saves high scores in `localStorage`, and lists any missed organelles for review.

## Controls & Features

- **Move**: `W` `A` `S` `D` or `Arrow Keys`, or **Click / Touch & Drag** inside the canvas.
- **Speed Dash**: `Space`, `Shift`, or **Double-Click** inside the cell (2.2s cooldown).
- **Pause / Resume**: `P` or `Escape`.
- **Mute Audio**: `M` key or **Sound** button in the header (persists in `localStorage`).
- **Restart**: `R` key or **Restart** button in the header.
- **Interactive Field Guide & Study Mode**: Hover or click organelles in the right-hand **Field Guide** to highlight them on the cell, or toggle **Study Mode** to keep labels visible across all levels.

## Verification & Tests

Run syntax checks and automated Node unit tests:

```bash
npm run check
npm test
```

## Project Structure

- `index.html` — Header, top Question banner, cell canvas stage, and slim right panel (Cell Health, Score, Field Guide)
- `styles.css` — Warm off-white (`#f6f2ea`) textbook palette, dark navy typography, and responsive single-screen layout
- `game-data.js` — Shared organelle definitions, 18 biological question scenarios, level configs, and pure queue/grading helpers
- `game.js` — 2D Canvas rendering, probe physics & dash, dwell detection, hazard cycles, vesicle animations, and Web Audio sound effects
- `tests/game.test.js` — Node unit tests validating organelle geometry, timings, queue generation, and grading
