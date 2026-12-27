"""Build the hero-render stage around the imported Dingtang Library GLB.

Run inside the live Blender GUI through the Blender MCP bridge:

    mcp__blender__execute_blender_code:
        exec(compile(open(r"...\\mcp_studio_scene.py", encoding="utf-8").read(),
                     "mcp_studio_scene.py", "exec"))

The script keeps the imported LIB_* meshes, adds plaza / pool / ginkgo trees /
sky / lights / cameras as ST_* objects, tunes the library materials for Cycles,
and configures the GPU renderer.  The render calls live in a separate step so
that cameras can be iterated on without rebuilding the stage.
"""

import math
import os

import bpy
from mathutils import Vector

ROOT = r"C:\Users\21656\Desktop\projects\lsnu-suji-campus"
GLB = os.path.join(ROOT, "src", "assets", "library.glb")

scene = bpy.context.scene
bpy.context.window.scene = scene


# ---------------------------------------------------------------------------
# helpers
# ---------------------------------------------------------------------------
def srgb(hex_value, alpha=1.0):
    h = hex_value.lstrip("#")
    rgb = [int(h[i : i + 2], 16) / 255.0 for i in (0, 2, 4)]
    lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb]
    return (lin[0], lin[1], lin[2], alpha)


def nodes_of(mat):
    mat.use_nodes = True
    return mat.node_tree.nodes, mat.node_tree.links


def principled(mat):
    return next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")


def set_principled(mat, **kw):
    n = principled(mat)
    for k, v in kw.items():
        n.inputs[k].default_value = v


def new_mat(name, color, metallic=0.0, roughness=0.5, **kw):
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs[0], out.inputs["Surface"])
    bsdf.inputs["Base Color"].default_value = srgb(color)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    for k, v in kw.items():
        bsdf.inputs[k].default_value = v
    return mat


def add_box(name, loc, size, mat, bevel=0.0, segments=2):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc)
    ob = bpy.context.active_object
    ob.name = name
    ob.data.name = name
    ob.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    ob.data.materials.append(mat)
    if bevel > 0:
        mod = ob.modifiers.new("SoftEdges", "BEVEL")
        mod.width = bevel
        mod.segments = segments
        mod.limit_method = "ANGLE"
    return ob


def add_plane(name, loc, size_xy, mat):
    bpy.ops.mesh.primitive_plane_add(size=1.0, location=loc)
    ob = bpy.context.active_object
    ob.name = name
    ob.data.name = name
    ob.scale = (size_xy[0], size_xy[1], 1.0)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    ob.data.materials.append(mat)
    return ob


def add_cylinder(name, loc, radius, depth, mat, vertices=16):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=loc)
    ob = bpy.context.active_object
    ob.name = name
    ob.data.name = name
    ob.data.materials.append(mat)
    return ob


def add_ico(name, loc, radius, mat, scale=(1, 1, 1), subdiv=2):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=subdiv, radius=radius, location=loc)
    ob = bpy.context.active_object
    ob.name = name
    ob.data.name = name
    ob.scale = scale
    ob.data.materials.append(mat)
    # faceted ginkgo crowns echo the low-poly language of the campus web scene
    for poly in ob.data.polygons:
        poly.use_smooth = False
    return ob


def add_area(name, loc, target, energy, color, size):
    data = bpy.data.lights.new(name, "AREA")
    data.energy = energy
    data.color = color
    data.shape = "DISK"
    data.size = size
    ob = bpy.data.objects.new(name, data)
    scene.collection.objects.link(ob)
    ob.location = loc
    direction = Vector(target) - Vector(loc)
    ob.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    return ob


def add_cam(name, loc, target, lens):
    data = bpy.data.cameras.new(name)
    data.lens = lens
    data.sensor_width = 36
    data.clip_start = 0.1
    data.clip_end = 2000
    ob = bpy.data.objects.new(name, data)
    scene.collection.objects.link(ob)
    ob.location = loc
    direction = Vector(target) - Vector(loc)
    ob.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    return ob


# ---------------------------------------------------------------------------
# 1. Start from the imported GLB / clear our previous studio pass
# ---------------------------------------------------------------------------
lib_objects = [o for o in scene.objects if o.type == "MESH" and o.name.startswith("LIB_")]
if not lib_objects or "LIB_WhiteStone" not in bpy.data.objects:
    bpy.ops.import_scene.gltf(filepath=GLB)
    lib_objects = [o for o in bpy.context.selected_objects if o.type == "MESH" and o.name.startswith("LIB_")]

