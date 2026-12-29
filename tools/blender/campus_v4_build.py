"""Campus v4 — photo-driven rebuild of the non-library LSNU Suji campus.

Reference: user's 16 on-site photos (Dec 2026) + public design documents
(乐山市校地共建产教融合基地建设项目 初步设计说明 2024-11, 中建西南院).
Verified storey counts / heights:
  1-1..1-5 理工组团 (明理楼 A-E): 5F 26.2m / 7F 35.8m / 10F 49.9m / 9F 45.4m / 3F 21.3m
  1-6 音乐学院 (韵升楼) 4F 22.8m ; 1-7 公共教学 (行知楼) 5F 23.95m
  1-8 行政楼 (立德楼) 4F 18.75m ; 1-9 文体中心 (逸夫馆/体育馆) 4F 23.9m
  1-11 梅庄校史馆 3F 15.65m ; 学生食堂 4F ; 风华苑 11F-15F

Coordinates: Blender x = site x, Blender y = -site z, z = up.
Each building is modelled at its own origin (front = -Y) and parented to an
Empty located at its site position.  Objects carry a custom property
``landmarkId`` so the Three.js loader can raycast/tag them.

Run:  blender --background --python tools/blender/campus_v4_build.py
"""
import math
import os
import time

import bpy
from mathutils import Vector

ROOT = r"C:\Users\21656\Desktop\projects\lsnu-suji-campus"
OUT_GLB = os.path.join(ROOT, "src", "assets", "campus_v4.glb")
os.makedirs(os.path.dirname(OUT_GLB), exist_ok=True)

t0 = time.time()
scene = bpy.context.scene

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

C4 = bpy.data.collections.new("C4_Campus")
scene.collection.children.link(C4)


def srgb(h, a=1.0):
    h = h.lstrip("#")
    rgb = [int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4)]
    lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb]
    return (lin[0], lin[1], lin[2], a)


def new_mat(name, color, metallic=0.0, roughness=0.5, emission=None, emission_strength=0.0):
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


MATS = {
    # white GRC / stone-clad volumes (立德楼, 逸夫馆 fins, 明理楼 frame)
    "WhiteStone": new_mat("C4_WhiteStone", "#DEDCD3", 0.02, 0.56),
    "WhitePanel": new_mat("C4_WhitePanel", "#EAE7DC", 0.03, 0.46),
    "WarmBand": new_mat("C4_WarmBand", "#C7BFAE", 0.03, 0.58),
    "Concrete": new_mat("C4_Concrete", "#9DA1A1", 0.02, 0.72),
    "GateStone": new_mat("C4_GateStone", "#8F9391", 0.0, 0.86),
    "GateStoneDark": new_mat("C4_GateStoneDark", "#74797A", 0.0, 0.86),
    "Frame": new_mat("C4_Frame", "#444B50", 0.35, 0.42),
    "DarkLouver": new_mat("C4_DarkLouver", "#2E353A", 0.28, 0.5),
    "SlateRoof": new_mat("C4_SlateRoof", "#3A4148", 0.3, 0.46),
    "Soffit": new_mat("C4_Soffit", "#6F7579", 0.25, 0.52),
    "Glass": new_mat("C4_Glass", "#3C576C", 0.22, 0.12, "#FFD08A", 0.02),
    "GlassDark": new_mat("C4_GlassDark", "#22323E", 0.2, 0.14, "#FFD08A", 0.02),
    "GlassPale": new_mat("C4_GlassPale", "#7A94A6", 0.25, 0.1, "#FFD08A", 0.02),
    "RedAccent": new_mat("C4_RedAccent", "#A75232", 0.05, 0.56),
    "BrickGrey": new_mat("C4_BrickGrey", "#787C7B", 0.0, 0.8),
    "BrickRed": new_mat("C4_BrickRed", "#8F5544", 0.0, 0.78),
    "Timber": new_mat("C4_Timber", "#8A6B45", 0.0, 0.6),
    "Bronze": new_mat("C4_Bronze", "#7A6242", 0.45, 0.42),
    "SignLight": new_mat("C4_SignLight", "#F5F4EE", 0.25, 0.32, "#FFF2DC", 0.08),
    "SignDark": new_mat("C4_SignDark", "#3A3D3F", 0.25, 0.42),
    "SignRed": new_mat("C4_SignRed", "#B6382C", 0.0, 0.55),
    "Rock": new_mat("C4_Rock", "#D7D4C8", 0.0, 0.82),
    "GrassRoof": new_mat("C4_GrassRoof", "#5F7D4F", 0.0, 0.9),
    "Yellow": new_mat("C4_Yellow", "#DDAA25", 0.05, 0.55),
}


