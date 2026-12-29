import './styles.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { createIcons, User, Compass, Eye, Route, Clapperboard, Leaf, Tag, Map as MapIcon, X, Focus, ChevronLeft, ChevronRight, Pause, Play } from 'lucide';
import {
  CATEGORY_META,
  COLLIDERS,
  LANDMARKS,
  TOUR_STOPS,
  getGroundHeight,
} from './data/campusData.js';
import { buildCampusEnvironment, createSkyDome } from './scene/environment.js';
import { buildCampusBuildings } from './scene/buildings.js';
import { buildCampusDetails } from './scene/details.js';
import { createCampusAvatar } from './scene/avatar.js';
import { buildCampusContext } from './scene/contextBuildings.js';
import { createScannedTrees } from './scene/trees.js';
import { createPedestrians } from './scene/pedestrians.js';
import { createCinematicCamera } from './scene/cinematic.js';
import { setupMinimap } from './ui/minimap.js';
import libraryModelUrl from './assets/library.glb?url';
import campusV4ModelUrl from './assets/campus_v4.glb?url';

const ICON_SET = { User, Compass, Eye, Route, Clapperboard, Leaf, Tag, Map: MapIcon, X, Focus, ChevronLeft, ChevronRight, Pause, Play };
const refreshIcons = () => createIcons({ icons: ICON_SET, nameAttr: 'data-icon' });
refreshIcons();

// =========================================================================
// Core Renderer & Scene
// =========================================================================
const canvas = document.getElementById('scene');
const loadingOverlay = document.getElementById('loading');
const loadingFill = document.getElementById('loading-fill');
// The three hero 3D assets (library + scanned trees + v4 campus buildings)
// stream in parallel after the procedural scene is ready. Keep the splash until
// all settle so a slow connection never flashes the old procedural buildings
// first; a safety timeout still lets the interactive scene through if a request
// stalls.
let pendingAssets = 3;
let loadingSealed = false;
const sealLoading = () => {
  if (loadingSealed) return;
  loadingSealed = true;
  loadingFill.style.width = '100%';
  setTimeout(() => loadingOverlay.classList.add('done'), 260);
};
const assetSettled = () => {
  pendingAssets = Math.max(0, pendingAssets - 1);
  loadingFill.style.width = `${78 + (3 - pendingAssets) * 7}%`;
  if (pendingAssets === 0) sealLoading();
};
window.setTimeout(() => {
  if (!loadingSealed) {
    console.warn('写实资源下载较慢，先进入可交互校园；扫描树木、图书馆与 v4 校园建筑会在后台继续加载。');
    sealLoading();
  }
}, 180000);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2('#dde6ea', 0.00145);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.35, 1450);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.maxPolarAngle = Math.PI / 2 - 0.04;
controls.minDistance = 12;
controls.maxDistance = 420;
controls.target.set(-10, 6, 4);
controls.enabled = false;

// =========================================================================
// Sky Dome & Lighting Presets
// =========================================================================
const sky = createSkyDome();
scene.add(sky.mesh);

const hemiLight = new THREE.HemisphereLight('#dceefb', '#6f8558', 0.9);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight('#fff5e0', 2.2);
sunLight.position.set(-120, 175, 130);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 20;
sunLight.shadow.camera.far = 620;
sunLight.shadow.camera.left = -210;
sunLight.shadow.camera.right = 210;
sunLight.shadow.camera.top = 180;
sunLight.shadow.camera.bottom = -180;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

const fillLight = new THREE.DirectionalLight('#a4c8e2', 0.48);
fillLight.position.set(140, 90, -140);
scene.add(fillLight);

const TIME_PRESETS = {
  morning: {
    top: '#74a6cc', mid: '#c9dfeb', horizon: '#f5e7d2', fog: '#e3e5df', fogDensity: 0.002,
    sunColor: '#ffe9c6', sunIntensity: 1.75, sunPos: [160, 96, 80],
    hemiSky: '#d4e8f5', hemiGround: '#7f8c74', hemiInt: 0.92, exposure: 1.04,
    waterDeep: '#1d6e99', waterShallow: '#48b1d6', emissive: 0.06, isNight: false,
  },
  afternoon: {
    top: '#4282b8', mid: '#9ec6e2', horizon: '#ebe4d6', fog: '#dce6ec', fogDensity: 0.00142,
    sunColor: '#fff5df', sunIntensity: 2.25, sunPos: [-120, 172, 130],
    hemiSky: '#dceefb', hemiGround: '#6f8558', hemiInt: 0.9, exposure: 1.06,
    waterDeep: '#0e79b2', waterShallow: '#35b4e2', emissive: 0.05, isNight: false,
  },
  sunset: {
    top: '#3e5380', mid: '#c27b69', horizon: '#f6b97d', fog: '#dfaf90', fogDensity: 0.0018,
    sunColor: '#ffaf6b', sunIntensity: 2.35, sunPos: [-220, 62, 120],
    hemiSky: '#f4bfa0', hemiGround: '#544a4c', hemiInt: 0.72, exposure: 1.02,
    waterDeep: '#1d4666', waterShallow: '#d98f6d', emissive: 0.58, isNight: false,
  },
  night: {
    top: '#0c1424', mid: '#192942', horizon: '#283d57', fog: '#142030', fogDensity: 0.0019,
    sunColor: '#90b4e0', sunIntensity: 0.65, sunPos: [120, 140, 110],
    hemiSky: '#3b5880', hemiGround: '#1a242c', hemiInt: 0.48, exposure: 1.08,
    waterDeep: '#0a3352', waterShallow: '#1b648f', emissive: 1.15, isNight: true,
  },
};