for o in list(scene.objects):
    if o not in lib_objects:
        bpy.data.objects.remove(o, do_unlink=True)

# drop orphaned previous studio data
for m in list(bpy.data.materials):
    if m.name.startswith("ST_") and m.users == 0:
        bpy.data.materials.remove(m)


# ---------------------------------------------------------------------------
# 2. Cycles render and GPU configuration
# ---------------------------------------------------------------------------
scene.render.engine = "CYCLES"
prefs = bpy.context.preferences.addons["cycles"].preferences
device_ok = False
for dev_type in ("OPTIX", "CUDA"):
    try:
        prefs.compute_device_type = dev_type
        prefs.refresh_devices()
        for d in prefs.devices:
            d.use = d.type == dev_type
        if any(d.use for d in prefs.devices):
            device_ok = True
            break
    except Exception as exc:  # noqa: BLE001
        print("Device type failed", dev_type, exc)
print("ST_DEVICE_TYPE", prefs.compute_device_type, "ok", device_ok, [(d.name, d.use) for d in prefs.devices])
scene.cycles.device = "GPU" if device_ok else "CPU"
scene.cycles.samples = 160
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = 0.012
scene.cycles.use_denoising = True
try:
    scene.cycles.denoiser = "OPENIMAGEDENOISE"
except Exception as exc:  # noqa: BLE001
    print("Denoiser fallback", exc)
scene.cycles.max_bounces = 8
scene.cycles.glossy_bounces = 6
scene.cycles.transmission_bounces = 4
try:
    scene.cycles.use_light_tree = True
except Exception as exc:  # noqa: BLE001
    print("light tree", exc)
scene.render.film_transparent = False
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGB"
scene.render.image_settings.color_depth = "8"
scene.render.image_settings.compression = 30
scene.render.resolution_x = 1920
scene.render.resolution_y = 1080
scene.render.resolution_percentage = 100
scene.render.fps = 24

for vt in ("AgX", "Filmic", "Standard"):
    try:
        scene.view_settings.view_transform = vt
        print("ST_VIEW_TRANSFORM", vt)
        break
    except Exception as exc:  # noqa: BLE001
        print("view transform failed", vt, exc)
for look in ("AgX - Medium High Contrast", "AgX - Punchy", "Medium High Contrast", "None"):
    try:
        scene.view_settings.look = look
        print("ST_LOOK", look)
        break
    except Exception as exc:  # noqa: BLE001
        print("look failed", look)
scene.view_settings.exposure = -0.05
scene.view_settings.gamma = 1.0


# ---------------------------------------------------------------------------
# 3. Material tuning for the daylight Cycles hero render
# ---------------------------------------------------------------------------
LIB = bpy.data.materials
set_principled(LIB["LIB_WhiteStone"], **{"Base Color": srgb("#E9E6DE"), "Metallic": 0.02, "Roughness": 0.55})
set_principled(LIB["LIB_Louver"], **{"Base Color": srgb("#F3F0E7"), "Metallic": 0.05, "Roughness": 0.42, "Emission Strength": 0.0})
set_principled(LIB["LIB_SlateFascia"], **{"Base Color": srgb("#2F3945"), "Metallic": 0.25, "Roughness": 0.42})
set_principled(LIB["LIB_RoofTop"], **{"Base Color": srgb("#53606A"), "Metallic": 0.18, "Roughness": 0.58})
set_principled(LIB["LIB_Soffit"], **{"Base Color": srgb("#B8BAB6"), "Metallic": 0.15, "Roughness": 0.5, "Emission Strength": 0.0})
set_principled(LIB["LIB_SoffitRib"], **{"Base Color": srgb("#8D9498"), "Metallic": 0.15, "Roughness": 0.52, "Emission Strength": 0.0})
set_principled(LIB["LIB_Sign"], **{"Base Color": srgb("#F2F3EF"), "Metallic": 0.22, "Roughness": 0.26, "Emission Strength": 0.22})
set_principled(LIB["LIB_Frame"], **{"Base Color": srgb("#6C8799"), "Metallic": 0.3, "Roughness": 0.34, "Emission Strength": 0.0})
set_principled(LIB["LIB_Bronze"], **{"Base Color": srgb("#7A6448"), "Metallic": 0.55, "Roughness": 0.32})
set_principled(LIB["LIB_DarkReveal"], **{"Base Color": srgb("#202831"), "Metallic": 0.2, "Roughness": 0.5})
set_principled(LIB["LIB_Foliage"], **{"Base Color": srgb("#6F8D4C"), "Roughness": 0.86})
set_principled(LIB["LIB_GreenBed"], **{"Base Color": srgb("#5A7B45"), "Roughness": 0.9})