# ---------------------------------------------------------------------------
# Geometry accumulation: axis-aligned boxes merged per (landmark, material)
# ---------------------------------------------------------------------------
class Acc:
    def __init__(self):
        self.verts = []
        self.faces = []

    def add_box(self, x0, x1, y0, y1, z0, z1):
        b = len(self.verts)
        self.verts += [
            (x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0),
            (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1),
        ]
        self.faces += [
            (b + 0, b + 3, b + 2, b + 1),
            (b + 4, b + 5, b + 6, b + 7),
            (b + 0, b + 1, b + 5, b + 4),
            (b + 2, b + 3, b + 7, b + 6),
            (b + 3, b + 0, b + 4, b + 7),
            (b + 1, b + 2, b + 6, b + 5),
        ]

    def add_quad(self, p0, p1, p2, p3):
        b = len(self.verts)
        self.verts += [tuple(p0), tuple(p1), tuple(p2), tuple(p3)]
        self.faces.append((b, b + 1, b + 2, b + 3))

    def add_tri(self, p0, p1, p2):
        b = len(self.verts)
        self.verts += [tuple(p0), tuple(p1), tuple(p2)]
        self.faces.append((b, b + 1, b + 2))

    def add_prism(self, poly, z0, z1):
        """Extrude a CCW 2D polygon between z0 and z1 (both caps + sides)."""
        n = len(poly)
        b = len(self.verts)
        self.verts += [(p[0], p[1], z0) for p in poly]
        self.verts += [(p[0], p[1], z1) for p in poly]
        # bottom (reverse), top
        self.faces.append(tuple(b + i for i in reversed(range(n))))
        self.faces.append(tuple(b + n + i for i in range(n)))
        for i in range(n):
            j = (i + 1) % n
            self.faces.append((b + i, b + j, b + n + j, b + n + i))

    def add_ring(self, cx, cy, r_out, r_in, z0, z1, n=48, a0=0.0, a1=2 * math.pi):
        # closed annulus (or arc)
        closed = abs((a1 - a0) - 2 * math.pi) < 1e-6
        steps = n if closed else n + 1
        b = len(self.verts)
        for k in range(steps):
            a = a0 + (a1 - a0) * (k / n)
            c, s = math.cos(a), math.sin(a)
            self.verts.append((cx + c * r_out, cy + s * r_out, z0))
            self.verts.append((cx + c * r_in, cy + s * r_in, z0))
            self.verts.append((cx + c * r_out, cy + s * r_out, z1))
            self.verts.append((cx + c * r_in, cy + s * r_in, z1))
        cnt = n if closed else n
        for k in range(cnt):
            a = b + k * 4
            c = b + ((k + 1) % steps) * 4
            self.faces.append((a + 2, c + 2, c + 3, a + 3))      # top
            self.faces.append((a + 0, a + 1, c + 1, c + 0))      # bottom
            self.faces.append((a + 0, c + 0, c + 2, a + 2))      # outer wall
            self.faces.append((a + 1, a + 3, c + 3, c + 1))      # inner wall


_ACC = {}
_CUR = None
_CUR_EMPTY = None
_CUR_TEXTS = []


def begin(lid, cx, cz):
    global _CUR, _CUR_EMPTY, _ACC, _CUR_TEXTS
    _CUR = lid
    _ACC = {}
    _CUR_TEXTS = []
    empty = bpy.data.objects.new("G_" + lid, None)
    empty.empty_display_size = 1.0
    empty.location = (cx, -cz, 0.0)
    C4.objects.link(empty)
    _CUR_EMPTY = empty
    return empty


