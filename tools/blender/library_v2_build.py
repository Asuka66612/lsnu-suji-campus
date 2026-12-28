"""Library v2 — 鼎堂图书馆 realistic rebuild (executed inside live Blender via MCP).

Reference: user's real photos of LSNU Suji campus library.
  * thin floating dark roof with deep ribbed soffit
  * four stepped, off-white stacked wings on each side of a tall glass atrium
  * thin horizontal batten lines on every white band, recessed window ribbons
  * continuous belt with silver "鼎堂图书馆" letters, full-height lobby glazing
  * slender white columns, podium, broad entrance stairs, white railings, planters

Geometry is generated in world coordinates, front = -Y, up = +Z.
The building-only collection is exported to src/assets/library.glb for the site;
the surrounding plaza, trees, HDRI and lighting are built by library_v2_studio.py.
"""

import math
import os
import time

import bpy
from mathutils import Vector

ROOT = r"C:\Users\21656\Desktop\projects\lsnu-suji-campus"
OUT_GLB = os.path.join(ROOT, "src", "assets", "library.glb")
os.makedirs(os.path.dirname(OUT_GLB), exist_ok=True)

t0 = time.time()
scene = bpy.context.scene


# ---------------------------------------------------------------------------
# 0. Clear previous scene data (kept the MCP add-on and Python state alive)
# ---------------------------------------------------------------------------
for ob in list(bpy.data.objects):
    bpy.data.objects.remove(ob, do_unlink=True)
for coll in list(bpy.data.collections):
    bpy.data.collections.remove(coll)
for blocks in (bpy.data.meshes, bpy.data.materials, bpy.data.curves, bpy.data.lights,
               bpy.data.cameras, bpy.data.images, bpy.data.worlds, bpy.data.node_groups):
    for b in list(blocks):
        try:
            blocks.remove(b)
        except Exception:
            pass

LIB_COLL = bpy.data.collections.new("LIB_Model")
scene.collection.children.link(LIB_COLL)


def srgb(h, a=1.0):
    h = h.lstrip("#")
    rgb = [int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4)]
    lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb]
    return (lin[0], lin[1], lin[2], a)


def new_mat(name, color, metallic=0.0, roughness=0.5, coat=0.0, coat_rough=0.03,
            emission=None, emission_strength=0.0, ior=1.5, spec=0.5):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = srgb(color)
    b.inputs["Metallic"].default_value = metallic
    b.inputs["Roughness"].default_value = roughness
    b.inputs["IOR"].default_value = ior
    b.inputs["Specular IOR Level"].default_value = spec
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = coat_rough
    if emission:
        b.inputs["Emission Color"].default_value = srgb(emission)
        b.inputs["Emission Strength"].default_value = emission_strength
    m.diffuse_color = srgb(color)
    return m


