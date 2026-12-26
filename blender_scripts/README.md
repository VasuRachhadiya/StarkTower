# Velta Tower Blender 3D Asset Pipeline

Modular Blender Python (`bpy`) scripts to procedurally generate and export Draco-compressed `.glb` assets for the Velta Tower web application (100% original geometry — zero third-party copyrighted models).

## Requirements
- Blender 3.6 LTS or 4.x (with built-in glTF 2.0 + Draco exporter)

## Usage
Run any script headlessly from the repository root:

```powershell
blender --background --python blender_scripts/generate_stark_tower.py -- --output public/models
blender --background --python blender_scripts/generate_hero_assets.py -- --output public/models
blender --background --python blender_scripts/generate_furniture_and_nyc.py -- --output public/models
```

## Outputs
All assets export into `public/models/` with Y-up orientation, applied transforms, PBR Principled BSDF materials, and Draco compression level 6:
1. `velta_tower_shell.glb`
2. `velta_signage.glb`
3. `horizon_crest.glb`
4. `vtol_interceptor.glb`
5. `pulse_reactor.glb`
6. `exo_suit_bay.glb`
7. `robo_arm.glb`
8. `city_landmarks.glb`
9. `furniture_kit.glb`