loadingFill.style.width = '44%';
const env = buildCampusEnvironment(scene);
loadingFill.style.width = '58%';
const context = buildCampusContext(scene);
const buildings = buildCampusBuildings(scene);
loadingFill.style.width = '68%';
const details = buildCampusDetails(scene);
const scannedTrees = createScannedTrees(scene, { onReady: assetSettled });
const pedestrians = createPedestrians(scene);
const avatar = createCampusAvatar(scene);
loadingFill.style.width = '78%';

// =========================================================================
// App State
// =========================================================================
let mode = 'avatar'; // 'avatar' | 'orbit' | 'fpv' | 'tour'
let currentTime = 'afternoon';
let isAutumn = true;
let showLabels = true;
let selectedId = null;

// Controllable student character state (starts on West Entrance Plaza facing 鼎堂-图书馆!)
const player = {
  pos: new THREE.Vector3(-20, 0.08, 79),
  velY: 0,
  isGrounded: true,
  yaw: Math.PI, // avatar model faces local +Z; Math.PI faces -Z (toward 鼎堂图书馆!)
  camYaw: 0, // camera behind avatar looking toward -Z
  camPitch: 0.12,
  camDist: 14.5,
  fpvPitch: -0.02,
  keys: new Set(),
  touchDirs: new Set(),
  dragging: false,
  lastX: 0,
  lastY: 0,
};
avatar.root.position.copy(player.pos);
avatar.root.rotation.y = player.yaw;

// Smooth camera fly tween (orbit/tour modes)
let tween = null;
const flyTo = (pos, target, duration = 1.2) => {
  tween = {
    startPos: camera.position.clone(),
    endPos: new THREE.Vector3(pos.x, pos.y, pos.z),
    startTarget: controls.target.clone(),
    endTarget: new THREE.Vector3(target.x, target.y, target.z),
    elapsed: 0,
    duration,
  };
};

// Apply atmosphere preset
const applyTimePreset = (key) => {
  const p = TIME_PRESETS[key];
  if (!p) return;
  currentTime = key;
  document.body.classList.toggle('theme-night', p.isNight);

  sky.material.uniforms.topColor.value.set(p.top);
  sky.material.uniforms.midColor.value.set(p.mid);
  sky.material.uniforms.horizonColor.value.set(p.horizon);
  sky.material.uniforms.sunColor.value.set(p.sunColor);
  sky.material.uniforms.sunDir.value.set(...p.sunPos).normalize();
  scene.fog.color.set(p.fog);
  scene.fog.density = p.fogDensity;

  sunLight.color.set(p.sunColor);
  sunLight.intensity = p.sunIntensity;
  sunLight.position.set(...p.sunPos);
  hemiLight.color.set(p.hemiSky);
  hemiLight.groundColor.set(p.hemiGround);
  hemiLight.intensity = p.hemiInt;
  renderer.toneMappingExposure = p.exposure;

  env.waterMaterials.forEach((wm, idx) => {
    // idx 0 = ecological olive-jade wetland pond, idx 1 = open sky-blue lake
    if (idx === 0 && !p.isNight && key === 'afternoon') {
      wm.uniforms.uDeep.value.set('#4c6f60');
      wm.uniforms.uShallow.value.set('#7ca18e');
    } else {
      wm.uniforms.uDeep.value.set(p.waterDeep);
      wm.uniforms.uShallow.value.set(p.waterShallow);
    }
    wm.uniforms.uSunColor.value.set(p.sunColor);
    wm.uniforms.uSunDir.value.set(...p.sunPos).normalize();
  });
  buildings.nightMaterials.forEach((m) => {
    const scale = (m.userData && m.userData.emissiveScale) || 1;
    m.emissiveIntensity = p.emissive * scale;
  });
  // Context skyline glows more softly than the on-campus hero buildings.
  context.nightMaterials.forEach((m) => {
    m.emissiveIntensity = p.emissive * 0.45;
  });
  document.querySelectorAll('.chip-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.time === key);
  });
};
applyTimePreset('afternoon');