set_principled(
    LIB["LIB_GlassBlue"],
    **{
        "Base Color": srgb("#4C6E8C"),
        "Metallic": 0.5,
        "Roughness": 0.065,
        "IOR": 1.5,
        "Coat Weight": 0.35,
        "Coat Roughness": 0.03,
        "Emission Color": srgb("#FFD59A"),
        "Emission Strength": 0.0,
    },
)
set_principled(
    LIB["LIB_GlassDeep"],
    **{
        "Base Color": srgb("#2E4C61"),
        "Metallic": 0.42,
        "Roughness": 0.08,
        "Coat Weight": 0.25,
        "Coat Roughness": 0.04,
        "Emission Color": srgb("#FFD28A"),
        "Emission Strength": 0.12,
    },
)
set_principled(
    LIB["LIB_GlassDoor"],
    **{
        "Base Color": srgb("#4B3B24"),
        "Metallic": 0.25,
        "Roughness": 0.16,
        "Emission Color": srgb("#FFC27A"),
        "Emission Strength": 0.42,
    },
)


# ---------------------------------------------------------------------------
# 4. Backdrop: gradient sky + warm sun + soft cool fill
# ---------------------------------------------------------------------------
world = bpy.data.worlds.get("ST_SkyWorld") or bpy.data.worlds.new("ST_SkyWorld")
scene.world = world
world.use_nodes = True
nt = world.node_tree
nt.nodes.clear()
out = nt.nodes.new("ShaderNodeOutputWorld")
bg = nt.nodes.new("ShaderNodeBackground")
tc = nt.nodes.new("ShaderNodeTexCoord")
sep = nt.nodes.new("ShaderNodeSeparateXYZ")
ramp = nt.nodes.new("ShaderNodeValToRGB")
nt.links.new(tc.outputs["Generated"], sep.inputs[0])
nt.links.new(sep.outputs["Z"], ramp.inputs["Fac"])
nt.links.new(ramp.outputs["Color"], bg.inputs["Color"])
nt.links.new(bg.outputs[0], out.inputs["Surface"])
cr = ramp.color_ramp
cr.interpolation = "EASE"
E = cr.elements
E[0].position = 0.0
E[0].color = srgb("#F0DDCA")
E[1].position = 0.8
E[1].color = srgb("#22528F")
for pos, col in (
    (0.022, "#D2DFEC"),
    (0.07, "#93B9DC"),
    (0.19, "#5F95C7"),
    (0.45, "#3470AF"),
):
    el = E.new(pos)
    el.color = srgb(col)
bg.inputs["Strength"].default_value = 0.7

sun_data = bpy.data.lights.new("ST_Sun", "SUN")
sun_data.energy = 4.8
sun_data.color = (1.0, 0.88, 0.74)
sun_data.angle = math.radians(1.1)
sun = bpy.data.objects.new("ST_Sun", sun_data)
scene.collection.objects.link(sun)
sun.location = (-40, -52, 52)
sun.rotation_euler = (Vector((0, 0, 7)) - sun.location).to_track_quat("-Z", "Y").to_euler()

add_area("ST_FillCool", (30, -38, 20), (0, 0, 9), 480, (0.78, 0.88, 1.0), 20)
add_area("ST_FrontBounce", (-4, -44, 6), (0, -10, 10), 150, (1.0, 0.91, 0.80), 16)


