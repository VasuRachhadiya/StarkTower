# StarkTower — Interactive 3D 93-Floor Skyscraper

A flagship interactive 3D React Three Fiber recreation of **Stark Tower** (Midtown Manhattan, 200 Park Ave) featuring **3 subterranean levels (B3–B1) + 93 fully visitable floors (F01–F93)**, dynamic floor streaming, GPU instancing, 5 workable animated lift banks, real clickable doors (first click opens & enters inside, second click closes & exits outside), living context-aware NPCs & Avengers heroes, Midtown Manhattan skyline landmarks, and a modular Blender (`bpy`) asset pipeline.

## Key Features
- **360° Interactive Architecture:** Smooth `OrbitControls` (scroll wheel zoom from sweeping skyline into individual rooms, left-drag 360° orbit, right-drag pan, `WASD`/Arrow keys navigation, and `Walk Floor` mode).
- **Real Interactive Doors:** Click any door on any floor (Main Lobby Entrance, Hidden Private Garage Blast Door, Hall of Armor Vault, Penthouse Landing Pad Sliding Glass, Avengers Apartments, Stairwells, etc.) to swing/slide it open and fly inside — click the door a second time to close and step back outside.
- **Hybrid Performance Pipeline:** Always-mounted exterior shell with instanced 93-floor plates & mullions, dynamic floor streaming (`activeFloor ± 1` + linked duplexes), and instanced desks/monitors/server racks/NYC skyscrapers.
- **Workable 5-Bank Vertical Transit Core:**
  1. Public & Corporate Passenger Lifts (hard-capped at F55 with J.A.R.V.I.S. alert & capacity Easter egg)
  2. Restricted R&D & Executive Lifts (F55–F78)
  3. Private Express Penthouse Lift (Hidden Garage F01 ↔ F79–F93 + Agent Coulson Override)
  4. Oversized Heavy-Duty Freight & Luggage Transfer Lift (B3–F93)
  5. Glass-Walled Tactical Security Lift (F50–F93)
  - Plus Emergency Lockdown mode (halts all cars, seals shafts with red bars) and 3 concrete core stairwells (~1,728 instanced treads).
- **Authentic Midtown Manhattan:** Grand Central Terminal, Park Avenue elevated viaduct, animated street traffic, Chrysler Building, Empire State Building, East River & bridges, Central Park, drifting clouds, and `Day / Sunset / Night` atmosphere modes.
- **Toggleable Exterior Crown Signage:** Switch seamlessly between **`S T A R K`** and the iconic **Avengers `A`** emblem.
- **Blender Python Asset Pipeline (`/blender_scripts/`):** Run the headless `bpy` scripts to export Draco-compressed `.glb` assets into `/public/models/`. The web app runs immediately at 60 FPS using built-in procedural Three.js geometry.

## Local Development
```powershell
npm install
npm run dev
```

## Production Build
```powershell
npm run build
npm run preview
```
