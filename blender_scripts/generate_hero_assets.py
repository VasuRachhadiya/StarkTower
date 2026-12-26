"""
Velta Tower Hero Assets Procedural Generator (Blender Python / bpy)
Exports original Draco-compressed .glb models for:
  - velta_signage.glb
  - horizon_crest.glb
  - vtol_interceptor.glb
  - pulse_reactor.glb
  - exo_suit_bay.glb
  - robo_arm.glb

Usage:
    blender --background --python blender_scripts/generate_hero_assets.py -- --output public/models
"""
import argparse
import math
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


def make_mat(name, color, metallic=0.3, roughness=0.35, emission=None, strength=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if emission and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = strength
    return mat


def export_glb(output_dir, name):
    os.makedirs(output_dir, exist_ok=True)
    path = os.path.join(output_dir, name)
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
    )
    print(f"Exported {path}")


def build_velta_signage(out):
    reset_scene()
    mat = make_mat("VeltaGlow", (0.85, 0.97, 1.0), metallic=0.2, roughness=0.1, emission=(0.2, 0.85, 1.0), strength=6.0)
    bpy.ops.object.text_add(location=(-9.5, 0.0, 0.0), rotation=(math.pi / 2, 0.0, 0.0))
    txt = bpy.context.active_object
    txt.data.body = "V E L T A"
    txt.data.size = 4.2
    txt.data.extrude = 0.45
    txt.data.bevel_depth = 0.08
    txt.data.materials.append(mat)
    bpy.ops.object.convert(target="MESH")
    export_glb(out, "velta_signage.glb")


def build_horizon_crest(out):
    reset_scene()
    metal = make_mat("HorizonSteel", (0.2, 0.25, 0.34), metallic=0.9, roughness=0.22)
    glow = make_mat("HorizonGlow", (0.2, 0.85, 1.0), emission=(0.2, 0.85, 1.0), strength=5.0)
    bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=4.2, depth=0.6, rotation=(math.pi / 2, 0.0, 0.0))
    bpy.context.active_object.data.materials.append(metal)
    bpy.ops.object.text_add(location=(-2.2, 0.0, -2.4), rotation=(math.pi / 2, 0.0, 0.0))
    h_txt = bpy.context.active_object
    h_txt.data.body = "H"
    h_txt.data.size = 7.4
    h_txt.data.extrude = 0.45
    h_txt.data.materials.append(glow)
    bpy.ops.object.convert(target="MESH")
    export_glb(out, "horizon_crest.glb")


def build_vtol_interceptor(out):
    reset_scene()
    hull = make_mat("VtolHull", (0.14, 0.18, 0.24), metallic=0.78, roughness=0.32)
    canopy = make_mat("VtolCanopy", (0.06, 0.18, 0.28), metallic=0.9, roughness=0.06)
    thruster = make_mat("VtolGlow", (0.3, 0.85, 1.0), emission=(0.3, 0.85, 1.0), strength=7.0)

    def box(name, s, loc, m, rot=(0, 0, 0)):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
        o = bpy.context.active_object
        o.name = name
        o.scale = s
        bpy.ops.object.transform_apply(scale=True)
        o.data.materials.append(m)

    box("Fuselage", (3.2, 10.5, 2.0), (0, 0, 1.4), hull)
    box("Nose", (2.2, 3.8, 1.3), (0, -6.2, 1.25), hull, rot=(-0.15, 0, 0))
    box("Cockpit", (1.9, 2.6, 0.9), (0, -4.6, 2.15), canopy, rot=(-0.22, 0, 0))
    for side in (-1, 1):
        box(f"Wing_{side}", (6.2, 3.2, 0.35), (side * 4.5, 0.6, 1.6), hull, rot=(0, 0, side * -0.18))
        box(f"Nacelle_{side}", (1.6, 4.6, 1.1), (side * 2.6, 2.0, 1.45), hull)
        box(f"Thruster_{side}", (1.1, 0.25, 0.7), (side * 2.6, 4.35, 1.45), thruster)
        box(f"TailFin_{side}", (0.3, 2.4, 2.2), (side * 1.4, 4.4, 2.8), hull, rot=(0, side * 0.25, 0))
    export_glb(out, "vtol_interceptor.glb")


