"""Build lightweight, web-ready LODs from Poly Haven scanned trees.

Usage (Blender 5.x):
  blender --background --python tools/blender/build_scanned_trees.py

Outputs:
  src/assets/trees_scanned.glb  (TREE_<species>_LOD0 / LOD1 nodes, 1k textures)
  renders/scanned_trees_v3.png  (quick Blender preview of the three species)
  tools/assets/trees/build_report.json

Sources are CC0 Poly Haven glTF downloads, fetched by
tools/assets/fetch_polyhaven_tree.mjs. Both Rob Tuytel scanned species are
kept at real campus-tree scale (Z=0 ground) and reduced to web budgets.
"""
import bpy
import os
import json
import time
import math
import tempfile
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SRC = os.path.join(ROOT, "tools", "assets", "trees", "source")
OUT = os.path.join(ROOT, "src", "assets", "trees_scanned.glb")
REPORT = os.path.join(ROOT, "tools", "assets", "trees", "build_report.json")
PREVIEW = os.path.join(ROOT, "renders", "scanned_trees_v3.png")
BLENDER_TMP = os.path.join(ROOT, "tools", ".blender_tmp")
os.makedirs(BLENDER_TMP, exist_ok=True)
# Exporting/encoding images uses tempfile; keep it inside the workspace so the
# host sandbox never blocks cleanup of the temp folder.
os.environ["TEMP"] = BLENDER_TMP
os.environ["TMP"] = BLENDER_TMP
tempfile.tempdir = BLENDER_TMP

SPECS = [
    # id, key, canonical height (m), LOD0 tris, LOD1 tris, preview x
    ("island_tree_01", "island01", 9.2, 78000, 15000, -4.9),
    ("island_tree_02", "island02", 7.3, 72000, 14000, 4.9),
]


def activate_only(ob):
    bpy.ops.object.select_all(action="DESELECT")
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob


def bounds_world(ob):
    pts = [ob.matrix_world @ Vector(c) for c in ob.bound_box]
    xs, ys, zs = [p.x for p in pts], [p.y for p in pts], [p.z for p in pts]
    return (min(xs), max(xs), min(ys), max(ys), min(zs), max(zs))


def decimate_to(ob, target_tris, label):
    t0 = time.time()
    for attempt in range(4):
        current = len(ob.data.polygons)
        if current <= target_tris * 1.1:
            break
        ratio = max(0.001, min(1.0, target_tris / max(1, current)))
        activate_only(ob)
        mod = ob.modifiers.new(f"{label}_{attempt}", "DECIMATE")
        mod.decimate_type = "COLLAPSE"
        mod.ratio = ratio
        mod.use_collapse_triangulate = True
        bpy.ops.object.modifier_apply(modifier=mod.name)
        print("TREE_DECIMATE", label, current, "->", len(ob.data.polygons), "ratio", round(ratio, 4), flush=True)
        if len(ob.data.polygons) >= current:
            break
    print("TREE_DECIMATE_DONE", label, len(ob.data.polygons), "tris in", round(time.time() - t0, 1), "s", flush=True)


def import_source(asset_id, key, target_height):
    path = os.path.join(SRC, asset_id, f"{asset_id}_1k.gltf")
    if not os.path.exists(path):
        raise FileNotFoundError(f"Missing {path}; run tools/assets/fetch_polyhaven_tree.mjs {asset_id}")
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    added = [o for o in bpy.data.objects if o not in before]
    meshes = [o for o in added if o.type == "MESH"]
    if not meshes:
        raise RuntimeError(f"No mesh imported for {asset_id}")
    # Join any multiple primitives/objects so one decimation preserves the whole tree.
    if len(meshes) > 1:
        activate_only(meshes[0])
        for m in meshes[1:]:
            m.select_set(True)
        bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    ob.name = f"SOURCE_{key}"
    # Remove parents but keep world transform, then bake to a clean base-origin object.
    mat = ob.matrix_world.copy()
    ob.parent = None
    ob.matrix_world = mat
    mnx, mxx, mny, mxy, mnz, mxz = bounds_world(ob)
    h = mxz - mnz
    s = target_height / h
    ob.scale = tuple(v * s for v in ob.scale)
    activate_only(ob)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    mnx, mxx, mny, mxy, mnz, mxz = bounds_world(ob)
    ob.location.x -= (mnx + mxx) / 2
    ob.location.y -= (mny + mxy) / 2
    ob.location.z -= mnz
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    # Drop empties left over from the glTF scene.
    for o in added:
        if o is not ob and o.name in bpy.data.objects:
            bpy.data.objects.remove(o, do_unlink=True)
    print("TREE_IMPORT", asset_id, "source_tris", len(ob.data.polygons), "height", round(target_height, 2), flush=True)
    return ob


