"""Part 2 of campus_v4_build.py — executed via exec() from the main script."""

# ---------------------------------------------------------------------------
# 明理楼 A-D  (理工组团 1-1..1-4) — Chinese flying-eave towers
# ---------------------------------------------------------------------------
def build_mingli_tower(lid, cx, cz, W, D, H, floors, label, main_sign=False):
    begin(lid, cx, cz)
    hw, hd = W / 2.0, D / 2.0
    pod = 9.6

    # glass podium core + white colonnade
    cbox("GlassDark", 0, 0, W - 2.6, D - 2.6, 0.3, pod - 0.9)
    cbox("WhiteStone", 0, 0, W + 0.5, D + 0.5, pod - 1.0, pod + 0.35)
    cbox("Concrete", 0, 0, W + 1.0, D + 1.0, 0.0, 0.5)
    # columns along all four sides
    nf = max(4, round(W / 2.9))
    for i in range(nf):
        x = -hw + 0.6 + (W - 1.2) * i / (nf - 1)
        for s in (-1, 1):
            box("WhiteStone", x - 0.34, x + 0.34, s * (hd - 0.15) - 0.34, s * (hd - 0.15) + 0.34, 0.5, pod - 1.0)
    ns = max(4, round(D / 2.9))
    for i in range(ns):
        y = -hd + 0.6 + (D - 1.2) * i / (ns - 1)
        for s in (-1, 1):
            box("WhiteStone", s * (hw - 0.15) - 0.34, s * (hw - 0.15) + 0.34, y - 0.34, y + 0.34, 0.5, pod - 1.0)
    # podium entrance door canopy (front centre)
    box("Frame", -3.3, 3.3, -hd - 2.8, -hd - 0.2, 4.5, 4.85)

    # tower shaft: dark glass body
    z0 = pod + 0.35
    cbox("GlassDark", 0, 0, W - 1.0, D - 1.0, z0, H - 0.3)

    fh = (H - z0) / floors
    # white floor bands + red accent lines (they wrap all four faces)
    for k in range(1, floors):
        z = z0 + k * fh
        box("WarmBand", -hw - 0.16, hw + 0.16, -hd - 0.16, hd + 0.16, z - 0.28, z + 0.32)
        box("RedAccent", -hw - 0.22, hw + 0.22, -hd - 0.22, hd + 0.22, z - 0.44, z - 0.31)

    # front: concrete portal frame around dark fin fields + centre glass stair strip
    for s in (-1, 1):
        box("Concrete", s * (hw - 0.75) - 0.75, s * (hw - 0.75) + 0.75, -hd - 0.62, -hd + 0.08, z0, H)
    box("Concrete", -hw, hw, -hd - 0.62, -hd + 0.08, H - 1.55, H)
    box("Concrete", -hw, hw, -hd - 0.55, -hd + 0.08, z0, z0 + 0.6)
    # central glazed strip
    box("GlassPale", -2.1, 2.1, -hd - 0.24, -hd - 0.04, z0 + 0.6, H - 1.55)
    for s in (-1, 1):
        box("Concrete", s * 2.3 - 0.2, s * 2.3 + 0.2, -hd - 0.66, -hd + 0.06, z0 + 0.6, H - 1.55)
    z = z0 + fh
    while z < H - 1.6:
        box("Frame", -2.1, 2.1, -hd - 0.30, -hd - 0.20, z - 0.10, z + 0.10)
        z += fh
    # vertical mullions in the strip
    for xx in (-1.05, 0.0, 1.05):
        box("Frame", xx - 0.05, xx + 0.05, -hd - 0.30, -hd - 0.16, z0 + 0.6, H - 1.55)

    # fin fields (left/right of the centre strip) on the front
    for xa, xb in ((-hw + 1.55, -2.55), (2.55, hw - 1.55)):
        n = max(4, round((xb - xa) / 0.62))
        finline("DarkLouver", xa, xb, n, -hd - 0.62, -hd - 0.02, z0 + 0.6, H - 1.55, 0.14)
        # faint horizontal floor lines behind the fins
        z = z0 + fh
        while z < H - 1.8:
            box("DarkLouver", xa, xb, -hd - 0.40, -hd + 0.02, z - 0.09, z + 0.09)
            z += fh

    # back: simpler fin field
    n = max(4, round(W / 0.7))
    finline("DarkLouver", -hw + 1.1, hw - 1.1, n, hd - 0.05, hd + 0.58, z0 + 0.6, H - 1.55, 0.14)
    box("Concrete", -hw, hw, hd - 0.08, hd + 0.62, H - 1.55, H)
    box("Concrete", -hw, hw, hd - 0.08, hd + 0.55, z0, z0 + 0.6)

    # crown: dark louver lantern + flying roof
    ch = 3.1
    cbox("DarkLouver", 0, 0, W - 2.4, D - 2.4, H, H + ch)
    for s in (-1, 1):
        box("Concrete", s * (W - 2.4) / 2 - 0.25, s * (W - 2.4) / 2 + 0.25,
            -(D - 2.4) / 2, (D - 2.4) / 2, H, H + ch)
    n = max(6, round((W - 3.0) / 0.75))
    finline("Concrete", -(W - 3.0) / 2, (W - 3.0) / 2, n, -(D - 2.4) / 2 - 0.06, -(D - 2.4) / 2 + 0.04,
            H + 0.1, H + ch - 0.15, 0.10)
    flying_roof("SlateRoof", hw + 2.8, hd + 2.8, H + ch, 5.05, 1.9, nx=24, ny=16,
                thickness=0.40, ridge_frac=0.22, sag=0.25)
    # ridge cap
    box("SlateRoof", -hw * 0.24, hw * 0.24, -0.22, 0.22, H + ch + 4.45, H + ch + 5.15)

    # signs
    if main_sign:
        add_text("明\n理\n楼", 2.25, -5.4, -hd - 0.64, H - (H - z0) * 0.38, "SignLight",
                 font="simkai.ttf", extrude=0.05, line_spacing=0.98)
    add_text(label, 0.95, 0.0, -hd - 2.86, 4.0, "SignLight", font="simhei.ttf", extrude=0.03)
    # front door mullions on podium
    for xx in range(-5, 6, 1):
        box("Frame", xx * 0.9 - 0.03, xx * 0.9 + 0.03, -hd - 0.09, -hd + 0.06, 0.5, 4.4)
    end()