M = {
    # off-white GRC / aluminium panel cladding.  First value uses sRGB hex.
    "LIB_WhiteStone": new_mat("LIB_WhiteStone", "#E1DFD7", metallic=0.02, roughness=0.5),
    "LIB_Louver": new_mat("LIB_Louver", "#EAE8E0", metallic=0.05, roughness=0.42),
    "LIB_SlateFascia": new_mat("LIB_SlateFascia", "#262B30", metallic=0.55, roughness=0.34),
    "LIB_RoofTop": new_mat("LIB_RoofTop", "#3D4348", metallic=0.42, roughness=0.48),
    "LIB_Soffit": new_mat("LIB_Soffit", "#BFC1BE", metallic=0.22, roughness=0.46),
    "LIB_SoffitRib": new_mat("LIB_SoffitRib", "#8B8F90", metallic=0.25, roughness=0.5),
    "LIB_Frame": new_mat("LIB_Frame", "#3B434A", metallic=0.8, roughness=0.3),
    "LIB_GlassBlue": new_mat("LIB_GlassBlue", "#13222E", metallic=0.0, roughness=0.035,
                             coat=1.0, coat_rough=0.02, ior=1.52),
    "LIB_GlassDeep": new_mat("LIB_GlassDeep", "#0D171D", metallic=0.0, roughness=0.05,
                             coat=0.9, coat_rough=0.02, ior=1.52,
                             emission="#FFD39B", emission_strength=0.03),
    "LIB_GlassDoor": new_mat("LIB_GlassDoor", "#12100B", metallic=0.1, roughness=0.08,
                             coat=0.6, emission="#FFCB82", emission_strength=0.16),
    "LIB_Bronze": new_mat("LIB_Bronze", "#574734", metallic=0.8, roughness=0.34),
    "LIB_Sign": new_mat("LIB_Sign", "#F1F2EE", metallic=0.45, roughness=0.3,
                        emission="#FFFFFF", emission_strength=0.04),
    "LIB_DarkReveal": new_mat("LIB_DarkReveal", "#1A1E21", metallic=0.2, roughness=0.6),
    "LIB_Seam": new_mat("LIB_Seam", "#7C7B76", metallic=0.1, roughness=0.65),
    "LIB_PodiumStone": new_mat("LIB_PodiumStone", "#CBC8BF", roughness=0.62),
    "LIB_StepStone": new_mat("LIB_StepStone", "#D4D2CA", roughness=0.56),
    "LIB_Railing": new_mat("LIB_Railing", "#ECEDE8", metallic=0.08, roughness=0.38),
    "LIB_PlanterSoil": new_mat("LIB_PlanterSoil", "#34462B", roughness=0.9),
    "LIB_PlanterCurb": new_mat("LIB_PlanterCurb", "#BDBAB0", roughness=0.6),
}


class Builder:
    """Accumulates simple geometry for one material into a single mesh object."""

    def __init__(self):
        self.verts = []
        self.faces = []

    def add_box(self, center, size, quat=None):
        cx, cy, cz = center
        hx, hy, hz = size[0] / 2.0, size[1] / 2.0, size[2] / 2.0
        local = [(-hx, -hy, -hz), (hx, -hy, -hz), (hx, hy, -hz), (-hx, hy, -hz),
                 (-hx, -hy, hz), (hx, -hy, hz), (hx, hy, hz), (-hx, hy, hz)]
        base = len(self.verts)
        for p in local:
            v = Vector(p)
            if quat is not None:
                v = quat @ v
            self.verts.append((v.x + cx, v.y + cy, v.z + cz))
        self.faces.extend([
            (base + 0, base + 3, base + 2, base + 1), (base + 4, base + 5, base + 6, base + 7),
            (base + 0, base + 1, base + 5, base + 4), (base + 2, base + 3, base + 7, base + 6),
            (base + 1, base + 2, base + 6, base + 5), (base + 3, base + 0, base + 4, base + 7),
        ])

    def build(self, name, mat, bevel=0.0, segments=2, coll=None):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.verts, [], self.faces)
        mesh.update()
        mesh.materials.append(mat)
        ob = bpy.data.objects.new(name, mesh)
        (coll or LIB_COLL).objects.link(ob)
        if bevel > 0:
            mod = ob.modifiers.new("EdgeSoftening", "BEVEL")
            mod.width = bevel
            mod.segments = segments
            mod.limit_method = "ANGLE"
            mod.angle_limit = math.radians(40)
        return ob


BUILD = {}


def B(key):
    if key not in BUILD:
        BUILD[key] = Builder()
    return BUILD[key]


def box(key, x0, x1, y0, y1, z0, z1):
    B(key).add_box(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), (x1 - x0, y1 - y0, z1 - z0))


def beam(key, p0, p1, thickness, depth=None):
    p0 = Vector(p0); p1 = Vector(p1)
    d = p1 - p0
    q = d.to_track_quat("Z", "Y")
    B(key).add_box(((p0.x + p1.x) / 2, (p0.y + p1.y) / 2, (p0.z + p1.z) / 2),
                   (thickness, depth or thickness, d.length), quat=q)