def build_pulse_reactor(out):
    reset_scene()
    steel = make_mat("ReactorSteel", (0.2, 0.24, 0.3), metallic=0.9, roughness=0.25)
    core = make_mat("ReactorCore", (0.7, 0.98, 1.0), emission=(0.15, 0.92, 1.0), strength=12.0)

    bpy.ops.mesh.primitive_torus_add(major_radius=3.4, minor_radius=0.55, location=(0, 0, 2.4))
    bpy.context.active_object.data.materials.append(core)
    bpy.ops.mesh.primitive_torus_add(major_radius=4.3, minor_radius=0.28, location=(0, 0, 2.4))
    bpy.context.active_object.data.materials.append(steel)
    bpy.ops.mesh.primitive_cylinder_add(radius=1.4, depth=2.6, location=(0, 0, 2.4))
    bpy.context.active_object.data.materials.append(core)
    for i in range(10):
        ang = (2.0 * math.pi * i) / 10.0
        bpy.ops.mesh.primitive_cube_add(
            size=1.0,
            location=(math.cos(ang) * 3.4, math.sin(ang) * 3.4, 2.4),
            rotation=(0, 0, ang),
        )
        c = bpy.context.active_object
        c.scale = (0.7, 0.45, 1.35)
        bpy.ops.object.transform_apply(scale=True)
        c.data.materials.append(steel)
    export_glb(out, "pulse_reactor.glb")


def build_exo_suit_bay(out):
    reset_scene()
    bay = make_mat("SuitBay", (0.14, 0.17, 0.22), metallic=0.85, roughness=0.25)
    blue = make_mat("SuitAero", (0.04, 0.42, 0.72), metallic=0.88, roughness=0.22)
    silver = make_mat("SuitAlloy", (0.78, 0.82, 0.88), metallic=0.92, roughness=0.18)
    glow = make_mat("SuitCore", (0.7, 0.96, 1.0), emission=(0.4, 0.95, 1.0), strength=8.0)

    for idx in range(7):
        x = (idx - 3) * 2.1
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(x, 0.0, 1.5))
        b = bpy.context.active_object
        b.scale = (1.6, 1.1, 3.0)
        bpy.ops.object.transform_apply(scale=True)
        b.data.materials.append(bay)
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(x, -0.05, 1.35))
        torso = bpy.context.active_object
        torso.scale = (0.58, 0.34, 0.72)
        bpy.ops.object.transform_apply(scale=True)
        torso.data.materials.append(blue if idx > 0 else bay)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.19, location=(x, -0.05, 2.02))
        head = bpy.context.active_object
        head.data.materials.append(silver if idx > 0 else bay)
        bpy.ops.mesh.primitive_cylinder_add(radius=0.07, depth=0.06, location=(x, -0.24, 1.48), rotation=(math.pi / 2, 0, 0))
        bpy.context.active_object.data.materials.append(glow)
    export_glb(out, "exo_suit_bay.glb")


def build_robo_arm(out):
    reset_scene()
    steel = make_mat("RobotSteel", (0.58, 0.62, 0.66), metallic=0.88, roughness=0.28)
    accent = make_mat("RobotAmber", (0.95, 0.56, 0.1), metallic=0.4, roughness=0.35)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.42, depth=0.28, location=(0, 0, 0.14))
    bpy.context.active_object.data.materials.append(steel)
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, 0.8), rotation=(0.25, 0, 0))
    arm1 = bpy.context.active_object
    arm1.scale = (0.18, 0.18, 1.25)
    bpy.ops.object.transform_apply(scale=True)
    arm1.data.materials.append(accent)
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, -0.45, 1.55), rotation=(0.95, 0, 0))
    arm2 = bpy.context.active_object
    arm2.scale = (0.14, 0.14, 1.1)
    bpy.ops.object.transform_apply(scale=True)
    arm2.data.materials.append(steel)
    export_glb(out, "robo_arm.glb")


def main():
    args = parse_args()
    build_velta_signage(args.output)
    build_horizon_crest(args.output)
    build_vtol_interceptor(args.output)
    build_pulse_reactor(args.output)
    build_exo_suit_bay(args.output)
    build_robo_arm(args.output)


if __name__ == "__main__":
    main()