build_mingli_tower("b1-mingli-a", -84.0, 56.0, 16.0, 23.0, 26.2, 5, "A栋")
build_mingli_tower("b2-mingli-b", -103.0, 56.0, 16.0, 23.0, 35.8, 7, "B栋")
build_mingli_tower("b3-mingli-c", -122.0, 56.0, 16.0, 23.0, 49.9, 10, "C栋", main_sign=True)
build_mingli_tower("b4-mingli-d", -141.0, 56.0, 16.0, 23.0, 45.4, 9, "D栋")

# ---------------------------------------------------------------------------
# 明理楼 E栋 / 综合分析测试中心 (1-5), 3F 21.3m, long low block on north side
# ---------------------------------------------------------------------------
def build_mingli_e(lid, cx, cz):
    begin(lid, cx, cz)
    W, D, H = 70.0, 11.5, 17.2
    hw, hd = W / 2, D / 2
    # base colonnade / glass hall
    cbox("GlassDark", 0, 0, W - 2.0, D - 2.0, 0.3, 8.2)
    cbox("WhiteStone", 0, 0, W + 0.5, D + 0.5, 7.8, 9.0)
    cbox("Concrete", 0, 0, W + 0.9, D + 0.9, 0.0, 0.4)
    for i in range(17):
        x = -hw + 1.8 + (W - 3.6) * i / 16
        for s in (-1, 1):
            box("WhiteStone", x - 0.36, x + 0.36, s * (hd - 0.1) - 0.3, s * (hd - 0.1) + 0.3, 0.4, 7.9)
    # two upper levels: glass ribbons + warm bands
    cbox("GlassDark", 0, 0, W - 1.2, D - 1.2, 9.0, H - 0.3)
    fh = (H - 9.0) / 3.0
    for k in range(0, 4):
        z = 9.0 + k * fh
        box("WarmBand", -hw - 0.18, hw + 0.18, -hd - 0.18, hd + 0.18, z - 0.28, z + 0.22)
        box("RedAccent", -hw - 0.24, hw + 0.24, -hd - 0.24, hd + 0.24, z - 0.42, z - 0.30)
    # vertical concrete fins on a couple of bays + central glass atrium entrance
    for xa, xb in ((-hw + 1.0, -24), (24, hw - 1.0)):
        n = round((xb - xa) / 1.1)
        finline("Concrete", xa, xb, n, -hd - 0.52, -hd + 0.02, 9.0, H - 0.5, 0.16)
    box("GlassPale", -8.5, 8.5, -hd - 0.20, -hd - 0.03, 9.0, H - 0.4)
    for xx in range(-4, 5):
        box("Frame", xx * 2.1 - 0.05, xx * 2.1 + 0.05, -hd - 0.28, -hd - 0.15, 9.0, H - 0.4)
    # roof parapet + thin steel canopy + PV strips
    cbox("WhiteStone", 0, 0, W + 0.8, D + 0.8, H, H + 0.7)
    cbox("SlateRoof", 0, 0, W + 2.4, D + 2.4, H + 0.7, H + 1.05)
    for i in range(6):
        cbox("DarkLouver", -hw + 0.8 + i * (W - 1.6) / 5, 0, 0.25, D - 2.5, H + 1.05, H + 3.9)
    box("Frame", -hw, hw, 0, 0.3, H + 3.9, H + 4.15)
    add_text("明理楼E栋", 1.15, 0.0, -hd - 2.6, 7.0, "SignLight", font="simhei.ttf", extrude=0.035)
    add_text("明\n理\n楼", 2.0, -24.0, -hd - 0.56, 13.5, "SignLight", font="simkai.ttf", extrude=0.04)
    end()


