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

// A tiny ginkgo-fan leaf sprite for the falling autumn particles. Replacing
// the old square points with alpha-tested leaves makes the plaza feel calmer
// and far more photographic at eye level.
function createGinkgoPetalTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.translate(32, 36);
  ctx.rotate(-0.3);
  ctx.beginPath();
  ctx.moveTo(0, 22);
  ctx.bezierCurveTo(-12, 15, -24, 2, -22, -9);
  ctx.quadraticCurveTo(-12, -22, -2, -8);
  ctx.quadraticCurveTo(0, -5, 2, -8);
  ctx.quadraticCurveTo(12, -22, 22, -9);
  ctx.bezierCurveTo(24, 2, 12, 15, 0, 22);
  ctx.closePath();
  const grad = ctx.createLinearGradient(0, -20, 0, 22);
  grad.addColorStop(0, '#ffe47b');
  grad.addColorStop(0.55, '#eebe39');
  grad.addColorStop(1, '#b67b22');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(112, 72, 16, 0.48)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, 20);
  ctx.lineTo(0, -4);
  ctx.moveTo(0, 3);
  ctx.lineTo(-7, -7);
  ctx.moveTo(0, 1);
  ctx.lineTo(8, -9);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildCampusDetails(scene) {
  const group = new THREE.Group();
  const rand = seeded(2026);
  const dummy = new THREE.Object3D();

  // All campus trees are now real scanned / LOD-instanced species in
  // scene/trees.js. This module keeps the small-scale planting, street
  // furniture, flags, shuttle, petals and stars.
  // The old faceted shrub/reed cones were removed in v3: the ecological garden
  // now relies on its scanned tree canopies, lawn mounds, stream and bridges,
  // which hold up much better in the low cinematic fly-through.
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

  // Low, naturalistic planters around the plaza & dorms: stone rim + dark soil,
  // rounded evergreen shrubs (instanced, per-instance leaf greens) and tiny
  // flower heads — far calmer than the old faceted pink/yellow blobs.
  const flowerBeds = [[-31, 40], [-9, 40], [74, -2], [86, -2], [116, 2], [-129, -32]];
  const planterMat = new THREE.MeshStandardMaterial({ color: '#c4bcb0', roughness: 0.84 });
  const soilMat = new THREE.MeshStandardMaterial({ color: '#493a2d', roughness: 0.96 });
  const bushPalette = ['#496f3c', '#5e8447', '#4e7b48', '#628858'];
  const blossomPalette = ['#e88b9e', '#f3c460', '#f0d4da', '#db786c', '#f7e8d4'];
  const bushes = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.95, 10, 7),
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 }),
    flowerBeds.length * 5
  );
  const blossoms = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.075, 5, 4),
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8 }),
    flowerBeds.length * 22
  );
  let bushIdx = 0;
  let blossomIdx = 0;
  const tint = new THREE.Color();
  flowerBeds.forEach(([fx, fz], i) => {
    const planter = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.25, 0.34, 18), planterMat);
    planter.position.set(fx, 0.17, fz);
    planter.receiveShadow = true;
    planter.castShadow = true;
    const soil = new THREE.Mesh(new THREE.CylinderGeometry(1.84, 1.84, 0.08, 18), soilMat);
    soil.position.set(fx, 0.37, fz);
    group.add(planter, soil);
    for (let j = 0; j < 5; j++) {
      const a = (j / 5) * Math.PI * 2 + i * 0.7;
      const rr = j === 4 ? 0.15 : 0.86;
      const s = j === 4 ? 0.86 : 0.64 + (j % 2) * 0.12;
      dummy.position.set(fx + Math.cos(a) * rr, 0.6, fz + Math.sin(a) * rr);
      dummy.scale.set(s * 1.08, s * 0.65, s);
      dummy.rotation.set(0, a, 0);
      dummy.updateMatrix();
      bushes.setMatrixAt(bushIdx, dummy.matrix);
      bushes.setColorAt(bushIdx, tint.set(bushPalette[(i + j) % bushPalette.length]));
      bushIdx++;
    }
    for (let k = 0; k < 22; k++) {
      const a = rand() * Math.PI * 2;
      const rr = Math.sqrt(rand()) * 1.62;
      dummy.position.set(fx + Math.cos(a) * rr, 0.78 + rand() * 0.38, fz + Math.sin(a) * rr);
      dummy.scale.setScalar(0.75 + rand() * 0.65);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      blossoms.setMatrixAt(blossomIdx, dummy.matrix);
      blossoms.setColorAt(blossomIdx, tint.set(blossomPalette[Math.floor(rand() * blossomPalette.length)]));
      blossomIdx++;
    }
  });
  bushes.instanceMatrix.needsUpdate = true;
  bushes.instanceColor.needsUpdate = true;
  bushes.castShadow = true;
  bushes.receiveShadow = true;
  blossoms.instanceMatrix.needsUpdate = true;
  blossoms.instanceColor.needsUpdate = true;
  group.add(bushes, blossoms);

  // Three waving flags, moved to the west edge of the plaza so the central
  // axis from the gate to the library stays completely unobstructed.
  const flags = [];
  const flagX = -29.1;
  const flagZ = 85.6;
  const fBase = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.5, 2.1), new THREE.MeshStandardMaterial({ color: '#d0cac0' }));
  fBase.position.set(flagX, 0.26, flagZ);
  group.add(fBase);
  const poleMat = new THREE.MeshStandardMaterial({ color: '#d8dee4', metalness: 0.7, roughness: 0.28 });
  [
    { dx: 0, h: 11.2, c: '#d12c2c', w: 2.35 },
    { dx: -1.55, h: 9.8, c: '#2b5485', w: 1.8 },
    { dx: 1.55, h: 9.8, c: '#9e4436', w: 1.8 },
  ].forEach((f) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, f.h, 8), poleMat);
    pole.position.set(flagX + f.dx, f.h / 2 + 0.4, flagZ);
    const geo = new THREE.PlaneGeometry(f.w, f.w * 0.64, 8, 2);
    geo.translate(f.w / 2, 0, 0);
    const cloth = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: f.c, side: THREE.DoubleSide }));
    cloth.position.set(flagX + f.dx, f.h - 0.35, flagZ);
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

  // Students & pedestrians are generated with articulated walk cycles in
  // scene/pedestrians.js (called from main.js).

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
  const petalCount = 150;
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
  const petals = new THREE.Points(petalGeo, new THREE.PointsMaterial({
    color: '#fff3cd',
    map: createGinkgoPetalTexture(),
    size: 0.58,
    transparent: true,
    alphaTest: 0.18,
    depthWrite: false,
    opacity: 0.92,
  }));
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
    petals.visible = isAutumn;
  };

  return { update, setSeason };
}
