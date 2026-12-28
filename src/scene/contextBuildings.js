import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createFacadeSet } from './textures.js';

/**
 * Distant campus / university-town context.
 *
 * These are atmospheric "context massing" buildings outside the surveyed
 * campus boundary: new academic blocks to the north, residential + innovation
 * towers to the east, and neighbourhood blocks to the south. They are
 * deliberately non-landmark geometry (no labels / raycast targets) and are
 * merged by material so the skyline costs only a handful of draw calls.
 *
 * Layout is an art-directed extrapolation, not a surveyed expansion plan.
 */

const TILE_W = 20.4; // 6 bays x 3.4 m
const TILE_H = 19.2; // 6 storeys x 3.2 m

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function tileBoxUV(geo, w, h, d) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const face = Math.floor(i / 4);
    if (face === 2 || face === 3) continue; // top & bottom are hidden by roof slab
    const span = face < 2 ? d : w; // +/-X faces use depth, +/-Z faces use width
    uv.setXY(i, uv.getX(i) * (span / TILE_W), uv.getY(i) * (h / TILE_H));
  }
  uv.needsUpdate = true;
  return geo;
}

export function buildCampusContext(scene) {
  const group = new THREE.Group();
  group.name = 'SuzhouCampusContext';
  const nightMaterials = [];
  const rand = seeded(20261228);

  // Four facade families; each tile contains 6 x 6 windows with varied lit panes.
  const facadeDefs = [
    { key: 'warm', wall: '#d9cfbf', band: '#c7b7a2', glass: '#3e5262', lit: 0.5, seed: 601 },
    { key: 'cream', wall: '#e2dfd8', band: '#b9c0c8', glass: '#39536a', lit: 0.52, seed: 602 },
    { key: 'slate', wall: '#8794a3', band: '#c1c9d1', glass: '#294254', lit: 0.58, seed: 603 },
    { key: 'brick', wall: '#b9856d', band: '#76574a', glass: '#314656', lit: 0.46, seed: 604 },
    { key: 'glass', wall: '#8ca8bb', band: '#d2dde5', glass: '#456b83', lit: 0.64, seed: 605 },
  ];
  const facadeMats = {};
  facadeDefs.forEach((def) => {
    const set = createFacadeSet({
      wallColor: def.wall,
      bandColor: def.band,
      glassColor: def.glass,
      cols: 6,
      rows: 6,
      litRatio: def.lit,
      seed: def.seed,
    });
    const mat = new THREE.MeshStandardMaterial({
      map: set.map,
      emissiveMap: set.emissiveMap,
      emissive: new THREE.Color('#ffd596'),
      emissiveIntensity: 0.05,
      roughness: 0.72,
      metalness: 0.06,
    });
    mat.name = `CTX_Facade_${def.key}`;
    facadeMats[def.key] = mat;
    nightMaterials.push(mat);
  });

  // Shared solid-colour materials, merged per material.
  const solidDefs = {
    slate: ['#374353', 0.62, 0.05],
    terracotta: ['#9a5b49', 0.76, 0.0],
    paleTrim: ['#d5d3cc', 0.78, 0.0],
    darkTrim: ['#3e4854', 0.6, 0.1],
    stone: ['#b9b3a7', 0.86, 0.0],
    rooftop: ['#8f979c', 0.75, 0.15],
    roofVent: ['#aeb4b8', 0.58, 0.28],
    asphalt: ['#454d57', 0.93, 0.0],
    lane: ['#e8e4d8', 0.85, 0.0],
    plaza: ['#c7bfae', 0.88, 0.0],
  };
  const solidMats = {};
  Object.entries(solidDefs).forEach(([key, [color, rough, metal]]) => {
    solidMats[key] = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
  });

  // parts key: facade key (e.g. "f:warm") or solid key.
  const buckets = new Map();
  const addGeometry = (key, geo) => {
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(geo);
  };
  const addBox = (key, w, h, d, x, y, z, rotY = 0, uvBox = null) => {
    let geo;
    if (uvBox) {
      geo = tileBoxUV(new THREE.BoxGeometry(w, h, d), w, h, d);
    } else geo = new THREE.BoxGeometry(w, h, d);
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotY),
      new THREE.Vector3(1, 1, 1)
    );
    geo.applyMatrix4(m);
    addGeometry(key, geo);
  };

  const STYLE_FACADE = {
    academic: 'cream',
    modern: 'slate',
    res: 'warm',
    brick: 'brick',
    glass: 'glass',
  };

  function addBuilding(b) {
    const { x, z, w, d, h, style = 'res', roof = 'flat' } = b;
    const facadeKey = `f:${b.facade || STYLE_FACADE[style] || 'warm'}`;
    // Main slab + subtle plinth.
    addBox(facadeKey, w, h, d, x, h / 2 + 0.6, z, 0, true);
    addBox('stone', w + 1.8, 1.2, d + 1.8, x, 0.6, z);

    if (roof === 'hip') {
      addBox(style === 'brick' ? 'terracotta' : 'paleTrim', w + 1.4, 0.55, d + 1.4, x, h + 0.78, z);
      const rg = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1);
      rg.rotateY(Math.PI / 4);
      rg.scale(w * 1.06, 4.2 + Math.min(2.2, h * 0.05), d * 1.06);
      rg.translate(x, h + 1.05 + (2.1 + Math.min(1.1, h * 0.025)), z);
      addGeometry(style === 'brick' ? 'slate' : 'slate', rg);
      // small rooftop lantern
      addBox('paleTrim', w * 0.16, 1.6, d * 0.24, x + w * 0.12, h + 5.4, z);
      return;
    }

    // Flat-roof residential / innovation towers: parapet, plant room and tanks.
    const trim = style === 'res' || style === 'brick' ? 'terracotta' : style === 'glass' ? 'darkTrim' : 'paleTrim';
    addBox(trim, w + 1.2, 0.75, d + 1.2, x, h + 0.92, z);
    addBox(trim, w * 0.34, 1.6, d * 0.3, x - w * 0.18, h + 2.1, z - d * 0.12);
    addBox('rooftop', w * 0.22, 1.2, d * 0.22, x + w * 0.25, h + 1.9, z + d * 0.1);
    if (h > 22) {
      addBox('roofVent', 2.2, 2.6, 2.2, x + w * 0.31, h + 2.9, z - d * 0.2);
      addBox('paleTrim', 0.22, 4.5, 0.22, x + w * 0.36, h + 3.0, z + d * 0.16);
    }
    // A second step-back penthouse on the tallest blocks breaks the skyline.
    if (h >= 34) {
      addBox(facadeKey, w * 0.48, 3.2, d * 0.46, x - w * 0.08, h + 2.3, z + d * 0.05, 0, true);
      addBox(trim, w * 0.52, 0.55, d * 0.5, x - w * 0.08, h + 4.2, z + d * 0.05);
    }
  }

  // -------------------------------------------------------------------------
  // NORTH: teaching expansion + residential skyline behind the campus
  // -------------------------------------------------------------------------
  [
    // z ≈ -128: teaching / laboratory frontage
    { x: -135, z: -128, w: 48, d: 17, h: 18, style: 'academic', roof: 'hip' },
    { x: -82, z: -128, w: 38, d: 16, h: 21, style: 'modern' },
    { x: -35, z: -130, w: 32, d: 17, h: 17, style: 'academic', roof: 'hip' },
    { x: 12, z: -129, w: 42, d: 17, h: 20, style: 'modern' },
    { x: 64, z: -128, w: 38, d: 16, h: 18, style: 'brick', roof: 'hip' },
    { x: 112, z: -130, w: 36, d: 18, h: 19, style: 'academic', roof: 'hip' },
    { x: 150, z: -132, w: 22, d: 18, h: 27, style: 'modern' },
    // z ≈ -160: mixed academic + city-facing towers
    { x: -142, z: -160, w: 28, d: 19, h: 29, style: 'res' },
    { x: -103, z: -162, w: 26, d: 19, h: 25, style: 'res' },
    { x: -58, z: -160, w: 40, d: 16, h: 22, style: 'academic', roof: 'hip' },
    { x: -7, z: -162, w: 36, d: 20, h: 33, style: 'res' },
    { x: 44, z: -160, w: 28, d: 19, h: 27, style: 'modern' },
    { x: 91, z: -162, w: 34, d: 20, h: 37, style: 'glass' },
    { x: 140, z: -164, w: 26, d: 19, h: 31, style: 'res' },
    // z ≈ -198: deeper skyline
    { x: -122, z: -198, w: 32, d: 21, h: 39, style: 'res' },
    { x: -74, z: -199, w: 28, d: 21, h: 35, style: 'res' },
    { x: -24, z: -199, w: 38, d: 20, h: 29, style: 'modern' },
    { x: 26, z: -199, w: 30, d: 21, h: 41, style: 'res' },
    { x: 76, z: -200, w: 34, d: 21, h: 45, style: 'glass' },
    { x: 128, z: -199, w: 30, d: 20, h: 37, style: 'res' },
    { x: 182, z: -196, w: 34, d: 21, h: 32, style: 'modern' },
  ].forEach(addBuilding);

  // -------------------------------------------------------------------------
  // EAST: university-town boulevard with taller residential / innovation slabs
  // -------------------------------------------------------------------------
  [
    { x: 180, z: -100, w: 23, d: 34, h: 33, style: 'res' },
    { x: 180, z: -53, w: 24, d: 22, h: 22, style: 'academic', roof: 'hip' },
    { x: 181, z: -8, w: 24, d: 28, h: 38, style: 'glass' },
    { x: 181, z: 37, w: 24, d: 27, h: 30, style: 'res' },
    { x: 182, z: 79, w: 26, d: 27, h: 25, style: 'modern' },
    { x: 224, z: -102, w: 30, d: 30, h: 43, style: 'res' },
    { x: 225, z: -57, w: 29, d: 23, h: 28, style: 'modern' },
    { x: 225, z: -13, w: 28, d: 28, h: 35, style: 'glass' },
    { x: 225, z: 31, w: 30, d: 26, h: 38, style: 'res' },
    { x: 224, z: 77, w: 29, d: 29, h: 30, style: 'res' },
    { x: 270, z: -77, w: 34, d: 30, h: 49, style: 'glass' },
    { x: 270, z: -27, w: 34, d: 28, h: 39, style: 'modern' },
    { x: 268, z: 27, w: 30, d: 32, h: 45, style: 'res' },
    { x: 265, z: 81, w: 36, d: 28, h: 35, style: 'res' },
    { x: 267, z: 134, w: 34, d: 28, h: 30, style: 'academic', roof: 'hip' },
  ].forEach(addBuilding);

  // -------------------------------------------------------------------------
  // SOUTH: neighbourhood blocks beyond the perimeter road (entrance axis open)
  // -------------------------------------------------------------------------
  [
    { x: -142, z: 122, w: 40, d: 17, h: 14, style: 'academic', roof: 'hip' },
    { x: -91, z: 123, w: 30, d: 18, h: 24, style: 'res' },
    { x: 34, z: 124, w: 42, d: 18, h: 20, style: 'academic', roof: 'hip' },
    { x: 86, z: 125, w: 36, d: 18, h: 30, style: 'res' },
    { x: 130, z: 127, w: 24, d: 19, h: 25, style: 'modern' },
    { x: -148, z: 161, w: 32, d: 21, h: 35, style: 'res' },
    { x: -102, z: 164, w: 34, d: 20, h: 26, style: 'modern' },
    { x: -55, z: 161, w: 30, d: 21, h: 32, style: 'res' },
    { x: -7, z: 164, w: 34, d: 21, h: 23, style: 'academic', roof: 'hip' },
    { x: 45, z: 162, w: 34, d: 21, h: 37, style: 'res' },
    { x: 96, z: 163, w: 32, d: 21, h: 34, style: 'res' },
    { x: 145, z: 163, w: 28, d: 21, h: 30, style: 'glass' },
    { x: -122, z: 201, w: 40, d: 23, h: 39, style: 'glass' },
    { x: -67, z: 200, w: 34, d: 22, h: 35, style: 'res' },
    { x: -15, z: 200, w: 34, d: 22, h: 30, style: 'modern' },
    { x: 36, z: 201, w: 36, d: 23, h: 42, style: 'res' },
    { x: 88, z: 202, w: 34, d: 23, h: 36, style: 'res' },
    { x: 143, z: 201, w: 32, d: 22, h: 33, style: 'glass' },
  ].forEach(addBuilding);

  // -------------------------------------------------------------------------
  // WEST: two low anchors so the aerial camera is framed, axis stays clear
  // -------------------------------------------------------------------------
  [
    { x: -213, z: -64, w: 31, d: 30, h: 21, style: 'modern' },
    { x: -241, z: -86, w: 32, d: 26, h: 28, style: 'res' },
    { x: -216, z: 62, w: 28, d: 27, h: 16, style: 'academic', roof: 'hip' },
    { x: -247, z: 71, w: 31, d: 25, h: 24, style: 'modern' },
  ].forEach(addBuilding);

  // -------------------------------------------------------------------------
  // Context roads, forecourts and green pockets (cheap merged geometry)
  // -------------------------------------------------------------------------
  function addFlat(key, w, d, x, z, y = 0.035) {
    const geo = new THREE.PlaneGeometry(w, d);
    geo.rotateX(-Math.PI / 2);
    geo.translate(x, y, z);
    addGeometry(key, geo);
  }
  addFlat('asphalt', 14, 340, 165, -34, 0.026); // east service road
  addFlat('asphalt', 330, 14, 35, -115, 0.027); // north campus-edge road
  addFlat('asphalt', 300, 14, 0, 190, 0.026); // southern neighbourhood road
  addFlat('asphalt', 290, 12, 25, 145, 0.025);
  addFlat('asphalt', 12, 280, -189, -55, 0.027); // west road
  addFlat('asphalt', 12, 290, 208, 25, 0.025);

  // Sidewalks / forecourts in front of the main north teaching ribbon
  addFlat('plaza', 330, 5.5, 3, -105.5, 0.06);
  addFlat('plaza', 5.0, 82, 157.5, -51, 0.06);
  addFlat('plaza', 160, 5.0, 25, 110, 0.06);

  // Lane dashes (cheap white geometry, merged).
  for (let x = -140; x <= 180; x += 16) {
    addFlat('lane', 6.5, 0.28, x, -115, 0.04);
    addFlat('lane', 5.8, 0.25, x * 0.86, 190, 0.04);
  }
  for (let z = -105; z <= 90; z += 16) {
    addFlat('lane', 0.26, 5.8, 165, z, 0.04);
    addFlat('lane', 0.25, 5.4, 208, z, 0.04);
    addFlat('lane', 0.26, 5.6, -189, z, 0.04);
  }
  for (let x = -150; x <= 165; x += 17) addFlat('lane', 5.5, 0.24, x, 145, 0.04);

  // Merge every bucket into one mesh per material => ~15 draw calls total.
  for (const [key, geos] of buckets) {
    const merged = mergeGeometries(geos, false);
    if (!merged) throw new Error(`Failed to merge context geometry: ${key}`);
    geos.forEach((g) => g.dispose());
    const material = key.startsWith('f:') ? facadeMats[key.slice(2)] : solidMats[key];
    const mesh = new THREE.Mesh(merged, material);
    mesh.name = `CTX_${key}`;
    mesh.receiveShadow = key === 'asphalt' || key === 'plaza';
    mesh.castShadow = false;
    mesh.matrixAutoUpdate = false;
    group.add(mesh);
  }

  scene.add(group);
  return { group, nightMaterials };
}