build_mingli_e("b5-mingli-e", -114.5, 34.0)

# ---------------------------------------------------------------------------
# 立德楼 (行政楼 1-8), 4F 18.75m — wide white mass, recessed glass portal
# ---------------------------------------------------------------------------
def build_lide(lid, cx, cz):
    begin(lid, cx, cz)
    W, D = 36.0, 30.0
    hw, hd = W / 2, D / 2
    ztop = 17.1
    rec = 2.6          # recess depth
    cw = 8.9           # half width of the centre portal
    zpor = 15.6        # portal opening top
    # body set back behind the recess plane
    box("WhiteStone", -hw, hw, -hd + rec, hd, 0.25, ztop)
    # front cheeks + lintel (thick white wall)
    box("WhiteStone", -hw, -cw, -hd, -hd + rec, 0.25, ztop)
    box("WhiteStone", cw, hw, -hd, -hd + rec, 0.25, ztop)
    box("WhiteStone", -cw, cw, -hd, -hd + rec, zpor, ztop)
    # white cheeks by the portal
    for s in (-1, 1):
        box("WhiteStone", s * cw - 0.4, s * cw + 0.4, -hd - 0.12, -hd + rec, 0.25, ztop)
    # recessed glass curtain wall
    box("GlassPale", -cw + 0.4, cw - 0.4, -hd + rec - 0.12, -hd + rec + 0.02, 1.2, zpor)
    box("GlassDark", -cw + 0.4, cw - 0.4, -hd + rec - 0.1, -hd + rec + 0.04, 0.3, 1.2)
    # mullions
    for i in range(1, 11):
        x = -cw + 0.4 + (2 * cw - 0.8) * i / 11
        box("Frame", x - 0.055, x + 0.055, -hd + rec - 0.24, -hd + rec - 0.1, 1.2, zpor)
    for zz in (4.2, 8.0, 11.8, zpor - 0.15):
        box("Frame", -cw + 0.4, cw - 0.4, -hd + rec - 0.24, -hd + rec - 0.1, zz - 0.10, zz + 0.10)
    for i in range(4):
        z = 4.2 + i * 3.8
        box("Frame", -cw + 0.4, cw - 0.4, -hd + rec - 0.24, -hd + rec - 0.1, z - 0.1, z + 0.1)
    # entrance doors / lobby portal
    box("GlassDark", -3.0, 3.0, -hd + rec - 0.3, -hd + rec - 0.1, 0.3, 3.5)
    box("Bronze", -3.2, 3.2, -hd + rec - 0.34, -hd + rec - 0.1, 3.5, 3.85)

    # flanking vertical slit windows (4 per side, tall)
    for s in (-1, 1):
        for i in range(4):
            x = s * (cw + 1.6 + i * 1.72)
            w = 0.92
            box("GlassDark", x - w / 2, x + w / 2, -hd - 0.09, -hd + 0.06, 4.6, 15.1)
            box("Frame", x - w / 2 - 0.09, x - w / 2 + 0.03, -hd - 0.14, -hd + 0.08, 4.6, 15.1)
            box("Frame", x + w / 2 - 0.03, x + w / 2 + 0.09, -hd - 0.14, -hd + 0.08, 4.6, 15.1)
            for zz in (7.8, 11.4):
                box("Frame", x - w / 2, x + w / 2, -hd - 0.13, -hd + 0.05, zz - 0.07, zz + 0.07)

    # east / west façades: long curtain-wall ribbons with white piers
    for s in (-1, 1):
        box("GlassDark", s * (hw - 0.05) - 0.09, s * (hw - 0.05) + 0.09, -hd + 3.0, hd - 3.0, 4.8, 15.0)
        for i in range(11):
            y = -hd + 3.3 + (D - 6.6) * i / 10
            box("WhiteStone", s * hw - 0.34, s * hw + 0.34, y - 0.30, y + 0.30, 4.8, 15.0)
        for zz in (4.5, 9.9, 15.0):
            box("WhiteStone", s * hw - 0.36, s * hw + 0.36, -hd + 2.8, hd - 2.8, zz - 0.18, zz + 0.18)
        for zz in range(5, 10):
            box("Frame", s * hw - 0.12, s * hw + 0.12, -hd + 3.1, hd - 3.1, zz * 1.42 + 0.5, zz * 1.42 + 0.56)

    # subtle horizontal cladding joints on the white wall
    for zz in (3.2, 8.6, 13.6):
        box("WarmBand", -hw - 0.03, hw + 0.03, -hd - 0.035, -hd + 0.02, zz - 0.045, zz + 0.045)

    # top: dark louver band + deep overhanging roof slab
    box("DarkLouver", -hw - 0.15, hw + 0.15, -hd - 0.15, hd + 0.15, ztop, ztop + 0.95)
    n = 60
    finline("Frame", -hw, hw, n, -hd - 0.34, -hd - 0.14, ztop + 0.08, ztop + 0.85, 0.07)
    box("SlateRoof", -hw - 2.0, hw + 2.0, -hd - 2.0, hd + 2.0, ztop + 0.95, ztop + 1.5)
    box("WhiteStone", -hw - 1.9, hw + 1.9, -hd - 1.9, hd + 1.9, ztop + 0.90, ztop + 1.02)

    # steps at portal
    for i in range(4):
        box("WhiteStone", -7.2, 7.2, -hd - 0.6 - i * 0.55, -hd, 0.0, 0.32 - i * 0.065 + 0.1 * (3 - i))

    # calligraphy sign
    add_text("立\n德\n楼", 2.1, hw - 4.6, -hd - 0.07, 12.2, "SignDark", font="simkai.ttf",
             extrude=0.05, line_spacing=0.95)
    end()


