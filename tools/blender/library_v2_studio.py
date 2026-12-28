"""Photoreal studio / plaza / planting / HDRI pass for Library v2.

Run inside live Blender through MCP after library_v2_build.py:
    exec(compile(open(r"...\library_v2_studio.py", encoding="utf-8").read(), "library_v2_studio.py", "exec"))

Sets up:
  * Poly Haven puresky HDRI (rotated so the sun sits front-left) for sky + reflections
  * PBR stone paving + grass from Poly Haven 1k maps
  * actual photo-inspired plaza inlays, raised lawns, curbs, lamp posts, flagpole
  * a procedural mature tree generator using Poly Haven jacaranda leaf atlas as alpha cards
    (lightweight ~300 cards + tapered branch tubes per tree, real leaf cut-outs)
  * Cycles OptiX GPU, AgX view transform, 1920x1080 camera rig
"""

import math
import os
import random
import time

import bpy
from mathutils import Vector, Euler, Quaternion
import numpy as np

ROOT = r"C:\Users\21656\Desktop\projects\lsnu-suji-campus"
ASSETS = os.path.join(ROOT, "tools", "assets", "library_v2")
TEX = os.path.join(ASSETS, "textures")
HDRI = os.path.join(ASSETS, "hdri", "kloofendal_4k.hdr")
RENDERS = os.path.join(ROOT, "renders")

scene = bpy.context.scene
t0 = time.time()

# remove previous studio collection, if any
old = bpy.data.collections.get("ST_Studio")
if old:
    for ob in list(old.objects):
        bpy.data.objects.remove(ob, do_unlink=True)
    bpy.data.collections.remove(old)
for m in list(bpy.data.materials):
    if m.name.startswith("ST_") or m.name in ("ENV_Paving", "ENV_Grass", "ENV_DarkStone", "ENV_LeafCard", "ENV_Bark"):
        bpy.data.materials.remove(m)
for im in list(bpy.data.images):
    if im.users == 0:
        bpy.data.images.remove(im)

ST = bpy.data.collections.new("ST_Studio")
scene.collection.children.link(ST)


def srgb(h, a=1.0):
    h = h.lstrip("#")
    rgb = [int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4)]
    lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb]
    return (lin[0], lin[1], lin[2], a)


def mat_simple(name, color, metallic=0.0, roughness=0.5, emission=None, emission_strength=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = srgb(color)
    b.inputs["Metallic"].default_value = metallic
    b.inputs["Roughness"].default_value = roughness
    if emission:
        b.inputs["Emission Color"].default_value = srgb(emission)
        b.inputs["Emission Strength"].default_value = emission_strength
    m.diffuse_color = srgb(color)
    return m


def load_img(path, noncolor=False):
    img = bpy.data.images.load(path, check_existing=True)
    if noncolor:
        img.colorspace_settings.name = "Non-Color"
    return img


def move_to_st(ob):
    for c in list(ob.users_collection):
        c.objects.unlink(ob)
    ST.objects.link(ob)


def add_cube(name, bounds, mat, bevel=0.0):
    x0, x1, y0, y1, z0, z1 = bounds
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))
    ob = bpy.context.active_object
    ob.name = name
    ob.scale = (x1 - x0, y1 - y0, z1 - z0)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    ob.data.materials.append(mat)
    if bevel > 0:
        mod = ob.modifiers.new("Bevel", "BEVEL")
        mod.width = bevel
        mod.segments = 2
        mod.limit_method = "ANGLE"
    move_to_st(ob)
    return ob


def add_plane(name, size, loc, mat):
    bpy.ops.mesh.primitive_plane_add(size=size, location=loc)
    ob = bpy.context.active_object
    ob.name = name
    ob.data.materials.append(mat)
    move_to_st(ob)
    return ob


def add_cylinder(name, loc, radius, depth, mat, vertices=16):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=loc)
    ob = bpy.context.active_object
    ob.name = name
    ob.data.materials.append(mat)
    for p in ob.data.polygons:
        p.use_smooth = True
    move_to_st(ob)
    return ob


# ---------------------------------------------------------------------------
# 1. HDRI world (Kloofendal 48d partly cloudy puresky, Poly Haven CC0)
# ---------------------------------------------------------------------------
world = bpy.data.worlds.get("ST_World_Sky") or bpy.data.worlds.new("ST_World_Sky")
scene.world = world
world.use_nodes = True
wn = world.node_tree.nodes
wl = world.node_tree.links
wn.clear()
out = wn.new("ShaderNodeOutputWorld")
bg = wn.new("ShaderNodeBackground")
env = wn.new("ShaderNodeTexEnvironment")
env.image = load_img(HDRI)
tc = wn.new("ShaderNodeTexCoord")
mp = wn.new("ShaderNodeMapping")
# The HDRI sun sits at az +34° (behind-right of our building); rotate by 180° -> front-left.
mp.inputs["Rotation"].default_value = (0.0, 0.0, math.pi)
wl.new(tc.outputs["Generated"], mp.inputs["Vector"])
wl.new(mp.outputs["Vector"], env.inputs["Vector"])
wl.new(env.outputs["Color"], bg.inputs["Color"])
wl.new(bg.outputs[0], out.inputs["Surface"])
bg.inputs["Strength"].default_value = 0.85

sun_data = bpy.data.lights.new("ST_Sun", "SUN")
sun_data.energy = 4.3
sun_data.color = (1.0, 0.92, 0.82)
sun_data.angle = math.radians(1.0)
sun = bpy.data.objects.new("ST_Sun", sun_data)
ST.objects.link(sun)
sun.location = (-62, -42, 80)
sun.rotation_euler = (Vector((0, 0, 8)) - sun.location).to_track_quat("-Z", "Y").to_euler()