# ---------------------------------------------------------------------------
# 1. Master dimensions (metres)
# ---------------------------------------------------------------------------
Z_POD = 0.95
Z_BELT0, Z_BELT1 = 5.75, 6.95
ATRIUM_HALF = 4.35
BELT_HALF = 28.8
BELT_FRONT, BELT_BACK = -19.95, 19.95
WING_YF, WING_YB = -18.55, 18.55
SLAB_BACK_Y = 18.35
WIN_FRONT, WIN_BACK = -18.14, 18.14
TIER_H, WIN_H, SLAB_H = 2.52, 0.95, 1.57
WING_HALF = [27.9, 27.35, 26.8, 26.25]
SIGN_TEXT = "鼎堂图书馆"


# ---------------------------------------------------------------------------
# 2. Podium, entrance stairs, railings, planters
# ---------------------------------------------------------------------------
# Podium body with a rounded (bevelled) perimeter
box("LIB_PodiumStone", -29.4, 29.4, -20.5, 20.5, 0.0, Z_POD)
# shallow stone plinth line / shadow under the podium lip
box("LIB_SlateFascia", -29.55, 29.55, -20.62, 20.62, 0.80, Z_POD - 0.02)

# four broad treads + landing apron = 0.95 m rise total
STAIR_HALF = 7.75
for i in range(4):
    top = Z_POD - (i + 1) * 0.19
    yin = -20.55 - i * 0.44
    yout = yin - 0.44
    box("LIB_StepStone", -STAIR_HALF, STAIR_HALF, yout, yin + 0.02, 0.0, top)

# thin dark nosing line on each tread (subtle shadow edge)
for i in range(4):
    top = Z_POD - (i + 1) * 0.19
    yin = -20.55 - i * 0.44
    box("LIB_DarkReveal", -STAIR_HALF + 0.05, STAIR_HALF - 0.05, yin - 0.44 + 0.012, yin - 0.44 + 0.03, top - 0.02, top + 0.004)

# side cheek slabs
for s in (-1, 1):
    x0, x1 = sorted((s * STAIR_HALF, s * (STAIR_HALF + 0.38)))
    box("LIB_StepStone", x0, x1, -22.32, -20.5, 0.0, Z_POD * 0.5)
    # white balustrade along both sides
    rx = s * (STAIR_HALF + 0.19)
    y_top_rail, y_bot_rail = -20.62, -22.24
    z_top_top, z_top_bot = Z_POD + 0.95, 0.10 + 0.95 - 0.0
    # rail slopes down parallel to stair nosings
    slope = -0.19 / 0.44
    top0 = Vector((rx, -20.55, Z_POD + 1.0))
    top1 = Vector((rx, -22.26, 0.19 + 1.0))
    bot0 = Vector((rx, -20.55, Z_POD + 0.12))
    bot1 = Vector((rx, -22.26, 0.19 + 0.12))
    beam("LIB_Railing", top0, top1, 0.075, 0.075)
    beam("LIB_Railing", bot0, bot1, 0.045, 0.045)
    for j in range(13):
        f = j / 12.0
        yy = -20.62 - f * 1.62
        zz = Z_POD + 0.02 - (Z_POD - 0.19) * f
        box("LIB_Railing", rx - 0.022, rx + 0.022, yy - 0.022, yy + 0.022, zz, top0.z + (top1.z - top0.z) * ((yy + 20.62) / (-1.62)))
    # taller newel posts with cap
    for f in (0.0, 0.5, 1.0):
        yy = -20.62 - f * 1.62
        zz0 = Z_POD + 0.02 - (Z_POD - 0.19) * f
        zz1 = top0.z + (top1.z - top0.z) * f + 0.14
        box("LIB_Railing", rx - 0.055, rx + 0.055, yy - 0.055, yy + 0.055, zz0, zz1)
        box("LIB_Railing", rx - 0.085, rx + 0.085, yy - 0.085, yy + 0.085, zz1, zz1 + 0.05)

