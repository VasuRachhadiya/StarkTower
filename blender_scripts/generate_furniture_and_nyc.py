"""
Velta Tower Modular Furniture & Original City Skyline Silhouettes (Blender Python / bpy)
Exports Draco-compressed .glb files:
  - city_landmarks.glb (original Art Deco East Spire & Midtown South Spire silhouettes)
  - furniture_kit.glb (modular desk, chair, sofa, server rack)

Usage:
    blender --background --python blender_scripts/generate_furniture_and_nyc.py -- --output public/models
"""
import argparse
import os
import sys

try:
    import bpy
except ImportError as exc:
    raise SystemExit("This script must be run inside Blender.") from exc


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", default="public/models")
    return parser.parse_args(argv)


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def mat(name, color, metallic=0.2, roughness=0.5, emission=None, strength=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if emission and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = strength
    return m


def box(name, s, loc, material):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc)
    o = bpy.context.active_object
    o.name = name
    o.scale = s
    bpy.ops.object.transform_apply(scale=True)
    o.data.materials.append(material)


def export_glb(out_dir, name):
    os.makedirs(out_dir, exist_ok=True)
    path = os.path.join(out_dir, name)
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
    )
    print(f"Exported {path}")


def build_city_landmarks(out):
    reset_scene()
    stone = mat("Limestone", (0.58, 0.56, 0.52), metallic=0.1, roughness=0.75)
    crown_glow = mat("ArtDecoGlow", (1.0, 0.96, 0.85), emission=(1.0, 0.92, 0.72), strength=3.0)

    # Art Deco East Spire
    box("EastSpireBase", (38, 38, 90), (0, 0, 45), stone)
    box("EastSpireShaft", (26, 26, 155), (0, 0, 165), stone)
    for tier in range(5):
        s = 22 - tier * 3.5
        box(f"EastSpireCrown_{tier}", (s, s, 9), (0, 0, 246 + tier * 8.5), crown_glow)
    bpy.ops.mesh.primitive_cone_add(vertices=12, radius1=3.5, depth=48, location=(0, 0, 310))
    bpy.context.active_object.data.materials.append(stone)

    # Midtown South Spire
    box("SouthSpireBase", (56, 40, 50), (140, 0, 25), stone)
    box("SouthSpireShaft", (34, 26, 265), (140, 0, 180), stone)
    box("SouthSpireCrown", (20, 18, 40), (140, 0, 330), stone)
    bpy.ops.mesh.primitive_cylinder_add(radius=4.5, depth=52, location=(140, 0, 376))
    bpy.context.active_object.data.materials.append(crown_glow)
    export_glb(out, "city_landmarks.glb")


def build_furniture_kit(out):
    reset_scene()
    wood = mat("WalnutWood", (0.28, 0.16, 0.08), metallic=0.05, roughness=0.55)
    metal = mat("FrameSteel", (0.18, 0.21, 0.26), metallic=0.82, roughness=0.32)
    fabric = mat("LoungeSlate", (0.16, 0.24, 0.34), metallic=0.0, roughness=0.9)
    led = mat("RackCyan", (0.1, 0.85, 1.0), emission=(0.1, 0.85, 1.0), strength=4.0)

    # Desk
    box("DeskTop", (2.0, 0.9, 0.07), (0, 0, 0.76), wood)
    box("DeskLegL", (0.08, 0.8, 0.74), (-0.9, 0, 0.37), metal)
    box("DeskLegR", (0.08, 0.8, 0.74), (0.9, 0, 0.37), metal)
    # Sofa
    box("SofaSeat", (2.4, 0.95, 0.42), (4.0, 0, 0.25), fabric)
    box("SofaBack", (2.4, 0.24, 0.55), (4.0, 0.36, 0.65), fabric)
    # Server Rack
    box("ServerRack", (0.85, 1.0, 2.2), (8.0, 0, 1.1), metal)
    box("ServerLEDStrip", (0.08, 0.04, 1.9), (7.68, -0.5, 1.1), led)
    export_glb(out, "furniture_kit.glb")


def main():
    args = parse_args()
    build_city_landmarks(args.output)
    build_furniture_kit(args.output)


if __name__ == "__main__":
    main()