// =========================================================================
// Blender 精模 v2：鼎堂-图书馆（退台叠板 / 通高玻璃中庭 / 悬浮挑檐；加载完成后替换旧程序化体块）
// =========================================================================
const loadLibraryModel = () => {
  const loader = new GLTFLoader();
  loader.load(
    libraryModelUrl,
    (gltf) => {
      const model = gltf.scene;
      model.name = 'BlenderLibrary';
      model.position.set(-20, 0.08, 14);

      model.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = true;
        o.receiveShadow = true;
        o.userData.landmarkId = 'b10-library';
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach((m) => {
          if (!m || !m.name) return;
          // 网页场景没有 HDRI 环境贴图，降一点金属度避免金属材质发黑
          if (m.metalness > 0.12) m.metalness = 0.12;
          if (m.name === 'LIB_GlassBlue') {
            m.color.set('#5d87a6');
            m.roughness = 0.22;
            m.metalness = 0.12;
            m.emissive = new THREE.Color('#ffd28a');
            m.emissiveIntensity = TIME_PRESETS[currentTime].emissive * 0.35;
            if (!buildings.nightMaterials.includes(m)) buildings.nightMaterials.push(m);
          } else if (m.name === 'LIB_GlassDeep') {
            m.color.set('#2b4352');
            m.roughness = 0.25;
            m.metalness = 0.10;
            m.emissive = new THREE.Color('#ffd28a');
            m.emissiveIntensity = TIME_PRESETS[currentTime].emissive * 0.5;
            if (!buildings.nightMaterials.includes(m)) buildings.nightMaterials.push(m);
          } else if (m.name === 'LIB_GlassDoor') {
            m.color.set('#3c3022');
            m.roughness = 0.28;
            m.metalness = 0.08;
            m.emissive = new THREE.Color('#ffd28a');
            m.emissiveIntensity = TIME_PRESETS[currentTime].emissive * 0.45;
            if (!buildings.nightMaterials.includes(m)) buildings.nightMaterials.push(m);
          } else if (m.name === 'LIB_Sign') {
            m.emissive = new THREE.Color('#fff4e2');
            m.emissiveIntensity = 0.12 + TIME_PRESETS[currentTime].emissive * 0.35;
            if (!buildings.nightMaterials.includes(m)) buildings.nightMaterials.push(m);
          }
          m.needsUpdate = true;
        });
      });

      if (buildings.proceduralLibrary) buildings.buildingsGroup.remove(buildings.proceduralLibrary);
      buildings.buildingsGroup.add(model);
      buildings.libraryModel = model;
      assetSettled();
    },
    undefined,
    (err) => {
      console.warn('图书馆 Blender 模型加载失败，继续使用程序化版本：', err);
      assetSettled();
    }
  );
};
loadLibraryModel();

// =========================================================================
// Blender v4：按 2026 实拍 + 公开设计资料重建的其余校园建筑
// （明理楼 A-E 飞檐塔楼群 / 立德楼 / 逸夫馆 / 韵升楼 / 行知楼 / 梅庄 /
//   禾丰园 / 风华苑 1-8 幢 / 西大门 & 校名石）
// =========================================================================
const V4_LANDMARKS = [
  'b1-mingli-a', 'b2-mingli-b', 'b3-mingli-c', 'b4-mingli-d', 'b5-mingli-e',
  'b6-yunsheng', 'b7-xingzhi', 'b8-lide', 'b9-gym', 'b11-meizhuang', 'b12-hefeng',
  'b13-fh1', 'b14-fh2', 'b15-fh3', 'b16-fh4', 'b17-fh5', 'b18-fh6', 'b19-fh7', 'b20-fh8',
  'west-entrance',
];
const loadCampusV4 = () => {
  const loader = new GLTFLoader();
  const draco = new DRACOLoader();
  draco.setDecoderPath(new URL('draco/', document.baseURI).href);
  loader.setDRACOLoader(draco);
  loader.load(
    campusV4ModelUrl,
    (gltf) => {
      draco.dispose();
      const model = gltf.scene;
      model.name = 'CampusV4';
      model.position.y = 0.08;
      const seenMats = new Set();
      model.traverse((o) => {
        if (!o.isMesh) return;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        const glassy = mats.some((m) => m && /Glass/i.test(m.name || ''));
        o.castShadow = !glassy;
        o.receiveShadow = true;
        mats.forEach((m) => {
          if (!m || seenMats.has(m)) return;
          seenMats.add(m);
          if (!m.name) return;
          // no HDRI environment in the web scene: keep metals from going black
          if (m.metalness > 0.18) m.metalness = 0.18;
          if (/Glass/i.test(m.name)) {
            // v4 glass covers much larger areas than the old window strips, so
            // scale its night glow back to keep the towers reading as facades.
            const glassScale = /GlassPale/.test(m.name) ? 0.40 : 0.18;
            m.userData.emissiveScale = glassScale;
            m.emissive = new THREE.Color('#ffd18a');
            m.emissiveIntensity = TIME_PRESETS[currentTime].emissive * glassScale;
            if (!buildings.nightMaterials.includes(m)) buildings.nightMaterials.push(m);
          } else if (m.name === 'C4_SignLight') {
            m.emissive = new THREE.Color('#fff4e2');
            m.emissiveIntensity = 0.08 + TIME_PRESETS[currentTime].emissive * 0.2;
            if (!buildings.nightMaterials.includes(m)) buildings.nightMaterials.push(m);
          }
          m.needsUpdate = true;
        });
      });
      buildings.buildingsGroup.add(model);
      for (const id of V4_LANDMARKS) {
        const legacy = buildings.proceduralByLandmark.get(id);
        if (legacy) buildings.buildingsGroup.remove(legacy);
      }
      buildings.v4Model = model;
      assetSettled();
    },
    undefined,
    (err) => {
      console.warn('v4 校园建筑模型加载失败，继续使用程序化旧楼：', err);
      draco.dispose();
      assetSettled();
    }
  );
};
loadCampusV4();