def main():
    t_start = time.time()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    report = {"generator": "tools/blender/build_scanned_trees.py", "blender": bpy.app.version_string, "trees": []}
    exported = []

    for asset_id, key, height, t0, t1, px in SPECS:
        src = import_source(asset_id, key, height)
        source_tris = len(src.data.polygons)
        lod0 = src.copy()
        lod0.data = src.data.copy()
        bpy.context.scene.collection.objects.link(lod0)
        lod0.name = f"TREE_{key}_LOD0"
        decimate_to(lod0, t0, key + "_lod0")
        # Remove unused materials after decimation? Keep all to retain every leaf card.
        lod1 = lod0.copy()
        lod1.data = lod0.data.copy()
        bpy.context.scene.collection.objects.link(lod1)
        lod1.name = f"TREE_{key}_LOD1"
        decimate_to(lod1, t1, key + "_lod1")
        bpy.data.objects.remove(src, do_unlink=True)
        exported += [lod0, lod1]
        mnx, mxx, mny, mxy, mnz, mxz = bounds_world(lod0)
        report["trees"].append({
            "id": asset_id, "key": key, "height_m": round(mxz - mnz, 2),
            "width_m": round(mxx - mnx, 2), "depth_m": round(mxy - mny, 2),
            "source_tris": source_tris, "lod0_tris": len(lod0.data.polygons), "lod1_tris": len(lod1.data.polygons),
            "nodes": [lod0.name, lod1.name],
        })

    # Export all six nodes, each at base origin; web code groups instances by name.
    bpy.ops.object.select_all(action="DESELECT")
    for ob in exported:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = exported[0]
    kw = dict(
        filepath=OUT, export_format="GLB", use_selection=True, export_apply=True,
        export_yup=True, export_animations=False, export_cameras=False, export_lights=False,
        export_extras=False,
    )
    draft = dict(export_image_format="WEBP", export_image_quality=78)
    try:
        # Draco keeps ~290k triangles of hero/LOD geometry lightweight for the
        # web; GLTFLoader + DRACOLoader decode it in the browser.
        bpy.ops.export_scene.gltf(
            **kw, **draft,
            export_draco_mesh_compression_enable=True,
            export_draco_mesh_compression_level=6,
            export_draco_position_quantization=14,
            export_draco_normal_quantization=10,
            export_draco_texcoord_quantization=12,
        )
        report["draco"] = True
    except Exception as exc:
        print("TREE_EXPORT draco fallback:", repr(exc)[:500], flush=True)
        try:
            bpy.ops.export_scene.gltf(**kw, **draft)
            report["draco"] = False
        except Exception as exc2:
            print("TREE_EXPORT webp fallback:", repr(exc2)[:500], flush=True)
            bpy.ops.export_scene.gltf(**kw, export_image_format="AUTO")
            report["draco"] = False
    report["glb_bytes"] = os.path.getsize(OUT)
    print("TREE_GLB", OUT, report["glb_bytes"], "bytes", flush=True)

    # ---------- Preview scene (not exported) ----------
    # Place the three LOD0 species on a neutral lawn for a readable contact sheet.
    for ob in exported:
        ob.hide_render = ob.name.endswith("LOD1")
        if ob.name.endswith("LOD0"):
            k = ob.name.split("_")[1]
            x = next(px for _, key, _, _, _, px in SPECS if key == k)
            ob.location.x = x
    bpy.ops.mesh.primitive_plane_add(size=80, location=(0, 0, -0.01))
    ground = bpy.context.object
    ground.name = "PREVIEW_Ground"
    gm = bpy.data.materials.new("PREVIEW_Grass")
    gm.use_nodes = True
    bs = next(n for n in gm.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bs.inputs["Base Color"].default_value = (0.12, 0.19, 0.075, 1)
    bs.inputs["Roughness"].default_value = 0.95
    ground.data.materials.append(gm)

    # World sky
    world = bpy.data.worlds.new("PREVIEW_World")
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs[0].default_value = (0.43, 0.58, 0.72, 1)
    bg.inputs[1].default_value = 0.7
    bpy.context.scene.world = world

    # Sun
    bpy.ops.object.light_add(type="SUN", location=(2, -3, 12))
    sun = bpy.context.object
    sun.data.energy = 3.2
    sun.data.angle = math.radians(4)
    sun.rotation_euler = (math.radians(52), 0, math.radians(-32))

    # Hero 3/4 camera
    bpy.ops.object.camera_add(location=(0.0, -37.0, 8.6))
    cam = bpy.context.object
    cam.data.lens = 50
    target = Vector((0, 0, 4.15))
    cam.rotation_euler = (target - Vector(cam.location)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cam

    sc = bpy.context.scene
    sc.render.resolution_x = 1600
    sc.render.resolution_y = 720
    sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = "PNG"
    sc.render.filepath = PREVIEW
    try:
        sc.render.engine = "BLENDER_EEVEE"
    except Exception:
        sc.render.engine = "BLENDER_EEVEE_NEXT"
    try:
        sc.view_settings.look = "AgX - Medium High Contrast"
    except Exception:
        pass
    try:
        sc.eevee.taa_render_samples = 48
    except Exception:
        pass
    bpy.ops.render.render(write_still=True)
    print("TREE_PREVIEW", PREVIEW, flush=True)

    os.makedirs(os.path.dirname(REPORT), exist_ok=True)
    report["elapsed_s"] = round(time.time() - t_start, 1)
    with open(REPORT, "w", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=2)
    print("TREE_BUILD_DONE", json.dumps(report, ensure_ascii=False), flush=True)


if __name__ == "__main__":
    main()
