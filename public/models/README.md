# Optional Blender `.glb` Assets

The Velta Tower React Three Fiber app renders at 60 FPS out-of-the-box with built-in original procedural Three.js geometry.
When you generate Draco-compressed `.glb` exports using the scripts in `/blender_scripts/`, place them here and `src/utils/assetLoader.ts` will automatically detect and swap them in:

- `velta_tower_shell.glb` — 93-story asymmetrical exterior curtain wall & exoskeleton ribs
- `velta_signage.glb` — Illuminated `VELTA` architectural letters
- `horizon_crest.glb` — Illuminated hexagonal Horizon `H` crest
- `vtol_interceptor.glb` — Parked/hovering VTOL craft on Floor 80 landing pad
- `pulse_reactor.glb` — B3 Pulse Reactor core chamber & rings
- `exo_suit_bay.glb` — Original Exo-Suit alcoves & prototypes
- `robo_arm.glb` — Articulated Robo-Arm A1 / A2 hydraulic manipulator
- `city_landmarks.glb` — Original Art Deco East Spire & Midtown South Spire silhouettes
- `furniture_kit.glb` — Modular executive desk, chair, sofa & server rack props
