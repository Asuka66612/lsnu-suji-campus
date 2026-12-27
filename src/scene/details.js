import * as THREE from 'three';
import { SHUTTLE_WAYPOINTS } from '../data/campusData.js';
import { createGlowTexture } from './textures.js';

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function buildCampusDetails(scene) {
  const group = new THREE.Group();
  const rand = seeded(2026);
  const dummy = new THREE.Object3D();

  // =========================================================================
  // 1. Rich Vegetation Matching Official Map Orange/Gold & Green Dots!
  // =========================================================================
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#6b5340', roughness: 0.92 });
  const ginkgoMat = new THREE.MeshStandardMaterial({ color: '#e5b238', roughness: 0.78 });
  const shadeMat1 = new THREE.MeshStandardMaterial({ color: '#467d3c', roughness: 0.84 });
  const shadeMat2 = new THREE.MeshStandardMaterial({ color: '#5c9448', roughness: 0.86 });

  const ginkgoCoords = [];
  // Iconic golden ginkgo twin rows flanking West Entrance Plaza (exact Map Image 1!)
  for (let z = 44; z <= 80; z += 7.2) {
    ginkgoCoords.push([-36, z, 1.05], [-4, z, 1.05]);
  }
  // Golden ginkgo line along south & north flank avenues of central wetland garden (exact Photo 1 & 2!)
  for (let x = -142; x <= -54; x += 8.5) {
    ginkgoCoords.push([x, 22, 0.96], [x, -13.5, 0.92]);
  }
  // Extra golden trees beside 立德楼 & library moat
  ginkgoCoords.push([-40, 29, 0.95], [-66, 29, 0.95], [-54, 78, 0.92], [18, 28, 0.95]);

  const gTrunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.34, 3.2, 6), trunkMat, ginkgoCoords.length);
  const gCrowns = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(2.4, 0), ginkgoMat, ginkgoCoords.length);
  gTrunks.castShadow = true;
  gCrowns.castShadow = true;
  gCrowns.receiveShadow = true;
  ginkgoCoords.forEach(([x, z, s], i) => {
    dummy.position.set(x, 1.6 * s, z);
    dummy.scale.set(s, s, s);
    dummy.rotation.set(0, rand() * Math.PI, 0);
    dummy.updateMatrix();
    gTrunks.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, 4.4 * s, z);
    dummy.scale.set(s * 1.05, s * 1.2, s * 1.05);
    dummy.updateMatrix();
    gCrowns.setMatrixAt(i, dummy.matrix);
  });
  group.add(gTrunks, gCrowns);

  // Lush Sichuan emerald shade trees matching Map Image 1 & aerial Photos 3/4!
  const shadeCoords = [];
  const pushCluster = (cx, cz, r, count) => {
    for (let i = 0; i < count; i++) {
      const a = rand() * Math.PI * 2;
      const d = Math.sqrt(rand()) * r;
      shadeCoords.push([cx + Math.cos(a) * d, cz + Math.sin(a) * d, 0.78 + rand() * 0.45]);
    }
  };
  // West lake garden axis: lush layered wetland shrubs, reeds, & ornamental trees! (EXACT Photo 2!)
  pushCluster(-122, -4, 6.5, 5);
  pushCluster(-114, 14, 6.5, 5);
  pushCluster(-94, -5.5, 7, 6);
  pushCluster(-84, 15, 6.5, 5);
  pushCluster(-66, 14.5, 6, 5);
  pushCluster(-62, -5.5, 5.5, 4);

  // Ornamental low shrub clusters & reed tufts hugging the winding stream banks!
  const shrubMat = new THREE.MeshStandardMaterial({ color: '#568d41', roughness: 0.92 });
  const reedMat = new THREE.MeshStandardMaterial({ color: '#9ab065', roughness: 0.9 });
  const shrubCoords = [];
  for (let i = 0; i < 68; i++) {
    const sx = -130 + rand() * 82;
    const bank = i % 2 === 0 ? -1 : 1;
    const streamCenterZ = 6.5 + Math.sin((sx + 130) * 0.085) * 3.8;
    const sz = streamCenterZ + bank * (4.2 + rand() * 6.5);
    shrubCoords.push([sx, sz, 0.55 + rand() * 0.65]);
  }
  const shrubs = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1.15, 0), shrubMat, shrubCoords.length);
  shrubs.receiveShadow = true;
  shrubs.castShadow = true;
  shrubCoords.forEach(([sx, sz, s], i) => {
    dummy.position.set(sx, 0.45 * s, sz);
    dummy.scale.set(s * 1.35, s * 0.62, s * 1.15);
    dummy.rotation.set(0, rand() * Math.PI, 0);
    dummy.updateMatrix();
    shrubs.setMatrixAt(i, dummy.matrix);
  });
  group.add(shrubs);

  const reeds = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.42, 1.35, 5), reedMat, 54);
  for (let i = 0; i < 54; i++) {
    const rx = -128 + rand() * 78;
    const bank = i % 2 === 0 ? -1 : 1;
    const cz = 6.5 + Math.sin((rx + 130) * 0.085) * 3.8;
    dummy.position.set(rx, 0.62, cz + bank * (3.1 + rand() * 1.2));
    dummy.scale.set(0.9 + rand() * 0.5, 0.8 + rand() * 0.55, 0.9 + rand() * 0.5);
    dummy.rotation.set((rand() - 0.5) * 0.18, rand() * Math.PI, (rand() - 0.5) * 0.18);
    dummy.updateMatrix();
    reeds.setMatrixAt(i, dummy.matrix);
  }
  group.add(reeds);
  // Perimeter lush tree belts
  for (let x = -156; x <= 144; x += 15) {
    if (Math.abs(x + 20) < 24) continue;
    shadeCoords.push([x, 91, 1.0 + rand() * 0.25]);
  }
  for (let x = -154; x <= -12; x += 16) {
    shadeCoords.push([x, -64, 1.05 + rand() * 0.3]);
  }
  for (let z = -98; z <= 80; z += 18) {
    shadeCoords.push([156, z, 1.0 + rand() * 0.3]);
  }
  // 韵升楼 inner circular garden trees
  pushCluster(-129, -32, 6, 4);
  // Dorm courtyard pocket trees (between 风华苑 1-8)
  pushCluster(79, -12, 8, 6);
  pushCluster(116, -6, 8, 6);
  pushCluster(79, 4, 6, 4);
  pushCluster(116, 8, 6, 4);
  // Surrounding lush park belt behind commercial lake (Photo 2/3!)
  pushCluster(28, -96, 14, 7);
  pushCluster(-26, -86, 18, 8);
  pushCluster(-96, -88, 22, 9);
  pushCluster(-186, -40, 18, 6);
  pushCluster(-186, 40, 18, 6);
  pushCluster(176, -50, 16, 6);
  pushCluster(176, 40, 16, 6);

  const sTrunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.24, 0.35, 2.8, 6), trunkMat, shadeCoords.length);
  const sC1 = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.8, 0), shadeMat1, Math.ceil(shadeCoords.length / 2));
  const sC2 = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.5, 0), shadeMat2, Math.floor(shadeCoords.length / 2));
  sTrunks.castShadow = true;
  sC1.castShadow = true;
  sC2.castShadow = true;
  let i1 = 0;
  let i2 = 0;
  shadeCoords.forEach(([x, z, s], i) => {
    dummy.position.set(x, 1.4 * s, z);
    dummy.scale.set(s, s, s);
    dummy.rotation.set(0, rand() * Math.PI, 0);
    dummy.updateMatrix();
    sTrunks.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, 4.1 * s, z);
    dummy.scale.set(s * (0.95 + rand() * 0.25), s * 0.9, s * (0.95 + rand() * 0.25));
    dummy.updateMatrix();
    if (i % 2 === 0) sC1.setMatrixAt(i1++, dummy.matrix);
    else sC2.setMatrixAt(i2++, dummy.matrix);
  });
  group.add(sTrunks, sC1, sC2);

  // =========================================================================
  // 2. Campus Streetlamps & Night Glow Sprites
  // =========================================================================
  const lampPositions = [
    [-32, 48], [-8, 48], [-32, 68], [-8, 68],
    [-124, 24], [-92, 24], [-62, 24],
    [-54, -14], [18, -14], [48, -42], [48, 22],
    [80, 32], [116, 32], [142, 32],
    [52, -76], [52, -58], [94, -84],
    [-120, 84], [-60, 84], [20, 84], [80, 84], [134, 84],
  ];
  const lPoles = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.08, 0.11, 4.2, 6),
    new THREE.MeshStandardMaterial({ color: '#39424e', metalness: 0.5, roughness: 0.5 }),
    lampPositions.length
  );
  const lBulbs = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.28, 8, 8),
    new THREE.MeshBasicMaterial({ color: '#ffe8b5' }),
    lampPositions.length
  );
  const glowTex = createGlowTexture();
  const glowSprites = [];
  lampPositions.forEach(([x, z], i) => {
    dummy.position.set(x, 2.1, z);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    lPoles.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, 4.35, z);
    dummy.updateMatrix();
    lBulbs.setMatrixAt(i, dummy.matrix);
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: glowTex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    sp.position.set(x, 4.4, z);
    sp.scale.set(8.5, 8.5, 1);
    group.add(sp);
    glowSprites.push(sp);
  });
  group.add(lPoles, lBulbs);

  // =========================================================================
  // 3. Parked Cars in `P` Parking Lot Beside 禾丰园 (12)!
  // =========================================================================
  const carColors = ['#f2f1ed', '#394c62', '#8f3f39', '#c8c4bc', '#2d5c4e'];
  [-32, -27.5, -23, -18.5, -14].forEach((cz, idx) => {
    const car = new THREE.Group();
    car.position.set(50, 0.12, cz);
    const cMat = new THREE.MeshStandardMaterial({ color: carColors[idx % carColors.length], roughness: 0.32, metalness: 0.35 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.72, 1.8), cMat);
    base.position.y = 0.52;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.58, 1.62), new THREE.MeshStandardMaterial({ color: '#395264', roughness: 0.2 }));
    cabin.position.set(-0.2, 1.1, 0);
    car.add(base, cabin);
    car.traverse((c) => { if (c.isMesh) c.castShadow = true; });
    group.add(car);
  });

  // =========================================================================
  // 4. Campus Benches, Outdoor Umbrellas & Flowerbeds
  // =========================================================================
  const benchWood = new THREE.MeshStandardMaterial({ color: '#9c6e44', roughness: 0.78 });
  const benchLeg = new THREE.MeshStandardMaterial({ color: '#333d48', metalness: 0.5 });
  const benchCoords = [
    [-29, 54], [-11, 54], [-29, 72], [-11, 72],
    [-108, 24], [-82, 24], [74, -8], [86, -8], [74, 8], [86, 8],
  ];
  benchCoords.forEach(([x, z]) => {
    const b = new THREE.Group();
    b.position.set(x, 0.12, z);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 0.58), benchWood);
    seat.position.y = 0.45;
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.42, 0.12), benchWood);
    back.position.set(0, 0.72, -0.24);
    const leg1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.45, 0.5), benchLeg);
    leg1.position.set(-0.85, 0.22, 0);
    const leg2 = leg1.clone();
    leg2.position.x = 0.85;
    b.add(seat, back, leg1, leg2);
    b.traverse((c) => { if (c.isMesh) c.castShadow = true; });
    group.add(b);
  });

  // Outdoor dining umbrellas outside 禾丰园 (12)
  const umbCols = ['#c45848', '#e0a848', '#3c8570'];
  [-6, 0, 6].forEach((dz, i) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.4, 6), benchLeg);
    pole.position.set(20, 1.2, -22 + dz);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.7, 0.65, 8), new THREE.MeshStandardMaterial({ color: umbCols[i] }));
    cap.position.set(20, 2.45, -22 + dz);
    cap.castShadow = true;
    group.add(pole, cap);
  });

  // Colorful flowerbeds around library plaza & dorms
  const flowerCols = ['#e87b92', '#f2b844', '#b85c6c', '#e68c64'];
  [[-31, 40], [-9, 40], [74, -2], [86, -2], [116, 2], [-129, -32]].forEach(([fx, fz], i) => {
    const bed = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.3, 0.32, 16), new THREE.MeshStandardMaterial({ color: '#c4bcb0', roughness: 0.8 }));
    bed.position.set(fx, 0.16, fz);
    const bush = new THREE.Mesh(
      new THREE.DodecahedronGeometry(1.65, 0),
      new THREE.MeshStandardMaterial({ color: flowerCols[i % flowerCols.length], roughness: 0.78 })
    );
    bush.scale.set(1.15, 0.48, 1.15);
    bush.position.set(fx, 0.46, fz);
    group.add(bed, bush);
  });

  // Three waving flags at West Entrance Plaza!
  const flags = [];
  const fBase = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.55, 2.6), new THREE.MeshStandardMaterial({ color: '#d0cac0' }));
  fBase.position.set(-20, 0.28, 76);
  group.add(fBase);
  const poleMat = new THREE.MeshStandardMaterial({ color: '#d8dee4', metalness: 0.7, roughness: 0.28 });
  [{ dx: 0, h: 12.5, c: '#d12c2c' }, { dx: -2.6, h: 10.6, c: '#2b5485' }, { dx: 2.6, h: 10.6, c: '#9e4436' }].forEach((f) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, f.h, 8), poleMat);
    pole.position.set(-20 + f.dx, f.h / 2 + 0.4, 76);
    const geo = new THREE.PlaneGeometry(2.6, 1.65, 8, 2);
    geo.translate(1.3, 0, 0);
    const cloth = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: f.c, side: THREE.DoubleSide }));
    cloth.position.set(-20 + f.dx, f.h - 0.5, 76);
    group.add(pole, cloth);
    flags.push({ mesh: cloth, base: geo.attributes.position.array.slice() });
  });

  // =========================================================================
  // 5. Campus Electric Shuttle Bus on Perimeter Loop Road
  // =========================================================================
  const shuttle = new THREE.Group();
  const sBody = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.9, 5.2), new THREE.MeshStandardMaterial({ color: '#f8f6f2', roughness: 0.35 }));
  sBody.position.y = 1.4;
  const sStripe = new THREE.Mesh(new THREE.BoxGeometry(2.46, 0.48, 5.26), new THREE.MeshStandardMaterial({ color: '#2b5485' }));
  sStripe.position.y = 0.85;
  const sWin = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.72, 4.1), new THREE.MeshStandardMaterial({ color: '#395264', roughness: 0.2 }));
  sWin.position.y = 1.75;
  shuttle.add(sBody, sStripe, sWin);
  shuttle.traverse((c) => { if (c.isMesh) c.castShadow = true; });
  group.add(shuttle);

  // =========================================================================
  // 6. Friendly NPC Students Strolling Campus
  // =========================================================================
  const npcCols = ['#d46a55', '#4c7da0', '#e3b358', '#528f76', '#7f6ea8', '#f0ece4'];
  const npcs = [];
  [
    { x1: -28, z1: 48, x2: -12, z2: 48, s: 0.14 },
    { x1: -115, z1: 24, x2: -62, z2: 24, s: 0.08 },
    { x1: 18, z1: -36, x2: 18, z2: -4, s: 0.1 },
    { x1: 48, z1: -32, x2: 48, z2: 22, s: 0.09 },
    { x1: 72, z1: 14, x2: 120, z2: 14, s: 0.1 },
    { x1: 74, z1: 32, x2: 132, z2: 32, s: 0.1 },
    { x1: 52, z1: -84, x2: 52, z2: -52, s: 0.12 },
  ].forEach((p, i) => {
    const g = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.95, 8), new THREE.MeshStandardMaterial({ color: npcCols[i % npcCols.length] }));
    torso.position.y = 0.85;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), new THREE.MeshStandardMaterial({ color: '#f4ceb2' }));
    head.position.y = 1.56;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.5, 8), new THREE.MeshStandardMaterial({ color: '#384452' }));
    leg.position.y = 0.25;
    g.add(torso, head, leg);
    g.traverse((c) => { if (c.isMesh) c.castShadow = true; });
    group.add(g);
    npcs.push({ mesh: g, ...p, phase: rand() * Math.PI * 2 });
  });

  // Gentle wooden boat gliding on north-east commercial lake!
  const boat = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.45, 3.8), new THREE.MeshStandardMaterial({ color: '#7d4e2e' }));
  hull.position.y = 0.2;
  const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 1.8, 8, 1, false, 0, Math.PI), new THREE.MeshStandardMaterial({ color: '#e6dcc8', side: THREE.DoubleSide }));
  canopy.rotation.z = Math.PI / 2;
  canopy.rotation.y = Math.PI / 2;
  canopy.position.y = 0.55;
  boat.add(hull, canopy);
  group.add(boat);

  // Falling golden ginkgo petals over West Entrance Plaza
  const petalCount = 220;
  const petalPos = new Float32Array(petalCount * 3);
  const petalMeta = [];
  for (let i = 0; i < petalCount; i++) {
    petalPos[i * 3] = -46 + rand() * 52;
    petalPos[i * 3 + 1] = 1 + rand() * 18;
    petalPos[i * 3 + 2] = 36 + rand() * 50;
    petalMeta.push({ spd: 0.65 + rand() * 0.8, drift: rand() * Math.PI * 2 });
  }
  const petalGeo = new THREE.BufferGeometry();
  petalGeo.setAttribute('position', new THREE.BufferAttribute(petalPos, 3));
  const petals = new THREE.Points(petalGeo, new THREE.PointsMaterial({ color: '#f2c244', size: 0.5, transparent: true, opacity: 0.9 }));
  group.add(petals);

  // Twinkling nighttime stars
  const starCount = 700;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(0.15 + rand() * 0.85);
    starPos[i * 3] = 680 * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = 680 * Math.cos(phi);
    starPos[i * 3 + 2] = 680 * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({ color: '#f7f3e4', size: 2.2, transparent: true, opacity: 0, sizeAttenuation: false });
  group.add(new THREE.Points(starGeo, starMat));

  scene.add(group);

  // Precompute shuttle loop segments
  const segs = SHUTTLE_WAYPOINTS.map((p, i) => {
    const nxt = SHUTTLE_WAYPOINTS[(i + 1) % SHUTTLE_WAYPOINTS.length];
    return { x1: p[0], z1: p[1], x2: nxt[0], z2: nxt[1], len: Math.hypot(nxt[0] - p[0], nxt[1] - p[1]) };
  });
  const totalLoop = segs.reduce((s, a) => s + a.len, 0);

  const update = (elapsed, dt, { isAutumn = true, isNight = false } = {}) => {
    flags.forEach(({ mesh, base }) => {
      const pos = mesh.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const bx = base[i * 3];
        const by = base[i * 3 + 1];
        pos.setZ(i, Math.sin(bx * 2.1 - elapsed * 4.5 + by * 0.5) * 0.12 * (bx / 2.6));
      }
      pos.needsUpdate = true;
    });

    let dist = (elapsed * 10.5) % totalLoop;
    for (const s of segs) {
      if (dist <= s.len) {
        const t = dist / s.len;
        shuttle.position.set(s.x1 + (s.x2 - s.x1) * t, 0.08, s.z1 + (s.z2 - s.z1) * t);
        shuttle.rotation.y = Math.atan2(s.x2 - s.x1, s.z2 - s.z1);
        break;
      }
      dist -= s.len;
    }

    npcs.forEach((n) => {
      const u = 0.5 + 0.5 * Math.sin(elapsed * n.s + n.phase);
      n.mesh.position.set(n.x1 + (n.x2 - n.x1) * u, 0.08 + Math.abs(Math.sin(elapsed * 5 + n.phase)) * 0.05, n.z1 + (n.z2 - n.z1) * u);
    });

    const ba = elapsed * 0.12;
    const bx = 98 + Math.cos(ba) * 18;
    const bz = -70 + Math.sin(ba) * 8;
    boat.position.set(bx, 0.25 + Math.sin(elapsed * 1.8) * 0.04, bz);
    boat.rotation.y = Math.atan2(-Math.sin(ba) * 18, Math.cos(ba) * 8);

    petals.visible = isAutumn;
    if (isAutumn) {
      const arr = petalGeo.attributes.position.array;
      for (let i = 0; i < petalCount; i++) {
        arr[i * 3 + 1] -= petalMeta[i].spd * dt;
        arr[i * 3] += Math.sin(elapsed * 1.2 + petalMeta[i].drift) * 0.4 * dt;
        if (arr[i * 3 + 1] < 0.3) arr[i * 3 + 1] = 17 + (i % 4);
      }
      petalGeo.attributes.position.needsUpdate = true;
    }

    const tGlow = isNight ? 0.85 : 0;
    glowSprites.forEach((sp) => {
      sp.material.opacity += (tGlow - sp.material.opacity) * Math.min(1, dt * 3.5);
    });
    starMat.opacity += ((isNight ? 0.88 : 0) - starMat.opacity) * Math.min(1, dt * 3);
  };

  const setSeason = (isAutumn) => {
    ginkgoMat.color.set(isAutumn ? '#e5b238' : '#589c46');
    shadeMat1.color.set(isAutumn ? '#467d3c' : '#3a7a36');
    shadeMat2.color.set(isAutumn ? '#5c9448' : '#4f8f44');
    petals.visible = isAutumn;
  };

  return { update, setSeason };
}