build_lide("b8-lide", -54.0, 56.0)

# ---------------------------------------------------------------------------
# 逸夫馆 / 文体中心 (1-9), 4F 23.9m — dense white vertical fins, long sloped roof
# ---------------------------------------------------------------------------
def build_yifu(lid, cx, cz):
    begin(lid, cx, cz)
    W, D, H = 52.0, 32.0, 23.9
    hw, hd = W / 2, D / 2
    # base: recessed dark glass lobby + white columns
    cbox("GlassDark", 0, 0, W - 2.4, D - 2.4, 0.25, 5.3)
    cbox("Concrete", 0, 0, W + 0.5, D + 0.5, 0.0, 0.4)
    for i in range(12):
        x = -hw + 1.5 + (W - 3.0) * i / 11
        for s in (-1, 1):
            box("WhiteStone", x - 0.30, x + 0.30, s * (hd - 0.2) - 0.3, s * (hd - 0.2) + 0.3, 0.4, 5.3)
    # upper glazed body
    cbox("GlassPale", 0, 0, W - 1.2, D - 1.2, 5.3, 21.4)
    # floor lines seen through fins
    for k in range(1, 4):
        z = 5.3 + k * 4.0
        box("WarmBand", -hw - 0.14, hw + 0.14, -hd - 0.14, hd + 0.14, z - 0.26, z + 0.14)
        box("RedAccent", -hw - 0.18, hw + 0.18, -hd - 0.18, hd + 0.18, z - 0.36, z - 0.26)
    # dense white vertical fins — front
    n = 62
    finline("WhitePanel", -hw + 0.5, hw - 0.5, n, -hd - 0.70, -hd - 0.04, 5.3, 21.4, 0.13)
    # fins on both ends
    n2 = 36
    for s in (-1, 1):
        for i in range(n2):
            y = -hd + 0.6 + (D - 1.2) * i / (n2 - 1)
            box("WhitePanel", s * (hw - 0.02) - 0.1, s * (hw + 0.62) - 0.1, y - 0.065, y + 0.065, 5.3, 21.4)
    # front header band
    box("WhiteStone", -hw - 0.2, hw + 0.2, -hd - 0.5, -hd + 0.05, 20.55, 21.45)
    for s in (-1, 1):
        box("WhiteStone", s * hw - 0.3, s * hw + 0.3, -hd - 0.4, hd, 20.55, 21.45)

    # big roof: slanted thin slab; higher on the right, deep overhang
    rx0, rx1 = -hw - 3.0, hw + 3.0
    ry0, ry1 = -hd - 2.6, hd + 2.6
    # sloped top thickness via wedge prism (polygon in XZ extruded by our prism is XY..)
    # use two stacked boxes to imply the tilt + a rotated top plate as quads
    box("SlateRoof", rx0, rx1, ry0, ry1, 21.45, 22.55)
    # sloped cap: quad from left z=22.35 to right z=23.55
    zl, zr = 22.35, 23.45
    a = acc("SlateRoof")
    a.add_quad((rx0, ry0, zl), (rx1, ry0, zr), (rx1, ry1, zr), (rx0, ry1, zl))
    a.add_quad((rx0, ry1, zl), (rx1, ry1, zr), (rx1, ry0, zr), (rx0, ry0, zl - 0.01))
    # slab side rim
    a.add_quad((rx0, ry0, 22.55), (rx1, ry0, 22.55), (rx1, ry0, zr), (rx0, ry0, zl))
    a.add_quad((rx1, ry1, 22.55), (rx0, ry1, 22.55), (rx0, ry1, zl), (rx1, ry1, zr))
    box("SlateRoof", rx0, rx0 + 0.25, ry0, ry1, 22.5, zl)
    box("SlateRoof", rx1 - 0.25, rx1, ry0, ry1, 22.5, zr)

    # entrance: wide steps + door portal cut impression
    for i in range(4):
        box("WhiteStone", -7.0, 7.0, -hd - 0.7 - i * 0.5, -hd + 0.3, 0.0, 0.38 - i * 0.07 + (3 - i) * 0.03)
    box("Frame", -6.4, 6.4, -hd - 1.05, -hd - 0.35, 4.9, 5.35)
    box("GlassDark", -5.8, 5.8, -hd - 0.2, -hd + 0.05, 0.4, 5.3)
    # canopy over the entrance (white)
    box("WhiteStone", -8.0, 8.0, -hd - 3.6, -hd - 0.4, 5.35, 5.63)

    add_text("逸 夫 馆", 2.0, 4.0, -hd - 0.74, 17.7, "SignLight", font="simkai.ttf", extrude=0.05)
    end()