# ---------------------------------------------------------------------------
# 5. Plaza, reflecting pool, lawns, paving inlays
# ---------------------------------------------------------------------------
plaza = new_mat("ST_PlazaStone", "#C8C3B9", roughness=0.5)
pn, pl = nodes_of(plaza)
pbsdf = principled(plaza)
noise = pn.new("ShaderNodeTexNoise")
noise.inputs["Scale"].default_value = 0.35
noise.inputs["Detail"].default_value = 5.0
noise.inputs["Roughness"].default_value = 0.6
tc2 = pn.new("ShaderNodeTexCoord")
pl.new(tc2.outputs["Object"], noise.inputs["Vector"])
ramp2 = pn.new("ShaderNodeValToRGB")
pl.new(noise.outputs["Fac"], ramp2.inputs["Fac"])
ramp2.color_ramp.elements[0].position = 0.3
ramp2.color_ramp.elements[0].color = srgb("#BDB8AE")
ramp2.color_ramp.elements[1].position = 0.72
ramp2.color_ramp.elements[1].color = srgb("#D3CEC4")
pl.new(ramp2.outputs["Color"], pbsdf.inputs["Base Color"])
bump_n = pn.new("ShaderNodeBump")
bump_n.inputs["Strength"].default_value = 0.09
bump_n.inputs["Distance"].default_value = 0.08
noise2 = pn.new("ShaderNodeTexNoise")
noise2.inputs["Scale"].default_value = 4.5
noise2.inputs["Detail"].default_value = 3.0
pl.new(tc2.outputs["Object"], noise2.inputs["Vector"])
pl.new(noise2.outputs["Fac"], bump_n.inputs["Height"])
pl.new(bump_n.outputs["Normal"], pbsdf.inputs["Normal"])

ground = add_plane("ST_Ground", (0, 20, 0), (420, 420), plaza)

dark_stone = new_mat("ST_DarkGranite", "#62615E", roughness=0.42, metallic=0.05)
pool_mat = new_mat("ST_PoolWater", "#0F2B34", roughness=0.035, IOR=1.333)
pool_mat.node_tree.nodes  # noqa: B018
on, ol = nodes_of(pool_mat)
obs = principled(pool_mat)
obs.inputs["Coat Weight"].default_value = 0.6
obs.inputs["Coat Roughness"].default_value = 0.02
pnoise = on.new("ShaderNodeTexNoise")
pnoise.inputs["Scale"].default_value = 0.85
pnoise.inputs["Detail"].default_value = 2.0
pnoise.inputs["Roughness"].default_value = 0.55
pnoise.inputs["Distortion"].default_value = 0.25
ptc = on.new("ShaderNodeTexCoord")
ol.new(ptc.outputs["Object"], pnoise.inputs["Vector"])
pbump = on.new("ShaderNodeBump")
pbump.inputs["Strength"].default_value = 0.13
pbump.inputs["Distance"].default_value = 0.06
ol.new(pnoise.outputs["Fac"], pbump.inputs["Height"])
ol.new(pbump.outputs["Normal"], obs.inputs["Normal"])

# pool rim
px, py0, py1 = 20.8, -44.4, -28.4
ix, iy0, iy1 = 20.0, -43.6, -29.2
rim_top = 0.075
rim_h = rim_top / 2.0
add_box("ST_PoolRim_N", (0, (py1 + iy1) / 2, rim_h), (px * 2, py1 - iy1, rim_top), dark_stone, bevel=0.025)
add_box("ST_PoolRim_S", (0, (py0 + iy0) / 2, rim_h), (px * 2, iy0 - py0, rim_top), dark_stone, bevel=0.025)
add_box("ST_PoolRim_W", (-(px + ix) / 2, (iy0 + iy1) / 2, rim_h), (px - ix, iy1 - iy0, rim_top), dark_stone, bevel=0.025)
add_box("ST_PoolRim_E", ((px + ix) / 2, (iy0 + iy1) / 2, rim_h), (px - ix, iy1 - iy0, rim_top), dark_stone, bevel=0.025)
pool = add_plane("ST_PoolWaterPlane", (0, (iy0 + iy1) / 2, 0.045), (ix * 2, iy1 - iy0), pool_mat)
# dark basin walls give the water a readable depth at the rim
basin_mat = new_mat("ST_PoolBasin", "#1E2427", roughness=0.8)
add_box("ST_PoolBasinSlab", (0, (iy0 + iy1) / 2, 0.012), (ix * 2, iy1 - iy0, 0.02), basin_mat)

# dark stone inlays flanking the axis between the pool and the steps
inlay_mat = new_mat("ST_InlayStone", "#77736B", roughness=0.46)
for sx in (-1, 1):
    add_box(f"ST_AxisInlay{sx}", (sx * 5.5, -25.25, 0.012), (0.55, 5.7, 0.022), inlay_mat)
