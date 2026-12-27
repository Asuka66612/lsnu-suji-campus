"""鼎堂-图书馆 · Blender 精细模型（初版）

依据用户提供的三张实拍图重建：
  - 大跨度悬浮挑檐屋顶（深灰檐口 + 浅灰密拼金属吊顶）
  - 四层逐级外挑的银白色水平叠板，环抱中央通高玻璃幕墙
  - 通高玻璃中厅、金属竖挺/横梁与“鼎堂图书馆”立体字
  - 底层通高玻璃大堂、白色柱廊、铜色入口门框与柱廊门厅
  - 宽台阶、两侧绿化台地、白色栏杆与灌木

运行：
  blender --background --factory-startup --python tools/blender/build_library.py

输出：
  src/assets/library.glb（单位：米；正立面朝 Blender -Y，导出 glTF 后为 +Z）
"""

import math
import os
import time

import bpy


ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
OUT = os.environ.get("LIBRARY_GLB_OUT", os.path.join(ROOT, "src", "assets", "library.glb"))
FONT = r"C:\Windows\Fonts\simhei.ttf"

t0 = time.time()
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
scene.unit_settings.scale_length = 1.0
coll = scene.collection

created = []


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
def lin(hex_value):
    """sRGB hex -> linear RGBA for Principled BSDF inputs."""
    h = hex_value.lstrip("#")
    r, g, b = (int(h[i : i + 2], 16) / 255.0 for i in (0, 2, 4))

    def conv(c):
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    return (conv(r), conv(g), conv(b), 1.0)


