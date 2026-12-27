import * as THREE from 'three';
import { createGrassTexture, createPlazaTexture, createStoneTexture } from './textures.js';

export function createSkyDome() {
  const geo = new THREE.SphereGeometry(920, 32, 20);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color('#4282b8') },
      midColor: { value: new THREE.Color('#9ec6e2') },
      horizonColor: { value: new THREE.Color('#e8e4da') },
      sunColor: { value: new THREE.Color('#fff2cf') },
      sunDir: { value: new THREE.Vector3(-0.35, 0.55, 0.65).normalize() },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      uniform vec3 sunColor;
      uniform vec3 sunDir;
      varying vec3 vWorldPos;
      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y, 0.0, 1.0);
        vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.28, h));
        col = mix(col, topColor, smoothstep(0.22, 0.92, h));
        float sunAmt = max(dot(dir, normalize(sunDir)), 0.0);
        col += sunColor * pow(sunAmt, 24.0) * 0.4;
        col += sunColor * pow(sunAmt, 280.0) * 0.85;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return { mesh: new THREE.Mesh(geo, mat), material: mat };
}

// Natural Sichuan ecological pond water shader (olive-jade / sky-reflecting teal — matches Photo 2!)
export function createWaterMaterial(deepHex = '#3c6b66', shallowHex = '#6c9d96') {
  return new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uDeep: { value: new THREE.Color(deepHex) },
      uShallow: { value: new THREE.Color(shallowHex) },
      uSunDir: { value: new THREE.Vector3(-0.35, 0.6, 0.65).normalize() },
      uSunColor: { value: new THREE.Color('#fff5dc') },
      uAlpha: { value: 0.9 },
    },
    vertexShader: `
      uniform float uTime;
      varying vec3 vWorld;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        wp.y += sin(wp.x * 0.16 + uTime * 1.15) * 0.02 + cos(wp.z * 0.18 + uTime * 0.95) * 0.018;
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uDeep;
      uniform vec3 uShallow;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uAlpha;
      varying vec3 vWorld;
      void main() {
        vec2 p = vWorld.xz;
        float w1 = sin(p.x * 0.32 + uTime * 1.3 + sin(p.y * 0.22 + uTime * 0.7) * 1.1);
        float w2 = cos(p.y * 0.36 - uTime * 1.05 + cos(p.x * 0.26 - uTime * 0.55) * 1.1);
        float ripple = (w1 + w2) * 0.5;
        vec3 N = normalize(vec3(w1 * 0.045, 1.0, w2 * 0.045));
        vec3 V = normalize(cameraPosition - vWorld);
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.8);
        vec3 baseCol = mix(uDeep, uShallow, 0.42 + ripple * 0.12 + fresnel * 0.36);
        vec3 H = normalize(normalize(uSunDir) + V);
        float spec = pow(max(dot(N, H), 0.0), 84.0);
        gl_FragColor = vec4(baseCol + uSunColor * (spec * 0.8 + fresnel * 0.08), uAlpha);
      }
    `,
  });
}

function addWaterShape(group, shape, mat, y = 0.18, bankColor = '#bfb7a5') {
  const rimGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.9,
    bevelSegments: 2,
  });
  const rim = new THREE.Mesh(rimGeo, new THREE.MeshStandardMaterial({ color: bankColor, roughness: 0.92 }));
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.1; // cleanly below water surface so it only peeks out around edges as natural stone bank
  rim.receiveShadow = true;
  group.add(rim);

  const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape, 40), mat);
  mesh.rotation.x = Math.PI / 2;
  mesh.position.y = y;
  group.add(mesh);
}

// Ribbon path extrusion along smooth 2D CatmullRom spline (creates Photo 2's sweeping white S-curves!)
function addCurvedWhitePath(group, points, width = 2.0, y = 0.28, color = '#eceae2') {
  const vec3s = points.map(([x, z]) => new THREE.Vector3(x, y, z));
  const curve = new THREE.CatmullRomCurve3(vec3s);
  const segs = 48;
  const pts = curve.getPoints(segs);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.72 });

  const positions = [];
  const indices = [];
  for (let i = 0; i <= segs; i++) {
    const p = pts[i];
    const t = curve.getTangent(i / segs);
    const nx = -t.z;
    const nz = t.x;
    const len = Math.hypot(nx, nz) || 1;
    const ox = (nx / len) * (width / 2);
    const oz = (nz / len) * (width / 2);
    positions.push(p.x - ox, y, p.z - oz);
    positions.push(p.x + ox, y, p.z + oz);
    if (i < segs) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  group.add(mesh);
}