build_yifu("b9-gym", 34.0, 58.0)

# ---------------------------------------------------------------------------
# 行知楼 (公共教学 1-7), 5F 23.95m — U-shaped block, banded facade, steel roof
# ---------------------------------------------------------------------------
def build_xingzhi(lid, cx, cz):
    begin(lid, cx, cz)
    W, D, H = 38.0, 26.0, 20.6
    hw, hd = W / 2, D / 2
    z0 = 0.5
    # U: back bar (north / +y) and two arms toward the south (-y)
    back_d = 9.0
    arm_w = 9.4
    # volumes as boxes: dark glass core + white banding
    parts = [
        (-hw, hw, hd - back_d, hd, "back"),
        (-hw, -hw + arm_w, -hd, hd - back_d, "left"),
        (hw - arm_w, hw, -hd, hd - back_d, "right"),
    ]
    for x0, x1, y0, y1, _t in parts:
        cw, cd = x1 - x0, y1 - y0
        ccx, ccy = (x0 + x1) / 2, (y0 + y1) / 2
        box("GlassDark", x0 + 0.4, x1 - 0.4, y0 + 0.4, y1 - 0.4, z0, H - 0.6)
        fh = (H - z0) / 5.0
        for k in range(0, 6):
            z = z0 + k * fh
            box("WarmBand", x0 - 0.12, x1 + 0.12, y0 - 0.12, y1 + 0.12, z - 0.27, z + 0.23)
            if k < 5:
                box("RedAccent", x0 - 0.18, x1 + 0.18, y0 - 0.18, y1 + 0.18, z - 0.42, z - 0.29)
        # vertical piers along all sides
        nx = max(3, round(cw / 3.2))
        for i in range(nx + 1):
            x = x0 + cw * i / nx
            for yy in (y0, y1):
                box("WhiteStone", x - 0.32, x + 0.32, yy - 0.42, yy + 0.42, z0, H - 0.4)
        ny = max(3, round(cd / 3.2))
        for i in range(ny + 1):
            y = y0 + cd * i / ny
            for xx in (x0, x1):
                box("WhiteStone", xx - 0.42, xx + 0.42, y - 0.32, y + 0.32, z0, H - 0.4)
        box("WhiteStone", x0 - 0.3, x1 + 0.3, y0 - 0.3, y1 + 0.3, H - 0.7, H + 0.15)
    # glazed stair strips on the two south ends of the arms
    for s in (-1, 1):
        xx = s * (hw - arm_w / 2)
        box("GlassPale", xx - 2.2, xx + 2.2, -hd - 0.12, -hd + 0.12, z0, H - 0.7)
        for zz in range(1, 5):
            box("Frame", xx - 2.2, xx + 2.2, -hd - 0.22, -hd - 0.08, z0 + zz * (H - z0) / 5 - 0.08,
                z0 + zz * (H - z0) / 5 + 0.08)
    # rooftop steel pergola (seen in the aerial construction photo)
    for xx in (-hw + 0.8, -5.0, 5.0, hw - 0.8):
        for yy in (-hd + 1.0, hd - 1.0):
            box("Frame", xx - 0.15, xx + 0.15, yy - 0.15, yy + 0.15, H + 0.15, H + 3.1)
    box("Frame", -hw + 0.5, hw - 0.5, -hd + 0.8, -hd + 1.1, H + 3.1, H + 3.32)
    box("Frame", -hw + 0.5, hw - 0.5, hd - 1.15, hd - 0.85, H + 3.1, H + 3.32)
    for xx in (-hw + 0.8, -hw * 0.45, 0, hw * 0.45, hw - 0.8):
        box("Frame", xx - 0.13, xx + 0.13, -hd + 0.8, hd - 0.8, H + 3.22, H + 3.38)

    add_text("行知楼", 1.9, 0.0, hd - back_d - 0.08, 15.4, "SignDark", font="simkai.ttf", extrude=0.05)
    add_text("行知楼", 1.6, 0.0, -hd - 0.5, 12.2, "SignLight", font="simkai.ttf", extrude=0.05)
    end()


build_xingzhi("b7-xingzhi", -91.0, -34.0)

