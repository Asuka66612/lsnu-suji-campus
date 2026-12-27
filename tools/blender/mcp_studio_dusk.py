"""Turn the daytime studio scene into a warm dusk variant.

Run inside the live Blender through Blender MCP *after* mcp_studio_scene.py.
Renders renders/library_dusk.png, saves renders/library_studio_dusk.blend.
Re-run mcp_studio_scene.py afterwards to restore the daylight scene.
"""

import math
import os
import time

import bpy
from mathutils import Vector

ROOT = r"C:\Users\21656\Desktop\projects\lsnu-suji-campus"
scene = bpy.context.scene


def srgb(hex_value, alpha=1.0):
    h = hex_value.lstrip("#")
    rgb = [int(h[i : i + 2], 16) / 255.0 for i in (0, 2, 4)]
    lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb]
    return (lin[0], lin[1], lin[2], alpha)


def principled(name):
    mat = bpy.data.materials[name]
    return next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")


# Dusk sky: warm horizon -> lavender -> deep indigo zenith
world = bpy.data.worlds["ST_SkyWorld"]
ramp = next(n for n in world.node_tree.nodes if n.type == "VALTORGB")
cr = ramp.color_ramp
while len(cr.elements) > 2:
    cr.elements.remove(cr.elements[-1])
E = cr.elements
E[0].position = 0.0
E[0].color = srgb("#F7AE78")
E[1].position = 1.0
E[1].color = srgb("#141F44")
for pos, col in (
    (0.028, "#EE957F"),
    (0.075, "#BE86A3"),
    (0.15, "#7A76AF"),
    (0.30, "#3C4E8A"),
    (0.55, "#222F62"),
):
    el = E.new(pos)
    el.color = srgb(col)
next(n for n in world.node_tree.nodes if n.type == "BACKGROUND").inputs["Strength"].default_value = 0.85

# low, warm sun from front-left; long soft shadows across the plaza
sun = bpy.data.objects["ST_Sun"]
sun.location = (-110, -34, 25)
sun.rotation_euler = (Vector((0, 0, 8)) - sun.location).to_track_quat("-Z", "Y").to_euler()
sun.data.energy = 2.8
sun.data.color = (1.0, 0.47, 0.22)
sun.data.angle = math.radians(1.8)

fill = bpy.data.objects["ST_FillCool"]
fill.data.energy = 320
fill.data.color = (0.5, 0.62, 1.0)
bounce = bpy.data.objects["ST_FrontBounce"]
bounce.data.energy = 90
bounce.data.color = (1.0, 0.72, 0.5)

scene.view_settings.exposure = 0.3

# warm, selectively lit facade glass behind the dark blue coating
n = principled("LIB_GlassBlue")
n.inputs["Base Color"].default_value = srgb("#334B66")
n.inputs["Metallic"].default_value = 0.42
n.inputs["Roughness"].default_value = 0.075
n.inputs["Emission Color"].default_value = srgb("#FFB65C")
n.inputs["Emission Strength"].default_value = 0.07

n = principled("LIB_GlassDeep")
n.inputs["Base Color"].default_value = srgb("#27394D")
n.inputs["Metallic"].default_value = 0.28
n.inputs["Roughness"].default_value = 0.09
n.inputs["Emission Color"].default_value = srgb("#FFC577")
n.inputs["Emission Strength"].default_value = 1.3

n = principled("LIB_GlassDoor")
n.inputs["Base Color"].default_value = srgb("#3B2B1A")
n.inputs["Emission Color"].default_value = srgb("#FFB45E")
n.inputs["Emission Strength"].default_value = 1.8

n = principled("LIB_Frame")
n.inputs["Base Color"].default_value = srgb("#2A3746")
n.inputs["Metallic"].default_value = 0.35
n.inputs["Roughness"].default_value = 0.32

n = principled("LIB_Sign")
n.inputs["Emission Color"].default_value = srgb("#FFF4DC")
n.inputs["Emission Strength"].default_value = 0.9

# soft warm light wash on the underside of the big roof
n = principled("LIB_Soffit")
n.inputs["Emission Color"].default_value = srgb("#FFD9A6")
n.inputs["Emission Strength"].default_value = 0.1
n = principled("LIB_SoffitRib")
n.inputs["Emission Color"].default_value = srgb("#E8AC74")
n.inputs["Emission Strength"].default_value = 0.05

scene.camera = bpy.data.objects["ST_Cam_Hero"]
scene.render.resolution_x = 1920
scene.render.resolution_y = 1080
scene.render.resolution_percentage = 100
scene.cycles.samples = 256
scene.cycles.adaptive_threshold = 0.008
out = os.path.join(ROOT, "renders", "library_dusk.png")
scene.render.filepath = out
t0 = time.time()
bpy.ops.render.render(write_still=True)
print("DUSK_DONE", round(time.time() - t0, 1), "s", os.path.getsize(out), "bytes")
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, "renders", "library_studio_dusk.blend"), compress=True)
print("DUSK_BLEND_SAVED")