// Sleek white pedestrian bridge with metal/glass railings
function buildWhiteBridge(group, x1, z1, x2, z2, width = 4.2, archH = 1.15) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  const angle = Math.atan2(dx, dz);
  const bridge = new THREE.Group();
  bridge.position.set((x1 + x2) / 2, 0.2, (z1 + z2) / 2);
  bridge.rotation.y = angle;

  const deckMat = new THREE.MeshStandardMaterial({ color: '#f0eee8', roughness: 0.7 });
  const railMat = new THREE.MeshStandardMaterial({ color: '#d7dde3', roughness: 0.4, metalness: 0.35 });
  const postMat = new THREE.MeshStandardMaterial({ color: '#394352', roughness: 0.48, metalness: 0.45 });

  const segs = 14;
  for (let i = 0; i < segs; i++) {
    const tm = (i + 0.5) / segs;
    const y = Math.sin(tm * Math.PI) * archH;
    const z = (tm - 0.5) * len;
    const slope = (Math.cos(tm * Math.PI) * Math.PI * archH) / len;
    const segLen = (len / segs) * Math.hypot(1, slope) + 0.08;

    const plank = new THREE.Mesh(new THREE.BoxGeometry(width, 0.38, segLen), deckMat);
    plank.position.set(0, y, z);
    plank.rotation.x = -Math.atan(slope);
    plank.castShadow = true;
    plank.receiveShadow = true;
    bridge.add(plank);

    [-width / 2 + 0.14, width / 2 - 0.14].forEach((sx) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.8, segLen * 0.96), railMat);
      rail.position.set(sx, y + 0.56, z);
      rail.rotation.x = -Math.atan(slope);
      bridge.add(rail);
      if (i % 2 === 0) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.96, 0.18), postMat);
        post.position.set(sx, y + 0.62, z);
        bridge.add(post);
      }
    });
  }
  group.add(bridge);
}