// =========================================================================
// Official 1-23 Building Drawer & Info Card
// =========================================================================
const drawer = document.getElementById('landmark-drawer');
const drawerList = document.getElementById('drawer-list');
const infoCard = document.getElementById('info-card');
const infoTag = document.getElementById('info-tag');
const infoTitle = document.getElementById('info-title');
const infoDesc = document.getElementById('info-desc');
const proxToast = document.getElementById('proximity-toast');
const proxBadge = document.getElementById('prox-badge');
const proxName = document.getElementById('prox-name');
let nearLandmarkId = null;

const buildDrawer = () => {
  const groups = {};
  LANDMARKS.forEach((lm) => {
    if (!groups[lm.category]) groups[lm.category] = [];
    groups[lm.category].push(lm);
  });
  drawerList.innerHTML = '';
  Object.entries(CATEGORY_META).forEach(([catKey, meta]) => {
    const items = groups[catKey] || [];
    if (!items.length) return;
    const h = document.createElement('div');
    h.className = 'drawer-group-title';
    h.textContent = meta.label;
    drawerList.appendChild(h);

    items.forEach((lm) => {
      const btn = document.createElement('button');
      btn.className = 'landmark-item';
      btn.innerHTML = `
        <span class="landmark-num" style="background:${meta.color}">${lm.num}</span>
        <span class="landmark-item-text">
          <span class="landmark-item-name">${lm.name}</span>
          <span class="landmark-item-sub">${lm.short}</span>
        </span>
      `;
      btn.addEventListener('click', () => {
        selectLandmark(lm.id, true);
        if (window.innerWidth <= 960) drawer.classList.remove('open');
      });
      drawerList.appendChild(btn);
    });
  });
};
buildDrawer();

function teleportPlayer(x, z, yaw = Math.PI) {
  player.pos.set(x, getGroundHeight(x, z), z);
  player.velY = 0;
  player.isGrounded = true;
  player.yaw = yaw;
  player.camYaw = yaw - Math.PI;
  avatar.root.position.copy(player.pos);
  avatar.root.rotation.y = player.yaw;
}

function selectLandmark(id, moveView = true) {
  const lm = LANDMARKS.find((l) => l.id === id);
  if (!lm) return;
  selectedId = id;
  infoTag.textContent = `${lm.num} · ${CATEGORY_META[lm.category].label}`;
  infoTitle.textContent = lm.name;
  infoDesc.textContent = lm.desc;
  infoCard.classList.remove('hidden');

  if (moveView) {
    if (mode === 'avatar' || mode === 'fpv') {
      teleportPlayer(lm.spawn.x, lm.spawn.z, lm.spawn.yaw + Math.PI);
    } else {
      if (mode === 'tour') setMode('orbit');
      flyTo(
        { x: lm.x + lm.camOffset.x, y: lm.camOffset.y, z: lm.z + lm.camOffset.z },
        { x: lm.x, y: 6, z: lm.z },
        1.15
      );
    }
  }
}

document.getElementById('btn-close-info').addEventListener('click', () => {
  infoCard.classList.add('hidden');
  selectedId = null;
});
document.getElementById('btn-info-walk').addEventListener('click', () => {
  const lm = LANDMARKS.find((l) => l.id === selectedId);
  if (!lm) return;
  teleportPlayer(lm.spawn.x, lm.spawn.z, lm.spawn.yaw + Math.PI);
  setMode('avatar');
});
document.getElementById('btn-info-focus').addEventListener('click', () => {
  const lm = LANDMARKS.find((l) => l.id === selectedId);
  if (!lm) return;
  setMode('orbit');
  flyTo(
    { x: lm.x + lm.camOffset.x, y: lm.camOffset.y, z: lm.z + lm.camOffset.z },
    { x: lm.x, y: 6, z: lm.z },
    1.1
  );
});
document.getElementById('prox-open').addEventListener('click', () => {
  if (nearLandmarkId) selectLandmark(nearLandmarkId, false);
});

// =========================================================================
// Numbered 3D Projected Floating Labels (matching official blue circles!)
// =========================================================================
const labelsLayer = document.getElementById('labels-layer');
const labelEls = LANDMARKS.map((lm) => {
  const el = document.createElement('div');
  el.className = `map-label${lm.major ? ' major' : ''}`;
  el.innerHTML = `<span class="lbl-num">${lm.num}</span><span>${lm.name}</span>`;
  el.addEventListener('click', (e) => {
    e.stopPropagation();
    selectLandmark(lm.id, true);
  });
  labelsLayer.appendChild(el);
  return { lm, el, pos: new THREE.Vector3(lm.x, lm.labelY, lm.z) };
});