# ---------------------------------------------------------------------------
# 韵升楼 / 音乐学院 (1-6), 4F 22.8m — glass rotunda + concentric roof rings
# ---------------------------------------------------------------------------
def build_yunsheng(lid, cx, cz):
    begin(lid, cx, cz)
    W, D, H = 26.0, 26.0, 22.8
    hw, hd = W / 2, D / 2
    body_top = 16.3
    z0 = 0.5
    # main body
    cbox("GlassDark", 0, 0, W - 1.2, D - 1.2, z0, body_top - 0.6)
    fh = (body_top - z0) / 4.0
    for k in range(0, 5):
        z = z0 + k * fh
        box("WarmBand", -hw - 0.12, hw + 0.12, -hd - 0.12, hd + 0.12, z - 0.28, z + 0.22)
        if k < 4:
            box("RedAccent", -hw - 0.18, hw + 0.18, -hd - 0.18, hd + 0.18, z - 0.42, z - 0.29)
    # vertical piers (front + sides)
    for i in range(9):
        x = -hw + 0.5 + (W - 1.0) * i / 8
        for s in (-1, 1):
            box("WhiteStone", x - 0.26, x + 0.26, s * (hd - 0.2) - 0.3, s * (hd - 0.2) + 0.3, z0, body_top - 0.5)
    for i in range(9):
        y = -hd + 0.5 + (D - 1.0) * i / 8
        for s in (-1, 1):
            box("WhiteStone", s * (hw - 0.2) - 0.3, s * (hw - 0.2) + 0.3, y - 0.26, y + 0.26, z0, body_top - 0.5)
    box("WhiteStone", -hw - 0.25, hw + 0.25, -hd - 0.25, hd + 0.25, body_top - 0.5, body_top + 0.2)
    # base band
    cbox("Concrete", 0, 0, W + 0.6, D + 0.6, 0.0, 0.45)

    # rooftop rotunda — warm brick-red drum, two steel rings, radial beams
    a = acc("BrickRed")
    a.add_ring(0, 0, 9.6, 9.0, body_top + 0.2, body_top + 2.1, 56)
    a.add_ring(0, 0, 4.9, 4.2, body_top + 0.2, body_top + 3.6, 40)
    # concentric steel rings
    for r0, r1 in ((10.3, 9.8), (7.6, 7.15), (5.1, 4.7)):
        acc("Frame").add_ring(0, 0, r0, r1, body_top + 3.05, body_top + 3.38, 60)
    # 16 radial beams
    for i in range(16):
        ang = i * math.pi / 8
        x1 = math.cos(ang) * 4.6
        y1 = math.sin(ang) * 4.6
        x2 = math.cos(ang) * 10.3
        y2 = math.sin(ang) * 10.3
        beam2d("Frame", x1, y1, x2, y2, 0.34, body_top + 3.05, body_top + 3.30)
    # perimeter posts supporting the ring
    for i in range(16):
        ang = i * math.pi / 8 + math.pi / 16
        x, y = math.cos(ang) * 9.9, math.sin(ang) * 9.9
        box("Frame", x - 0.14, x + 0.14, y - 0.14, y + 0.14, body_top + 0.2, body_top + 3.05)
    # central small lantern
    cbox("WhiteStone", 0, 0, 5.4, 5.4, body_top + 2.6, body_top + 5.0)
    flying_roof("SlateRoof", 4.6, 4.6, body_top + 5.0, 2.2, 0.8, nx=14, ny=14,
                thickness=0.28, ridge_frac=0.26)

    add_text("韵升楼", 1.8, 0.0, -hd - 0.36, 12.0, "SignLight", font="simkai.ttf", extrude=0.05)
    end()


build_yunsheng("b6-yunsheng", -135.0, -36.0)

# ---------------------------------------------------------------------------
# 梅庄 (校史馆 1-11), 3F 15.65m — grey-brick heritage courtyard house
# ---------------------------------------------------------------------------
def gable_roof(mat, half_w, half_d, z_eave, rise, overhang=0.9, th=0.26, along_x=True):
    a = acc(mat)
    ex, ey = half_w + overhang, half_d + overhang
    zr = z_eave + rise
    if along_x:
        # ridge parallel to X
        for sy in (-1, 1):
            a.add_quad((-ex, sy * ey, z_eave), (ex, sy * ey, z_eave), (ex, 0, zr), (-ex, 0, zr))
            a.add_quad((-ex, sy * ey, z_eave - th), (-ex, 0, zr - th), (ex, 0, zr - th), (ex, sy * ey, z_eave - th))
        # end triangles
        for sx in (-1, 1):
            a.add_tri((sx * ex, -ey, z_eave), (sx * ex, ey, z_eave), (sx * ex, 0, zr))
    else:
        for sx in (-1, 1):
            a.add_quad((sx * ex, -ey, z_eave), (sx * ex, ey, z_eave), (0, ey, zr), (0, -ey, zr))
    return a