# planters flanking the stairs, in front of lobby columns
for s in (-1, 1):
    x0, x1 = sorted((s * 8.55, s * 27.5))
    y0, y1 = -19.72, -18.25
    # curb box
    box("LIB_PlanterCurb", x0, x1, y0, y1, Z_POD, Z_POD + 0.34)
    box("LIB_PlanterSoil", x0 + 0.16, x1 - 0.16, y0 + 0.14, y1 - 0.02, Z_POD + 0.30, Z_POD + 0.36)
    # short side stairs (two steps) at outer ends of the apron, matching photo wings
    ox0, ox1 = sorted((s * 27.8, s * 31.6))
    for i in range(2):
        top = Z_POD - (i + 1) * 0.22
        yin = -20.4 - i * 0.45
        box("LIB_StepStone", ox0, ox1, yin - 0.45, yin + 0.02, 0, top)
    # small raised side earth bank with a low green cover (plants added in studio)
    box("LIB_PlanterCurb", ox0 + 0.05, ox1 - 0.05, -19.9, -18.15, Z_POD, Z_POD + 0.26)
    box("LIB_PlanterSoil", ox0 + 0.22, ox1 - 0.22, -19.7, -18.35, Z_POD + 0.22, Z_POD + 0.30)


# ---------------------------------------------------------------------------
# 3. Ground floor lobby glazing, slender columns, mullions, bronze entrance
# ---------------------------------------------------------------------------
box("LIB_GlassDeep", -27.35, 27.35, -18.25, 18.25, Z_POD, Z_BELT0)

# vertical mullions of the lobby curtain wall (front and back)
x = -27.0
while x <= 27.01:
    box("LIB_Frame", x - 0.026, x + 0.026, -18.275, -18.20, Z_POD, Z_BELT0)
    box("LIB_Frame", x - 0.026, x + 0.026, 18.20, 18.275, Z_POD, Z_BELT0)
    x += 0.96
for zz in (Z_POD + 0.05, Z_POD + 1.85, Z_POD + 3.55, Z_BELT0 - 0.06):
    box("LIB_Frame", -27.25, 27.25, -18.285, -18.20, zz - 0.028, zz + 0.028)
    box("LIB_Frame", -27.25, 27.25, 18.20, 18.285, zz - 0.028, zz + 0.028)

# slender white columns — 17 columns, symmetric
col_xs = [2.95, 6.15, 9.35, 12.55, 15.75, 18.95, 22.15, 25.35, 27.65]
for c in col_xs:
    for s in (-1, 1):
        xC = s * c
        box("LIB_WhiteStone", xC - 0.27, xC + 0.27, -18.86, -18.25, Z_POD, Z_BELT0)
        # slim shadow reveal behind the column and a tiny cap
        box("LIB_DarkReveal", xC - 0.29, xC + 0.29, -18.30, -18.25, Z_POD, Z_POD + 0.10)

# bronze framed entrance doors at centre
box("LIB_GlassDoor", -2.55, 2.55, -18.36, -18.28, Z_POD, 4.38)
for xx in (-2.57, -0.85, 0.85, 2.57):
    box("LIB_Bronze", xx - 0.055, xx + 0.055, -18.43, -18.29, Z_POD, 4.40)
for zz in (Z_POD + 0.06, 3.40, 4.32):
    box("LIB_Bronze", -2.62, 2.62, -18.43, -18.29, zz, zz + 0.09)
# door pulls
for xx in (-0.72, 0.72):
    box("LIB_Sign", xx - 0.018, xx + 0.018, -18.49, -18.41, 1.65, 2.45)
# top canopy shadow gap below belt
box("LIB_DarkReveal", -2.8, 2.8, -18.38, -18.25, 4.40, 4.54)


# ---------------------------------------------------------------------------
# 4. Continuous belt with the library sign
# ---------------------------------------------------------------------------
box("LIB_WhiteStone", -BELT_HALF, BELT_HALF, BELT_FRONT, BELT_BACK, Z_BELT0, Z_BELT1)
# a shallow shadow reveal at the bottom of the belt
box("LIB_DarkReveal", -BELT_HALF + 0.06, BELT_HALF - 0.06, BELT_FRONT - 0.012, BELT_FRONT + 0.02, Z_BELT0, Z_BELT0 + 0.075)
# vertical shadow joints on the belt (every 1.42 m)
x = -BELT_HALF + 1.42
while x < BELT_HALF - 0.5:
    box("LIB_Seam", x - 0.009, x + 0.009, BELT_FRONT - 0.012, BELT_FRONT + 0.015, Z_BELT0 + 0.12, Z_BELT1 - 0.05)
    x += 1.42


