import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import treesModelUrl from '../assets/trees_scanned.glb?url';

/**
 * Scanned / photogrammetry-based campus trees (CC0 Poly Haven).
 *
 *  - island_tree_01 + island_tree_02 (Rob Tuytel scanning/processing) are the
 *    hero old-campus trees around the ecological garden and library plaza.
 *  - A ginkgo-gold leaf grade is applied in a tiny fragment shader to the
 *    allée trees in autumn, so the scanned bark/leaf geometry stays untouched.
 *  - Six baked Blender LOD nodes are available; instances are grouped by
 *    species/season. Only LOD0 cast shadows; perimeter + town fringes reuse LOD1.
 *
 * Credits / hashes live under tools/assets/trees/source/<id>/SOURCE.json.
 * Build report: tools/assets/trees/build_report.json.
 */

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeAutumnLeafMaterial(base) {
  const m = base.clone();
  m.name = `${base.name}_AutumnGold`;
  m.color.set('#ffffff');
  m.onBeforeCompile = (shader) => {
    // Golden ginkgo grade: drive hue from luminance so dark leaf cut-outs keep
    // their depth while turning warm amber instead of merely tinting green.
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
      #ifdef USE_MAP
        float ginkgoLum = clamp(dot(diffuseColor.rgb, vec3(0.30, 0.59, 0.11)) * 3.3, 0.0, 1.0);
        vec3 ginkgoGold = mix(vec3(0.43, 0.26, 0.055), vec3(1.18, 0.78, 0.20), ginkgoLum);
        diffuseColor.rgb = mix(diffuseColor.rgb, ginkgoGold, 0.90);
      #endif`
    );
  };
  m.customProgramCacheKey = () => 'lsnu-ginkgo-gold-v1';
  m.needsUpdate = true;
  return m;
}

function buildPlacements() {
  const rand = seeded(3033);
  const out = [];
  const add = (key, lod, x, z, scale, opts = {}) => {
    out.push({
      key,
      lod,
      x,
      z,
      scale,
      rot: (opts.rot ?? rand() * Math.PI * 2),
      gold: !!opts.gold,
      group: opts.group || 'campus',
    });
  };

  // 1) West Entrance allée: twin rows flanking the pool / axis (ginkgo-like).
  const rowZ = [43.6, 50.8, 58.0, 65.2, 72.4, 79.6];
  for (const z of rowZ) {
    for (const x of [-35.3, -4.7]) {
      // Dense, wide scanned island tree with a warm autumn grade reads as a
      // mature golden avenue without the thin canopy of a newly planted tree.
      add('island02', 0, x, z, 0.80 + rand() * 0.075, { gold: true, group: 'plaza-ginkgo' });
    }
  }

  // 2) Central ecological garden: flanking slender golden rows.
  const gardenX = [-138, -129, -120, -111, -102, -93, -84, -75, -66, -57];
  for (const x of gardenX) {
    if (x !== -93) {
      add('island02', x >= -111 ? 0 : 1, x, 20.2, 0.66 + rand() * 0.12, { gold: true, group: 'garden-ginkgo-south' });
    }
    if (x !== -120 && x !== -84) {
      add('island02', x >= -111 ? 0 : 1, x, -10.8, 0.66 + rand() * 0.12, { gold: true, group: 'garden-ginkgo-north' });
    }
  }

  // 3) Scanned hero trees (LOD0): old, gnarled campus trees anchoring the garden.
  add('island01', 0, -45.4, 52.4, 0.98, { gold: false, rot: 0.6, group: 'hero' });
  add('island01', 0, -96.2, 17.3, 0.93, { gold: false, rot: 1.8, group: 'hero' });
  add('island01', 0, -70.8, 17.4, 0.88, { gold: false, rot: 3.3, group: 'hero' });
  add('island02', 0, -11.2, 46.0, 1.04, { gold: false, rot: 0.4, group: 'hero' });
  add('island02', 0, -118.4, -5.1, 1.06, { gold: false, rot: 2.2, group: 'hero' });
  add('island02', 0, -83.4, -5.0, 1.0, { gold: false, rot: 4.0, group: 'hero' });

  // 4) Perimeter belts & garden background (LOD1 — cheap, non shadow-casting).
  const farMix = ['island01', 'island02'];
  let fi = 0;
  const far = (x, z, s = 0.85 + rand() * 0.28) => add(farMix[fi++ % 2], 1, x, z, s, { group: 'perimeter' });
  for (const x of [-151, -124, -96, -68, 42, 70, 98, 128]) far(x, 91.5 + rand() * 1.5);
  for (const x of [-150, -121, -92, -63, -34, -5, 26, 59]) far(x, -68 - rand() * 3);
  for (const z of [-96, -73, -50, -27, -4, 19, 42, 65]) far(154 + rand() * 2, z);
  for (const z of [-54, -31, 28, 50, 72]) far(-167 - rand() * 2, z);

  // A few courtyard/edge clusters to hide the campus boundary.
  far(-151, -36, 0.95); far(-153, 36, 0.9); far(36, -83, 0.86); far(126, -45, 0.82);
  far(120, 82, 0.9); far(-82, 92, 0.82);

  // 5) University-town street trees: tie the context buildings into the scene.
  for (const x of [-118, -83, -48, -13, 23, 58, 95, 132]) far(x, -107.5 + rand() * 1.2, 0.8 + rand() * 0.25);
  for (const z of [-90, -56, -21, 14, 49, 84]) far(158 + rand() * 1.6, z, 0.78 + rand() * 0.25);
  for (const x of [28, 61, 94, 127]) far(x, 108.5 + rand() * 1.5, 0.78 + rand() * 0.22);

  return out;
}