def build_meizhuang(lid, cx, cz):
    begin(lid, cx, cz)
    # main two-storey hall
    W, D = 15.0, 8.4
    z0 = 0.3
    wall_top = 9.4
    cbox("BrickGrey", 0, 2.2, W, D, z0, wall_top)
    cbox("WhiteStone", 0, 2.2, W + 0.25, D + 0.25, wall_top - 0.35, wall_top + 0.15)
    # vertical timber posts on facade
    for i in range(7):
        x = -W / 2 + 0.5 + (W - 1) * i / 6
        for yy in (-D / 2 + 2.2, -D / 2 + 2.36):
            box("Timber", x - 0.16, x + 0.16, yy - 0.16, yy + 0.16, z0, wall_top - 0.4)
    # windows (wood frame grid)
    for i in range(6):
        x = -W / 2 + 1.2 + (W - 2.4) * i / 5
        box("Timber", x - 0.55, x + 0.55, -D / 2 + 2.05, -D / 2 + 2.2, 5.2, 8.2)
        box("GlassDark", x - 0.42, x + 0.42, -D / 2 + 2.02, -D / 2 + 2.16, 5.35, 8.05)
        box("GlassDark", x - 0.42, x + 0.42, -D / 2 + 2.02, -D / 2 + 2.16, 1.6, 4.2)
    # main gabled roof
    gable_roof("SlateRoof", W / 2, D / 2, wall_top + 0.15, 3.2, overhang=1.15, th=0.28)
    # side wings (lower), forming a small courtyard
    for sx in (-1, 1):
        wx = sx * (W / 2 + 3.6)
        cbox("BrickGrey", wx, 3.6, 5.4, 9.4, z0, 6.5)
        gable_roof("SlateRoof", 3.2, 5.2, 6.7, 1.8, overhang=0.8, th=0.22, along_x=False)
    # front courtyard wall + gate
    for sx in (-1, 1):
        box("BrickGrey", sx * 4.8 - 3.6, sx * 4.8 + 3.6, -7.4, -7.0, 0.0, 2.4)
        box("SlateRoof", sx * 4.8 - 3.8, sx * 4.8 + 3.8, -7.6, -6.8, 2.4, 2.65)
    # gate posts
    for sx in (-1, 1):
        cbox("BrickGrey", sx * 1.35, -7.2, 0.7, 0.7, 0.0, 3.3)
        box("SlateRoof", sx * 1.35 - 0.6, sx * 1.35 + 0.6, -7.75, -6.65, 3.3, 3.55)


    add_text("梅\n庄", 1.5, 0.0, -D / 2 + 1.96, 6.9, "SignLight", font="simkai.ttf", extrude=0.04,
             line_spacing=0.95)
    end()


build_meizhuang("b11-meizhuang", -60.0, -38.0)

# ---------------------------------------------------------------------------
# 禾丰园 (学生食堂, 4F) — stepped white terraces + external stair + glass
# ---------------------------------------------------------------------------
def build_hefeng(lid, cx, cz):
    begin(lid, cx, cz)
    W, D = 22.0, 30.0
    fh = 4.15
    # stepped floors: each upper floor steps back on the south (+front) side
    for k in range(4):
        w = W - 1.0 * k
        d = D - 1.0 * k
        yshift = 0.7 * k        # pull the front face back
        z0 = 0.25 + k * fh
        # white floor plate (overhanging)
        box("WhiteStone", -w / 2 - 0.45, w / 2 + 0.45, -d / 2 - 0.45 + yshift, d / 2 + 0.2, z0 + fh - 0.55, z0 + fh)
        box("WarmBand", -w / 2 - 0.42, w / 2 + 0.42, -d / 2 - 0.42 + yshift, d / 2 + 0.18, z0 + fh - 1.05, z0 + fh - 0.55)
        # glazing
        box("GlassDark", -w / 2 + 0.25, w / 2 - 0.25, -d / 2 + 0.25 + yshift, d / 2 - 0.25, z0 + 0.1, z0 + fh - 1.05)
        # slender white fins on glass
        n = max(4, round(w / 2.6))
        for i in range(n + 1):
            x = -w / 2 + 0.3 + (w - 0.6) * i / n
            box("WhiteStone", x - 0.12, x + 0.12, -d / 2 - 0.18 + yshift, -d / 2 + 0.12 + yshift,
                z0 + 0.1, z0 + fh - 1.05)
    # top roof
    topz = 0.25 + 4 * fh
    box("WhiteStone", -11.0, 11.0, -15.2, 15.2, topz - 0.15, topz + 0.35)
    box("SlateRoof", -10.4, 10.4, -14.6, 14.6, topz + 0.35, topz + 0.55)
    # roof parapet
    for s in (-1, 1):
        box("WhiteStone", -11.0, 11.0, s * 15.2 - 0.15, s * 15.2 + 0.15, topz - 0.1, topz + 1.1)
        box("WhiteStone", s * 11.0 - 0.15, s * 11.0 + 0.15, -15.2, 15.2, topz - 0.1, topz + 1.1)
    # external stair on the left (east in local x=-)
    steps = 30
    for i in range(steps):
        xx0 = -11.8 - i * 0.07
        z0 = 0.25 + i * (4 * fh) / steps
        box("WhiteStone", -13.3, -11.8, -8.0 + i * 0.42, -8.0 + i * 0.42 + 0.42, z0, z0 + 0.42)
    # stair side rail
    box("WhiteStone", -13.5, -13.2, -8.0, 4.6, 0.0, 17.0, )
    # door + sign
    box("GlassDark", -4.4, 4.4, -D / 2 - 0.13, -D / 2 + 0.2, 0.25, 3.4)
    box("Bronze", -4.6, 4.6, -D / 2 - 0.2, -D / 2 + 0.1, 3.4, 3.85)
    add_text("禾 丰 园", 1.9, 0.0, -D / 2 - 0.52, topz - 2.4, "SignLight", font="simkai.ttf", extrude=0.05)
    end()


