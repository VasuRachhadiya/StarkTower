# Optional Blender `.glb` Assets

The StarkTower React Three Fiber app renders at 60 FPS out-of-the-box with built-in procedural Three.js geometry.
When you generate Draco-compressed `.glb` exports using the scripts in `/blender_scripts/`, place them here and `src/utils/assetLoader.ts` will automatically detect and swap them in:

- `stark_tower_shell.glb` — 93-story asymmetrical exterior curtain wall & exoskeleton ribs
- `stark_signage.glb` — Illuminated `STARK` architectural letters
- `avengers_emblem.glb` — Illuminated Avengers `A` emblem
- `quinjet.glb` — Parked/flight-ready Quinjet on Floor 80 landing pad
- `arc_reactor.glb` — B3 Arc Reactor core chamber & rings
- `hall_of_armor.glb` — Mark I–XLII armor alcoves & suits
- `dume_robot.glb` — Dum-E / U articulated hydraulic arm
- `nyc_landmarks.glb` — Chrysler Building & Empire State Building silhouettes
- `furniture_kit.glb` — Modular executive desk, chair, sofa & workstation props
