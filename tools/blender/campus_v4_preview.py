"""Quick Cycles look-dev preview for campus_v4_model.blend (also imports library.glb)."""
import math
import os
import sys
import time

import bpy
from mathutils import Vector

ROOT = r"C:\Users\21656\Desktop\projects\lsnu-suji-campus"
BLEND = os.path.join(ROOT, "renders", "campus_v4_model.blend")
LIB = os.path.join(ROOT, "src", "assets", "library.glb")
HDRI = os.path.join(ROOT, "tools", "assets", "library_v2", "hdri", "kloofendal_4k.hdr")
OUT = os.path.join(ROOT, "renders", "_v4_test.png")

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
VIEW = argv[0] if argv else "axis"
RES = int(argv[1]) if len(argv) > 1 else 1280
SAMPLES = int(argv[2]) if len(argv) > 2 else 64

bpy.ops.wm.open_mainfile(filepath=BLEND)
scene = bpy.context.scene

# --- import library at its site position ------------------------------------
before = set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=LIB)
new = [o for o in bpy.data.objects if o not in before]
for r in [o for o in new if o.parent is None]:
    r.location.x += -20.0
    r.location.y += -14.0
    r.location.z += 0.08

# --- simple ground ----------------------------------------------------------
gm = bpy.data.materials.new("PV_Ground")
gm.use_nodes = True
b = next(n for n in gm.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
b.inputs["Base Color"].default_value = (0.24, 0.28, 0.22, 1)
b.inputs["Roughness"].default_value = 0.9
bpy.ops.mesh.primitive_plane_add(size=900, location=(0, -40, -0.03))
g = bpy.context.active_object
g.name = "PV_Ground"
g.data.materials.append(gm)

# paved axis strip
pm = bpy.data.materials.new("PV_Paving")
pm.use_nodes = True
pb = next(n for n in pm.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
pb.inputs["Base Color"].default_value = (0.48, 0.47, 0.45, 1)
pb.inputs["Roughness"].default_value = 0.85
for (cx, cy, sx, sy) in [(-20, -70, 80, 60), (-20, -40, 34, 44), (-110, -56, 110, 30)]:
    bpy.ops.mesh.primitive_plane_add(size=1, location=(cx, cy, 0.005))
    p = bpy.context.active_object
    p.scale = (sx, sy, 1)
    p.data.materials.append(pm)

# --- world / HDRI -----------------------------------------------------------
world = bpy.data.worlds.new("PV_World")
scene.world = world
world.use_nodes = True
nt = world.node_tree
nt.nodes.clear()
bg = nt.nodes.new("ShaderNodeBackground")
outw = nt.nodes.new("ShaderNodeOutputWorld")
env = nt.nodes.new("ShaderNodeTexEnvironment")
env.image = bpy.data.images.load(HDRI)
tc = nt.nodes.new("ShaderNodeTexCoord")
mp = nt.nodes.new("ShaderNodeMapping")
mp.inputs["Rotation"].default_value = (0.0, 0.0, math.pi)
nt.links.new(tc.outputs["Generated"], mp.inputs["Vector"])
nt.links.new(mp.outputs["Vector"], env.inputs["Vector"])
nt.links.new(env.outputs[0], bg.inputs[0])
nt.links.new(bg.outputs[0], outw.inputs[0])
bg.inputs[1].default_value = 0.8
# sun from the south-west like the reference photos
sun_data = bpy.data.lights.new("PV_Sun", "SUN")
sun_data.energy = 3.6
sun_data.angle = math.radians(1.3)
sun = bpy.data.objects.new("PV_Sun", sun_data)
scene.collection.objects.link(sun)
sun.rotation_euler = (math.radians(52), math.radians(8), math.radians(148))

# --- camera helpers ---------------------------------------------------------
def make_cam(name, loc, target, lens=30.0):
    cd = bpy.data.cameras.new(name)
    cd.lens = lens
    cd.sensor_width = 36
    c = bpy.data.objects.new(name, cd)
    scene.collection.objects.link(c)
    c.location = loc
    d = Vector(target) - Vector(loc)
    c.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    return c


VIEWS = {
    # from the gate looking at the axis: 立德楼 (left) + library + 逸夫馆 (right)
    "axis": (make_cam("PV_Axis", (-20, -93.0, 13.0), (-21, -22, 10.5), 14.0), 1280),
    "gate": (make_cam("PV_Gate", (-20, -140, 6.0), (-20, -98, 9.0), 20), 1280),
    # 明理楼 twin towers from south-east
    "mingli": (make_cam("PV_Mingli", (-55, -114, 24), (-112, -56, 25), 26), 1280),
    # across the central garden (early aerial reconstruction angle)
    "aerial": (make_cam("PV_Aerial", (20, -168, 128), (-30, -28, 8), 22), 1280),
    "dorm": (make_cam("PV_Dorm", (20, -52, 34), (96, -4, 26), 22), 1280),
    "yunsheng": (make_cam("PV_Yunsheng", (-92, -2, 20), (-134, 35, 16), 22), 1280),
}

cam, _ = VIEWS[VIEW]
scene.camera = cam

# --- Cycles -----------------------------------------------------------------
scene.render.engine = "CYCLES"
prefs = bpy.context.preferences.addons["cycles"].preferences
device_ok = False
for dt in ("OPTIX", "CUDA"):
    try:
        prefs.compute_device_type = dt
        prefs.refresh_devices()
        for d in prefs.devices:
            d.use = (d.type == dt)
        if any(d.use for d in prefs.devices):
            device_ok = True
            break
    except Exception as exc:
        print("device", dt, exc)
scene.cycles.device = "GPU" if device_ok else "CPU"
scene.cycles.samples = SAMPLES
scene.cycles.use_adaptive_sampling = True
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 6
scene.cycles.diffuse_bounces = 3
scene.cycles.glossy_bounces = 4
scene.cycles.transparent_max_bounces = 8
scene.render.film_transparent = False
scene.render.resolution_x = RES
scene.render.resolution_y = int(RES * 9 / 16)
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGB"
scene.render.image_settings.compression = 40
for vt in ("AgX", "Filmic"):
    try:
        scene.view_settings.view_transform = vt
        break
    except Exception:
        pass
for look in ("AgX - Punchy", "AgX - Medium High Contrast", "Medium High Contrast", "None"):
    try:
        scene.view_settings.look = look
        break
    except Exception:
        pass
scene.view_settings.exposure = 0.35
scene.render.filepath = OUT
print("PV_RENDER", VIEW, scene.render.resolution_x, scene.render.resolution_y, "samples", SAMPLES)
t0 = time.time()
bpy.ops.render.render(write_still=True)
print("PV_DONE", round(time.time() - t0, 1), "s ->", OUT)