build_hefeng("b12-hefeng", 34.0, -22.0)

# ---------------------------------------------------------------------------
# 风华苑 1-8 幢 (11F-15F) — white dormitory towers with grey shading panels
# ---------------------------------------------------------------------------
def build_dorm(lid, cx, cz, w, d, H, floors, label):
    begin(lid, cx, cz)
    hw, hd = w / 2, d / 2
    z0 = 0.35
    # main white mass
    cbox("WhiteStone", 0, 0, w - 0.4, d - 0.4, z0, H - 0.85)
    # dark glass ribbon on both long faces (x = ±hw) + horizontal floor bands + vertical piers
    for s in (-1, 1):
        box("GlassDark", s * (hw - 0.1) - 0.1, s * (hw - 0.1) + 0.1, -hd + 0.7, hd - 0.7, 3.0, H - 1.2)
        # horizontal floor bands
        for k in range(1, floors):
            z = z0 + k * (H - z0 - 1.0) / floors
            box("WhiteStone", s * (hw + 0.08) - 0.10, s * (hw + 0.08) + 0.10, -hd + 0.35, hd - 0.35,
                z - 0.22, z + 0.26)
        # vertical piers
        n = max(4, round(d / 3.0))
        for i in range(n + 1):
            y = -hd + 0.4 + (d - 0.8) * i / n
            box("Concrete", s * (hw + 0.10) - 0.12, s * (hw + 0.10) + 0.12, y - 0.34, y + 0.34, 2.9, H - 0.85)
    # end faces: darker grey louver panels + a central glass stair
    for s in (-1, 1):
        box("GlassPale", -w * 0.22, w * 0.22, s * (hd - 0.08) - 0.1, s * (hd - 0.08) + 0.1, 0.4, H - 1.3)
        for k in range(1, floors):
            z = z0 + k * (H - z0 - 1.0) / floors
            box("WhiteStone", -w * 0.25, w * 0.25, s * (hd + 0.08) - 0.1, s * (hd + 0.08) + 0.1, z - 0.15, z + 0.15)
        # grey vertical shading panel strips
        for xx in (-hw + 0.7, hw - 0.7):
            box("Concrete", xx - 0.65, xx + 0.65, s * (hd - 0.02) - 0.12, s * (hd - 0.02) + 0.12, 1.2, H - 0.9)
    # base: a white podium band
    box("WhiteStone", -hw - 0.15, hw + 0.15, -hd - 0.15, hd + 0.15, 0.0, 1.1)
    # top cornice + flying roof
    box("WhiteStone", -hw - 0.55, hw + 0.55, -hd - 0.55, hd + 0.55, H - 0.85, H + 0.1)
    box("DarkLouver", -hw - 0.2, hw + 0.2, -hd - 0.2, hd + 0.2, H, H + 0.9)
    flying_roof("SlateRoof", hw + 1.25, hd + 1.25, H + 0.9, 2.15, 0.72, nx=16, ny=12,
                thickness=0.26, ridge_frac=0.24, sag=0.06)
    # roof pavilion (stairs head-room / lift machine room)
    cbox("WhiteStone", 0, 0, w * 0.34, d * 0.24, H + 1.5, H + 4.1)
    flying_roof("SlateRoof", w * 0.21 + 0.5, d * 0.16 + 0.5, H + 4.1, 1.5, 0.45,
                nx=10, ny=8, thickness=0.2, ridge_frac=0.25)
    # entrance + name
    box("GlassDark", -1.6, 1.6, -hd - 0.12, -hd + 0.15, 0.2, 2.9)
    add_text(label, 0.8, 0.0, -hd - 0.56, 3.5, "SignLight", font="simhei.ttf", extrude=0.03)
    end()


for lid, cx, cz, w, d, H, fl, lab in [
    ("b13-fh1", 62.0, -24.0, 12.0, 30.0, 48.6, 15, "风华苑1幢"),
    ("b14-fh2", 62.0, 7.0, 12.0, 22.0, 45.4, 14, "风华苑2幢"),
    ("b15-fh3", 78.0, 22.0, 22.0, 11.5, 45.4, 14, "风华苑3幢"),
    ("b16-fh4", 96.0, 7.0, 12.0, 22.0, 42.2, 13, "风华苑4幢"),
    ("b17-fh5", 96.0, -24.0, 12.0, 24.0, 48.6, 15, "风华苑5幢"),
    ("b18-fh6", 116.0, 22.0, 22.0, 11.5, 45.4, 14, "风华苑6幢"),
    ("b19-fh7", 136.0, 7.0, 12.0, 22.0, 36.0, 11, "风华苑7幢"),
    ("b20-fh8", 136.0, -24.0, 12.0, 26.0, 36.5, 11, "风华苑8幢"),
]:
    build_dorm(lid, cx, cz, w, d, H, fl, lab)
