import * as THREE from 'three';
import {
  createCourtTexture,
  createDormGridFacadeSet,
  createFacadeSet,
  createLouverTexture,
  createRoofTileTexture,
  createSignTexture,
  createSkylightTexture,
  createStadiumTexture,
  createStoneTexture,
} from './textures.js';

function tagLandmark(obj, id) {
  obj.traverse((c) => {
    if (c.isMesh) c.userData.landmarkId = id;
  });
}

function addShadow(obj, cast = true, receive = true) {
  obj.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = cast;
      c.receiveShadow = receive;
    }
  });
}

function makeHippedRoof(w, d, h, mat) {
  const geo = new THREE.ConeGeometry(Math.SQRT1_2, h, 4);
  geo.rotateY(Math.PI / 4);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.scale.set(w, 1, d);
  mesh.position.y = h / 2;
  return mesh;
}

function makeGableRoof(w, d, h, mat, alongZ = false) {
  const shape = new THREE.Shape();
  const halfSpan = alongZ ? w / 2 : d / 2;
  const length = alongZ ? d : w;
  shape.moveTo(-halfSpan, 0);
  shape.lineTo(0, h);
  shape.lineTo(halfSpan, 0);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: length, bevelEnabled: false });
  geo.translate(0, 0, -length / 2);
  const mesh = new THREE.Mesh(geo, mat);
  if (!alongZ) mesh.rotation.y = Math.PI / 2;
  return mesh;
}

// Raised floating steel-frame rooftop canopy seen on 明理楼A-D & 行知楼 in real Photo 2!!
function addFloatingRoofCanopy(group, w, d, y, frameMat, slatMat) {
  const frame = new THREE.Mesh(new THREE.BoxGeometry(w, 0.55, d), frameMat);
  frame.position.y = y + 2.2;
  group.add(frame);
  // Subtle recessed ridge opening
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, 0.25, d * 0.72), slatMat);
  ridge.position.y = y + 2.55;
  group.add(ridge);
  // Corner & side vertical steel support columns
  const cols = 4;
  for (let i = 0; i < cols; i++) {
    const px = -w * 0.44 + (w * 0.88 * i) / (cols - 1);
    [-d * 0.42, d * 0.42].forEach((pz) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.2, 0.45), frameMat);
      col.position.set(px, y + 1.1, pz);
      group.add(col);
    });
  }
}