# ---------------------------------------------------------------------------
# 2. PBR materials
# ---------------------------------------------------------------------------
def make_pbr(name, diff_file, nor_file=None, rough_file=None, scale=1.0, value=1.0, sat=1.0,
             rough_gain=1.0, normal_strength=1.0, texco='Object'):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bs = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bs.outputs[0], out.inputs["Surface"])
    txc = nt.nodes.new("ShaderNodeTexCoord")
    mapn = nt.nodes.new("ShaderNodeMapping")
    mapn.inputs["Scale"].default_value = (scale, scale, scale)
    nt.links.new(txc.outputs[texco], mapn.inputs["Vector"])
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = load_img(diff_file)
    nt.links.new(mapn.outputs[0], tex.inputs["Vector"])
    hs = nt.nodes.new("ShaderNodeHueSaturation")
    hs.inputs["Value"].default_value = value
    hs.inputs["Saturation"].default_value = sat
    nt.links.new(tex.outputs["Color"], hs.inputs["Color"])
    nt.links.new(hs.outputs["Color"], bs.inputs["Base Color"])
    if nor_file and os.path.exists(nor_file):
        nt_img = nt.nodes.new("ShaderNodeTexImage")
        nt_img.image = load_img(nor_file, noncolor=True)
        nt.links.new(mapn.outputs[0], nt_img.inputs["Vector"])
        nm = nt.nodes.new("ShaderNodeNormalMap")
        nm.inputs["Strength"].default_value = normal_strength
        nt.links.new(nt_img.outputs["Color"], nm.inputs["Color"])
        nt.links.new(nm.outputs["Normal"], bs.inputs["Normal"])
    if rough_file and os.path.exists(rough_file):
        rt_img = nt.nodes.new("ShaderNodeTexImage")
        rt_img.image = load_img(rough_file, noncolor=True)
        nt.links.new(mapn.outputs[0], rt_img.inputs["Vector"])
        mr = nt.nodes.new("ShaderNodeMath")
        mr.operation = "MULTIPLY"
        mr.inputs[1].default_value = rough_gain
        nt.links.new(rt_img.outputs["Color"], mr.inputs[0])
        nt.links.new(mr.outputs[0], bs.inputs["Roughness"])
    bs.inputs["Specular IOR Level"].default_value = 0.5
    return m


paving = make_pbr("ENV_Paving",
                  os.path.join(TEX, "large_grey_tiles_Diffuse_1k.jpg"),
                  os.path.join(TEX, "large_grey_tiles_nor_gl_1k.jpg"),
                  os.path.join(TEX, "large_grey_tiles_Rough_1k.jpg"),
                  scale=1.0 / 3.3, value=1.24, sat=0.55, rough_gain=1.05, normal_strength=0.9)
def make_grass_material():
    m = bpy.data.materials.new("ENV_Grass")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bs = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bs.outputs[0], out.inputs["Surface"])
    txc = nt.nodes.new("ShaderNodeTexCoord")
    mapn = nt.nodes.new("ShaderNodeMapping")
    mapn.inputs["Scale"].default_value = (1.0 / 1.55, 1.0 / 1.55, 1.0 / 1.55)
    nt.links.new(txc.outputs["Object"], mapn.inputs["Vector"])
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = load_img(os.path.join(TEX, "leafy_grass_Diffuse_1k.jpg"))
    nt.links.new(mapn.outputs[0], tex.inputs["Vector"])
    des = nt.nodes.new("ShaderNodeHueSaturation")
    des.inputs["Saturation"].default_value = 1.0
    des.inputs["Value"].default_value = 1.0
    nt.links.new(tex.outputs["Color"], des.inputs["Color"])
    mix = nt.nodes.new("ShaderNodeMixRGB")
    mix.blend_type = "MIX"
    mix.inputs[0].default_value = 0.62
    mix.inputs[2].default_value = srgb("#345224")
    nt.links.new(des.outputs["Color"], mix.inputs[1])
    fin = nt.nodes.new("ShaderNodeHueSaturation")
    fin.inputs["Saturation"].default_value = 1.18
    fin.inputs["Value"].default_value = 0.58
    nt.links.new(mix.outputs["Color"], fin.inputs["Color"])
    nt.links.new(fin.outputs["Color"], bs.inputs["Base Color"])
    nti = nt.nodes.new("ShaderNodeTexImage")
    nti.image = load_img(os.path.join(TEX, "leafy_grass_nor_gl_1k.jpg"), noncolor=True)
    nt.links.new(mapn.outputs[0], nti.inputs["Vector"])
    nm = nt.nodes.new("ShaderNodeNormalMap"); nm.inputs["Strength"].default_value = 1.1
    nt.links.new(nti.outputs["Color"], nm.inputs["Color"])
    nt.links.new(nm.outputs["Normal"], bs.inputs["Normal"])
    rti = nt.nodes.new("ShaderNodeTexImage")
    rti.image = load_img(os.path.join(TEX, "leafy_grass_Rough_1k.jpg"), noncolor=True)
    nt.links.new(mapn.outputs[0], rti.inputs["Vector"])
    nt.links.new(rti.outputs["Color"], bs.inputs["Roughness"])
    bs.inputs["Sheen Weight"].default_value = 0.15
    m.diffuse_color = srgb("#5E8B47")
    return m


