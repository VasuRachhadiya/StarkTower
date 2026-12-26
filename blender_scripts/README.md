# StarkTower Blender 3D Asset Pipeline

Modular Blender Python (`bpy`) scripts to procedurally generate and export Draco-compressed `.glb` assets for the StarkTower web application.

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
1. `stark_tower_shell.glb`
2. `stark_signage.glb`
3. `avengers_emblem.glb`
4. `quinjet.glb`
5. `arc_reactor.glb`
6. `hall_of_armor.glb`
7. `dume_robot.glb`
8. `nyc_landmarks.glb`
9. `furniture_kit.glb`

Note: The web app includes a full procedural Three.js fallback renderer so it runs immediately at 60 FPS even before these scripts are executed.
