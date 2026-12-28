import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { getGroundHeight } from '../data/campusData.js';

/**
 * Student pedestrians for the campus life layer.
 *
 * Each student is a lightweight articulated figure (hip + knee + shoulder +
 * elbow pivots) sharing geometry and materials across the crowd, with a
 * polyline follower, gentle cornering, pauses at path ends and a few
 * standing-and-chatting pairs. Everything is stock Three.js — no external
 * character downloads — while the silhouettes, walk cycles and scale are
 * deliberately more natural than the old single-cylinder NPCs.
 */

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeFaceTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 96;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 128, 96);
  // soft brows
  ctx.strokeStyle = 'rgba(47,33,26,0.72)';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  [-1, 1].forEach((s) => {
    ctx.beginPath();
    ctx.moveTo(64 + s * 27 - 8, 34);
    ctx.quadraticCurveTo(64 + s * 27, 30, 64 + s * 27 + 8, 34);
    ctx.stroke();
  });
  // eyes
  [-1, 1].forEach((s) => {
    ctx.fillStyle = '#241c19';
    ctx.beginPath();
    ctx.ellipse(64 + s * 27, 44, 4.3, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    ctx.beginPath();
    ctx.arc(64 + s * 27 + 1.4, 42.2, 1.25, 0, Math.PI * 2);
    ctx.fill();
  });
  // nose shade
  ctx.strokeStyle = 'rgba(130,82,61,0.35)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(63, 49);
  ctx.quadraticCurveTo(61, 56, 65, 57);
  ctx.stroke();
  // gentle smile
  ctx.strokeStyle = 'rgba(144,66,62,0.82)';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(54, 67);
  ctx.quadraticCurveTo(64, 75, 74, 67);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 2;
  return tex;
}

const SKIN_TONES = ['#f2cdb1', '#e8bea0', '#d8a886', '#f6d8bf'];
const HAIR_COLORS = ['#261e1b', '#36271f', '#1c1f25', '#473328'];
const TOPS = [
  '#2e4f70', '#b95848', '#d8c6a3', '#557b73', '#8a6b96', '#d7a943',
  '#3b424d', '#d9d9d4', '#7d95b4', '#9a4d58', '#6d7d62', '#263748',
  '#c68d70', '#e5d9c7', '#4c879b', '#77533f',
];
const BOTTOMS = ['#2f3e51', '#39404a', '#22272e', '#b5a48a', '#4e5d74', '#5d483b'];
const ACCENTS = ['#c38a3b', '#384f67', '#7f4d45', '#d9d0bd', '#39443d'];
const SHOES = ['#efeae0', '#23282e', '#b8b6b0', '#6c5748'];