export function createScannedTrees(scene, { onReady } = {}) {
  const group = new THREE.Group();
  group.name = 'ScannedCampusTrees';
  scene.add(group);

  let isAutumn = true;
  let ready = false;
  let stats = { instances: 0, lod0: 0, lod1: 0, triangles: 0, drawCalls: 0 };
  const leafSwaps = [];
  const placements = buildPlacements();

  const autumnMats = new Map();
  const tmp = new THREE.Object3D();

  const applySeason = () => {
    for (const s of leafSwaps) {
      s.mesh.material = isAutumn ? s.autumn : s.summer;
    }
  };

  const loader = new GLTFLoader();
  const draco = new DRACOLoader();
  draco.setDecoderPath(new URL('draco/', document.baseURI).href);
  loader.setDRACOLoader(draco);

  loader.load(
    treesModelUrl,
    (gltf) => {
      const templates = new Map();
      gltf.scene.traverse((o) => {
        if (!o.isMesh) return;
        const name = o.name || '';
        const parentName = o.parent?.name || '';
        const match = /TREE_(island01|island02|small02)_LOD([01])/.exec(parentName) ||
          /TREE_(island01|island02|small02)_LOD([01])/.exec(name);
        if (!match) return;
        const id = `${match[1]}_${match[2]}`;
        if (!templates.has(id)) templates.set(id, []);
        const mat = o.material;
        if (mat) {
          mat.metalness = 0;
          if (mat.map) mat.map.anisotropy = 4;
          if (/leaves/i.test(mat.name || '')) {
            mat.roughness = Math.max(0.7, mat.roughness ?? 0.8);
            mat.side = THREE.DoubleSide;
          } else if (mat.roughness != null) {
            mat.roughness = Math.min(1, Math.max(0.5, mat.roughness));
          }
        }
        templates.get(id).push({ geometry: o.geometry, material: mat, isLeaf: /leaves/i.test(mat?.name || '') });
      });

      // Bucket placements by species + lod + gold flag. Each bucket becomes a
      // small set of InstancedMeshes (one per primitive/material).
      const buckets = new Map();
      for (const p of placements) {
        const bucketKey = `${p.key}_${p.lod}_${p.gold ? 'gold' : 'green'}`;
        if (!buckets.has(bucketKey)) buckets.set(bucketKey, { key: p.key, lod: p.lod, gold: p.gold, items: [] });
        buckets.get(bucketKey).items.push(p);
      }

      for (const bucket of buckets.values()) {
        const primitiveList = templates.get(`${bucket.key}_${bucket.lod}`);
        if (!primitiveList || !primitiveList.length) continue;
        for (const prim of primitiveList) {
          const mesh = new THREE.InstancedMesh(prim.geometry, prim.material, bucket.items.length);
          bucket.items.forEach((p, i) => {
            tmp.position.set(p.x, 0.08, p.z);
            tmp.rotation.set(0, p.rot, 0);
            tmp.scale.setScalar(p.scale);
            tmp.updateMatrix();
            mesh.setMatrixAt(i, tmp.matrix);
          });
          mesh.instanceMatrix.needsUpdate = true;
          mesh.computeBoundingSphere();
          mesh.castShadow = bucket.lod === 0;
          mesh.receiveShadow = true;
          mesh.frustumCulled = true;
          mesh.name = `Tree_${bucket.key}_L${bucket.lod}_${bucket.gold ? 'gold' : 'green'}_${prim.material?.name || 'mat'}`;
          group.add(mesh);

          if (bucket.gold && prim.isLeaf) {
            let autumn = autumnMats.get(prim.material.uuid);
            if (!autumn) {
              autumn = makeAutumnLeafMaterial(prim.material);
              autumnMats.set(prim.material.uuid, autumn);
            }
            leafSwaps.push({ mesh, summer: prim.material, autumn });
          }

          const tris = prim.geometry.index ? prim.geometry.index.count / 3 : prim.geometry.attributes.position.count / 3;
          stats.triangles += Math.round(tris * bucket.items.length);
          stats.drawCalls++;
        }
        stats.instances += bucket.items.length;
        if (bucket.lod === 0) stats.lod0 += bucket.items.length;
        else stats.lod1 += bucket.items.length;
      }

      ready = true;
      applySeason();
      // Drop the loader scene shell; shared geometry/materials stay referenced.
      draco.dispose();
      onReady?.();
    },
    undefined,
    (err) => {
      console.warn('扫描树木模型加载失败：', err);
      draco.dispose();
      onReady?.();
    }
  );

  return {
    group,
    setSeason(next) {
      isAutumn = !!next;
      if (ready) applySeason();
    },
    get ready() {
      return ready;
    },
    getStats() {
      return { ...stats, autumn: isAutumn };
    },
  };
}