const tempVec = new THREE.Vector3();
const labelSizeCache = new Map();
const hideLabel = (el) => {
  el.style.opacity = '0';
  el.style.pointerEvents = 'none';
};
const updateLabels = () => {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const visible = showLabels && mode !== 'cine';
  const candidates = [];
  labelEls.forEach(({ lm, el, pos }, index) => {
    if (!visible) { hideLabel(el); return; }
    const dist = camera.position.distanceTo(pos);
    const maxDist = lm.major ? 320 : 185;
    if (dist > maxDist || dist < 7) {
      hideLabel(el);
      return;
    }
    tempVec.copy(pos).project(camera);
    if (tempVec.z > 1 || tempVec.z < -1) {
      hideLabel(el);
      return;
    }
    const sx = (tempVec.x * 0.5 + 0.5) * vw;
    const sy = (-tempVec.y * 0.5 + 0.5) * vh;
    if (sx < -40 || sx > vw + 40 || sy < -30 || sy > vh + 30) {
      hideLabel(el);
      return;
    }
    const fade = THREE.MathUtils.clamp((maxDist - dist) / 40, 0, 1);
    let size = labelSizeCache.get(el);
    if (!size) {
      size = { w: el.offsetWidth || 100, h: el.offsetHeight || 24 };
      labelSizeCache.set(el, size);
    }
    const rect = {
      x1: sx - size.w / 2 - 4, y1: sy - size.h - 3,
      x2: sx + size.w / 2 + 4, y2: sy + 2,
    };
    // Keep the top HUD, screen edges and minimap unobstructed.
    if (rect.y2 < 128 || rect.x1 < 4 || rect.x2 > vw - 4 || rect.y1 > vh - 4) {
      hideLabel(el);
      return;
    }
    if (rect.x2 > vw - 240 && rect.y1 > vh - 190) {
      hideLabel(el);
      return;
    }
    candidates.push({ lm, el, pos, index, sx, sy, fade, e: 0, rect });
  });
  // Greedy de-clutter: majors first, then nearer labels; anything overlapping
  // an already placed bubble is hidden for this frame instead of piling up.
  candidates.sort((a, b) => (Number(b.lm.major) - Number(a.lm.major)) || (a.pos.distanceToSquared(camera.position) - b.pos.distanceToSquared(camera.position)) || (a.index - b.index));
  const placed = [];
  for (const c of candidates) {
    const r = c.rect;
    const clash = placed.some((p) => !(r.x2 < p.x1 || r.x1 > p.x2 || r.y2 < p.y1 || r.y1 > p.y2));
    if (clash || c.fade <= 0.03) { hideLabel(c.el); continue; }
    placed.push(r);
    c.el.style.left = `${c.sx.toFixed(1)}px`;
    c.el.style.top = `${c.sy.toFixed(1)}px`;
    c.el.style.opacity = String(c.fade);
    c.el.style.pointerEvents = c.fade > 0.25 ? 'auto' : 'none';
  }
};

// =========================================================================
// Collision & Input Handling
// =========================================================================
const isBlocked = (x, z) => {
  const pad = 1.0;
  if (x < -160 || x > 148 || z < -105 || z > 94) return true;
  for (const c of COLLIDERS) {
    if (x > c.minX - pad && x < c.maxX + pad && z > c.minZ - pad && z < c.maxZ + pad) return true;
  }
  return false;
};

canvas.addEventListener('pointerdown', (e) => {
  if (mode === 'avatar' || mode === 'fpv') {
    player.dragging = true;
    player.lastX = e.clientX;
    player.lastY = e.clientY;
  }
});
window.addEventListener('pointermove', (e) => {
  if ((mode === 'avatar' || mode === 'fpv') && player.dragging) {
    const dx = e.clientX - player.lastX;
    const dy = e.clientY - player.lastY;
    player.lastX = e.clientX;
    player.lastY = e.clientY;
    player.camYaw -= dx * 0.0052;
    if (mode === 'avatar') {
      player.camPitch = THREE.MathUtils.clamp(player.camPitch + dy * 0.0042, 0.06, 1.05);
    } else {
      player.fpvPitch = THREE.MathUtils.clamp(player.fpvPitch - dy * 0.0042, -0.58, 0.62);
    }
  }
});
window.addEventListener('pointerup', () => {
  player.dragging = false;
});
canvas.addEventListener(
  'wheel',
  (e) => {
    if (mode === 'avatar') {
      player.camDist = THREE.MathUtils.clamp(player.camDist + e.deltaY * 0.015, 6.5, 48);
    }
  },
  { passive: true }
);

const triggerJump = () => {
  if ((mode === 'avatar' || mode === 'fpv') && player.isGrounded) {
    player.velY = 8.4;
    player.isGrounded = false;
  }
};