add_box("ST_AxisInlayCross", (0, -25.0, 0.011), (12.0, 0.45, 0.022), inlay_mat)

# lawns flanking the pool
lawn_mat = new_mat("ST_Lawn", "#6B8A4C", roughness=0.92)
ln, ll = nodes_of(lawn_mat)
lnoise = ln.new("ShaderNodeTexNoise")
lnoise.inputs["Scale"].default_value = 0.9
lnoise.inputs["Detail"].default_value = 4.0
ltc = ln.new("ShaderNodeTexCoord")
ll.new(ltc.outputs["Object"], lnoise.inputs["Vector"])
lramp = ln.new("ShaderNodeValToRGB")
ll.new(lnoise.outputs["Fac"], lramp.inputs["Fac"])
lramp.color_ramp.elements[0].position = 0.32
lramp.color_ramp.elements[0].color = srgb("#557B42")
lramp.color_ramp.elements[1].position = 0.7
lramp.color_ramp.elements[1].color = srgb("#7B9A58")
ll.new(lramp.outputs["Color"], principled(lawn_mat).inputs["Base Color"])
lbump = ln.new("ShaderNodeBump")
lbump.inputs["Strength"].default_value = 0.25
lbump.inputs["Distance"].default_value = 0.08
ll.new(lnoise.outputs["Fac"], lbump.inputs["Height"])
ll.new(lbump.outputs["Normal"], principled(lawn_mat).inputs["Normal"])

curb_mat = new_mat("ST_CurbStone", "#B6B1A6", roughness=0.58)
for sx in (-1, 1):
    cx = sx * 38.5
    add_box(f"ST_LawnCurb{sx}", (cx, -40.0, 0.045), (28.0, 22.0, 0.09), curb_mat, bevel=0.04)
    add_box(f"ST_LawnGrass{sx}", (cx, -40.0, 0.095), (27.2, 21.2, 0.06), lawn_mat, bevel=0.03)


# ---------------------------------------------------------------------------
# 6. Ginkgo trees on the lawns (low-poly crowns match the campus family)
# ---------------------------------------------------------------------------
trunk_mat = new_mat("ST_Trunk", "#6A5140", roughness=0.82)
leaf_gold_a = new_mat("ST_LeafGoldA", "#D9A23A", roughness=0.75)
leaf_gold_b = new_mat("ST_LeafGoldB", "#E7B64E", roughness=0.72)
leaf_green = new_mat("ST_LeafGreen", "#668C4C", roughness=0.8)
leaf_green_dark = new_mat("ST_LeafGreenDark", "#48693D", roughness=0.82)


def tree(name, x, y, height=6.8, crown_r=2.2, leaf_mats=(leaf_gold_a, leaf_gold_b)):
    trunk_h = height * 0.52
    add_cylinder(name + "_Trunk", (x, y, trunk_h / 2.0), 0.20, trunk_h, trunk_mat, vertices=12)
    base_z = trunk_h + crown_r * 0.42
    offs = [
        (0, 0, 0.18, 1.0),
        (-0.42, -0.16, -0.18, 0.72),
        (0.40, 0.10, -0.08, 0.74),
        (0.06, 0.36, 0.26, 0.62),
        (-0.08, -0.34, 0.22, 0.58),
    ]
    for i, (ox, oy, oz, rs) in enumerate(offs):
        add_ico(
            f"{name}_Crown{i}",
            (x + ox * crown_r, y + oy * crown_r, base_z + oz * crown_r),
            crown_r * rs,
            leaf_mats[i % len(leaf_mats)],
            scale=(1.0, 1.0, 0.86),
            subdiv=2,
        )


# left lawn
for i, (x, y, h, r) in enumerate(
    [(-26.3, -33.6, 7.3, 2.2), (-31.8, -39.6, 6.3, 1.9), (-26.6, -44.8, 5.3, 1.65), (-38.4, -33.2, 8.0, 2.5), (-44.2, -43.2, 6.9, 2.1)]
):
    tree(f"ST_TreeL{i}", x, y, h, r, (leaf_gold_a, leaf_gold_b))
# right lawn
for i, (x, y, h, r) in enumerate(
    [(26.5, -33.8, 7.3, 2.2), (31.9, -39.8, 6.2, 1.85), (26.7, -44.8, 5.3, 1.62), (38.6, -33.0, 8.2, 2.55), (44.4, -43.0, 7.0, 2.1)]
):
    tree(f"ST_TreeR{i}", x, y, h, r, (leaf_gold_b, leaf_gold_a))