grass = make_grass_material()
dark_stone = mat_simple("ENV_DarkStone", "#4C4F52", roughness=0.5, metallic=0.08)
# add subtle noise bump to dark stone
ds_bs = next(n for n in dark_stone.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
ds_n = dark_stone.node_tree.nodes.new("ShaderNodeTexNoise")
ds_n.inputs["Scale"].default_value = 8.0
ds_n.inputs["Detail"].default_value = 3.0
ds_b = dark_stone.node_tree.nodes.new("ShaderNodeBump")
ds_b.inputs["Strength"].default_value = 0.12
ds_b.inputs["Distance"].default_value = 0.02
dark_stone.node_tree.links.new(ds_n.outputs["Fac"], ds_b.inputs["Height"])
dark_stone.node_tree.links.new(ds_b.outputs["Normal"], ds_bs.inputs["Normal"])

light_curb = mat_simple("ENV_Curb", "#BEBAB0", roughness=0.62)
metal_dark = mat_simple("ENV_LampMetal", "#31383B", metallic=0.8, roughness=0.32)
lamp_diff = mat_simple("ENV_LampGlass", "#DEDCD0", roughness=0.25, emission="#FFF0D6", emission_strength=0.05)
pole_metal = mat_simple("ENV_PoleMetal", "#B4B9BC", metallic=0.85, roughness=0.28)
flag_red = mat_simple("ENV_FlagRed", "#C8151B", roughness=0.68)
next(n for n in flag_red.node_tree.nodes if n.type == "BSDF_PRINCIPLED").inputs["Sheen Weight"].default_value = 0.3
flag_yellow = mat_simple("ENV_FlagYellow", "#FFD424", roughness=0.6)


# ---------------------------------------------------------------------------
# 3. Ground plane, plaza inlays, lawns and curbs
# ---------------------------------------------------------------------------
ground = add_plane("ST_Ground", 460, (0, 10, 0), paving)
ground.location.z = 0.0

# central walkway nested rectangle inlays (from the frontal real photo)
def rect_border(name, half_w, y0, y1, width=0.46, mat=None, z=0.012, thick=0.016):
    # left / right strips
    add_cube(name + "_L", (-half_w, -half_w + width, y0, y1, 0, z + thick), mat or dark_stone, bevel=0.01)
    add_cube(name + "_R", (half_w - width, half_w, y0, y1, 0, z + thick), mat or dark_stone, bevel=0.01)
    add_cube(name + "_F", (-half_w, half_w, y0, y0 + width, 0, z + thick), mat or dark_stone, bevel=0.01)
    add_cube(name + "_B", (-half_w, half_w, y1 - width, y1, 0, z + thick), mat or dark_stone, bevel=0.01)


rect_border("ST_InlayOuter", 8.4, -50.5, -23.1, width=0.46)
rect_border("ST_InlayInner", 5.85, -47.4, -25.2, width=0.36)
# small paved bands across the apron in front of the stairs
for yy in (-22.95, -21.7):
    add_cube("ST_ApronEdge", (-12.6, 12.6, yy, yy + 0.16, 0, 0.018), dark_stone)

# raised lawns on both sides
for sx in (-1, 1):
    x0, x1 = sorted((sx * 10.55, sx * 37.5))
    y0, y1 = -54.0, -23.1
    # lawn box; top is a plane with grass map
    add_cube("ST_GrassBase" + str(sx), (x0, x1, y0, y1, 0.0, 0.11), grass)
    # stone curb along the inner and top edges
    add_cube("ST_CurbInner" + str(sx), (sx * 10.15 if sx > 0 else -10.55, sx * 10.55 if sx > 0 else -10.15, y0, y1, 0.0, 0.15),
             light_curb, bevel=0.02)
    add_cube("ST_CurbTop" + str(sx), (x0, x1, -23.5, -23.1, 0.0, 0.15), light_curb, bevel=0.02)
    add_cube("ST_CurbOuter" + str(sx), (x1 - 0.25 if sx > 0 else x0, x1 if sx > 0 else x0 + 0.25, y0, y1, 0.0, 0.15),
             light_curb, bevel=0.02)


# ---------------------------------------------------------------------------
# 4. Leaf-card materials (Poly Haven jacaranda leaf atlas, CC0)
# ---------------------------------------------------------------------------
def make_leaf_material(name, hue=0.0, sat=1.0, value=1.0, alpha_cut=0.45, rough=0.55):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bs = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bs.outputs[0], out.inputs["Surface"])
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = load_img(os.path.join(TEX, "jacaranda_leaves_diff_1k.jpg"))
    hs = nt.nodes.new("ShaderNodeHueSaturation")
    hs.inputs["Hue"].default_value = hue
    hs.inputs["Saturation"].default_value = sat
    hs.inputs["Value"].default_value = value
    nt.links.new(tex.outputs["Color"], hs.inputs["Color"])
    nt.links.new(hs.outputs["Color"], bs.inputs["Base Color"])
    ta = nt.nodes.new("ShaderNodeTexImage")
    ta.image = load_img(os.path.join(TEX, "jacaranda_leaves_alpha_1k.jpg"), noncolor=True)
    # hard-ish alpha cutout: smoothstep around threshold using Math nodes
    mr = nt.nodes.new("ShaderNodeMath")
    mr.operation = "GREATER_THAN"
    mr.inputs[1].default_value = alpha_cut
    nt.links.new(ta.outputs["Color"], mr.inputs[0])
    nt.links.new(mr.outputs[0], bs.inputs["Alpha"])
    bs.inputs["Roughness"].default_value = rough
    bs.inputs["Specular IOR Level"].default_value = 0.35
    try:
        m.surface_render_method = "DITHERED"
    except Exception:
        pass
    m.use_backface_culling = False
    return m