window.addEventListener('keydown', (e) => {
  if (mode === 'cine') {
    if (e.code === 'Space') {
      e.preventDefault();
      cine.toggle();
      return;
    }
    if (e.code === 'ArrowLeft') { e.preventDefault(); cine.prevChapter(); return; }
    if (e.code === 'ArrowRight') { e.preventDefault(); cine.nextChapter(); return; }
    if (e.code === 'Escape') { e.preventDefault(); setMode('avatar'); return; }
  }
  if (e.code === 'Space' && (mode === 'avatar' || mode === 'fpv')) {
    e.preventDefault();
    triggerJump();
  }
  player.keys.add(e.code);
});
window.addEventListener('keyup', (e) => {
  player.keys.delete(e.code);
});

document.querySelectorAll('.dpad button').forEach((btn) => {
  const dir = btn.dataset.dir;
  btn.addEventListener('pointerdown', (e) => { e.preventDefault(); player.touchDirs.add(dir); });
  const clr = () => player.touchDirs.delete(dir);
  btn.addEventListener('pointerup', clr);
  btn.addEventListener('pointercancel', clr);
  btn.addEventListener('pointerleave', clr);
});
document.getElementById('btn-mobile-jump').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  triggerJump();
});

// =========================================================================
// Guided Tour Controls
// =========================================================================
const tourBar = document.getElementById('tour-bar');
const tourStepEl = document.getElementById('tour-step');
const tourTitleEl = document.getElementById('tour-title');
const tourPlayBtn = document.getElementById('btn-tour-play');
let tourIdx = 0;
let tourPlaying = true;
let tourTimer = 0;

function goToTourStop(idx) {
  tourIdx = (idx + TOUR_STOPS.length) % TOUR_STOPS.length;
  tourTimer = 0;
  const stop = TOUR_STOPS[tourIdx];
  const lm = LANDMARKS.find((l) => l.id === stop.id);
  tourStepEl.textContent = `${tourIdx + 1} / ${TOUR_STOPS.length}`;
  tourTitleEl.textContent = lm ? `${lm.num} · ${lm.name}` : '';
  if (lm) selectLandmark(lm.id, false);
  flyTo({ x: stop.pos[0], y: stop.pos[1], z: stop.pos[2] }, { x: stop.target[0], y: stop.target[1], z: stop.target[2] }, 1.8);
}

const updateTourIcon = () => {
  tourPlayBtn.innerHTML = `<span class="icon-slot" data-icon="${tourPlaying ? 'pause' : 'play'}"></span>`;
  refreshIcons();
};
document.getElementById('btn-tour-prev').addEventListener('click', () => goToTourStop(tourIdx - 1));
document.getElementById('btn-tour-next').addEventListener('click', () => goToTourStop(tourIdx + 1));
document.getElementById('btn-tour-play').addEventListener('click', () => { tourPlaying = !tourPlaying; updateTourIcon(); });
document.getElementById('btn-tour-exit').addEventListener('click', () => setMode('avatar'));

// =========================================================================
// Mode Switching & Top-right Controls
// =========================================================================
const walkHud = document.getElementById('walk-hud');
const orbitHint = document.getElementById('orbit-hint');
const cine = createCinematicCamera({
  camera,
  onExit: () => setMode('avatar'),
  refreshIcons,
});

function setMode(next) {
  if (next === mode) return;
  const previous = mode;
  if (next !== 'cine' && cine.active) {
    cine.leave();
    camera.fov = 50;
    camera.updateProjectionMatrix();
  }
  mode = next;
  document.body.classList.toggle('cinematic', mode === 'cine');
  document.querySelectorAll('.mode-btn').forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
  controls.enabled = mode === 'orbit' || mode === 'tour';
  walkHud.classList.toggle('hidden', !(mode === 'avatar' || mode === 'fpv'));
  orbitHint.classList.toggle('hidden', mode !== 'orbit');
  tourBar.classList.toggle('hidden', mode !== 'tour');
  avatar.setVisible(mode === 'avatar' || mode === 'orbit' || mode === 'tour');

  if (mode === 'cine') {
    tween = null;
    proxToast.classList.add('hidden');
    infoCard.classList.add('hidden');
    drawer.classList.remove('open');
    cine.enter();
  } else if (mode === 'avatar') {
    if (previous === 'cine') {
      // Clean cut back from the drone to the third-person follow camera.
      const gy = getGroundHeight(player.pos.x, player.pos.z);
      camera.position.set(
        player.pos.x + Math.sin(player.camYaw) * Math.cos(player.camPitch) * player.camDist,
        Math.max(gy + 1.2, player.pos.y + 2.5 + Math.sin(player.camPitch) * player.camDist),
        player.pos.z + Math.cos(player.camYaw) * Math.cos(player.camPitch) * player.camDist
      );
      camera.lookAt(player.pos.x, player.pos.y + 2.5, player.pos.z);
    }
  } else if (mode === 'orbit') {
    tween = null;
    proxToast.classList.add('hidden');
    // Signature Photo 2 drone axis: sweeping right over 北入口 → Central Wetland Garden → 鼎堂-图书馆 → 风华苑 → Mount Emei!
    flyTo({ x: -232, y: 66, z: 6 }, { x: -24, y: 6, z: 6 }, 1.1);
  } else if (mode === 'tour') {
    tourPlaying = true;
    updateTourIcon();
    goToTourStop(tourIdx);
  }
}