tree("ST_TreeAccentL", -34.0, -47.4, 5.4, 1.7, (leaf_gold_b, leaf_green))
tree("ST_TreeAccentR", 34.0, -47.2, 5.4, 1.7, (leaf_green, leaf_gold_b))

# low, rounded hedge strips along both sides of the plaza
hedge_mat = new_mat("ST_Hedge", "#48663F", roughness=0.86)
for sx in (-1, 1):
    add_box(f"ST_Hedge{sx}", (sx * 22.4, -36.4, 0.44), (1.15, 15.0, 0.82), hedge_mat, bevel=0.22, segments=4)


# ---------------------------------------------------------------------------
# 6b. Distant tree belt and soft Emei foothills to close the horizon
# ---------------------------------------------------------------------------
belt_mats = [
    new_mat("ST_BeltGreenA", "#506E50", roughness=0.9),
    new_mat("ST_BeltGreenB", "#617E5B", roughness=0.9),
    new_mat("ST_BeltGreenC", "#73875F", roughness=0.9),
]
belt_specs = [
    (-92, 44, 13, 7.5), (-74, 40, 11, 6.5), (-58, 50, 15, 8.0), (-42, 47, 12, 7.0),
    (-27, 52, 15, 8.0), (-10, 55, 13, 7.0), (7, 53, 14, 8.0), (24, 55, 13, 7.2),
    (42, 50, 15, 8.2), (58, 45, 12, 7.0), (76, 43, 13, 7.4), (93, 47, 14, 7.5),
    (-70, 70, 18, 10.0), (-34, 74, 20, 11.0), (4, 78, 19, 10.5), (40, 72, 21, 11.0), (80, 70, 18, 9.5),
]
for i, (x, y, hgt, rr) in enumerate(belt_specs):
    mat = belt_mats[i % 3]
    add_ico(f"ST_BeltCrown{i}", (x, y, hgt * 0.52), rr, mat, scale=(1.55, 1.0, 1.0), subdiv=2)
    if i < 12:
        add_cylinder(f"ST_BeltTrunk{i}", (x, y - 0.2, hgt * 0.27), 0.36, hgt * 0.54, trunk_mat, vertices=8)

hill_a = new_mat("ST_HillsFar", "#9FB8CA", roughness=1.0)
hill_b = new_mat("ST_HillsMid", "#8AA4B3", roughness=1.0)
for i, (x, y, rad, dep, colmat) in enumerate(
    [
        (-260, 360, 150, 68, hill_a), (-95, 390, 170, 84, hill_a), (90, 380, 155, 64, hill_a),
        (280, 360, 180, 76, hill_a), (-160, 285, 105, 40, hill_b), (-5, 305, 130, 46, hill_b),
        (170, 290, 120, 38, hill_b),
    ]
):
    bpy.ops.mesh.primitive_cone_add(vertices=9, radius1=rad, radius2=rad * 0.08, depth=dep, location=(x, y, dep * 0.5 - 1.0), rotation=(0, 0, math.radians(i * 23 + 7)))
    ob = bpy.context.active_object
    ob.name = f"ST_Hill{i}"
    ob.data.materials.append(colmat)
    for p in ob.data.polygons:
        p.use_smooth = False


# ---------------------------------------------------------------------------
# 7. Cameras
# ---------------------------------------------------------------------------
add_cam("ST_Cam_Hero", (11.0, -88.0, 18.5), (0.0, -2.5, 9.6), 31.0)
add_cam("ST_Cam_Front", (1.5, -50.0, 3.2), (0.0, -1.0, 10.1), 20.5)
add_cam("ST_Cam_ThreeQuarter", (13.0, -46.0, 9.4), (-1.5, -4.5, 11.2), 25.0)
add_cam("ST_Cam_Detail", (8.0, -36.0, 9.0), (-1.5, -8.0, 11.2), 30.0)
scene.camera = bpy.data.objects["ST_Cam_Hero"]

# save a .blend checkpoint alongside the imported geometry
os.makedirs(os.path.join(ROOT, "renders"), exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, "renders", "library_studio.blend"), compress=True)
print("ST_STAGE_READY", len(scene.objects), "objects")