export function buildCampusEnvironment(scene) {
  const envGroup = new THREE.Group();
  const waterMaterials = [];

  // 1. Vast Sichuan green basin & distant misty Mount Emei horizon (Photo 2!)
  const grassTex = createGrassTexture();
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(1500, 1500),
    new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.95, color: '#8ead78' })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  envGroup.add(ground);

  // Subtle distant Mount Emei peaks on East/South-East horizon (right behind 商业楼/足球场 in Photo 2!)
  const hillMatFar = new THREE.MeshStandardMaterial({ color: '#5b7f92', roughness: 1, flatShading: true });
  const hillMatMid = new THREE.MeshStandardMaterial({ color: '#4c765a', roughness: 0.98, flatShading: true });
  const hills = [
    { x: 350, z: 240, r: 175, h: 108, m: hillMatFar }, // Hero Mount Emei blue silhouette!
    { x: 420, z: 60, r: 165, h: 86, m: hillMatFar },
    { x: 330, z: -180, r: 160, h: 72, m: hillMatFar },
    { x: 100, z: -360, r: 170, h: 66, m: hillMatFar },
    { x: -160, z: -340, r: 165, h: 62, m: hillMatFar },
    { x: -340, z: -180, r: 150, h: 58, m: hillMatMid },
    { x: -370, z: 120, r: 155, h: 54, m: hillMatMid },
    { x: -80, z: 360, r: 175, h: 58, m: hillMatMid },
    { x: 200, z: 350, r: 170, h: 64, m: hillMatMid },
  ];
  hills.forEach((p, idx) => {
    const geo = new THREE.ConeGeometry(p.r, p.h, 9);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      if (pos.getY(i) < p.h * 0.45) {
        const ang = Math.atan2(pos.getZ(i), pos.getX(i));
        pos.setX(i, pos.getX(i) * (1 + Math.sin(ang * 3 + idx) * 0.14));
        pos.setZ(i, pos.getZ(i) * (1 + Math.sin(ang * 3 + idx) * 0.14));
      }
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, p.m);
    mesh.position.set(p.x, p.h * 0.4 - 6, p.z);
    envGroup.add(mesh);
  });

  // Distant low-rise residential context blocks matching Photos 2 & 3
  const cityMat = new THREE.MeshStandardMaterial({ color: '#d8d5cf', roughness: 0.88 });
  [
    [-145, 130, 32, 10, 12], [-100, 130, 32, 10, 12], [-56, 130, 26, 10, 12],
    [16, 130, 32, 12, 14], [64, 130, 30, 12, 12], [116, 130, 32, 10, 14],
    [192, -40, 14, 24, 16], [192, 10, 14, 22, 18], [192, 60, 14, 28, 14],
    [-198, -20, 16, 28, 14], [-198, 36, 16, 26, 12],
  ].forEach(([x, z, w, d, h]) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), cityMat);
    b.position.set(x, h / 2, z);
    b.receiveShadow = true;
    envGroup.add(b);
  });

  // 2. Stepped Campus Turf Polygon matching Official Map
  const campusShape = new THREE.Shape();
  campusShape.moveTo(-162, -62);
  campusShape.lineTo(0, -62);
  campusShape.lineTo(36, -108);
  campusShape.lineTo(150, -108);
  campusShape.lineTo(150, 90);
  campusShape.lineTo(-162, 90);
  campusShape.closePath();

  const campusTurf = new THREE.Mesh(
    new THREE.ShapeGeometry(campusShape),
    new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.92, color: '#7eb256', side: THREE.DoubleSide })
  );
  campusTurf.rotation.x = Math.PI / 2;
  campusTurf.position.y = 0.04;
  campusTurf.receiveShadow = true;
  envGroup.add(campusTurf);

  const asphaltMat = new THREE.MeshStandardMaterial({ color: '#474e57', roughness: 0.9 });
  const whiteLineMat = new THREE.MeshBasicMaterial({ color: '#edeae2' });
  const stoneMat = new THREE.MeshStandardMaterial({ map: createStoneTexture('#e6e1d8', 6, 1), roughness: 0.8 });
  const plazaMat = new THREE.MeshStandardMaterial({ map: createPlazaTexture(), roughness: 0.78 });

  const addFlatRect = (x, z, w, d, y, mat) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d), mat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    envGroup.add(m);
    return m;
  };

  // Perimeter city roads
  addFlatRect(-6, 102, 390, 16, 0.03, asphaltMat);
  addFlatRect(-176, 10, 16, 210, 0.03, asphaltMat);
  for (let x = -180; x <= 180; x += 16) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(6, 0.35), whiteLineMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(x, 0.08, 102);
    envGroup.add(dash);
  }

  // Campus internal loop roads
  addFlatRect(-5, 84, 310, 6.2, 0.06, asphaltMat);
  addFlatRect(-156, 14, 6.2, 146, 0.06, asphaltMat);
  addFlatRect(146, -10, 6.2, 192, 0.06, asphaltMat);
  addFlatRect(-78, -58, 162, 5.2, 0.06, asphaltMat);
  addFlatRect(92, -104, 114, 5.2, 0.06, asphaltMat);

  const diagRoad = new THREE.Mesh(new THREE.BoxGeometry(66, 0.08, 5.8), asphaltMat);
  diagRoad.position.set(16, 0.06, -80);
  diagRoad.rotation.y = Math.PI * 0.25;
  diagRoad.receiveShadow = true;
  envGroup.add(diagRoad);

  // Straight wide stone-paved avenues flanking BOTH sides of the central ecological garden! (EXACT Photo 2!!)
  addFlatRect(-103, -15, 118, 6.2, 0.07, stoneMat); // North flank avenue (beside 韵升/行知楼)
  addFlatRect(-103, 24, 118, 6.4, 0.07, stoneMat); // South flank avenue (beside 明理楼E栋)
  addFlatRect(-150, 4.5, 22, 42, 0.08, plazaMat); // North entrance welcome forecourt plaza!

  // Other campus stone walkways
  addFlatRect(48, 0, 5.2, 82, 0.07, stoneMat);
  addFlatRect(80, 14, 68, 4.8, 0.07, stoneMat);
  addFlatRect(80, -10, 68, 4.8, 0.07, stoneMat);
  addFlatRect(114, 10, 4.8, 54, 0.07, stoneMat);
  addFlatRect(70, 32, 148, 4.8, 0.07, stoneMat);
  addFlatRect(-114, 46, 74, 4.6, 0.07, stoneMat);
  addFlatRect(-50, 14, 5.2, 68, 0.07, stoneMat);

  // =========================================================================
  // 3. CENTRAL ECOLOGICAL WETLAND GARDEN AXIS (“理水立轴” — EXACT Photo 1 & 2!!)
  //    NOT a giant blue rectangle! ~65% lush green lawns, terraced slopes,
  //    winding S-curved white paths, stepping stones, central arched bridge,
  //    mirror pool at 北入口, and a narrow organic jade-olive winding pond!
  // =========================================================================
  const pondMat = createWaterMaterial('#4c6f60', '#7ca18e'); // Real Sichuan olive-jade ecological pond!
  const lakeMat = createWaterMaterial('#1f75a0', '#48b1d4'); // Clearer sky-blue for wide open library/north lake!
  waterMaterials.push(pondMat, lakeMat);

  // Base lush meadow bed filling the whole garden corridor between z = -12 and z = +21 (top at y=0.17 so y=0.24 stream never clips!)
  const gardenMeadow = new THREE.Mesh(
    new THREE.BoxGeometry(102, 0.22, 34),
    new THREE.MeshStandardMaterial({ map: grassTex, color: '#83ba59', roughness: 0.94 })
  );
  gardenMeadow.position.set(-96, 0.06, 4.5);
  gardenMeadow.receiveShadow = true;
  envGroup.add(gardenMeadow);

  // Soft undulating grassy lawn mounds framing BOTH banks of the meandering stream!
  const moundMat = new THREE.MeshStandardMaterial({ color: '#78b050', roughness: 0.94 });
  [
    { x: -124, z: -6, rx: 14, rz: 6.5, h: 0.85 },
    { x: -116, z: 14.5, rx: 16, rz: 6.0, h: 0.9 },
    { x: -92, z: -6.5, rx: 15, rz: 6.0, h: 0.95 },
    { x: -72, z: 14.0, rx: 17, rz: 6.5, h: 0.85 },
    { x: -62, z: -5.5, rx: 11, rz: 5.5, h: 0.78 },
  ].forEach((m) => {
    const mound = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10), moundMat);
    mound.scale.set(m.rx, m.h, m.rz);
    mound.position.set(m.x, 0.12, m.z);
    mound.receiveShadow = true;
    envGroup.add(mound);
  });

  // Shallow rectangular mirror reflection pool RIGHT INSIDE 北入口 (exact Photo 2 foreground!!)
  const npRimMat = new THREE.MeshStandardMaterial({ color: '#dfdbd2', roughness: 0.75 });
  const npWater = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 16), lakeMat);
  npWater.rotation.x = -Math.PI / 2;
  npWater.position.set(-138, 0.25, 4.5);
  envGroup.add(npWater);
  [[-6.1, 0, 0.7, 17.2], [6.1, 0, 0.7, 17.2], [0, -8.3, 12.8, 0.7], [0, 8.3, 12.8, 0.7]].forEach(([dx, dz, w, d]) => {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(w, 0.36, d), npRimMat);
    curb.position.set(-138 + dx, 0.22, 4.5 + dz);
    envGroup.add(curb);
  });

  // Narrow, ORGANIC S-curved ecological wetland stream meandering down the middle! (ONLY ~32% width!)
  const streamShape = new THREE.Shape();
  streamShape.moveTo(-130, 1.5);
  streamShape.bezierCurveTo(-116, -2.5, -104, 1.5, -90, 5.5);
  streamShape.bezierCurveTo(-76, 9.5, -62, 4.5, -48, 2.5);
  streamShape.lineTo(-48, 12.5);
  streamShape.bezierCurveTo(-60, 15.0, -76, 16.5, -92, 12.5);
  streamShape.bezierCurveTo(-108, 8.5, -118, 8.5, -130, 10.5);
  streamShape.closePath();
  addWaterShape(envGroup, streamShape, pondMat, 0.24, '#ada490');

  // Secondary tiny side pocket pond hugging the north bank near 行知楼
  const pocketShape = new THREE.Shape();
  pocketShape.moveTo(-108, -8);
  pocketShape.bezierCurveTo(-98, -11, -86, -10, -82, -5);
  pocketShape.bezierCurveTo(-86, -1, -98, -2, -108, -4);
  pocketShape.closePath();
  addWaterShape(envGroup, pocketShape, pondMat, 0.24, '#b5ac98');

  // Sweeping BRIGHT WHITE S-curved garden promenade ribbons weaving across lawns & banks! (Signature Photo 2 look!!)
  addCurvedWhitePath(envGroup, [
    [-132, -8], [-116, -1], [-101, 4], [-86, -5], [-70, 2], [-56, -8], [-44, -2],
  ], 1.9, 0.29, '#f1efe8');

  addCurvedWhitePath(envGroup, [
    [-132, 16], [-115, 11], [-98, 15], [-81, 10], [-65, 16], [-48, 11],
  ], 1.9, 0.29, '#f1efe8');

  // Central small arched white footbridge crossing the meandering stream (exact Photo 2 focal point!)
  buildWhiteBridge(envGroup, -102, 1, -102, 12, 3.0, 1.35);
  buildWhiteBridge(envGroup, -74, 3, -74, 15, 3.0, 1.2);

  // Cute wooden garden viewing pavilion tucked right near the library end of the garden! (exact Photo 2!)
  const gPav = new THREE.Group();
  gPav.position.set(-59, 0.25, 1.5);
  const gpBase = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 0.5, 6), new THREE.MeshStandardMaterial({ color: '#d8d2c6' }));
  gpBase.position.y = 0.25;
  const gpColMat = new THREE.MeshStandardMaterial({ color: '#7d4f33' });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 3.0, 6), gpColMat);
    c.position.set(Math.cos(a) * 2.4, 1.8, Math.sin(a) * 2.4);
    gPav.add(c);
  }
  const gpRoof = new THREE.Mesh(new THREE.ConeGeometry(4.2, 2.0, 6), new THREE.MeshStandardMaterial({ color: '#333f4f', roughness: 0.6 }));
  gpRoof.position.y = 4.2;
  gPav.add(gpBase, gpRoof);
  gPav.traverse((c) => { if (c.isMesh) c.castShadow = true; });
  envGroup.add(gPav);

  // =========================================================================
  // 4. West Entrance Plaza & Square Blue Reflection Pool
  // =========================================================================
  addFlatRect(-20, 66, 44, 52, 0.09, plazaMat);
  const rimMat = new THREE.MeshStandardMaterial({ color: '#dcd5c9', roughness: 0.72 });
  [[0, -5.2, 11.2, 0.8], [0, 5.2, 11.2, 0.8], [-5.2, 0, 0.8, 9.6], [5.2, 0, 0.8, 9.6]].forEach(([dx, dz, rw, rd]) => {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.62, rd), rimMat);
    curb.position.set(-20 + dx, 0.31, 62 + dz);
    curb.castShadow = true;
    curb.receiveShadow = true;
    envGroup.add(curb);
  });
  const poolWater = new THREE.Mesh(new THREE.PlaneGeometry(9.8, 9.8), lakeMat);
  poolWater.rotation.x = -Math.PI / 2;
  poolWater.position.set(-20, 0.48, 62);
  envGroup.add(poolWater);
  const fJet = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.9, 0.85, 12), new THREE.MeshStandardMaterial({ color: '#ebe6de' }));
  fJet.position.set(-20, 0.6, 62);
  envGroup.add(fJet);

  // =========================================================================
  // 5. Refined Library Moat (Narrow Landscaped Water Ribbon — NOT a bulky block!)
  // =========================================================================
  const moatShape = new THREE.Shape();
  moatShape.moveTo(-48, -32);
  moatShape.bezierCurveTo(-36, -38, -8, -40, 14, -42);
  moatShape.bezierCurveTo(18, -14, 16, 18, 12, 34);
  moatShape.lineTo(-48, 34);
  moatShape.bezierCurveTo(-51, 14, -50, -14, -48, -32);
  addWaterShape(envGroup, moatShape, lakeMat, 0.22);

  // Lush green garden bank flanking the north side of Library moat (softens transition!)
  const libBank = new THREE.Mesh(
    new THREE.BoxGeometry(58, 0.3, 14),
    new THREE.MeshStandardMaterial({ color: '#78b052', roughness: 0.92 })
  );
  libBank.position.set(-18, 0.14, -46);
  libBank.receiveShadow = true;
  envGroup.add(libBank);

  // Library island podium terrace (sits cleanly above moat!)
  const libIsland = new THREE.Mesh(new THREE.BoxGeometry(43, 0.56, 40), plazaMat);
  libIsland.position.set(-20, 0.28, 14);
  libIsland.receiveShadow = true;
  envGroup.add(libIsland);
  const causeway = new THREE.Mesh(new THREE.BoxGeometry(20, 0.42, 14), plazaMat);
  causeway.position.set(-20, 0.21, 38);
  causeway.receiveShadow = true;
  envGroup.add(causeway);

  // North-East Commercial Lake (above dorms, below 21/22 商业楼)
  const northLakeShape = new THREE.Shape();
  northLakeShape.moveTo(46, -54);
  northLakeShape.lineTo(140, -54);
  northLakeShape.bezierCurveTo(145, -70, 142, -84, 134, -86);
  northLakeShape.lineTo(48, -86);
  northLakeShape.bezierCurveTo(39, -84, 39, -62, 46, -54);
  addWaterShape(envGroup, northLakeShape, lakeMat, 0.22);

  const channelShape = new THREE.Shape();
  channelShape.moveTo(8, -42);
  channelShape.lineTo(50, -82);
  channelShape.lineTo(54, -68);
  channelShape.lineTo(14, -30);
  channelShape.closePath();
  addWaterShape(envGroup, channelShape, lakeMat, 0.22);

  // Circular terraced green lawn hugged by 韵升楼 (6 / 音乐学院!)
  const yunshengLawn = new THREE.Mesh(
    new THREE.CylinderGeometry(10.5, 10.5, 0.18, 32),
    new THREE.MeshStandardMaterial({ color: '#70aa4e', roughness: 0.9 })
  );
  yunshengLawn.position.set(-129, 0.13, -32);
  yunshengLawn.receiveShadow = true;
  envGroup.add(yunshengLawn);

  // White pedestrian bridges connecting Library, Canteen, North Lake Commercial buildings
  buildWhiteBridge(envGroup, 52, -88, 52, -48, 4.8, 1.45);
  buildWhiteBridge(envGroup, -8, -8, 18, -8, 4.4, 1.2);
  buildWhiteBridge(envGroup, -54, 12, -38, 12, 4.4, 1.0);

  // Canteen plaza & parking lot P
  addFlatRect(34, -22, 34, 42, 0.08, plazaMat);
  addFlatRect(50, -24, 9.5, 24, 0.09, new THREE.MeshStandardMaterial({ color: '#50565f', roughness: 0.9 }));
  for (let z = -33; z <= -15; z += 4.5) {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 0.18), whiteLineMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(50, 0.14, z);
    envGroup.add(line);
  }

  // Dorm inner landscaped garden plazas
  addFlatRect(79, -12, 22, 38, 0.06, new THREE.MeshStandardMaterial({ color: '#78b058', roughness: 0.92 }));
  addFlatRect(116, -6, 22, 34, 0.06, new THREE.MeshStandardMaterial({ color: '#78b058', roughness: 0.92 }));

  // Perimeter campus fence
  const fenceMat = new THREE.MeshStandardMaterial({ color: '#ddd8ce', roughness: 0.85 });
  const addFence = (x, z, w, d) => {
    const f = new THREE.Mesh(new THREE.BoxGeometry(w, 1.3, d), fenceMat);
    f.position.set(x, 0.65, z);
    f.castShadow = true;
    envGroup.add(f);
  };
  addFence(-102, 90, 118, 0.8);
  addFence(76, 90, 148, 0.8);
  addFence(-162, -24, 0.8, 72);
  addFence(-162, 60, 0.8, 60);
  addFence(150, -9, 0.8, 198);

  scene.add(envGroup);
  return { envGroup, waterMaterials };
}