# ---------------------------------------------------------------------------
# 5. Four stepped wings each side: white band + horizontal battens + recessed glass ribbon
# ---------------------------------------------------------------------------
for t in range(4):
    z0 = Z_BELT1 + t * TIER_H
    z_glass_t = z0 + WIN_H
    z_top = z0 + TIER_H
    half = WING_HALF[t]
    for s in (-1, 1):
        xi, xo = sorted((s * ATRIUM_HALF, s * half))
        # white slab band
        B("LIB_WhiteStone").add_box(((xi + xo) / 2, (WING_YF + WING_YB) / 2, (z_glass_t + z_top) / 2),
                                    (xo - xi, WING_YB - WING_YF, SLAB_H))
        # thin horizontal battens, front + back (the 4 shadow lines on every band in the photos)
        for k in range(4):
            zc = z_glass_t + 0.22 + k * 0.355
            for yy in (WING_YF - 0.075, WING_YB + 0.075):
                box("LIB_Louver", xi + 0.02, xo - 0.02, yy - 0.04, yy + 0.04, zc - 0.045, zc + 0.045)
        # vertical panel joints on slab front
        n = max(2, int((xo - xi) / 1.65))
        for j in range(1, n):
            xj = xi + (xo - xi) * j / n
            box("LIB_Seam", xj - 0.008, xj + 0.008, WING_YF - 0.008, WING_YF + 0.012, z_glass_t + 0.06, z_top - 0.06)

        # recessed glazing ribbon of this tier
        xg_o = half - 0.25
        xgi, xgo = sorted((s * (ATRIUM_HALF + 0.02), s * xg_o))
        box("LIB_GlassBlue", xgi, xgo, WIN_FRONT, WIN_BACK, z0, z_glass_t)
        # vertical mullions front/back
        nm = max(2, int((xgo - xgi) / 1.33))
        for j in range(nm + 1):
            xm = xgi + (xgo - xgi) * j / nm
            for yy in (-18.19, 18.19):
                box("LIB_Frame", xm - 0.032, xm + 0.032, yy - 0.055, yy + 0.055, z0, z_glass_t)
        # top/bottom rails of the glazing ribbon
        for zz in (z0 + 0.025, z_glass_t - 0.025):
            box("LIB_Frame", xgi, xgo, -18.20, -18.10, zz - 0.035, zz + 0.035)
            box("LIB_Frame", xgi, xgo, 18.10, 18.20, zz - 0.035, zz + 0.035)
        # short dark return at the wing tip (recess depth)
        box("LIB_Frame", xgo - 0.05, xgo + 0.02, -18.14, -18.04, z0, z_glass_t)

        # small dark soffit downlights / vents under each band on the front
        nn = max(3, int((xo - xi) / 2.9))
        for j in range(nn):
            xd = xi + (xo - xi) * (j + 0.5) / nn
            box("LIB_DarkReveal", xd - 0.18, xd + 0.18, -18.567, -18.556, z_glass_t - 0.005, z_glass_t + 0.022)

# dark recessed band between the top wing and the roof underside
box("LIB_DarkReveal", -26.05, 26.05, -17.72, 17.72, Z_BELT1 + 4 * TIER_H, 17.62)


# ---------------------------------------------------------------------------
# 6. Central full-height glass atrium + fine curtain-wall grid
# ---------------------------------------------------------------------------
ATRIUM_TOP = 17.62
ATRIUM_FRONT = -17.06
ATRIUM_BACK = 17.06
box("LIB_GlassBlue", -ATRIUM_HALF, ATRIUM_HALF, ATRIUM_FRONT, ATRIUM_BACK, Z_BELT1, ATRIUM_TOP)