function createGeometryKit() {
  const capsule = (r, len, seg = 8) => new THREE.CapsuleGeometry(r, len, 4, seg);

  const thigh = capsule(0.071, 0.30);
  thigh.translate(0, -0.22, 0);
  const shin = capsule(0.053, 0.27);
  shin.translate(0, -0.19, 0);
  const shoe = new THREE.BoxGeometry(0.112, 0.086, 0.255);
  shoe.translate(0, -0.435, 0.06);
  // slight toe taper
  const sp = shoe.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    if (sp.getZ(i) > 0.08) sp.setY(i, sp.getY(i) * 0.82 + 0.004);
  }
  shoe.computeVertexNormals();

  const upperArm = capsule(0.052, 0.21);
  upperArm.translate(0, -0.16, 0);
  const forearm = capsule(0.043, 0.19);
  forearm.translate(0, -0.135, 0);
  const hand = new THREE.SphereGeometry(0.047, 9, 7);
  hand.scale(0.86, 1.1, 0.9);
  hand.translate(0, -0.295, 0.012);
  const forearmHand = mergeGeometries([forearm, hand], false);
  forearm.dispose();
  hand.dispose();

  const torso = new THREE.CylinderGeometry(0.19, 0.152, 0.50, 10, 1);
  torso.scale(1, 1, 0.68);
  torso.translate(0, 1.21, 0);
  const shoulders = capsule(0.071, 0.20);
  shoulders.rotateZ(Math.PI / 2);
  shoulders.scale(1, 1, 0.72);
  shoulders.translate(0, 1.385, 0);
  const torsoMerged = mergeGeometries([torso, shoulders], false);
  torso.dispose();
  shoulders.dispose();

  const hips = new THREE.SphereGeometry(0.165, 12, 8);
  hips.scale(1.06, 0.68, 0.72);
  hips.translate(0, 0.915, 0);

  const neck = new THREE.CylinderGeometry(0.045, 0.052, 0.10, 8);
  neck.translate(0, 1.49, 0);

  const head = new THREE.SphereGeometry(0.106, 16, 12);
  head.scale(0.94, 1.07, 0.95);

  const skirt = new THREE.CylinderGeometry(0.158, 0.255, 0.39, 10, 1, true);
  skirt.translate(0, 0.735, 0);

  const backpack = new THREE.BoxGeometry(0.255, 0.35, 0.135, 1, 1, 1);
  backpack.translate(0, 1.20, -0.175);
  const backpackPocket = new THREE.BoxGeometry(0.17, 0.115, 0.04);
  backpackPocket.translate(0, 1.10, -0.255);
  const backpackMerged = mergeGeometries([backpack, backpackPocket], false);
  backpack.dispose();
  backpackPocket.dispose();

  const tote = new THREE.BoxGeometry(0.10, 0.29, 0.25);
  tote.translate(0.235, 1.03, 0.015);
  const strap = new THREE.BoxGeometry(0.022, 0.55, 0.022);
  strap.rotateZ(-0.38);
  strap.translate(0.06, 1.22, 0.052);
  const toteMerged = mergeGeometries([tote, strap], false);
  tote.dispose();
  strap.dispose();

  // Hairstyles relative to head centre (headPivot origin).
  const cap = new THREE.SphereGeometry(0.114, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56);
  cap.translate(0, 0.03, 0);
  const back = new THREE.SphereGeometry(0.107, 14, 9);
  back.scale(1.0, 0.88, 0.84);
  back.translate(0, 0.002, -0.025);
  const shortHair = mergeGeometries([cap.clone(), back.clone()], false);

  const bobBack = new THREE.SphereGeometry(0.113, 14, 10);
  bobBack.scale(1.08, 1.06, 0.86);
  bobBack.translate(0, -0.026, -0.026);
  const bobHair = mergeGeometries([cap.clone(), bobBack], false);

  const longBack = new THREE.SphereGeometry(0.107, 14, 10);
  longBack.scale(1.0, 1.42, 0.62);
  longBack.translate(0, -0.102, -0.045);
  const longHair = mergeGeometries([cap.clone(), back.clone(), longBack], false);

  const bun = new THREE.SphereGeometry(0.056, 10, 8);
  bun.translate(0.0, 0.09, -0.085);
  const bunHair = mergeGeometries([cap.clone(), back.clone(), bun], false);

  cap.dispose();
  back.dispose();
  bobBack.dispose();
  longBack.dispose();
  bun.dispose();

  return {
    thigh, shin, shoe, upperArm, forearmHand, torsoMerged, hips, neck, head, skirt,
    backpackMerged, toteMerged, hair: [shortHair, bobHair, bunHair, longHair],
    facePlane: new THREE.PlaneGeometry(0.112, 0.084),
  };
}

function createSharedMaterials() {
  const cloth = new Map();
  const standard = (color, rough, metal = 0) => {
    const key = `${color}|${rough}|${metal}`;
    if (!cloth.has(key)) {
      cloth.set(key, new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal }));
    }
    return cloth.get(key);
  };
  return { standard };
}

function makeRoute(points, loop = false) {
  const pts = points.map(([x, z]) => new THREE.Vector2(x, z));
  if (loop) pts.push(pts[0].clone());
  const lengths = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    const len = pts[i].distanceTo(pts[i - 1]);
    lengths.push(len);
    total += len;
  }
  return { pts, lengths, total, loop };
}