document.getElementById('btn-mode-avatar').addEventListener('click', () => setMode('avatar'));
document.getElementById('btn-mode-orbit').addEventListener('click', () => setMode('orbit'));
document.getElementById('btn-mode-fpv').addEventListener('click', () => setMode('fpv'));
document.getElementById('btn-mode-tour').addEventListener('click', () => setMode('tour'));
document.getElementById('btn-mode-cine').addEventListener('click', () => setMode('cine'));

document.querySelectorAll('.chip-btn').forEach((btn) => {
  btn.addEventListener('click', () => applyTimePreset(btn.dataset.time));
});

const outfitDot = document.getElementById('outfit-dot');
document.getElementById('btn-outfit').addEventListener('click', () => {
  const o = avatar.cycleOutfit();
  outfitDot.style.background = o.dot;
});

const seasonBtn = document.getElementById('btn-season');
const seasonLabel = document.getElementById('season-label');
seasonBtn.addEventListener('click', () => {
  isAutumn = !isAutumn;
  details.setSeason(isAutumn);
  scannedTrees.setSeason(isAutumn);
  seasonLabel.textContent = isAutumn ? '金秋' : '盛夏';
  seasonBtn.classList.toggle('active', isAutumn);
});

const labelsBtn = document.getElementById('btn-labels');
labelsBtn.addEventListener('click', () => {
  showLabels = !showLabels;
  labelsBtn.classList.toggle('active', showLabels);
});

document.getElementById('btn-drawer').addEventListener('click', () => drawer.classList.toggle('open'));
document.getElementById('btn-close-drawer').addEventListener('click', () => drawer.classList.remove('open'));

// Raycast click-to-inspect buildings (works in Orbit and Avatar modes!)
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downX = 0;
let downY = 0;
canvas.addEventListener('pointerdown', (e) => { downX = e.clientX; downY = e.clientY; });
canvas.addEventListener('pointerup', (e) => {
  if (mode === 'fpv') return;
  if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObjects(buildings.buildingsGroup.children, true).find((h) => h.object.userData?.landmarkId);
  if (hit) selectLandmark(hit.object.userData.landmarkId, mode === 'orbit');
});

controls.addEventListener('start', () => { if (mode === 'orbit') tween = null; });

// Interactive Official-Board Minimap
const minimap = setupMinimap(document.getElementById('minimap'), (wx, wz) => {
  if (isBlocked(wx, wz)) {
    teleportPlayer(wx, Math.min(84, wz + 14), Math.PI);
  } else {
    teleportPlayer(wx, wz, player.yaw);
  }
  if (mode === 'orbit') setMode('avatar');
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  labelSizeCache.clear();
});

