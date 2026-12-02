# G0390: Biology Cell

An educational single-screen 2D HTML5 Canvas & JavaScript game where you pilot a **Nano-Probe** inside a virtual eukaryotic cell and repair cellular systems by identifying organelle functions.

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

- **Core Mechanic**: Read the diagnostic prompt at the bottom of the screen and pilot the Nano-Probe into the organelle responsible for that biological function. Colliding with the wrong organelle reduces **Cell Integrity** and explains that organelle's actual role.
- **Level 1 — Structured Tutorial**:
  - 90-second timer, 4 guided repairs (`Mitochondria`, `Nucleus`, `Ribosomes`, `Lysosome`).
  - Organelle labels remain visible and early prompts include tutorial hints.
- **Level 2 — Pathogen Surge**:
  - 105-second timer, 6 shuffled repairs across all 6 organelles (`Nucleus`, `Mitochondria`, `Ribosomes`, `Endoplasmic Reticulum`, `Golgi Apparatus`, `Lysosome`).
  - Labels are hidden until discovered, and competing hazards appear: patrolling **viral pathogens** and cyclical telegraphed **oxidative acid stress zones**.

## Controls

- **Move**: `W` `A` `S` `D` or `Arrow Keys`, or **Click & Hold** inside the canvas to steer toward the cursor.
- **Confirm / Advance Screens**: `Enter` or `Space` (or click the on-screen button).
- **Restart**: `R` key or the **Restart** button in the top bar.
- **Field Guide & Audio**: Use the **Field Guide** and **Sound** buttons in the top bar at any time.

## Project Structure

- `index.html` — Page layout, top controls, and Field Guide reference panel
- `styles.css` — Responsive dark bio-lab styling and single-screen canvas sizing
- `game.js` — 2D Canvas rendering, sprite collision, hazard patterns, HUD state tracking, and Web Audio sound effects