def make_mat(name, color, metallic=0.0, roughness=0.6, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf is None:
        bsdf = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    inputs = bsdf.inputs
    inputs["Base Color"].default_value = lin(color)
    inputs["Metallic"].default_value = metallic
    inputs["Roughness"].default_value = roughness
    if emission:
        for key in ("Emission Color", "Emission"):
            if key in inputs:
                inputs[key].default_value = lin(emission)
                break
        if "Emission Strength" in inputs:
            inputs["Emission Strength"].default_value = emission_strength
    mat.diffuse_color = lin(color)
    return mat


# 材质：偏冷的银白叠板 + 深灰悬浮屋顶 + 蓝灰反光玻璃
M = {
    "WhiteStone": make_mat("LIB_WhiteStone", "#E4E2DB", metallic=0.04, roughness=0.58),
    "Louver": make_mat("LIB_Louver", "#F4F2EB", metallic=0.06, roughness=0.46),
    "SlateFascia": make_mat("LIB_SlateFascia", "#333C46", metallic=0.36, roughness=0.44),
    "RoofTop": make_mat("LIB_RoofTop", "#58626B", metallic=0.28, roughness=0.62),
    # 吊顶朝下，只吃到场景里偏绿的地面反射光；加一点点浅灰自发光，保持实拍里的银灰铝板质感
    "Soffit": make_mat("LIB_Soffit", "#B7B8B4", metallic=0.22, roughness=0.46, emission="#B0B1AC", emission_strength=0.8),
    "SoffitRib": make_mat("LIB_SoffitRib", "#8D9295", metallic=0.22, roughness=0.52, emission="#7C8184", emission_strength=0.5),
    "GlassBlue": make_mat(
        "LIB_GlassBlue", "#6FAFD9", metallic=0.07, roughness=0.12,
        emission="#FFD28A", emission_strength=0.02,
    ),
    "GlassDeep": make_mat(
        "LIB_GlassDeep", "#31526B", metallic=0.15, roughness=0.16,
        emission="#FFD28A", emission_strength=0.02,
    ),
    "GlassDoor": make_mat(
        "LIB_GlassDoor", "#2D2A24", metallic=0.10, roughness=0.22,
        emission="#FFD28A", emission_strength=0.02,
    ),
    "Frame": make_mat("LIB_Frame", "#61798C", metallic=0.32, roughness=0.36),
    "Bronze": make_mat("LIB_Bronze", "#71604A", metallic=0.56, roughness=0.36),
    "Sign": make_mat("LIB_Sign", "#F1F3EF", metallic=0.18, roughness=0.28, emission="#DDE6EC", emission_strength=0.12),
    "Foliage": make_mat("LIB_Foliage", "#6E8B4B", roughness=0.88),
    "GreenBed": make_mat("LIB_GreenBed", "#5B7C45", roughness=0.9),
    "DarkReveal": make_mat("LIB_DarkReveal", "#1F252C", metallic=0.2, roughness=0.56),
}


def add_box(name, bounds, mat):
    x0, x1, y0, y1, z0, z1 = bounds
    sx, sy, sz = x1 - x0, y1 - y0, z1 - z0
    hx, hy, hz = sx / 2.0, sy / 2.0, sz / 2.0
    mesh = bpy.data.meshes.new(name)
    verts = [
        (-hx, -hy, -hz), (hx, -hy, -hz), (hx, hy, -hz), (-hx, hy, -hz),
        (-hx, -hy, hz), (hx, -hy, hz), (hx, hy, hz), (-hx, hy, hz),
    ]
    faces = [
        (0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4),
        (2, 3, 7, 6), (1, 2, 6, 5), (3, 0, 4, 7),
    ]
    mesh.from_pydata(verts, [], faces)
    mesh.materials.append(mat)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    coll.objects.link(obj)
    obj.location = ((x0 + x1) / 2.0, (y0 + y1) / 2.0, (z0 + z1) / 2.0)
    created.append(obj)
    return obj


def add_rot_box(name, size, loc, rot, mat):
    mesh = bpy.data.meshes.new(name)
    hx, hy, hz = size[0] / 2.0, size[1] / 2.0, size[2] / 2.0
    verts = [
        (-hx, -hy, -hz), (hx, -hy, -hz), (hx, hy, -hz), (-hx, hy, -hz),
        (-hx, -hy, hz), (hx, -hy, hz), (hx, hy, hz), (-hx, hy, hz),
    ]
    faces = [
        (0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4),
        (2, 3, 7, 6), (1, 2, 6, 5), (3, 0, 4, 7),
    ]
    mesh.from_pydata(verts, [], faces)
    mesh.materials.append(mat)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    coll.objects.link(obj)
    obj.location = loc
    obj.rotation_euler = rot
    created.append(obj)
    return obj


def add_ico(name, loc, scale, mat):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1.0, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    obj.data.materials.append(mat)
    created.append(obj)
    return obj


def add_text(name, body, size, loc, font_path, mat, extrude=0.06):
    font = bpy.data.fonts.load(font_path)
    curve = bpy.data.curves.new(name, "FONT")
    curve.body = body
    curve.size = size
    curve.extrude = extrude
    curve.align_x = "CENTER"
    curve.align_y = "CENTER"
    curve.space_character = 1.08
    curve.font = font
    obj = bpy.data.objects.new(name, curve)
    coll.objects.link(obj)
    obj.location = loc
    obj.rotation_euler = (math.pi / 2.0, 0.0, 0.0)
    obj.data.materials.append(mat)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.convert(target="MESH")
    obj = bpy.context.active_object
    obj.name = name
    created.append(obj)
    return obj


# ---------------------------------------------------------------------------
# 尺寸常量（米）—— 与校园场景中 60m 宽的体育馆、48m 宽的场地区域相称
# ---------------------------------------------------------------------------
BASE_Z = 0.50
LOBBY_TOP = 5.20
BAND_TOP = 5.86
LOBBY_HW = 20.75
LOBBY_HD = 14.75
ATR_HW = 3.95
ATR_HD = 12.80

# (外侧半宽, 进深, 层高) —— 下大上小，形成实拍里的层叠挑板
TIERS = [
    (23.40, 30.60, 3.05),
    (22.85, 29.50, 2.95),
    (22.35, 28.40, 2.85),
    (21.90, 27.30, 2.75),
]
INNER_HW = 4.08


# ---------------------------------------------------------------------------
# 1. 基座平台与正面大台阶
# ---------------------------------------------------------------------------
add_box("Plinth", (-24.5, 24.5, -19.25, 19.25, 0.0, BASE_Z), M["WhiteStone"])
# 基座顶部一圈较细的深色凹缝，给平台一个收边阴影
add_box("PlinthReveal", (-23.9, 23.9, -18.65, 18.65, BASE_Z - 0.02, BASE_Z + 0.015), M["DarkReveal"])

STEPS = 6
step_w, step_h, step_d = 15.0, BASE_Z / STEPS, 0.47
for i in range(STEPS):
    y1 = -19.25 - i * step_d
    y0 = y1 - step_d
    top = BASE_Z - (i + 1) * step_h
    add_box(f"Stair{i:02d}", (-step_w / 2, step_w / 2, y0, y1 + 0.01, 0.0, top), M["WhiteStone"])

# 台阶两侧白色栏杆（照片 1/3 里入口两侧的白色装饰栏板）
rail_x = step_w / 2 + 0.22
rail_top_a, rail_top_b = 1.30, 0.86
rail_y_a, rail_y_b = -19.35, -21.95
rail_dy = rail_y_b - rail_y_a
rail_dz = rail_top_b - rail_top_a
rail_len = math.hypot(rail_dy, rail_dz)
rail_ang = math.atan2(rail_dz, -rail_dy)
for s in (-1, 1):
    cx = s * rail_x
    for k, off in enumerate((0.0, -0.22)):
        add_rot_box(
            "StairRail",
            (0.10, rail_len, 0.10),
            (cx, (rail_y_a + rail_y_b) / 2.0, (rail_top_a + rail_top_b) / 2.0 + off),
            (rail_ang, 0.0, 0.0),
            M["Louver"],
        )
    for j, f in enumerate((0.03, 0.35, 0.67, 0.98)):
        py = rail_y_a + rail_dy * f
        pz_top = rail_top_a + rail_dz * f
        add_box(
            f"StairRailPost{j}",
            (cx - 0.075, cx + 0.075, py - 0.075, py + 0.075, pz_top - 0.68, pz_top + 0.03),
            M["Louver"],
        )


# 正面两侧的绿化台地与修剪灌木
for s in (-1, 1):
    xa, xb = (8.7, 20.2) if s > 0 else (-20.2, -8.7)
    add_box("PlanterCurb", (xa, xb, -19.05, -16.15, BASE_Z, BASE_Z + 0.34), M["WhiteStone"])
    add_box("PlanterBed", (xa + 0.28, xb - 0.28, -18.78, -16.42, BASE_Z + 0.33, BASE_Z + 0.46), M["GreenBed"])
    for si, sx in enumerate((10.4, 13.1, 15.8, 18.4)):
        r = 0.58 + 0.07 * ((si + (1 if s > 0 else 0)) % 2)
        add_ico(
            "Shrub",
            (s * sx, -17.65 - 0.12 * (si % 2), BASE_Z + 0.44 + r * 0.72),
            (r, r * 0.9, r * 0.78),
            M["Foliage"],
        )


# ---------------------------------------------------------------------------
# 2. 首层通高玻璃大堂 + 白色柱廊 + 金属窗框
# ---------------------------------------------------------------------------
add_box(
    "LobbyGlass",
    (-LOBBY_HW, LOBBY_HW, -LOBBY_HD, LOBBY_HD, BASE_Z, LOBBY_TOP),
    M["GlassDeep"],
)

# 正面 / 背面柱子：中间留出主入口
front_cols = [20.32, 16.95, 13.58, 10.21, 6.84, 3.08, -3.08, -6.84, -10.21, -13.58, -16.95, -20.32]
for ys in (-1, 1):
    cy = ys * (LOBBY_HD + 0.12)
    for i, cx in enumerate(front_cols):
        add_box(
            f"Col{'F' if ys < 0 else 'B'}{i}",
            (cx - 0.34, cx + 0.34, cy - 0.36, cy + 0.36, BASE_Z, LOBBY_TOP),
            M["WhiteStone"],
        )

# 侧面柱子
side_cols = [13.95, 10.55, 7.15, 3.75, 0.35, -3.05, -6.45, -9.85, -13.25]
for xs in (-1, 1):
    cx = xs * (LOBBY_HW + 0.12)
    for i, cy in enumerate(side_cols):
        add_box(
            f"ColSide{'R' if xs > 0 else 'L'}{i}",
            (cx - 0.36, cx + 0.36, cy - 0.34, cy + 0.34, BASE_Z, LOBBY_TOP),
            M["WhiteStone"],
        )

# 竖向玻璃竖挺：正面 / 背面
n_mull = 29
for ys in (-1, 1):
    surf = ys * LOBBY_HD
    for i in range(n_mull):
        x = -LOBBY_HW + 0.55 + i * (2 * LOBBY_HW - 1.1) / (n_mull - 1)
        if abs(x) < 2.56:
            continue
        add_box(
            "MullionFB",
            (x - 0.035, x + 0.035, min(surf, surf + ys * 0.06), max(surf, surf + ys * 0.06), BASE_Z + 0.10, LOBBY_TOP - 0.03),
            M["Frame"],
        )
    for z in (2.05, 3.62):
        add_box(
            "TransomFB",
            (-LOBBY_HW + 0.15, LOBBY_HW - 0.15, min(surf, surf + ys * 0.07), max(surf, surf + ys * 0.07), z - 0.035, z + 0.035),
            M["Frame"],
        )

# 竖向玻璃竖挺：侧面
n_side = 21
for xs in (-1, 1):
    surf = xs * LOBBY_HW
    for i in range(n_side):
        y = -LOBBY_HD + 0.55 + i * (2 * LOBBY_HD - 1.1) / (n_side - 1)
        add_box(
            "MullionSide",
            (min(surf, surf + xs * 0.06), max(surf, surf + xs * 0.06), y - 0.035, y + 0.035, BASE_Z + 0.10, LOBBY_TOP - 0.03),
            M["Frame"],
        )
    for z in (2.05, 3.62):
        add_box(
            "TransomSide",
            (min(surf, surf + xs * 0.07), max(surf, surf + xs * 0.07), -LOBBY_HD + 0.15, LOBBY_HD - 0.15, z - 0.035, z + 0.035),
            M["Frame"],
        )


# ---------------------------------------------------------------------------
# 3. 主入口：铜色门框 + 深色门玻璃
# ---------------------------------------------------------------------------
door_y = -LOBBY_HD - 0.04
add_box("DoorPanel", (-2.36, 2.36, door_y - 0.03, door_y + 0.04, BASE_Z + 0.05, 4.06), M["GlassDoor"])

for x in (-2.40, 2.40):
    add_box("DoorJamb", (x - 0.09, x + 0.09, door_y - 0.055, door_y + 0.08, BASE_Z, 4.16), M["Bronze"])
add_box("DoorLintel", (-2.50, 2.50, door_y - 0.055, door_y + 0.08, 4.06, 4.24), M["Bronze"])
for x in (-0.80, 0.80):
    add_box("DoorStile", (x - 0.035, x + 0.035, door_y - 0.05, door_y + 0.04, BASE_Z + 0.05, 4.06), M["Bronze"])
add_box("DoorTransom", (-2.40, 2.40, door_y - 0.05, door_y + 0.04, 3.30, 3.38), M["Bronze"])
# 拉手
for x in (-0.70, 0.70):
    add_box("DoorHandle", (x - 0.025, x + 0.025, door_y - 0.12, door_y - 0.04, 1.35, 2.05), M["Sign"])
# 门内透出的一线暖光（夜色模式下在 JS 里提亮）
add_box("DoorGlow", (-1.9, 1.9, door_y - 0.035, door_y - 0.015, 3.48, 3.60), M["GlassDoor"])


# ---------------------------------------------------------------------------
# 4. 首层上方通长银白腰带 + 四层外挑叠板
# ---------------------------------------------------------------------------
band_hw = 23.60
band_hd = 15.52
add_box("BeltBand", (-band_hw, band_hw, -band_hd, band_hd, LOBBY_TOP, BAND_TOP), M["Louver"])
# 腰带下沿一道窄窄的阴影线
add_box("BeltShadow", (-band_hw - 0.01, band_hw + 0.01, -band_hd - 0.01, band_hd + 0.01, LOBBY_TOP - 0.13, LOBBY_TOP + 0.015), M["SlateFascia"])

z_cursor = BAND_TOP
for ti, (outer, depth, height) in enumerate(TIERS):
    z0, z1 = z_cursor, z_cursor + height
    z_cursor = z1
    for s in (-1, 1):
        x_inner = s * INNER_HW
        x_outer = s * outer
        xa, xb = sorted((x_inner, x_outer))
        # 玻璃体
        add_box(
            f"WingGlass{ti}{'R' if s > 0 else 'L'}",
            (xa, xb, -depth / 2.0, depth / 2.0, z0, z1),
            M["GlassBlue"],
        )
        # 上下厚板
        for zz0, zz1, label in ((z0, z0 + 0.44, "SlabBottom"), (z1 - 0.44, z1, "SlabTop")):
            add_box(
                f"Wing{label}{ti}{'R' if s > 0 else 'L'}",
                (xa - 0.22, xb + 0.22, -depth / 2.0 - 0.22, depth / 2.0 + 0.22, zz0, zz1),
                M["WhiteStone"],
            )
        # 两道细叠板（水平格栅）
        for k in (1, 2):
            zf = z0 + 0.44 + (height - 0.88) * (k / 3.0)
            add_box(
                f"WingFin{ti}{k}{'R' if s > 0 else 'L'}",
                (xa - 0.14, xb + 0.14, -depth / 2.0 - 0.14, depth / 2.0 + 0.14, zf - 0.085, zf + 0.085),
                M["Louver"],
            )

z_top = z_cursor  # ~17.46
# 屋檐下、顶层的暗色收头（让屋顶与叠板之间有一道阴影缝）
add_box("TopReveal", (-21.4, 21.4, -12.7, 12.7, z_top - 0.02, 17.82), M["DarkReveal"])


# ---------------------------------------------------------------------------
# 5. 中央通高玻璃中庭 + 竖挺 / 横梁
# ---------------------------------------------------------------------------
add_box("AtriumGlass", (-ATR_HW, ATR_HW, -ATR_HD, ATR_HD, LOBBY_TOP, 17.82), M["GlassBlue"])
for ys in (-1, 1):
    surf = ys * ATR_HD
    for i in range(-4, 5):
        x = i * 0.94
        add_box(
            "AtriumMullionV",
            (x - 0.042, x + 0.042, min(surf, surf + ys * 0.075), max(surf, surf + ys * 0.075), LOBBY_TOP + 0.05, 17.80),
            M["Frame"],
        )
    for z in (7.38, 8.89, 10.38, 11.86, 13.26, 14.71, 16.10):
        add_box(
            "AtriumMullionH",
            (-ATR_HW + 0.03, ATR_HW - 0.03, min(surf, surf + ys * 0.085), max(surf, surf + ys * 0.085), z - 0.04, z + 0.04),
            M["Frame"],
        )

# 屋顶中间的一块极窄深色压顶（让顶部在鸟瞰时显得有层次）
add_box("AtriumCrown", (-ATR_HW - 0.24, ATR_HW + 0.24, -ATR_HD - 0.15, ATR_HD + 0.15, 17.80, 17.92), M["SlateFascia"])


# ---------------------------------------------------------------------------
# 6. “鼎堂图书馆” 立体字（贴在中央玻璃幕墙前）
# ---------------------------------------------------------------------------
add_text(
    "LibrarySign",
    "鼎堂图书馆",
    size=1.24,
    loc=(0.0, -ATR_HD - 0.105, 6.82),
    font_path=FONT,
    mat=M["Sign"],
    extrude=0.055,
)


# ---------------------------------------------------------------------------
# 7. 悬浮大屋顶：深灰檐口 + 浅灰吊顶 + 密集金属板缝
# ---------------------------------------------------------------------------
ROOF_Z = 17.80
add_box("RoofSoffit", (-27.35, 27.35, -21.75, 21.75, ROOF_Z, ROOF_Z + 0.32), M["Soffit"])
add_box("RoofFascia", (-27.80, 27.80, -22.20, 22.20, ROOF_Z + 0.14, ROOF_Z + 0.93), M["SlateFascia"])
add_box("RoofCap", (-27.10, 27.10, -21.50, 21.50, ROOF_Z + 0.93, ROOF_Z + 1.20), M["RoofTop"])
# 顶部中间一条浅浅的深色脊线，避免鸟瞰顶面是一整块纯色
add_box("RoofSpine", (-0.28, 0.28, -20.6, 20.6, ROOF_Z + 1.20, ROOF_Z + 1.235), M["SlateFascia"])
add_box("RoofCrossSpine", (-26.0, 26.0, -0.20, 0.20, ROOF_Z + 1.20, ROOF_Z + 1.222), M["SlateFascia"])
# 顶面细板缝（很浅，只在鸟瞰时提供一点材质层次）
ypos_top = -19.0
while ypos_top <= 19.01:
    add_box("RoofTopSeam", (-27.0, 27.0, ypos_top - 0.035, ypos_top + 0.035, ROOF_Z + 1.20, ROOF_Z + 1.214), M["SlateFascia"])
    ypos_top += 2.7

# 吊顶板缝：细密的纵向 + 横向肋线，位于吊顶下方 1.5cm
seam_z0, seam_z1 = ROOF_Z - 0.016, ROOF_Z + 0.004
xpos = -26.3
while xpos <= 26.31:
    add_box("SoffitSeamX", (xpos - 0.028, xpos + 0.028, -21.0, 21.0, seam_z0, seam_z1), M["SoffitRib"])
    xpos += 1.68
ypos = -20.4
while ypos <= 20.41:
    add_box("SoffitSeamY", (-27.0, 27.0, ypos - 0.022, ypos + 0.022, seam_z0, seam_z1), M["SoffitRib"])
    ypos += 3.4


# ---------------------------------------------------------------------------
# 8. 按材质合并网格，减小 draw call
# ---------------------------------------------------------------------------
bpy.ops.object.select_all(action="DESELECT")
bpy.context.view_layer.update()

groups = {}
for ob in list(created):
    if ob.type != "MESH" or not ob.data.materials:
        continue
    key = ob.data.materials[0].name
    groups.setdefault(key, []).append(ob)

joined = []
for key, obs in groups.items():
    bpy.ops.object.select_all(action="DESELECT")
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    if len(obs) > 1:
        bpy.ops.object.join()
    res = bpy.context.view_layer.objects.active
    res.name = key
    res.data.name = key
    joined.append(res)

bpy.context.view_layer.update()

# 统计
tri_count = 0
for o in joined:
    o.data.calc_loop_triangles()
    tri_count += len(o.data.loop_triangles)
xs = []
ys = []
zs = []
for o in joined:
    for corner in o.bound_box:
        wc = o.matrix_world @ __import__("mathutils").Vector(corner)
        xs.append(wc.x)
        ys.append(wc.y)
        zs.append(wc.z)

print("LIBRARY objects:", len(joined), "tris:", tri_count)
print("LIBRARY bounds X %.2f..%.2f  Y %.2f..%.2f  Z %.2f..%.2f" % (min(xs), max(xs), min(ys), max(ys), min(zs), max(zs)))
print("LIBRARY materials:", [o.data.materials[0].name for o in joined])

os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.object.select_all(action="DESELECT")
for o in joined:
    o.select_set(True)
bpy.context.view_layer.objects.active = joined[0]
bpy.ops.export_scene.gltf(
    filepath=OUT,
    export_format="GLB",
    use_selection=True,
    export_apply=True,
    export_yup=True,
    export_animations=False,
    export_cameras=False,
    export_lights=False,
)
print("LIBRARY exported:", OUT, os.path.getsize(OUT), "bytes in %.1fs" % (time.time() - t0))