# vertical mullions (6 bays) at front and back
atrium_xs = [-4.35, -2.90, -1.45, 0.0, 1.45, 2.90, 4.35]
for xm in atrium_xs:
    for yy in (ATRIUM_FRONT - 0.055, ATRIUM_BACK + 0.055):
        box("LIB_Frame", xm - 0.045, xm + 0.045, yy - 0.055, yy + 0.055, Z_BELT1, ATRIUM_TOP)
# horizontal transoms every ~1.29 m
zz = Z_BELT1 + 1.30
while zz < 17.4:
    for yy in (ATRIUM_FRONT - 0.05, ATRIUM_BACK + 0.05):
        box("LIB_Frame", -ATRIUM_HALF, ATRIUM_HALF, yy - 0.035, yy + 0.035, zz - 0.032, zz + 0.032)
    zz += 1.29
# top shadow / sunshade strip under roof
box("LIB_DarkReveal", -ATRIUM_HALF, ATRIUM_HALF, ATRIUM_FRONT - 0.045, ATRIUM_FRONT + 0.05, 16.86, 17.02)
# side returns between atrium glass and wing fronts
for s in (-1, 1):
    x0, x1 = sorted((s * ATRIUM_HALF, s * (ATRIUM_HALF + 0.14)))
    box("LIB_DarkReveal", x0, x1, ATRIUM_FRONT - 0.04, WING_YF + 0.02, Z_BELT1, ATRIUM_TOP)


# ---------------------------------------------------------------------------
# 7. Silver "鼎堂图书馆" letters (real extruded font mesh)
# ---------------------------------------------------------------------------
font_path = r"C:\Windows\Fonts\simhei.ttf"
font = bpy.data.fonts.load(font_path)
cu = bpy.data.curves.new("LIB_SignText", "FONT")
cu.body = SIGN_TEXT
cu.size = 1.18
cu.extrude = 0.038
cu.bevel_depth = 0.004
cu.bevel_resolution = 2
cu.align_x = "CENTER"
cu.align_y = "CENTER"
cu.space_character = 1.02
cu.font = font
sign_ob = bpy.data.objects.new("LIB_SignText", cu)
LIB_COLL.objects.link(sign_ob)
sign_ob.location = (0, ATRIUM_FRONT - 0.13, 7.78)
sign_ob.rotation_euler = (math.pi / 2, 0.0, 0.0)
cu.materials.append(M["LIB_Sign"])
bpy.context.view_layer.objects.active = sign_ob
sign_ob.select_set(True)
bpy.ops.object.convert(target="MESH")
sign_ob = bpy.context.active_object
bpy.context.view_layer.update()
sg = [sign_ob.matrix_world @ Vector(c) for c in sign_ob.bound_box]
print("SIGN_BOUNDS x %.2f..%.2f  z %.2f..%.2f" % (min(p.x for p in sg), max(p.x for p in sg), min(p.z for p in sg), max(p.z for p in sg)))


# ---------------------------------------------------------------------------
# 8. Thin floating roof: ribbed soffit, dark bevelled fascia, metal cap
# ---------------------------------------------------------------------------
ROOF_HW, ROOF_HD = 31.2, 23.3
SOF_Z0, SOF_Z1 = 17.62, 17.88
FAS_Z0, FAS_Z1 = 17.80, 18.78
CAP_Z0, CAP_Z1 = 18.70, 19.06

B("LIB_Soffit").add_box((0, 0, (SOF_Z0 + SOF_Z1) / 2), (ROOF_HW - 0.35, ROOF_HD - 0.35, SOF_Z1 - SOF_Z0))
B("LIB_SlateFascia").add_box((0, 0, (FAS_Z0 + FAS_Z1) / 2), (ROOF_HW * 2, ROOF_HD * 2, FAS_Z1 - FAS_Z0))
B("LIB_RoofTop").add_box((0, 0, (CAP_Z0 + CAP_Z1) / 2), (ROOF_HW * 2 - 1.3, ROOF_HD * 2 - 1.3, CAP_Z1 - CAP_Z0))
# recessed dark underside reveal just inside the fascia to articulate the edge
B("LIB_DarkReveal").add_box((0, 0, SOF_Z0 + 0.02), (ROOF_HW * 2 - 1.7, ROOF_HD * 2 - 1.7, 0.045))