function sampleRoute(route, s) {
  const { pts, lengths, total } = route;
  let d = THREE.MathUtils.clamp(s, 0, total);
  let i = 0;
  while (i < lengths.length - 1 && d > lengths[i]) {
    d -= lengths[i];
    i++;
  }
  const a = pts[i];
  const b = pts[i + 1];
  const t = lengths[i] > 0 ? d / lengths[i] : 0;
  const dx = (b.x - a.x) / Math.max(lengths[i], 0.0001);
  const dz = (b.y - a.y) / Math.max(lengths[i], 0.0001);
  return { x: a.x + (b.x - a.x) * t, z: a.y + (b.y - a.y) * t, dx, dz };
}

// Routes stay on paving, causeways or lawn ribbons; all are inside campus.
const ROUTE_SPECS = [
  { name: 'west-plaza', pts: [[-33, 46], [-6, 46], [-6, 76], [-33, 76]], loop: true },
  { name: 'library-causeway', pts: [[-12, 33], [-12, 52], [-17, 53]], loop: false },
  { name: 'garden-south', pts: [[-142, 24], [-126, 24], [-106, 24], [-86, 24], [-66, 24], [-54, 24]], loop: false },
  { name: 'garden-north', pts: [[-140, -15], [-118, -15], [-96, -15], [-74, -15], [-58, -15]], loop: false },
  { name: 'garden-ribbon', pts: [[-127, -4], [-116, -1], [-103, 1.5], [-90, -3.5], [-76, 0.2], [-62, -4.2]], loop: false },
  { name: 'canteen-plaza', pts: [[22, -11], [45, -11], [45, -34], [22, -34]], loop: true },
  { name: 'dorm-south', pts: [[50, 30], [78, 30], [108, 30], [137, 30]], loop: false },
  { name: 'north-mirror-pool', pts: [[-146, -6], [-131, -6], [-131, 14.5], [-146, 14.5]], loop: true },
  { name: 'stadium-walk', pts: [[79, 70], [79, 33], [126, 33]], loop: false },
];
const routes = ROUTE_SPECS.map((r) => makeRoute(r.pts, r.loop));

const WALKER_PLAN = [
  { route: 0, n: 3 },
  { route: 1, n: 1 },
  { route: 2, n: 2 },
  { route: 3, n: 2 },
  { route: 4, n: 2 },
  { route: 5, n: 2 },
  { route: 6, n: 1 },
  { route: 7, n: 1 },
  { route: 8, n: 1 },
];

const CHAT_SPOTS = [
  { x: -30.0, z: 74.6, yaw: 0.55 },
  { x: -28.8, z: 73.7, yaw: 0.55 + Math.PI },
  { x: 28.0, z: -19.4, yaw: -0.35 },
  { x: 29.35, z: -20.25, yaw: -0.35 + Math.PI },
];