leaf_tree = make_leaf_material("ENV_LeafTree", hue=0.49, sat=1.08, value=0.64, alpha_cut=0.42, rough=0.58)
leaf_hedge = make_leaf_material("ENV_LeafHedge", hue=0.49, sat=1.05, value=0.58, alpha_cut=0.4, rough=0.6)

bark = bpy.data.materials.new("ENV_Bark")
bark.use_nodes = True
bn = next(n for n in bark.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
bn.inputs["Base Color"].default_value = srgb("#514234")
bn.inputs["Roughness"].default_value = 0.82
btc = bark.node_tree.nodes.new("ShaderNodeTexCoord")
bmp = bark.node_tree.nodes.new("ShaderNodeMapping")
bmp.inputs["Scale"].default_value = (0.7, 0.7, 0.7)
bti = bark.node_tree.nodes.new("ShaderNodeTexImage")
bti.image = load_img(os.path.join(TEX, "jacaranda_trunk_diff_1k.jpg"))
bark.node_tree.links.new(btc.outputs["Object"], bmp.inputs["Vector"])
bark.node_tree.links.new(bmp.outputs[0], bti.inputs["Vector"])
bh = bark.node_tree.nodes.new("ShaderNodeHueSaturation")
bh.inputs["Saturation"].default_value = 0.7
bh.inputs["Value"].default_value = 0.65
bark.node_tree.links.new(bti.outputs["Color"], bh.inputs["Color"])
bark.node_tree.links.new(bh.outputs["Color"], bn.inputs["Base Color"])
bbump = bark.node_tree.nodes.new("ShaderNodeBump")
bbump.inputs["Strength"].default_value = 0.35
bbump.inputs["Distance"].default_value = 0.05
bark.node_tree.links.new(bti.outputs["Color"], bbump.inputs["Height"])
bark.node_tree.links.new(bbump.outputs["Normal"], bn.inputs["Normal"])


# ---------------------------------------------------------------------------
# 5. Procedural trees: tapered tube branches + alpha-cutout leaf cards
# ---------------------------------------------------------------------------
def add_tube_polyline(verts, faces, pts, radii, sides=6):
    n = len(pts)
    ring_starts = []
    for i, p in enumerate(pts):
        if i == 0:
            tan = pts[1] - pts[0]
        elif i == n - 1:
            tan = pts[-1] - pts[-2]
        else:
            tan = pts[i + 1] - pts[i - 1]
        if tan.length < 1e-6:
            tan = Vector((0, 0, 1))
        tan.normalize()
        ref = Vector((0, 0, 1)) if abs(tan.z) < 0.9 else Vector((1, 0, 0))
        u = tan.cross(ref).normalized()
        v = tan.cross(u).normalized()
        start = len(verts)
        ring_starts.append(start)
        for k in range(sides):
            a = 2 * math.pi * k / sides
            q = p + u * (math.cos(a) * radii[i]) + v * (math.sin(a) * radii[i])
            verts.append((q.x, q.y, q.z))
    for i in range(n - 1):
        a0 = ring_starts[i]; a1 = ring_starts[i + 1]
        for k in range(sides):
            k2 = (k + 1) % sides
            faces.append((a0 + k, a0 + k2, a1 + k2, a1 + k))
    # tip cap
    last = ring_starts[-1]
    tip_index = len(verts)
    verts.append((pts[-1].x, pts[-1].y, pts[-1].z))
    for k in range(sides):
        faces.append((last + k, last + (k + 1) % sides, tip_index))


def grow_tree(x, y, height, spread, seed, leaf_mat, name_prefix, trunk_frac=0.36,
              n_primary=5, sides=6, cards_per_anchor=13):
    rng = random.Random(seed)
    base = Vector((x, y, 0))
    trunk_h = height * trunk_frac
    r0 = 0.030 * height * (0.9 + 0.2 * rng.random())
    lean = Vector((rng.uniform(-0.22, 0.22), rng.uniform(-0.22, 0.22), 0))
    trunk_pts = []
    trunk_rad = []
    for f, rr in ((0.0, 1.15), (0.35, 0.98), (0.7, 0.82), (1.0, 0.66)):
        p = base + Vector((lean.x * f * spread, lean.y * f * spread, trunk_h * f))
        p.x += rng.uniform(-0.04, 0.04) * spread
        p.y += rng.uniform(-0.04, 0.04) * spread
        trunk_pts.append(p)
        trunk_rad.append(r0 * rr)
    branches = [(trunk_pts, trunk_rad)]
    anchors = []
    top = trunk_pts[-1].copy()

    for i in range(n_primary):
        az = 2 * math.pi * i / n_primary + rng.uniform(-0.35, 0.35)
        elev = rng.uniform(0.42, 0.95)  # radians above horizontal for initial direction
        length = height * rng.uniform(0.34, 0.48) * (0.8 + 0.3 * spread)
        start = top + Vector((0, 0, -rng.uniform(0.0, trunk_h * 0.18)))
        pts = [start]
        radii = [r0 * 0.58]
        for k in range(1, 4):
            elev += rng.uniform(0.10, 0.25)  # bend upward toward the tips
            az += rng.uniform(-0.15, 0.15)
            d = Vector((math.cos(az) * math.cos(elev), math.sin(az) * math.cos(elev), math.sin(elev)))
            pts.append(pts[-1] + d * (length / 3.0))
            radii.append(radii[-1] * (0.68 if k < 2 else 0.48))
        branches.append((pts, radii))
        # leaf anchors on the outer half of primaries
        for f_i in (2, 3):
            anchors.append((pts[f_i].copy(), 0.9))
        # secondary branches
        for ts in (0.36, 0.66):
            # find point along primary at fraction ts
            fi = min(2, int(ts * 3))
            local = ts * 3 - fi
            p0 = pts[fi].lerp(pts[fi + 1], local)
            pdir = (pts[fi + 1] - pts[fi]).normalized()
            for q in range(2):
                a2 = az + rng.uniform(-1.05, 1.05)
                el2 = rng.uniform(0.25, 0.78)
                d2 = Vector((math.cos(a2) * math.cos(el2), math.sin(a2) * math.cos(el2), math.sin(el2)))
                l2 = length * rng.uniform(0.30, 0.46)
                p1 = p0 + d2 * l2 * 0.5 + Vector((0, 0, l2 * 0.08))
                p2 = p1 + (d2 + Vector((0, 0, 0.22))).normalized() * l2 * 0.5
                branches.append(([p0, p1, p2], [radii[min(fi, 3)] * 0.44, radii[min(fi, 3)] * 0.28, radii[min(fi, 3)] * 0.10]))
                anchors.append((p1.copy(), 0.75))
                anchors.append((p2.copy(), 1.0))
    # leaf cards around anchors
    cards = []
    for anchor, weight in anchors:
        ncards = max(4, int(round(cards_per_anchor * weight)))
        for j in range(ncards):
            ox = rng.gauss(0, 0.55 * spread)
            oy = rng.gauss(0, 0.55 * spread)
            oz = rng.gauss(0.03 * spread, 0.36 * spread)
            c = anchor + Vector((ox, oy, oz))
            size = rng.uniform(0.64, 1.14) * (0.82 + height / 28.0)
            rot = Euler((rng.uniform(-1.25, 1.25), rng.uniform(-1.25, 1.25), rng.uniform(0, 2 * math.pi)), "XYZ")
            cards.append((c, size, rot.to_quaternion()))

    # build branch mesh
    verts, faces = [], []
    for pts, radii in branches:
        add_tube_polyline(verts, faces, pts, radii, sides=sides)
    bm = bpy.data.meshes.new(name_prefix + "_Branches")
    bm.from_pydata(verts, [], faces)
    bm.update()
    bm.materials.append(bark)
    for p in bm.polygons:
        p.use_smooth = True
    bo = bpy.data.objects.new(name_prefix + "_Branches", bm)
    ST.objects.link(bo)
    # build leaf mesh
    lv, lf = [], []
    for c, size, quat in cards:
        half = size / 2.0
        corners = [Vector((-half, 0, -half)), Vector((half, 0, -half)), Vector((half, 0, half)), Vector((-half, 0, half))]
        bi = len(lv)
        for p in corners:
            w = quat @ p + c
            lv.append((w.x, w.y, w.z))
        lf.append((bi, bi + 1, bi + 2, bi + 3))
    lm = bpy.data.meshes.new(name_prefix + "_Leaves")
    lm.from_pydata(lv, [], lf)
    lm.update()
    uv = lm.uv_layers.new(name="UVMap")
    uvs = [(0, 0), (1, 0), (1, 1), (0, 1)]
    for poly in lm.polygons:
        for li, uvco in zip(poly.loop_indices, uvs):
            uv.data[li].uv = uvco
    lm.materials.append(leaf_mat)
    lo = bpy.data.objects.new(name_prefix + "_Leaves", lm)
    ST.objects.link(lo)
    return bo, lo


tree_specs = [
    # name, x, y, height, spread, seed, leafmat, n_primary
    ("T_R1", 27.8, -25.6, 8.0, 1.10, 11, leaf_tree, 6),
    ("T_L1", -25.8, -25.3, 7.8, 1.10, 23, leaf_tree, 5),
    ("T_R2", 24.0, -38.8, 7.4, 1.02, 31, leaf_tree, 5),
    ("T_L2", -23.4, -38.1, 7.3, 1.02, 47, leaf_tree, 5),
    ("T_R3", 30.6, -44.6, 8.2, 1.08, 53, leaf_tree, 5),
    ("T_L3", -30.4, -44.0, 8.1, 1.08, 67, leaf_tree, 5),
    ("T_R4", 34.6, -31.5, 7.6, 1.05, 71, leaf_tree, 5),
    ("T_L4", -34.9, -31.8, 7.8, 1.05, 83, leaf_tree, 5),
    ("T_L5", -13.3, -26.2, 5.2, 0.72, 91, leaf_tree, 4),
    ("T_R5", 13.5, -26.4, 5.2, 0.72, 97, leaf_tree, 4),
    ("T_BG1", -42.0, -25.0, 8.6, 1.08, 101, leaf_tree, 5),
    ("T_BG2", -46.0, -37.0, 8.2, 1.05, 103, leaf_tree, 5),
    ("T_BG3", -41.0, -5.0, 8.8, 1.10, 107, leaf_tree, 5),
    ("T_BG4", -45.0, 8.0, 8.8, 1.10, 109, leaf_tree, 5),
    ("T_BG5", 43.0, -25.0, 8.5, 1.05, 113, leaf_tree, 5),
    ("T_BG6", 46.0, -37.0, 8.4, 1.05, 127, leaf_tree, 5),
    ("T_BG7", 42.0, -3.0, 8.8, 1.10, 131, leaf_tree, 5),
    ("T_BG8", 45.0, 10.0, 8.8, 1.10, 137, leaf_tree, 5),
    ("T_FG1", -49.0, -12.0, 9.4, 1.12, 151, leaf_tree, 5),
    ("T_FG2", -54.0, -27.0, 9.2, 1.10, 157, leaf_tree, 5),
    ("T_FG3", -60.0, -3.0, 10.0, 1.15, 163, leaf_tree, 5),
    ("T_FG4", -52.0, 13.0, 9.6, 1.12, 167, leaf_tree, 5),
    ("T_FG5", 48.0, -13.0, 9.4, 1.12, 173, leaf_tree, 5),
    ("T_FG6", 54.0, -27.5, 9.2, 1.10, 179, leaf_tree, 5),
    ("T_FG7", 61.0, -2.0, 10.0, 1.15, 181, leaf_tree, 5),
    ("T_FG8", 52.0, 13.0, 9.6, 1.12, 191, leaf_tree, 5),
    ("T_FG9", -38.0, 6.0, 9.0, 1.10, 193, leaf_tree, 5),
    ("T_FG10", 39.0, 7.0, 9.0, 1.10, 197, leaf_tree, 5),
    # distant campus tree belt (fills the skyline behind the building)
    ("T_W1", -76.0, 24.0, 12.8, 1.25, 201, leaf_tree, 5),
    ("T_W2", -61.0, 27.0, 12.0, 1.22, 203, leaf_tree, 5),
    ("T_W3", -47.0, 25.0, 12.6, 1.25, 207, leaf_tree, 5),
    ("T_W4", -34.0, 28.0, 11.8, 1.22, 209, leaf_tree, 5),
    ("T_W5", -22.0, 30.0, 12.2, 1.22, 211, leaf_tree, 5),
    ("T_W6", -8.0, 30.0, 11.6, 1.2, 213, leaf_tree, 5),
    ("T_W7", 8.0, 30.0, 12.0, 1.22, 221, leaf_tree, 5),
    ("T_W8", 22.0, 30.0, 11.8, 1.22, 223, leaf_tree, 5),
    ("T_W9", 35.0, 28.0, 12.0, 1.22, 227, leaf_tree, 5),
    ("T_W10", 48.0, 25.0, 12.6, 1.25, 229, leaf_tree, 5),
    ("T_W11", 62.0, 27.0, 12.0, 1.22, 233, leaf_tree, 5),
    ("T_W12", 77.0, 24.0, 12.8, 1.25, 239, leaf_tree, 5),
    ("T_EDGE1", -64.0, -22.0, 11.5, 1.25, 241, leaf_tree, 5),
    ("T_EDGE2", -70.0, -36.0, 11.0, 1.2, 251, leaf_tree, 5),
    ("T_EDGE3", 66.0, -22.0, 11.5, 1.25, 257, leaf_tree, 5),
    ("T_EDGE4", 72.0, -36.0, 11.0, 1.2, 263, leaf_tree, 5),
    ("T_EDGE5", -46.0, -17.0, 10.5, 1.18, 271, leaf_tree, 5),
]
for (nm, tx, ty, th, tsp, sd, lm, npr) in tree_specs:
    grow_tree(tx, ty, th, tsp, sd, lm, "ST_" + nm, n_primary=npr, cards_per_anchor=24)


# ---------------------------------------------------------------------------
# 6. Leafy hedges on the building planters + lawn borders (alpha cards, no blocky boxes)
# ---------------------------------------------------------------------------
def scatter_leaf_cloud(name, xr, yr, zr, count, size_rng, seed, mat):
    rng = random.Random(seed)
    verts, faces = [], []
    for i in range(count):
        c = Vector((rng.uniform(*xr), rng.uniform(*yr), rng.uniform(*zr)))
        size = rng.uniform(*size_rng)
        half = size / 2.0
        rot = Euler((rng.uniform(-1.15, 1.15), rng.uniform(-1.15, 1.15), rng.uniform(0, 2 * math.pi)), "XYZ").to_quaternion()
        corners = [Vector((-half, 0, -half)), Vector((half, 0, -half)), Vector((half, 0, half)), Vector((-half, 0, half))]
        bi = len(verts)
        for p in corners:
            w = rot @ p + c
            verts.append((w.x, w.y, w.z))
        faces.append((bi, bi + 1, bi + 2, bi + 3))
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    uvl = me.uv_layers.new(name="UVMap")
    uvs = [(0, 0), (1, 0), (1, 1), (0, 1)]
    for poly in me.polygons:
        for li, uvco in zip(poly.loop_indices, uvs):
            uvl.data[li].uv = uvco
    me.materials.append(mat)
    ob = bpy.data.objects.new(name, me)
    ST.objects.link(ob)
    return ob


# planters in front of the lobby (soil top is z=1.31)
for si, sx in enumerate((-1, 1), start=1):
    x0, x1 = sorted((sx * 8.85, sx * 27.2))
    scatter_leaf_cloud(f"ST_PlanterHedge{si}", (x0 + 0.2, x1 - 0.2), (-19.62, -18.45), (1.28, 1.72),
                       1550, (0.34, 0.62), 200 + si, leaf_hedge)
    # outer side bank greenery
    ox0, ox1 = sorted((sx * 28.0, sx * 31.4))
    scatter_leaf_cloud(f"ST_SideBank{si}", (ox0 + 0.25, ox1 - 0.25), (-19.6, -18.4), (1.23, 1.6),
                       380, (0.32, 0.58), 230 + si, leaf_hedge)

# low clipped hedges along inner edges of the lawns
for si, sx in enumerate((-1, 1), start=1):
    x0, x1 = sorted((sx * 10.8, sx * 11.75))
    scatter_leaf_cloud(f"ST_LawnHedgeInner{si}", (x0, x1), (-47.5, -24.0), (0.16, 0.78),
                       1500, (0.3, 0.55), 300 + si, leaf_hedge)
    # low hedge on the top edge of the lawns, tucked beside the building terraces
    scatter_leaf_cloud(f"ST_LawnHedgeTop{si}", (x0, 27.0 if sx > 0 else -27.0), (-24.1, -23.35), (0.16, 0.7),
                       680, (0.3, 0.52), 330 + si, leaf_hedge)


# ---------------------------------------------------------------------------
# 7. Street lamps + flagpole + softly waving red flag
# ---------------------------------------------------------------------------
for i, (lx, ly) in enumerate([(-10.9, -31.0), (10.9, -31.0), (-10.9, -44.5), (10.9, -44.5)]):
    add_cylinder(f"ST_LampPole{i}", (lx, ly, 3.1), 0.065, 6.2, pole_metal, vertices=12)
    add_cube(f"ST_LampHead{i}", (lx - 0.14, lx + 0.14, ly - 0.26, ly + 0.26, 6.2, 6.42), metal_dark, bevel=0.05)
    add_cube(f"ST_LampGlass{i}", (lx - 0.11, lx + 0.11, ly - 0.21, ly + 0.21, 6.16, 6.21), lamp_diff, bevel=0.02)

# silver flagpole left of the central axis (as in the distant real photo)
flag_x, flag_y = -15.2, -30.5
add_cylinder("ST_FlagPole", (flag_x, flag_y, 7.3), 0.075, 14.6, pole_metal, vertices=14)
add_cylinder("ST_FlagPoleBase", (flag_x, flag_y, 0.5), 0.24, 1.0, light_curb, vertices=16)
add_cylinder("ST_FlagPoleBall", (flag_x, flag_y, 14.62), 0.12, 0.24, pole_metal, vertices=12)

# wavy red flag surface (1.44 x 0.96 m) extending to +X from pole
def add_flag():
    nx, ny = 16, 8
    fw, fh = 1.44, 0.96
    verts, faces = [], []
    for j in range(ny + 1):
        for i in range(nx + 1):
            u = i / nx
            v = j / ny
            x = flag_x + 0.09 + u * fw
            z = 14.55 - v * fh
            wave = 0.075 * math.sin(u * 2.6 * math.pi + 0.9) * (0.22 + 0.78 * u) + 0.03 * math.sin(v * 2.1 * math.pi + u * 4.0)
            verts.append((x, flag_y + wave, z))
    for j in range(ny):
        for i in range(nx):
            a = j * (nx + 1) + i
            faces.append((a, a + 1, a + nx + 2, a + nx + 1))
    me = bpy.data.meshes.new("ST_FlagCloth")
    me.from_pydata(verts, [], faces)
    me.update()
    me.materials.append(flag_red)
    ob = bpy.data.objects.new("ST_FlagCloth", me)
    ST.objects.link(ob)
    # yellow stars as thin flat meshes hovering a few mm in front of the cloth surface
    def star_poly(cx, cz, r, points=5):
        vs, fs = [], []
        for k in range(points * 2):
            ang = -math.pi / 2 + k * math.pi / points
            rr = r if k % 2 == 0 else r * 0.42
            vs.append((cx + rr * math.cos(ang), cz + rr * math.sin(ang)))
        fs.append(tuple(range(points * 2)))
        return vs, fs
    def add_star(cx, cz, r, name):
        vs, fs = star_poly(cx, cz, r)
        vv = []
        for (px, pz) in vs:
            u = (px - (flag_x + 0.09)) / fw
            v = (14.55 - pz) / fh
            wave = 0.075 * math.sin(u * 2.6 * math.pi + 0.9) * (0.22 + 0.78 * u) + 0.03 * math.sin(v * 2.1 * math.pi + u * 4.0)
            vv.append((px, flag_y + wave + 0.012, pz))
        sm = bpy.data.meshes.new(name)
        sm.from_pydata(vv, [], fs)
        sm.update()
        sm.materials.append(flag_yellow)
        so = bpy.data.objects.new(name, sm)
        ST.objects.link(so)
    # approximate arrangement of the five stars
    add_star(flag_x + 0.33, 14.55 - 0.26, 0.105, "ST_StarBig")
    for k, (dx, dz) in enumerate([(0.19, -0.14), (0.22, -0.05), (0.22, 0.05), (0.19, 0.14)]):
        add_star(flag_x + 0.33 + dx, 14.55 - 0.26 + dz, 0.034, f"ST_StarSmall{k}")


add_flag()


# ---------------------------------------------------------------------------
# 8. Cycles GPU, colour management, cameras
# ---------------------------------------------------------------------------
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
print("ST2_DEVICE", prefs.compute_device_type, device_ok)
scene.cycles.samples = 192
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = 0.01
scene.cycles.use_denoising = True
try:
    scene.cycles.denoiser = "OPENIMAGEDENOISE"
except Exception as exc:
    print("denoiser", exc)
scene.cycles.max_bounces = 8
scene.cycles.diffuse_bounces = 4
scene.cycles.glossy_bounces = 6
scene.cycles.transmission_bounces = 4
scene.cycles.transparent_max_bounces = 32
scene.cycles.use_light_tree = True
scene.render.film_transparent = False
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGB"
scene.render.image_settings.color_depth = "8"
scene.render.image_settings.compression = 35
scene.render.resolution_x = 1920
scene.render.resolution_y = 1080
scene.render.resolution_percentage = 100
for vt in ("AgX", "Filmic"):
    try:
        scene.view_settings.view_transform = vt
        break
    except Exception:
        pass
for look in ("AgX - Punchy", "AgX - Medium High Contrast", "Medium High Contrast", "None"):
    try:
        scene.view_settings.look = look
        print("ST2_LOOK", look)
        break
    except Exception:
        pass
scene.view_settings.exposure = 0.55


# ---------------------------------------------------------------------------
# 7b. Tune library materials for daylight Cycles: real coated curtain-wall glass,
#     lifted ribbed soffit, micro-bump on the white cladding panels.
# ---------------------------------------------------------------------------
def lib_bsdf(name):
    m = bpy.data.materials[name]
    return m, next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")


m, b = lib_bsdf("LIB_GlassBlue")
b.inputs["Base Color"].default_value = srgb("#84A6BF")
b.inputs["Metallic"].default_value = 0.78
b.inputs["Roughness"].default_value = 0.03
b.inputs["Coat Weight"].default_value = 1.0
b.inputs["Coat Roughness"].default_value = 0.02
if not m.node_tree.nodes.get("ST_GlassMicroBump"):
    n = m.node_tree.nodes.new("ShaderNodeTexNoise"); n.name = "ST_GlassMicroBump"
    n.inputs["Scale"].default_value = 0.8
    n.inputs["Detail"].default_value = 2.0
    n.inputs["Distortion"].default_value = 0.25
    bp = m.node_tree.nodes.new("ShaderNodeBump"); bp.name = "ST_GlassMicroBumpNode"
    bp.inputs["Strength"].default_value = 0.035
    bp.inputs["Distance"].default_value = 0.01
    m.node_tree.links.new(n.outputs["Fac"], bp.inputs["Height"])
    m.node_tree.links.new(bp.outputs["Normal"], b.inputs["Normal"])

m, b = lib_bsdf("LIB_GlassDeep")
b.inputs["Base Color"].default_value = srgb("#3E5A6C")
b.inputs["Metallic"].default_value = 0.55
b.inputs["Roughness"].default_value = 0.06
b.inputs["Coat Weight"].default_value = 0.9
b.inputs["Emission Strength"].default_value = 0.06

m, b = lib_bsdf("LIB_GlassDoor")
b.inputs["Base Color"].default_value = srgb("#1E1811")
b.inputs["Metallic"].default_value = 0.3
b.inputs["Roughness"].default_value = 0.07
b.inputs["Emission Strength"].default_value = 0.13

m, b = lib_bsdf("LIB_Sign")
b.inputs["Base Color"].default_value = srgb("#F6F6F1")
b.inputs["Metallic"].default_value = 0.35
b.inputs["Roughness"].default_value = 0.24
b.inputs["Emission Strength"].default_value = 0.16

m, b = lib_bsdf("LIB_Soffit")
b.inputs["Base Color"].default_value = srgb("#D5D7D4")
b.inputs["Roughness"].default_value = 0.5
b.inputs["Emission Color"].default_value = srgb("#C5CBD0")
b.inputs["Emission Strength"].default_value = 1.1

m, b = lib_bsdf("LIB_SoffitRib")
b.inputs["Base Color"].default_value = srgb("#9BA0A2")
b.inputs["Emission Color"].default_value = srgb("#8F969A")
b.inputs["Emission Strength"].default_value = 0.45

# subtle painted / stone micro texture on white cladding + louver strips
for nm, sc, st in (("LIB_WhiteStone", 3.5, 0.05), ("LIB_Louver", 4.5, 0.035)):
    m, b = lib_bsdf(nm)
    if m.node_tree.nodes.get("ST_CladNoise"):
        continue
    tc = m.node_tree.nodes.new("ShaderNodeTexCoord")
    n = m.node_tree.nodes.new("ShaderNodeTexNoise"); n.name = "ST_CladNoise"
    n.inputs["Scale"].default_value = sc
    n.inputs["Detail"].default_value = 5.0
    n.inputs["Roughness"].default_value = 0.6
    m.node_tree.links.new(tc.outputs["Object"], n.inputs["Vector"])
    bp = m.node_tree.nodes.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = st
    bp.inputs["Distance"].default_value = 0.015
    m.node_tree.links.new(n.outputs["Fac"], bp.inputs["Height"])
    m.node_tree.links.new(bp.outputs["Normal"], b.inputs["Normal"])


def add_camera(name, loc, target, lens):
    data = bpy.data.cameras.new(name)
    data.lens = lens
    data.sensor_width = 36
    data.clip_start = 0.1
    data.clip_end = 2000
    ob = bpy.data.objects.new(name, data)
    ST.objects.link(ob)
    ob.location = loc
    ob.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    return ob


add_camera("ST_Cam_Front", (0.9, -63.5, 1.95), (0.0, -5.0, 11.5), 24.0)
add_camera("ST_Cam_Hero", (17.6, -62.5, 6.6), (-1.2, -2.5, 10.0), 24.5)
add_camera("ST_Cam_Detail", (9.0, -38.0, 4.8), (-0.5, -10.0, 11.3), 31.0)
scene.camera = bpy.data.objects["ST_Cam_Front"]
scene.render.filepath = os.path.join(RENDERS, "library_v2_front.png")

# pack textures into the .blend so the studio file is portable
try:
    bpy.ops.file.pack_all()
except Exception as exc:
    print("pack_all", exc)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(RENDERS, "library_studio_v2.blend"), compress=True)
print("ST2_READY objects", len(scene.objects), "in", round(time.time() - t0, 1), "s; blend", os.path.getsize(os.path.join(RENDERS, "library_studio_v2.blend")))
