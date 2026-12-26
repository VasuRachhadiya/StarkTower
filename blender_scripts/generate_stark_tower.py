"""
Velta Tower Exterior Shell Procedural Generator (Blender Python / bpy)
Builds the 93-story asymmetrical glass-and-titanium skyscraper, stepped setbacks,
exoskeleton ribs, and cantilevered Floor 80 landing pad, then exports Draco .glb.

Usage:
    blender --background --python blender_scripts/generate_stark_tower.py -- --output public/models
"""
import argparse
import math
import os
import sys

try:
    import bpy
except ImportError as exc:
    raise SystemExit("This script must be run inside Blender (`blender --background --python ...`).") from exc

FLOOR_H = 3.6
TOTAL_FLOORS = 93


def parse_args():
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1:]
    else:
        argv = []
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", default="public/models")
    return parser.parse_args(argv)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_material(name, base_color, metallic=0.0, roughness=0.4, alpha=1.0, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if "Alpha" in bsdf.inputs:
        bsdf.inputs["Alpha"].default_value = alpha
    if emission and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    if alpha < 1.0:
        mat.blend_method = "BLEND" if hasattr(mat, "blend_method") else "HASHED"
    return mat


def floor_footprint(floor_num: int):
    if floor_num <= 5:
        return 54.0, 42.0, 0.0
    if floor_num <= 35:
        return 46.0, 34.0, 0.0
    if floor_num <= 55:
        return 42.0, 31.0, -0.5
    if floor_num <= 75:
        t = (floor_num - 56) / 19.0
        return 37.0 - 2.0 * t, 28.0 - 1.5 * t, -0.8
    if floor_num <= 79:
        return 33.0, 26.0, -1.0
    if floor_num <= 81:
        return 30.0, 24.0, -1.0
    t = min(1.0, (floor_num - 82) / 11.0)
    return 28.0 - 12.0 * t, 22.0 - 8.5 * t, -1.0 - 2.5 * t


def add_box(name, size, location, mat, rotation=(0.0, 0.0, 0.0)):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=location, rotation=rotation)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(scale=True)
    obj.data.materials.append(mat)
    return obj


def build_tower_shell():
    glass_mat = make_material("VeltaCurtainGlass", (0.09, 0.25, 0.42), metallic=0.72, roughness=0.08, alpha=0.45)
    titanium_mat = make_material("BrushedTitanium", (0.14, 0.17, 0.22), metallic=0.88, roughness=0.28)
    cyan_mat = make_material("VeltaCyanTrim", (0.15, 0.78, 1.0), metallic=0.2, roughness=0.2, emission=(0.18, 0.82, 1.0), emission_strength=4.0)

    # Note: Blender uses Z-up; glTF exporter automatically converts to Y-up.
    for floor_num in range(1, TOTAL_FLOORS + 1):
        w, d, offset_x = floor_footprint(floor_num)
        z_bottom = (floor_num - 1) * FLOOR_H
        add_box(f"Slab_F{floor_num:02d}", (w, d, 0.35), (offset_x, 0.0, z_bottom + 0.175), titanium_mat)
        # Curtain wall envelope band (inset mullions represented cleanly)
        add_box(f"Glass_F{floor_num:02d}", (w - 0.15, d - 0.15, FLOOR_H - 0.38), (offset_x, 0.0, z_bottom + FLOOR_H * 0.52), glass_mat)

    # Diagonal structural exoskeleton ribs along both flanks
    for side in (-1, 1):
        rib_height = 79 * FLOOR_H
        add_box(
            f"ExoRib_{'R' if side > 0 else 'L'}",
            (1.1, 1.8, rib_height),
            (side * 19.5, -12.0, rib_height * 0.5),
            titanium_mat,
            rotation=(0.0, side * 0.045, 0.0),
        )
        add_box(
            f"ExoTrim_{'R' if side > 0 else 'L'}",
            (0.28, 2.0, rib_height),
            (side * 19.1, -12.0, rib_height * 0.5),
            cyan_mat,
            rotation=(0.0, side * 0.045, 0.0),
        )

    # Asymmetrical crown spire wedge above Floor 93
    spire_base_z = TOTAL_FLOORS * FLOOR_H
    add_box("CrownSpireFin", (14.0, 2.2, 26.0), (-2.5, -1.0, spire_base_z + 12.0), titanium_mat, rotation=(0.0, -0.24, 0.0))
    add_box("CrownTrimGlow", (14.2, 0.4, 0.6), (-2.5, 0.2, spire_base_z + 23.0), cyan_mat, rotation=(0.0, -0.24, 0.0))

    # Cantilevered Landing Pad at Floor 80
    pad_z = 79 * FLOOR_H
    add_box("LandingPadDeck", (18.0, 24.0, 0.9), (0.0, -23.0, pad_z + 0.1), titanium_mat)
    add_box("LandingPadEdgeGlow", (18.4, 0.35, 0.3), (0.0, -35.0, pad_z + 0.25), cyan_mat)
    add_box("LandingPadStrutL", (1.2, 22.0, 1.4), (-6.2, -20.5, pad_z - 1.8), titanium_mat, rotation=(-0.18, 0.0, 0.0))
    add_box("LandingPadStrutR", (1.2, 22.0, 1.4), (6.2, -20.5, pad_z - 1.8), titanium_mat, rotation=(-0.18, 0.0, 0.0))

    # Subtle aviation ring beacon on the pad
    bpy.ops.mesh.primitive_torus_add(
        major_radius=6.2, minor_radius=0.14, location=(0.0, -25.0, pad_z + 0.62)
    )
    ring = bpy.context.active_object
    ring.name = "LandingPadRing"
    ring.data.materials.append(cyan_mat)


def export_glb(output_dir: str, filename: str):
    os.makedirs(output_dir, exist_ok=True)
    path = os.path.join(output_dir, filename)
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
    )
    print(f"Exported {path}")


def main():
    args = parse_args()
    clear_scene()
    build_tower_shell()
    export_glb(args.output, "velta_tower_shell.glb")


if __name__ == "__main__":
    main()