def acc(mat):
    if mat not in _ACC:
        _ACC[mat] = Acc()
    return _ACC[mat]


def box(mat, x0, x1, y0, y1, z0, z1):
    if x1 < x0: x0, x1 = x1, x0
    if y1 < y0: y0, y1 = y1, y0
    if z1 < z0: z0, z1 = z1, z0
    acc(mat).add_box(x0, x1, y0, y1, z0, z1)


def cbox(mat, cx, cy, w, d, z0, z1):
    box(mat, cx - w / 2, cx + w / 2, cy - d / 2, cy + d / 2, z0, z1)


def finline(mat, x0, x1, n, y0, y1, z0, z1, w=0.16):
    for i in range(n):
        x = x0 + (x1 - x0) * (i / (n - 1)) if n > 1 else (x0 + x1) / 2
        box(mat, x - w / 2, x + w / 2, y0, y1, z0, z1)


def beam2d(mat, x0, y0, x1, y1, width, z0, z1):
    """A straight horizontal beam between two XY points (width lateral)."""
    dx, dy = x1 - x0, y1 - y0
    ln = math.hypot(dx, dy) or 1e-6
    nx, ny = -dy / ln * width / 2, dx / ln * width / 2
    poly = [(x0 + nx, y0 + ny), (x1 + nx, y1 + ny), (x1 - nx, y1 - ny), (x0 - nx, y0 - ny)]
    acc(mat).add_prism(poly, z0, z1)


def flying_roof(mat, half_w, half_d, z_eave, rise, upturn, nx=28, ny=18,
                thickness=0.38, ridge_frac=0.24, sag=0.0):
    """Curved Chinese hip roof with a short ridge and upturned eave corners."""
    a = acc(mat)
    v0 = len(a.verts)
    for i in range(ny + 1):
        v = -1 + 2 * i / ny
        for j in range(nx + 1):
            u = -1 + 2 * j / nx
            t = max(abs(v), (abs(u) - ridge_frac) / (1 - ridge_frac))
            t = min(1.0, max(0.0, t))
            z = z_eave + rise * (1 - t)
            # gentle concave curve of the main slopes
            z -= sag * (t ** 1.6)
            eu = max(0.0, (abs(u) - 0.70) / 0.30)
            ev = max(0.0, (abs(v) - 0.70) / 0.30)
            z += upturn * (eu ** 2 + ev ** 2) * (0.3 + 0.7 * t)
            a.verts.append((u * half_w, v * half_d, z))
    for i in range(ny):
        for j in range(nx):
            p = v0 + i * (nx + 1) + j
            q = p + nx + 1
            a.faces.append((p, p + 1, q + 1, q))
    # underside (shifted down) + closed co-planar bottom facing down
    v1 = len(a.verts)
    for i in range(ny + 1):
        for j in range(nx + 1):
            x, y, z = a.verts[v0 + i * (nx + 1) + j]
            a.verts.append((x, y, z - thickness))
    for i in range(ny):
        for j in range(nx):
            p = v1 + i * (nx + 1) + j
            q = p + nx + 1
            a.faces.append((p, q, q + 1, p + 1))
    # rim strip
    def rim(ia, ib):
        a.faces.append((v0 + ia, v1 + ia, v1 + ib, v0 + ib))
    for j in range(nx):
        rim(j, j + 1)                                           # south edge
        rim(ny * (nx + 1) + j + 1, ny * (nx + 1) + j)           # north edge
    for i in range(ny):
        rim(i * (nx + 1) + 1, (i + 1) * (nx + 1) + 1)           # west? (u=-1 is j=0 *but* x=-w)
        rim((i + 1) * (nx + 1), i * (nx + 1))                   # east
    return a


_font_cache = {}


def get_font(fname):
    if fname not in _font_cache:
        _font_cache[fname] = bpy.data.fonts.load(os.path.join(r"C:\Windows\Fonts", fname))
    return _font_cache[fname]