# soffit panel seams running across the width (strongest visual in the real underside)
yy = -ROOF_HD + 1.05
while yy < ROOF_HD - 0.7:
    box("LIB_SoffitRib", -ROOF_HW + 0.35, ROOF_HW - 0.35, yy - 0.022, yy + 0.022, SOF_Z0 - 0.012, SOF_Z0 + 0.012)
    yy += 0.78
# long panel joints (perpendicular) at wider intervals
x = -ROOF_HW + 1.0
while x < ROOF_HW - 0.6:
    box("LIB_SoffitRib", x - 0.022, x + 0.022, -ROOF_HD + 0.35, ROOF_HD - 0.35, SOF_Z0 - 0.012, SOF_Z0 + 0.012)
    x += 3.2
# roof top standing-seam ribs (visible in aerial/3-4 views)
x = -ROOF_HW + 1.5
while x < ROOF_HW - 1.0:
    box("LIB_SlateFascia", x - 0.025, x + 0.025, -ROOF_HD + 0.75, ROOF_HD - 0.75, CAP_Z1 - 0.01, CAP_Z1 + 0.035)
    x += 1.8
# thin metal edge trim under fascia
box("LIB_SlateFascia", -ROOF_HW - 0.04, ROOF_HW + 0.04, -ROOF_HD - 0.04, ROOF_HD + 0.04, FAS_Z0 - 0.05, FAS_Z0 + 0.04)


# ---------------------------------------------------------------------------
# 9. Build objects from accumulators
# ---------------------------------------------------------------------------
for key, builder in BUILD.items():
    if not builder.verts:
        continue
    if key in ("LIB_WhiteStone",):
        bevel = 0.055
    elif key in ("LIB_Louver", "LIB_FlatTrim"):
        bevel = 0.02
    elif key in ("LIB_SlateFascia", "LIB_RoofTop"):
        bevel = 0.12
    elif key in ("LIB_StepStone", "LIB_PodiumStone", "LIB_PlanterCurb"):
        bevel = 0.035
    elif key in ("LIB_Frame", "LIB_Railing"):
        bevel = 0.012
    elif key == "LIB_Soffit":
        bevel = 0.04
    else:
        bevel = 0.0
    ob = builder.build(key, M[key], bevel=bevel, segments=2)
    print("BUILT", key, len(builder.verts), "verts", len(builder.faces), "faces")

# Sign text is a mesh object with material already; ensure it is in LIB collection only.
bpy.context.view_layer.update()

tri_count = 0
for ob in LIB_COLL.objects:
    if ob.type == "MESH":
        ob.data.calc_loop_triangles()
        tri_count += len(ob.data.loop_triangles)
print("LIBV2_OBJECTS", len(LIB_COLL.objects), "LIBV2_TRIS(base)", tri_count)

# bounds from vertices
xs, ys, zs = [], [], []
for ob in LIB_COLL.objects:
    if ob.type != "MESH":
        continue
    for v in ob.data.vertices:
        w = ob.matrix_world @ v.co
        xs.append(w.x); ys.append(w.y); zs.append(w.z)
print("LIBV2_BOUNDS X %.2f..%.2f Y %.2f..%.2f Z %.2f..%.2f" % (min(xs), max(xs), min(ys), max(ys), min(zs), max(zs)))

# Export building-only GLB for the web scene
bpy.ops.object.select_all(action="DESELECT")
for ob in LIB_COLL.objects:
    ob.select_set(True)
bpy.context.view_layer.objects.active = LIB_COLL.objects[0]
bpy.ops.export_scene.gltf(
    filepath=OUT_GLB, export_format="GLB", use_selection=True, export_apply=True,
    export_yup=True, export_animations=False, export_cameras=False, export_lights=False,
)
print("LIBV2_GLB", OUT_GLB, os.path.getsize(OUT_GLB), "bytes in", round(time.time() - t0, 1), "s")

os.makedirs(os.path.join(ROOT, "renders"), exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, "renders", "library_v2_model.blend"), compress=True)
print("LIBV2_MODEL_BLEND_SAVED")