// =========================================================================
// Main Animation Loop
// =========================================================================
const clock = new THREE.Clock();
const camTargetVec = new THREE.Vector3();
const desiredCamPos = new THREE.Vector3();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  env.waterMaterials.forEach((wm) => { wm.uniforms.uTime.value = elapsed; });
  details.update(elapsed, dt, { isAutumn, isNight: TIME_PRESETS[currentTime].isNight });
  pedestrians.update(dt, elapsed);

  if (mode === 'avatar' || mode === 'fpv') {
    const moveFwd =
      (player.keys.has('KeyW') || player.keys.has('ArrowUp') || player.touchDirs.has('forward') ? 1 : 0) -
      (player.keys.has('KeyS') || player.keys.has('ArrowDown') || player.touchDirs.has('back') ? 1 : 0);
    const moveSide =
      (player.keys.has('KeyD') || player.keys.has('ArrowRight') || player.touchDirs.has('right') ? 1 : 0) -
      (player.keys.has('KeyA') || player.keys.has('ArrowLeft') || player.touchDirs.has('left') ? 1 : 0);

    const isRun = player.keys.has('ShiftLeft') || player.keys.has('ShiftRight');
    const maxSpeed = isRun ? 18.5 : 10.5;
    let speedRatio = 0;

    if (moveFwd !== 0 || moveSide !== 0) {
      // Camera-relative movement direction
      const fwdX = -Math.sin(player.camYaw);
      const fwdZ = -Math.cos(player.camYaw);
      const rightX = Math.cos(player.camYaw);
      const rightZ = -Math.sin(player.camYaw);
      let dx = fwdX * moveFwd + rightX * moveSide;
      let dz = fwdZ * moveFwd + rightZ * moveSide;
      const len = Math.hypot(dx, dz) || 1;
      dx /= len;
      dz /= len;

      const stepX = dx * maxSpeed * dt;
      const stepZ = dz * maxSpeed * dt;
      if (!isBlocked(player.pos.x + stepX, player.pos.z)) player.pos.x += stepX;
      if (!isBlocked(player.pos.x, player.pos.z + stepZ)) player.pos.z += stepZ;

      // Smoothly turn avatar to face movement direction!
      const targetYaw = Math.atan2(dx, dz);
      let diff = targetYaw - player.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      player.yaw += diff * Math.min(1, dt * 12);
      speedRatio = isRun ? 1.75 : 1.0;
    }

    // Jump gravity & ground/bridge clamping
    const groundY = getGroundHeight(player.pos.x, player.pos.z);
    if (!player.isGrounded) {
      player.velY -= 22.0 * dt;
      player.pos.y += player.velY * dt;
      if (player.pos.y <= groundY) {
        player.pos.y = groundY;
        player.velY = 0;
        player.isGrounded = true;
      }
    } else {
      player.pos.y = THREE.MathUtils.lerp(player.pos.y, groundY, Math.min(1, dt * 14));
    }

    avatar.root.position.copy(player.pos);
    avatar.root.rotation.y = player.yaw;
    avatar.updateAnim(dt, elapsed, { speedRatio, isAirborne: !player.isGrounded });

    if (mode === 'avatar') {
      // Smooth third-person follow camera!
      camTargetVec.set(player.pos.x, player.pos.y + 2.5, player.pos.z);
      desiredCamPos.set(
        camTargetVec.x + Math.sin(player.camYaw) * Math.cos(player.camPitch) * player.camDist,
        Math.max(groundY + 1.2, camTargetVec.y + Math.sin(player.camPitch) * player.camDist),
        camTargetVec.z + Math.cos(player.camYaw) * Math.cos(player.camPitch) * player.camDist
      );
      camera.position.lerp(desiredCamPos, Math.min(1, dt * 9));
      camera.lookAt(camTargetVec);
    } else {
      // Eye-level first-person view
      camera.position.set(player.pos.x, player.pos.y + 2.0, player.pos.z);
      camera.quaternion.setFromEuler(new THREE.Euler(player.fpvPitch, player.camYaw, 0, 'YXZ'));
    }

    // Proximity landmark detection toast
    let closest = null;
    let bestD = 26;
    for (const lm of LANDMARKS) {
      const d = Math.hypot(player.pos.x - lm.x, player.pos.z - lm.z);
      if (d < bestD) {
        bestD = d;
        closest = lm;
      }
    }
    if (closest) {
      nearLandmarkId = closest.id;
      proxBadge.textContent = closest.num;
      proxName.textContent = closest.name;
      proxToast.classList.remove('hidden');
    } else {
      nearLandmarkId = null;
      proxToast.classList.add('hidden');
    }
  } else if (mode === 'cine') {
    avatar.updateAnim(dt, elapsed, { speedRatio: 0, isAirborne: false });
    cine.update(dt);
  } else {
    if (tween) {
      tween.elapsed += dt;
      const t = Math.min(1, tween.elapsed / tween.duration);
      const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      camera.position.lerpVectors(tween.startPos, tween.endPos, ease);
      controls.target.lerpVectors(tween.startTarget, tween.endTarget, ease);
      if (t >= 1) tween = null;
    }
    if (mode === 'tour' && tourPlaying) {
      tourTimer += dt;
      if (tourTimer >= TOUR_STOPS[tourIdx].duration) goToTourStop(tourIdx + 1);
    }
    controls.update();
    avatar.updateAnim(dt, elapsed, { speedRatio: 0, isAirborne: false });
  }

  updateLabels();
  minimap.draw(player.pos, player.yaw, TIME_PRESETS[currentTime].isNight);
  renderer.render(scene, camera);
}

// Deep links for sharing a particular atmosphere / flight shot, e.g.
//   ./?mode=cine&t=24&time=sunset
const query = new URLSearchParams(window.location.search);
if (query.get('time') && TIME_PRESETS[query.get('time')]) applyTimePreset(query.get('time'));
if (query.get('season') === 'summer') seasonBtn.click();
const initialMode = query.get('mode');
if (initialMode === 'cine' || initialMode === 'orbit' || initialMode === 'fpv' || initialMode === 'tour') {
  setMode(initialMode);
  if (initialMode === 'cine' && query.has('t')) cine.seek(Number(query.get('t')) || 0);
  if (initialMode === 'cine' && query.has('speed')) {
    const s = Number(query.get('speed'));
    if ([0.5, 1, 1.5, 2].includes(s)) cine.setSpeed(s);
  }
  if (initialMode === 'cine' && query.get('paused') === '1' && cine.playing) cine.toggle();
}

// Small read-only diagnostics surface used by browser QA / perf checks.
window.__CAMPUS__ = {
  getMode: () => mode,
  setMode,
  applyTimePreset,
  selectLandmark,
  buildings,
  trees: scannedTrees,
  context,
  cine: {
    seek: (t) => cine.seek(t),
    next: () => cine.nextChapter(),
    prev: () => cine.prevChapter(),
    toggle: () => cine.toggle(),
    state: () => cine.getState(),
    chapters: cine.chapters,
  },
  stats: () => {
    let objects = 0;
    let meshes = 0;
    scene.traverse((o) => {
      objects++;
      if (o.isMesh) meshes++;
    });
    return {
      mode,
      time: currentTime,
      objects,
      meshes,
      libraryLoaded: !!buildings.libraryModel,
      campusV4Loaded: !!buildings.v4Model,
      trees: scannedTrees.getStats(),
      pedestrians: pedestrians.count,
      render: {
        calls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
      },
    };
  },
};

animate();