export function createPedestrians(scene) {
  const group = new THREE.Group();
  group.name = 'CampusPedestrians';
  const kit = createGeometryKit();
  const { standard } = createSharedMaterials();
  const faceTexture = makeFaceTexture();
  const faceMat = new THREE.MeshBasicMaterial({
    map: faceTexture,
    transparent: true,
    alphaTest: 0.05,
    depthWrite: false,
    toneMapped: true,
  });
  const skinMats = SKIN_TONES.map((c) => standard(c, 0.76));
  const hairMats = HAIR_COLORS.map((c) => standard(c, 0.86));
  const shoeMats = SHOES.map((c) => standard(c, 0.68));
  const topMats = TOPS.map((c) => standard(c, 0.84));
  const bottomMats = BOTTOMS.map((c) => standard(c, 0.88));
  const accentMats = ACCENTS.map((c) => standard(c, 0.8));
  const rand = seeded(781235);

  const figures = [];

  function createStudent(seed, opts = {}) {
    const r = seeded(seed);
    const root = new THREE.Group();
    const body = new THREE.Group();
    root.add(body);
    const height = opts.height ?? 0.92 + r() * 0.12;
    const shoulderScale = opts.shoulder ?? 0.93 + r() * 0.13;
    root.scale.setScalar(height * 0.98);
    body.scale.x = shoulderScale;

    const topMat = topMats[Math.floor(r() * topMats.length)];
    const bottomMat = bottomMats[Math.floor(r() * bottomMats.length)];
    const skinMat = skinMats[Math.floor(r() * skinMats.length)];
    const hairMat = hairMats[Math.floor(r() * hairMats.length)];
    const shoeMat = shoeMats[Math.floor(r() * shoeMats.length)];
    const accentMat = accentMats[Math.floor(r() * accentMats.length)];
    const longSleeve = r() < 0.35;

    const add = (parent, geo, mat, shadow = true) => {
      const m = new THREE.Mesh(geo, mat);
      m.castShadow = shadow;
      m.receiveShadow = shadow;
      m.frustumCulled = true;
      parent.add(m);
      return m;
    };

    const torso = add(body, kit.torsoMerged, topMat);
    add(body, kit.hips, bottomMat);
    add(body, kit.neck, skinMat);

    // Optional skirt layer for some outfits.
    const hasSkirt = r() < 0.28;
    const skirtLegsSkin = hasSkirt && r() < 0.45;
    const skirtShinsSkin = hasSkirt && r() < 0.4;
    if (hasSkirt) {
      const skirtMat = r() < 0.5 ? bottomMat : accentMat;
      add(body, kit.skirt, skirtMat);
    }

    // Head & hairstyle.
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 1.64, 0);
    body.add(headPivot);
    const head = add(headPivot, kit.head, skinMat);
    head.scale.set(1, 1, 1);
    const hairStyle = Math.floor(r() * 4);
    add(headPivot, kit.hair[hairStyle], hairMat);
    const face = add(headPivot, kit.facePlane, faceMat, false);
    face.position.set(0, 0.005, 0.100);
    face.renderOrder = 2;

    // Backpack / tote / bare.
    const bagRoll = r();
    if (bagRoll < 0.62) {
      add(body, kit.backpackMerged, accentMat);
    } else if (bagRoll < 0.84) {
      add(body, kit.toteMerged, accentMat);
    }

    function makeArm(sign) {
      const shoulder = new THREE.Group();
      shoulder.position.set(sign * 0.205, 1.385, 0);
      shoulder.rotation.z = sign * 0.075;
      body.add(shoulder);
      add(shoulder, kit.upperArm, topMat);
      const elbow = new THREE.Group();
      elbow.position.set(0, -0.315, 0);
      elbow.rotation.x = -0.2;
      shoulder.add(elbow);
      add(elbow, kit.forearmHand, longSleeve ? topMat : skinMat);
      return { shoulder, elbow, sign };
    }
    const leftArm = makeArm(-1);
    const rightArm = makeArm(1);

    function makeLeg(sign) {
      const hip = new THREE.Group();
      hip.position.set(sign * 0.092, 0.92, 0);
      body.add(hip);
      add(hip, kit.thigh, skirtLegsSkin ? skinMat : bottomMat);
      const knee = new THREE.Group();
      knee.position.set(0, -0.44, 0);
      hip.add(knee);
      add(knee, kit.shin, skirtShinsSkin ? skinMat : bottomMat);
      add(knee, kit.shoe, shoeMat);
      return { hip, knee, sign };
    }
    const leftLeg = makeLeg(-1);
    const rightLeg = makeLeg(1);

    group.add(root);
    return {
      root, body, headPivot, leftArm, rightArm, leftLeg, rightLeg,
      phase: r() * Math.PI * 2, height, seed, book: r() < 0.25,
    };
  }

  // -----------------------------------------------------------------------
  // Walkers
  // -----------------------------------------------------------------------
  let idx = 0;
  WALKER_PLAN.forEach((plan) => {
    const route = routes[plan.route];
    for (let i = 0; i < plan.n; i++) {
      const fig = createStudent(1000 + idx * 37 + i * 11);
      const speed = 1.12 + rand() * 0.48;
      const startS = route.total * ((i + 0.35 + rand() * 0.3) / plan.n) + idx * 1.7;
      figures.push({
        ...fig, kind: 'walk', route, s: startS % route.total, dir: rand() < 0.5 ? 1 : -1,
        speed, pause: 0, pauseMax: 1.2 + rand() * 2.4, yaw: 0, targetYaw: 0,
        gestureSeed: rand() * 10, idx,
      });
      idx++;
    }
  });

  // -----------------------------------------------------------------------
  // Standing chat pairs
  // -----------------------------------------------------------------------
  CHAT_SPOTS.forEach((spot, i) => {
    const fig = createStudent(5000 + i * 53, { height: i % 2 ? 0.99 : 1.03 });
    fig.root.position.set(spot.x, getGroundHeight(spot.x, spot.z), spot.z);
    fig.yaw = spot.yaw;
    fig.targetYaw = spot.yaw;
    fig.root.rotation.y = spot.yaw;
    figures.push({ ...fig, kind: 'chat', baseYaw: spot.yaw, gestureSeed: 0.3 + i * 1.7 });
  });

  // Initial placement for walkers so the crowd is alive on first frame.
  figures.forEach((f) => {
    if (f.kind !== 'walk') return;
    const p = sampleRoute(f.route, f.s);
    f.yaw = f.targetYaw = Math.atan2(p.dx * f.dir, p.dz * f.dir);
    f.root.rotation.y = f.yaw;
    f.root.position.set(p.x, getGroundHeight(p.x, p.z), p.z);
  });

  const tmpP = new THREE.Vector2();

  function update(dt, elapsed) {
    for (const f of figures) {
      if (f.kind === 'chat') {
        const sway = Math.sin(elapsed * 0.75 + f.gestureSeed) * 0.035;
        const nod = Math.sin(elapsed * 1.1 + f.gestureSeed * 2.1) * 0.035;
        f.root.rotation.y = f.baseYaw + Math.sin(elapsed * 0.31 + f.gestureSeed) * 0.07;
        f.root.position.y = getGroundHeight(f.root.position.x, f.root.position.z);
        f.body.position.y = Math.sin(elapsed * 1.7 + f.gestureSeed) * 0.008;
        f.body.rotation.x = 0.012;
        f.headPivot.rotation.y = sway;
        f.headPivot.rotation.x = nod;
        f.leftLeg.hip.rotation.x = 0;
        f.rightLeg.hip.rotation.x = 0;
        f.leftLeg.knee.rotation.x = 0.02;
        f.rightLeg.knee.rotation.x = 0.02;
        // conversational hand gestures, kept asymmetric so the pair feels alive
        const talk = f.gestureSeed % 2 < 1 ? 1 : 0;
        f.leftArm.shoulder.rotation.x = -0.18 + Math.sin(elapsed * 0.8 + f.gestureSeed) * 0.05;
        f.rightArm.shoulder.rotation.x = talk ? -0.62 + Math.sin(elapsed * 1.55 + f.gestureSeed) * 0.19 : -0.22;
        f.rightArm.shoulder.rotation.z = 0.075 + (talk ? 0.24 + Math.sin(elapsed * 1.23) * 0.07 : 0.025);
        f.rightArm.elbow.rotation.x = talk ? -1.12 + Math.sin(elapsed * 1.4 + f.gestureSeed) * 0.2 : -0.28;
        f.leftArm.elbow.rotation.x = -0.3;
        continue;
      }

      let moving = false;
      if (f.pause > 0) {
        f.pause -= dt;
        if (f.pause <= 0) f.dir *= -1;
      } else if (f.route.loop) {
        f.s = (f.s + f.dir * f.speed * dt) % f.route.total;
        moving = true;
      } else {
        f.s += f.dir * f.speed * dt;
        if (f.s >= f.route.total) {
          f.s = f.route.total;
          f.pause = f.pauseMax;
        } else if (f.s <= 0) {
          f.s = 0;
          f.pause = f.pauseMax;
        } else moving = true;
      }

      const p = sampleRoute(f.route, f.s);
      f.targetYaw = Math.atan2(p.dx * f.dir, p.dz * f.dir);
      let dy = f.targetYaw - f.yaw;
      while (dy > Math.PI) dy -= Math.PI * 2;
      while (dy < -Math.PI) dy += Math.PI * 2;
      f.yaw += dy * Math.min(1, dt * 5.5);

      const gy = getGroundHeight(p.x, p.z);
      f.root.position.set(p.x, gy, p.z);
      f.root.rotation.y = f.yaw;

      if (moving) {
        f.phase += f.speed * dt * 4.15;
        const swing = 0.52;
        const lp = f.phase;
        const rp = f.phase + Math.PI;
        f.leftLeg.hip.rotation.x = Math.sin(lp) * swing * 0.72;
        f.rightLeg.hip.rotation.x = Math.sin(rp) * swing * 0.72;
        f.leftLeg.knee.rotation.x = 0.06 + Math.max(0, -Math.sin(lp - 0.15)) * 0.86;
        f.rightLeg.knee.rotation.x = 0.06 + Math.max(0, -Math.sin(rp - 0.15)) * 0.86;
        f.leftArm.shoulder.rotation.x = -Math.sin(lp) * 0.45;
        f.rightArm.shoulder.rotation.x = -Math.sin(rp) * 0.45;
        f.leftArm.elbow.rotation.x = -0.22 - Math.max(0, -Math.sin(lp)) * 0.34;
        f.rightArm.elbow.rotation.x = -0.22 - Math.max(0, -Math.sin(rp)) * 0.34;
        f.body.position.y = Math.abs(Math.sin(lp)) * 0.028;
        f.body.rotation.x = 0.035;
        f.body.rotation.z = Math.sin(lp) * 0.012;
        f.headPivot.rotation.y = Math.sin(lp * 0.5 + f.gestureSeed) * 0.06;
        f.headPivot.rotation.x = -0.015;
      } else {
        // ease to a relaxed idle while pausing at a route end
        const ease = Math.min(1, dt * 6);
        f.leftLeg.hip.rotation.x += (0.02 - f.leftLeg.hip.rotation.x) * ease;
        f.rightLeg.hip.rotation.x += (-0.05 - f.rightLeg.hip.rotation.x) * ease;
        f.leftLeg.knee.rotation.x += (0.04 - f.leftLeg.knee.rotation.x) * ease;
        f.rightLeg.knee.rotation.x += (0.07 - f.rightLeg.knee.rotation.x) * ease;
        f.leftArm.shoulder.rotation.x += (Math.sin(elapsed * 1.2 + f.gestureSeed) * 0.035 - f.leftArm.shoulder.rotation.x) * ease;
        f.rightArm.shoulder.rotation.x += (-Math.sin(elapsed * 1.2 + f.gestureSeed) * 0.035 - f.rightArm.shoulder.rotation.x) * ease;
        f.leftArm.elbow.rotation.x += (-0.2 - f.leftArm.elbow.rotation.x) * ease;
        f.rightArm.elbow.rotation.x += (-0.2 - f.rightArm.elbow.rotation.x) * ease;
        f.body.position.y += (Math.sin(elapsed * 1.8 + f.gestureSeed) * 0.008 - f.body.position.y) * ease;
        f.body.rotation.x += (0 - f.body.rotation.x) * ease;
        f.body.rotation.z += (0 - f.body.rotation.z) * ease;
        f.headPivot.rotation.y += (Math.sin(elapsed * 0.55 + f.gestureSeed) * 0.12 - f.headPivot.rotation.y) * ease;
      }
    }
  }

  scene.add(group);
  return { update, count: figures.length, group };
}
