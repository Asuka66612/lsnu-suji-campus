"""Part 3 of campus_v4_build.py — 西入口 stone gate, twin clock towers, 校名石."""

import random

random.seed(20261229)


def add_disc(mat, x, y, z, radius, thickness=0.14, verts=26):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=thickness,
                                        location=(x, y, z), rotation=(math.pi / 2, 0, 0))
    ob = bpy.context.active_object
    ob.data.materials.append(MATS[mat])
    for p in ob.data.polygons:
        p.use_smooth = True
    ob["landmarkId"] = _CUR
    ob.parent = _CUR_EMPTY
    return ob


def gate_tower(tx, dark=False):
    stone = "GateStone"
    stone_d = "GateStoneDark"
    # stepped granite plinth
    box(stone, tx - 5.6, tx + 5.6, -5.6, 5.6, 0.0, 1.0)
    box(stone, tx - 5.0, tx + 5.0, -5.0, 5.0, 1.0, 7.2)
    box(stone_d, tx - 5.1, tx + 5.1, -5.1, 5.1, 6.9, 7.25)
    # battered shaft in 4 stepped sections
    for i, (hw, z0, z1) in enumerate(((4.55, 7.2, 10.2), (4.15, 10.2, 16.2),
                                      (3.85, 16.2, 21.4), (3.9, 21.4, 22.3))):
        box(stone, tx - hw, tx + hw, -hw, hw, z0, z1)
    # corner pilasters (vertical grooves)
    for sx in (-1, 1):
        for sy in (-1, 1):
            box(stone, tx + sx * 4.2 - 0.55, tx + sx * 4.2 + 0.55,
                sy * 4.2 - 0.55, sy * 4.2 + 0.55, 7.2, 22.3)
    # central red-brown vertical strip on the front
    box("RedAccent", tx - 0.26, tx + 0.26, -4.26, -4.12, 10.2, 22.0)
    # stepped cap
    box(stone, tx - 4.4, tx + 4.4, -4.4, 4.4, 22.3, 23.4)
    box(stone, tx - 3.5, tx + 3.5, -3.5, 3.5, 23.4, 24.8)
    box(stone_d, tx - 3.6, tx + 3.6, -3.6, 3.6, 24.4, 24.9)
    # emblem plaque
    box("WhiteStone", tx - 2.5, tx + 2.5, -4.08, -3.72, 18.0, 21.2)
    add_disc("Bronze", tx, -4.10, 19.95, 1.25, 0.16)
    add_disc("SignLight", tx, -4.20, 19.95, 0.95, 0.10)
    add_disc("Bronze", tx, -4.26, 19.95, 0.62, 0.10)
    # vertical fin slots either side of plaque
    for sx in (-1, 1):
        for k in range(3):
            xx = tx + sx * (3.05 + k * 0.22)
            box(stone_d, xx - 0.06, xx + 0.06, -4.05, -3.82, 18.4, 20.8)
    # small arched guard window (dark + arch cap) on the base, front
    box("GlassDark", tx - 0.9, tx + 0.9, -5.03, -4.86, 2.0, 4.6)
    add_disc("GlassDark", tx, -4.94, 4.6, 0.9, 0.12)
    box("Frame", tx - 0.08, tx + 0.08, -5.08, -4.82, 2.0, 5.4)
    box("Frame", tx - 0.9, tx + 0.9, -5.08, -4.82, 3.35, 3.45)
    # side arch windows (dark)
    for sx in (-1, 1):
        box("GlassDark", tx + sx * 5.0 - 0.04, tx + sx * 5.0 + 0.04, -0.9, 0.9, 2.0, 4.2)
    # top lantern
    box("Frame", tx - 1.7, tx + 1.7, -1.7, 1.7, 24.8, 25.0)
    box("GlassDark", tx - 1.3, tx + 1.3, -1.3, 1.3, 25.0, 25.8)


def gate_wall():
    # three openings separated by granite piers
    piers = [(-20.8, -18.2), (-7.9, -5.3), (5.3, 7.9), (18.2, 20.8)]
    for x0, x1 in piers:
        box("GateStone", x0, x1, -1.85, 1.85, 0.0, 6.6)
        box("GateStoneDark", x0 - 0.08, x1 + 0.08, -1.95, 1.95, 0.0, 0.5)
    # lintel / entablature
    box("GateStone", -21.0, 21.0, -1.85, 1.85, 6.4, 9.1)
    # horizontal white ribs
    for zz in (6.7, 7.35, 8.0):
        box("WhiteStone", -21.05, 21.05, -1.95, 1.95, zz, zz + 0.28)
    box("GateStone", -21.3, 21.3, -2.05, 2.05, 9.1, 9.45)
    box("WhiteStone", -21.2, 21.2, -1.98, 1.98, 9.45, 9.62)
    # gates: dark steel bars in the 3 openings
    opens = [(-18.2, -7.9), (-5.3, 5.3), (7.9, 18.2)]
    for a, b in opens:
        n = max(8, round((b - a) / 0.85))
        for i in range(1, n):
            x = a + (b - a) * i / n
            box("Frame", x - 0.04, x + 0.04, -1.1, -1.02, 0.15, 6.2)
        for zz in (0.35, 2.9, 6.1):
            box("Frame", a + 0.15, b - 0.15, -1.13, -1.0, zz, zz + 0.12)
    # gate closer posts
    for xx in (-18.0, -7.9, 5.3, 18.0):
        box("WhiteStone", xx - 0.28, xx + 0.28, -2.2, -1.8, 0.0, 2.6)


begin("west-entrance", -20.0, 98.0)
gate_wall()
gate_tower(-26.0)
gate_tower(26.0)

# ---- 校名石 (school-name boulder) inside the gate, on axis -----------------
# displaced ico-sphere
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=1.0, location=(0.0, 8.6, 1.9))
rock = bpy.context.active_object
rock.name = "c4_rock"
rock.scale = (4.4, 2.05, 2.25)
bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
rock.data.materials.append(MATS["Rock"])
for v in rock.data.vertices:
    n = v.co.normalized()
    d = 1.0 + 0.10 * math.sin(n.x * 7.1 + n.z * 3.2) + 0.07 * math.sin(n.y * 9.0 + 1.3) + 0.06 * math.cos(n.z * 11.0)
    v.co *= d
# flatten bottom slightly
for v in rock.data.vertices:
    if v.co.z < -0.5:
        v.co.z = -0.5 + (v.co.z + 0.5) * 0.25
rock["landmarkId"] = "west-entrance"
rock.parent = _CUR_EMPTY
for p in rock.data.polygons:
    p.use_smooth = True
# base gravel plinth
box("GateStoneDark", -4.6, 4.6, 6.3, 11.0, 0.0, 0.45)
# crimson inscription on the south face of the rock (faces -Y = outside)
add_text("乐 山 师 范 学 院", 1.55, 0.0, 6.53, 2.55, "SignRed", font="simkai.ttf", extrude=0.06)
add_text("LESHAN NORMAL UNIVERSITY", 0.34, 0.0, 6.50, 1.55, "SignRed", font="simhei.ttf", extrude=0.035)
end()