def add_text(body, size, x, y, z, mat, font="simkai.ttf", extrude=0.045,
             align="CENTER", line_spacing=1.0, face_front=True, rot_z=0.0):
    """Flat extruded text on a wall. Text lies in XZ plane, facing -Y."""
    cu = bpy.data.curves.new("c4_text", "FONT")
    cu.body = body
    cu.size = size
    cu.extrude = extrude
    cu.bevel_depth = 0.0
    cu.align_x = align
    cu.align_y = "CENTER"
    cu.space_line = line_spacing
    cu.font = get_font(font)
    ob = bpy.data.objects.new("txt_" + body.replace("\n", "")[:12], cu)
    C4.objects.link(ob)
    ob.location = (x, y, z)
    if face_front:
        ob.rotation_euler = (math.pi / 2, 0.0, 0.0)
    else:
        ob.rotation_euler = (math.pi / 2, 0.0, math.pi)
    if rot_z:
        ob.rotation_euler.rotate_axis("Z", rot_z)
    cu.materials.append(MATS[mat])
    bpy.context.view_layer.objects.active = ob
    for o in bpy.context.selected_objects:
        o.select_set(False)
    ob.select_set(True)
    bpy.ops.object.convert(target="MESH")
    ob = bpy.context.active_object
    ob["landmarkId"] = _CUR
    ob.parent = _CUR_EMPTY
    _CUR_TEXTS.append(ob)
    return ob


def end():
    global _ACC, _CUR_EMPTY
    for matname, a in _ACC.items():
        if not a.verts:
            continue
        me = bpy.data.meshes.new("c4_" + _CUR + "_" + matname)
        me.from_pydata(a.verts, [], a.faces)
        me.update()
        ob = bpy.data.objects.new("c4_" + _CUR + "_" + matname, me)
        C4.objects.link(ob)
        me.materials.append(MATS[matname])
        ob.parent = _CUR_EMPTY
        ob["landmarkId"] = _CUR
    _ACC = {}
    _CUR_EMPTY = None
    _CUR_TEXTS = []

# ---------------------------------------------------------------------------
# Execute the building modules (they call begin()/end() for each landmark)
# ---------------------------------------------------------------------------
_here = os.path.dirname(os.path.abspath(__file__))
for _part in ("campus_v4_towers.py", "campus_v4_gate.py"):
    _path = os.path.join(_here, _part)
    exec(compile(open(_path, encoding="utf-8").read(), _path, "exec"), globals())

# darker backface-friendly material for opaque/translucent walls
for m in MATS.values():
    try:
        m.use_backface_culling = False
    except Exception:
        pass

bpy.context.view_layer.update()
print("C4_OBJECTS", len(C4.objects))

tri_count = 0
for ob in C4.objects:
    if ob.type == "MESH":
        ob.data.calc_loop_triangles()
        tri_count += len(ob.data.loop_triangles)
print("C4_TRIS", tri_count)

xs, ys, zs = [], [], []
for ob in C4.objects:
    if ob.type != "MESH":
        continue
    for v in ob.bound_box:
        w = ob.matrix_world @ Vector(v)
        xs.append(w.x); ys.append(w.y); zs.append(w.z)
print("C4_BOUNDS x %.1f..%.1f  y %.1f..%.1f  z %.1f..%.1f" % (
    min(xs), max(xs), min(ys), max(ys), min(zs), max(zs)))

bpy.ops.object.select_all(action="DESELECT")
for ob in C4.objects:
    ob.select_set(True)
bpy.context.view_layer.objects.active = C4.objects[0]
bpy.ops.export_scene.gltf(
    filepath=OUT_GLB, export_format="GLB", use_selection=True, export_apply=True,
    export_yup=True, export_animations=False, export_cameras=False, export_lights=False,
    export_extras=True,
    export_draco_mesh_compression_enable=True,
    export_draco_mesh_compression_level=6,
    export_draco_position_quantization=14,
    export_draco_normal_quantization=10,
    export_draco_texcoord_quantization=12,
    export_draco_color_quantization=8,
    export_draco_generic_quantization=12,
)
print("C4_GLB", OUT_GLB, os.path.getsize(OUT_GLB), "bytes in", round(time.time() - t0, 1), "s")

os.makedirs(os.path.join(ROOT, "renders"), exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, "renders", "campus_v4_model.blend"), compress=True)
print("C4_BLEND_SAVED")