export function buildCampusBuildings(scene) {
  const group = new THREE.Group();
  const nightMaterials = [];

  const whiteWallMat = new THREE.MeshStandardMaterial({ map: createStoneTexture('#f3f1ec', 2, 2), roughness: 0.72 });
  const charcoalWallMat = new THREE.MeshStandardMaterial({ color: '#4c5767', roughness: 0.58, metalness: 0.16 });
  const slateRoofMat = new THREE.MeshStandardMaterial({ map: createRoofTileTexture('#313b4d'), roughness: 0.56, metalness: 0.18 });
  const darkTrimMat = new THREE.MeshStandardMaterial({ color: '#2b3443', roughness: 0.52, metalness: 0.24 });
  const terracottaTrimMat = new THREE.MeshStandardMaterial({ color: '#9c5646', roughness: 0.72 });
  const skylightMat = new THREE.MeshStandardMaterial({ map: createSkylightTexture(6, 4), roughness: 0.22, metalness: 0.35 });
  const glassNightMat = new THREE.MeshStandardMaterial({
    color: '#5f839c',
    emissive: new THREE.Color('#ffd388'),
    emissiveIntensity: 0.05,
    roughness: 0.16,
    metalness: 0.45,
  });
  nightMaterials.push(glassNightMat);

  const makeAcademicMat = (wallColor = '#e8eaee', bandColor = '#7e8999', cols = 8, rows = 4, seed = 100) => {
    const { map, emissiveMap } = createFacadeSet({
      wallColor,
      bandColor,
      glassColor: '#364d62',
      cols,
      rows,
      litRatio: 0.58,
      seed,
    });
    const m = new THREE.MeshStandardMaterial({
      map,
      emissiveMap,
      emissive: new THREE.Color('#ffe0a6'),
      emissiveIntensity: 0.05,
      roughness: 0.56,
      metalness: 0.12,
    });
    nightMaterials.push(m);
    return m;
  };

  // =========================================================================
  // NORTH ENTRANCE (EXACT Photo 2 foreground — wide symmetrical white gatehouse!)
  // =========================================================================
  const northGate = new THREE.Group();
  northGate.position.set(-162, 0, 4.5);
  // Wide twin white flanking guard/welcome pavilions
  [-22, 22].forEach((pz) => {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(6.2, 5.2, 12), whiteWallMat);
    wing.position.set(0, 2.6, pz);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.55, 13.0), darkTrimMat);
    roof.position.set(0, 5.4, pz);
    northGate.add(wing, roof);
  });
  // Central low bright white portal frame opening directly toward the mirror pool & garden axis!
  [-8.5, 8.5].forEach((pz) => {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(3.8, 4.8, 2.2), whiteWallMat);
    pier.position.set(0, 2.4, pz);
    northGate.add(pier);
  });
  const portalBar = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.35, 19.5), whiteWallMat);
  portalBar.position.set(0, 4.8, 0);
  const nSign = new THREE.Mesh(
    new THREE.PlaneGeometry(11.5, 1.5),
    new THREE.MeshStandardMaterial({
      map: createSignTexture('乐山师范学院 · 苏稽校区', { bg: '#2c3442', fg: '#f4d484', border: '#cfa452', width: 640, height: 96, fontSize: 44 }),
    })
  );
  nSign.rotation.y = -Math.PI / 2;
  nSign.position.set(-1.92, 4.8, 0);
  northGate.add(portalBar, nSign);
  addShadow(northGate);
  tagLandmark(northGate, 'north-entrance');
  group.add(northGate);

  // =========================================================================
  // WEST ENTRANCE (Main Ceremonial Gate facing 西入口广场!)
  // =========================================================================
  const westGate = new THREE.Group();
  westGate.position.set(-20, 0, 98);
  [-15, 15].forEach((tx) => {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(5.6, 8.8, 5.2), whiteWallMat);
    tower.position.set(tx, 4.4, 0);
    const band = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.2, 5.4), terracottaTrimMat);
    band.position.set(tx, 7.6, 0);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.85, 6.4), slateRoofMat);
    cap.position.set(tx, 9.2, 0);
    westGate.add(tower, band, cap);
  });
  const wLintel = new THREE.Mesh(new THREE.BoxGeometry(31, 2.0, 4.2), whiteWallMat);
  wLintel.position.y = 7.4;
  const wCanopy = new THREE.Mesh(new THREE.BoxGeometry(35, 0.7, 6.2), darkTrimMat);
  wCanopy.position.y = 8.7;
  const signTex = createSignTexture('乐 山 师 范 学 院', {
    bg: '#2c3442',
    fg: '#f5d484',
    border: '#cfa652',
    width: 768,
    height: 150,
    fontSize: 64,
    sub: 'SUJI CAMPUS · 苏稽校区西入口',
  });
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex, emissiveMap: signTex, emissive: new THREE.Color('#ffd991'), emissiveIntensity: 0.16,
  });
  nightMaterials.push(signMat);
  [-2.18, 2.18].forEach((sz) => {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(15, 2.1), signMat);
    s.position.set(0, 7.4, sz);
    s.rotation.y = sz > 0 ? 0 : Math.PI;
    westGate.add(s);
  });
  westGate.add(wLintel, wCanopy);
  addShadow(westGate);
  tagLandmark(westGate, 'west-entrance');
  group.add(westGate);

  // =========================================================================
  // 1-5. 明理楼 A/B/C/D/E (EXACT Photo 2 Right Side — Sleek Charcoal Ribbon-Glazed Slabs + Floating Steel Canopies!)
  // =========================================================================
  const mingliModernMat = makeAcademicMat('#626d7d', '#bcc4cf', 9, 4, 101);
  [
    { id: 'b4-mingli-d', x: -145, h: 15.6 },
    { id: 'b3-mingli-c', x: -125, h: 16.4 },
    { id: 'b2-mingli-b', x: -104, h: 16.4 },
    { id: 'b1-mingli-a', x: -84, h: 16.0 },
  ].forEach((wing) => {
    const g = new THREE.Group();
    g.position.set(wing.x, 0, 56);
    const body = new THREE.Mesh(new THREE.BoxGeometry(11.8, wing.h, 34), mingliModernMat);
    body.position.y = wing.h / 2;
    const roofDeck = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.7, 34.8), charcoalWallMat);
    roofDeck.position.y = wing.h + 0.35;
    g.add(body, roofDeck);
    // Signature raised floating steel pergola frame (EXACT Photo 2!)
    addFloatingRoofCanopy(g, 11.4, 30, wing.h + 0.6, darkTrimMat, slateRoofMat);
    addShadow(g);
    tagLandmark(g, wing.id);
    group.add(g);
  });

  // 5 明理楼E栋 — Sleek darker pitched-roof corridor hall hugging the garden corridor! (Photo 2!)
  const mingliE = new THREE.Group();
  mingliE.position.set(-115, 0, 34);
  const eBody = new THREE.Mesh(new THREE.BoxGeometry(73, 10.6, 10.8), mingliModernMat);
  eBody.position.y = 5.3;
  const eRoof = makeGableRoof(75, 12.6, 3.2, slateRoofMat, false);
  eRoof.position.y = 10.7;
  mingliE.add(eBody, eRoof);
  addShadow(mingliE);
  tagLandmark(mingliE, 'b5-mingli-e');
  group.add(mingliE);

  // =========================================================================
  // 6. 韵升楼 / 音乐学院 (STUNNING Exact Photo 2 Left Foreground — Sweeping Curved Shell + Brick Inner Wall + Circular Ringed Pergola Courtyard!)
  // =========================================================================
  const ysGroup = new THREE.Group();
  ysGroup.position.set(-134, 0, -34);

  // Outer sweeping charcoal C-shaped modern drum wrapping the circular amphitheater lawn!
  const outerShape = new THREE.Shape();
  outerShape.moveTo(-19, -18);
  outerShape.lineTo(14, -18);
  outerShape.lineTo(14, -8);
  outerShape.absarc(0, 0, 12.5, -Math.PI * 0.15, Math.PI * 1.15, true);
  outerShape.lineTo(-19, 14);
  outerShape.closePath();

  const outerGeo = new THREE.ExtrudeGeometry(outerShape, { depth: 11.5, bevelEnabled: false });
  outerGeo.rotateX(Math.PI / 2);
  const ysShell = new THREE.Mesh(outerGeo, makeAcademicMat('#586374', '#a7b0bd', 8, 3, 106));
  ysShell.position.y = 11.5;
  ysGroup.add(ysShell);

  // Warm brick-red curved inner amphitheater wall visible inside Photo 2!
  const innerArc = new THREE.Mesh(
    new THREE.CylinderGeometry(11.6, 11.6, 10.2, 28, 1, true, Math.PI * 0.25, Math.PI * 1.5),
    new THREE.MeshStandardMaterial({ color: '#b46252', side: THREE.DoubleSide, roughness: 0.72 })
  );
  innerArc.position.set(1, 5.1, 1);
  ysGroup.add(innerArc);

  // Iconic dark circular spiral/ringed steel courtyard pergola canopy floating overhead! (Photo 2 showstopper!)
  [8.2, 10.6, 12.8].forEach((r) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.28, 8, 36), darkTrimMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(1, 11.75, 1);
    ysGroup.add(ring);
  });
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 5.4), darkTrimMat);
    spoke.position.set(1 + Math.cos(ang) * 10.4, 11.78, 1 + Math.sin(ang) * 10.4);
    spoke.rotation.y = -ang;
    ysGroup.add(spoke);
  }

  addShadow(ysGroup);
  tagLandmark(ysGroup, 'b6-yunsheng');
  group.add(ysGroup);

  // =========================================================================
  // 7. 行知楼 (Sleek U-shaped Modern Courtyard with Recessed Skylight Frame!)
  // =========================================================================
  const xzGroup = new THREE.Group();
  xzGroup.position.set(-91, 0, -34);
  const xzMat = makeAcademicMat('#646f7e', '#c0c7d0', 7, 4, 107);
  const xzBack = new THREE.Mesh(new THREE.BoxGeometry(38, 13.8, 10.5), xzMat);
  xzBack.position.set(0, 6.9, -8.5);
  const xzLeft = new THREE.Mesh(new THREE.BoxGeometry(10.5, 13.8, 22), xzMat);
  xzLeft.position.set(-13.75, 6.9, 2.5);
  const xzRight = xzLeft.clone();
  xzRight.position.set(13.75, 6.9, 2.5);
  const xzRoofB = new THREE.Mesh(new THREE.BoxGeometry(39.2, 0.85, 11.8), darkTrimMat);
  xzRoofB.position.set(0, 14.2, -8.5);
  const xzRoofL = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.85, 23.2), darkTrimMat);
  xzRoofL.position.set(-13.75, 14.2, 2.5);
  const xzRoofR = xzRoofL.clone();
  xzRoofR.position.set(13.75, 14.2, 2.5);
  const xzSky = new THREE.Mesh(new THREE.BoxGeometry(20, 0.45, 5.2), skylightMat);
  xzSky.position.set(0, 14.7, -8.5);
  xzGroup.add(xzBack, xzLeft, xzRight, xzRoofB, xzRoofL, xzRoofR, xzSky);
  addShadow(xzGroup);
  tagLandmark(xzGroup, 'b7-xingzhi');
  group.add(xzGroup);

  // =========================================================================
  // 8. 立德楼 (Square Courtyard with Central Atrium & Dark Hipped Roof)
  // =========================================================================
  const lide = new THREE.Group();
  lide.position.set(-54, 0, 56);
  const lideMat = makeAcademicMat('#e6e8ec', '#9ba3b0', 6, 3, 108);
  const lBody = new THREE.Mesh(new THREE.BoxGeometry(24, 12.5, 28), lideMat);
  lBody.position.y = 6.25;
  const lEave = new THREE.Mesh(new THREE.BoxGeometry(26.5, 0.85, 30.5), darkTrimMat);
  lEave.position.y = 12.8;
  const lRoof = makeHippedRoof(26.8, 30.8, 4.4, slateRoofMat);
  lRoof.position.y = 13.1;
  const lAtrium = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.65, 11.2), skylightMat);
  lAtrium.position.y = 16.2;
  lide.add(lBody, lEave, lRoof, lAtrium);
  addShadow(lide);
  tagLandmark(lide, 'b8-lide');
  group.add(lide);

  // =========================================================================
  // 9. 体育馆 (MASSIVE Exact Photo 4 Match — Dual Skylight Wells + Louver Facade!)
  // =========================================================================
  const gym = new THREE.Group();
  gym.position.set(34, 0, 58);
  const louverMat = new THREE.MeshStandardMaterial({ map: createLouverTexture(), roughness: 0.65 });
  const gymCore = new THREE.Mesh(new THREE.BoxGeometry(60, 14.5, 36), louverMat);
  gymCore.position.y = 7.25;
  const gymWestGlass = new THREE.Mesh(new THREE.BoxGeometry(1.4, 9.5, 28), glassNightMat);
  gymWestGlass.position.set(-30.1, 6.2, 0);
  const gymRoofSlab = new THREE.Mesh(new THREE.BoxGeometry(64, 1.4, 40), slateRoofMat);
  gymRoofSlab.position.y = 15.1;
  gym.add(gymCore, gymWestGlass, gymRoofSlab);

  const skyTex = createSkylightTexture(9, 5);
  [-15, 15].forEach((sx) => {
    const wellFrame = new THREE.Mesh(new THREE.BoxGeometry(23, 0.6, 26), new THREE.MeshStandardMaterial({ color: '#cfd5dc' }));
    wellFrame.position.set(sx, 15.85, 0);
    const skyPanel = new THREE.Mesh(new THREE.PlaneGeometry(19.5, 22), new THREE.MeshStandardMaterial({ map: skyTex, roughness: 0.22, metalness: 0.35 }));
    skyPanel.rotation.x = -Math.PI / 2;
    skyPanel.position.set(sx, 16.18, 0);
    gym.add(wellFrame, skyPanel);
  });
  for (let z = -16; z <= 16; z += 8) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.9, 14.6, 0.8), whiteWallMat);
    fin.position.set(30.4, 7.3, z);
    gym.add(fin);
  }
  addShadow(gym);
  tagLandmark(gym, 'b9-gym');
  group.add(gym);

  // =========================================================================
  // 10. 鼎堂-图书馆 (Grand Blue-Slate Hipped Roof + Skylight Crown!)
  // =========================================================================
  const lib = new THREE.Group();
  lib.position.set(-20, 0, 14);
  const libMat = makeAcademicMat('#ece9e2', '#b9b5ad', 9, 4, 110);
  const libPodium = new THREE.Mesh(new THREE.BoxGeometry(39, 1.5, 37), darkTrimMat);
  libPodium.position.y = 0.75;
  const libBody = new THREE.Mesh(new THREE.BoxGeometry(34, 14.8, 32), libMat);
  libBody.position.y = 8.9;
  const atriumFront = new THREE.Mesh(new THREE.BoxGeometry(16, 13.2, 33.0), glassNightMat);
  atriumFront.position.y = 8.6;
  lib.add(libPodium, libBody, atriumFront);

  for (let cx = -14; cx <= 14; cx += 3.5) {
    if (Math.abs(cx) < 2) continue;
    const colF = new THREE.Mesh(new THREE.BoxGeometry(0.85, 14.6, 1.1), whiteWallMat);
    colF.position.set(cx, 8.8, 16.5);
    const colB = colF.clone();
    colB.position.z = -16.5;
    lib.add(colF, colB);
  }
  const libEave = new THREE.Mesh(new THREE.BoxGeometry(40, 1.1, 38), darkTrimMat);
  libEave.position.y = 16.7;
  const libRoof = makeHippedRoof(40.6, 38.6, 6.2, slateRoofMat);
  libRoof.position.y = 17.1;
  const libSkylight = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.8, 11.5), skylightMat);
  libSkylight.position.y = 21.8;
  const libSign = new THREE.Mesh(
    new THREE.PlaneGeometry(11, 1.8),
    new THREE.MeshStandardMaterial({
      map: createSignTexture('鼎 堂 图 书 馆', { bg: '#2b3443', fg: '#f6d482', border: '#d4ab54', width: 600, height: 112, fontSize: 54 }),
    })
  );
  libSign.position.set(0, 16.75, 19.12);
  lib.add(libEave, libRoof, libSkylight, libSign);
  addShadow(lib);
  tagLandmark(lib, 'b10-library');
  group.add(lib);

  // =========================================================================
  // 11. 梅庄 (Heritage Courtyard House)
  // =========================================================================
  const mz = new THREE.Group();
  mz.position.set(-60, 0, -38);
  const mzBody = new THREE.Mesh(new THREE.BoxGeometry(13, 6.2, 11), whiteWallMat);
  mzBody.position.y = 3.1;
  const mzRoof = makeHippedRoof(15.2, 13.2, 2.8, slateRoofMat);
  mzRoof.position.y = 6.2;
  const mzTrim = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.5, 11.8), terracottaTrimMat);
  mzTrim.position.y = 5.9;
  mz.add(mzBody, mzTrim, mzRoof);
  addShadow(mz);
  tagLandmark(mz, 'b11-meizhuang');
  group.add(mz);

  // =========================================================================
  // 12. 禾丰园 (Exact Photo 3/4 Stepped White Glass Canteen + Grand Exterior Staircase)
  // =========================================================================
  const hf = new THREE.Group();
  hf.position.set(34, 0, -22);
  [0, 1, 2].forEach((lvl) => {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(22.4 + lvl * 0.4, 0.55, 30.2), whiteWallMat);
    slab.position.y = 0.3 + lvl * 4.1;
    const core = new THREE.Mesh(new THREE.BoxGeometry(20.6, 3.6, 27.6), glassNightMat);
    core.position.y = 2.25 + lvl * 4.1;
    hf.add(slab, core);
  });
  const hfRoof = new THREE.Mesh(new THREE.BoxGeometry(25.2, 0.95, 33), darkTrimMat);
  hfRoof.position.y = 13.0;
  const stair = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.55, 13.5), whiteWallMat);
  stair.position.set(-12.2, 3.2, 3.5);
  stair.rotation.x = 0.45;
  const stairRail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.0, 13.5), darkTrimMat);
  stairRail.position.set(-13.4, 3.8, 3.5);
  stairRail.rotation.x = 0.45;
  const hfSign = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 1.4),
    new THREE.MeshStandardMaterial({
      map: createSignTexture('禾 丰 园', { bg: '#303947', fg: '#ffe09b', border: '#cfa452', width: 384, height: 90, fontSize: 52 }),
    })
  );
  hfSign.rotation.y = -Math.PI / 2;
  hfSign.position.set(-12.7, 13.0, 0);
  hf.add(hfRoof, stair, stairRail, hfSign);
  addShadow(hf);
  tagLandmark(hf, 'b12-hefeng');
  group.add(hf);

  // Outdoor courts flanking 禾丰园 (Photo 3 red/navy + cyan/red + green!)
  const bballRedNavy = new THREE.MeshStandardMaterial({ map: createCourtTexture('#202b3d', '#b83c48'), roughness: 0.8 });
  const bballCyanRed = new THREE.MeshStandardMaterial({ map: createCourtTexture('#3496a8', '#c44a42'), roughness: 0.8 });
  const tennisGreen = new THREE.MeshStandardMaterial({ map: createCourtTexture('#3b835b', '#2f6548'), roughness: 0.82 });
  const addCourt = (x, z, w, d, mat, rotY = 0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = rotY;
    m.position.set(x, 0.11, z);
    m.receiveShadow = true;
    group.add(m);
  };
  addCourt(34, 14, 24, 15, bballRedNavy);
  addCourt(34, -50, 22, 13, tennisGreen);
  addCourt(78, -35, 18, 11, bballCyanRed, Math.PI / 2);
  addCourt(116, -34, 18, 11, bballRedNavy, Math.PI / 2);

  // =========================================================================
  // 13-20. 风华苑 1—8 幢 (Real 10-11 Story White Grid Towers!)
  // =========================================================================
  const dormGrid = createDormGridFacadeSet({ cols: 10, rows: 10, seed: 222 });
  const dormMat = new THREE.MeshStandardMaterial({
    map: dormGrid.map,
    emissiveMap: dormGrid.emissiveMap,
    emissive: new THREE.Color('#ffd891'),
    emissiveIntensity: 0.05,
    roughness: 0.65,
  });
  nightMaterials.push(dormMat);
  [
    { id: 'b13-fh1', x: 62, z: -24, w: 12, d: 30, h: 31 },
    { id: 'b14-fh2', x: 62, z: 7, w: 12, d: 22, h: 28 },
    { id: 'b15-fh3', x: 78, z: 22, w: 22, d: 11.5, h: 28 },
    { id: 'b16-fh4', x: 96, z: 7, w: 12, d: 22, h: 28 },
    { id: 'b17-fh5', x: 96, z: -24, w: 12, d: 24, h: 31 },
    { id: 'b18-fh6', x: 116, z: 22, w: 22, d: 11.5, h: 28 },
    { id: 'b19-fh7', x: 136, z: 7, w: 12, d: 22, h: 28 },
    { id: 'b20-fh8', x: 136, z: -22, w: 12, d: 26, h: 31 },
  ].forEach((ds) => {
    const dg = new THREE.Group();
    dg.position.set(ds.x, 0, ds.z);
    const body = new THREE.Mesh(new THREE.BoxGeometry(ds.w, ds.h, ds.d), dormMat);
    body.position.y = ds.h / 2;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(ds.w + 0.35, 1.0, ds.d + 0.35), terracottaTrimMat);
    stripe.position.y = ds.h - 0.5;
    const eave = new THREE.Mesh(new THREE.BoxGeometry(ds.w + 1.8, 0.75, ds.d + 1.8), darkTrimMat);
    eave.position.y = ds.h + 0.4;
    const roof = makeHippedRoof(ds.w + 2.0, ds.d + 2.0, 2.8, slateRoofMat);
    roof.position.y = ds.h + 0.7;
    const pent = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.2, 3.4), whiteWallMat);
    pent.position.y = ds.h + 2.2;
    dg.add(body, stripe, eave, roof, pent);
    addShadow(dg);
    tagLandmark(dg, ds.id);
    group.add(dg);
  });

  // =========================================================================
  // 21-22. 商业楼 A / B
  // =========================================================================
  const commMat = makeAcademicMat('#e6e8ec', '#9ba3b0', 7, 2, 303);
  [
    { id: 'b21-comm-a', x: 74, z: -94 },
    { id: 'b22-comm-b', x: 112, z: -94 },
  ].forEach((cm) => {
    const g = new THREE.Group();
    g.position.set(cm.x, 0, cm.z);
    const body = new THREE.Mesh(new THREE.BoxGeometry(28, 9.2, 12), commMat);
    body.position.y = 4.6;
    const roof = makeGableRoof(30, 14, 2.6, slateRoofMat, false);
    roof.position.y = 9.3;
    const terrace = new THREE.Mesh(new THREE.BoxGeometry(28, 0.35, 4), whiteWallMat);
    terrace.position.set(0, 0.25, 7.6);
    g.add(body, roof, terrace);
    addShadow(g);
    tagLandmark(g, cm.id);
    group.add(g);
  });

  // =========================================================================
  // 23. 足球场
  // =========================================================================
  const stadium = new THREE.Group();
  stadium.position.set(112, 0, 56);
  const track = new THREE.Mesh(
    new THREE.PlaneGeometry(66, 42),
    new THREE.MeshStandardMaterial({ map: createStadiumTexture(), roughness: 0.85 })
  );
  track.rotation.x = -Math.PI / 2;
  track.position.y = 0.12;
  track.receiveShadow = true;
  stadium.add(track);
  const goalMat = new THREE.MeshStandardMaterial({ color: '#f8f8f8', roughness: 0.4 });
  [-15, 15].forEach((gx) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 4.8), goalMat);
    bar.position.set(gx, 1.8, 0);
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.8, 0.2), goalMat);
    p1.position.set(gx, 0.9, -2.4);
    const p2 = p1.clone();
    p2.position.z = 2.4;
    stadium.add(bar, p1, p2);
  });
  const floodMat = new THREE.MeshStandardMaterial({
    color: '#fff6e0', emissive: new THREE.Color('#ffe8b5'), emissiveIntensity: 0.2,
  });
  nightMaterials.push(floodMat);
  [[-31, -19], [31, -19], [-31, 19], [31, 19]].forEach(([fx, fz]) => {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.36, 18, 6), darkTrimMat);
    mast.position.set(fx, 9, fz);
    const head = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.1, 0.5), floodMat);
    head.position.set(fx, 18.2, fz);
    head.lookAt(112, 0, 56);
    stadium.add(mast, head);
  });
  addShadow(stadium);
  tagLandmark(stadium, 'b23-football');
  group.add(stadium);

  scene.add(group);
  // Map top-level procedural groups by landmarkId so the v4 GLB can replace
  // individual buildings without touching the rest of the campus.
  const proceduralByLandmark = new Map();
  group.children.forEach((child) => {
    let id = child.userData.landmarkId;
    if (!id) child.traverse((c) => { if (!id && c.userData && c.userData.landmarkId) id = c.userData.landmarkId; });
    if (id) proceduralByLandmark.set(id, child);
  });
  return { buildingsGroup: group, nightMaterials, proceduralLibrary: lib, proceduralByLandmark };
}
