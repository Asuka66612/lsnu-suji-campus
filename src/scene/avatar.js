import * as THREE from 'three';

export const OUTFITS = [
  { name: '乐师蓝白', top: '#2f65a2', trim: '#f2f0ea', pants: '#343e4c', pack: '#c4893b', dot: '#2f65a2' },
  { name: '学院砖红', top: '#a84c3f', trim: '#f6efe4', pants: '#2d3540', pack: '#395c78', dot: '#a84c3f' },
  { name: '银杏明黄', top: '#e0a634', trim: '#fffaf0', pants: '#3d4c5c', pack: '#5c4b3c', dot: '#e0a634' },
  { name: '竹影青绿', top: '#2f7f67', trim: '#eef6f1', pants: '#303b42', pack: '#c97b55', dot: '#2f7f67' },
];

// Create a charming stylized 3D student character with walk/run/jump/idle animations!
export function createCampusAvatar(scene) {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const skinMat = new THREE.MeshStandardMaterial({ color: '#f7d2b6', roughness: 0.68 });
  const hairMat = new THREE.MeshStandardMaterial({ color: '#2b2524', roughness: 0.78 });
  const topMat = new THREE.MeshStandardMaterial({ color: OUTFITS[0].top, roughness: 0.6 });
  const trimMat = new THREE.MeshStandardMaterial({ color: OUTFITS[0].trim, roughness: 0.62 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: OUTFITS[0].pants, roughness: 0.78 });
  const packMat = new THREE.MeshStandardMaterial({ color: OUTFITS[0].pack, roughness: 0.7 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: '#f4f2ee', roughness: 0.55 });
  const cheekMat = new THREE.MeshBasicMaterial({ color: '#f29b9b', transparent: true, opacity: 0.75 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#1e1c1c' });

  // Soft ground contact shadow & subtle locator ring
  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.68, 24),
    new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.22, depthWrite: false })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.03;
  root.add(shadowDisc);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.76, 0.92, 32),
    new THREE.MeshBasicMaterial({ color: '#f5be4f', side: THREE.DoubleSide, transparent: true, opacity: 0.85, depthWrite: false })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  root.add(ring);

  // Legs (pivoted at hip y = 0.72)
  const makeLeg = (sx) => {
    const pivot = new THREE.Group();
    pivot.position.set(sx, 0.72, 0);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.34, 6, 8), pantsMat);
    leg.position.y = -0.28;
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.38), shoeMat);
    shoe.position.set(0, -0.62, 0.08);
    pivot.add(leg, shoe);
    bodyPivot.add(pivot);
    return pivot;
  };
  const leftLeg = makeLeg(-0.18);
  const rightLeg = makeLeg(0.18);

  // Torso (slightly tapered cute hoodie/jacket!)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.78, 12), topMat);
  torso.position.y = 1.08;
  bodyPivot.add(torso);

  // Crisp college collar / trim stripe
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 8, 16), trimMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.44;
  bodyPivot.add(collar);

  const hem = new THREE.Mesh(new THREE.CylinderGeometry(0.385, 0.39, 0.1, 12), trimMat);
  hem.position.y = 0.72;
  bodyPivot.add(hem);

  // Cute backpack on back (-Z local = behind facing +Z)
  const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.56, 0.24), packMat);
  backpack.position.set(0, 1.12, -0.34);
  const packPocket = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.08), trimMat);
  packPocket.position.set(0, 0.98, -0.47);
  bodyPivot.add(backpack, packPocket);

  // Arms (pivoted at shoulders y = 1.38)
  const makeArm = (sx) => {
    const pivot = new THREE.Group();
    pivot.position.set(sx, 1.38, 0);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.36, 6, 8), topMat);
    arm.position.y = -0.26;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), skinMat);
    hand.position.y = -0.52;
    pivot.add(arm, hand);
    bodyPivot.add(pivot);
    return pivot;
  };
  const leftArm = makeArm(-0.42);
  const rightArm = makeArm(0.42);

  // Cute head (faces +Z local)
  const headPivot = new THREE.Group();
  headPivot.position.y = 1.82;
  bodyPivot.add(headPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 16), skinMat);
  headPivot.add(head);

  // Styled rounded hair cap + neat fringe
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.385, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
  hairCap.position.y = 0.05;
  hairCap.rotation.x = -0.18;
  const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.33, 12, 10), hairMat);
  hairBack.position.set(0, -0.04, -0.14);
  headPivot.add(hairCap, hairBack);

  // Cute eyes & rosy cheeks
  [-0.12, 0.12].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), eyeMat);
    eye.position.set(ex, 0.01, 0.325);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
    glint.position.set(ex + 0.014, 0.024, 0.36);
    const cheek = new THREE.Mesh(new THREE.CircleGeometry(0.055, 10), cheekMat);
    cheek.position.set(ex * 1.65, -0.06, 0.315);
    cheek.rotation.y = ex > 0 ? 0.38 : -0.38;
    headPivot.add(eye, glint, cheek);
  });

  // Enable soft shadow casting on avatar parts
  bodyPivot.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });

  scene.add(root);

  let outfitIdx = 0;
  let animPhase = 0;

  const cycleOutfit = () => {
    outfitIdx = (outfitIdx + 1) % OUTFITS.length;
    const o = OUTFITS[outfitIdx];
    topMat.color.set(o.top);
    trimMat.color.set(o.trim);
    pantsMat.color.set(o.pants);
    packMat.color.set(o.pack);
    return o;
  };

  // Call every frame with movement speed factor (0 = idle, 1 = walk, 1.8 = run)
  const updateAnim = (dt, elapsed, { speedRatio = 0, isAirborne = false } = {}) => {
    ring.scale.setScalar(1 + Math.sin(elapsed * 3.2) * 0.05);
    ring.material.opacity = isAirborne ? 0.4 : 0.72;

    if (isAirborne) {
      // Joyful jump pose
      leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, -0.45, dt * 12);
      rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, 0.35, dt * 12);
      leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, -1.0, dt * 12);
      rightArm.rotation.x = THREE.MathUtils.lerp(rightArm.rotation.x, -1.0, dt * 12);
      bodyPivot.rotation.x = THREE.MathUtils.lerp(bodyPivot.rotation.x, 0.08, dt * 10);
      return;
    }

    if (speedRatio > 0.05) {
      animPhase += dt * (speedRatio > 1.2 ? 13 : 8.5);
      const swing = Math.min(0.85, 0.56 * speedRatio);
      leftLeg.rotation.x = Math.sin(animPhase) * swing;
      rightLeg.rotation.x = -Math.sin(animPhase) * swing;
      leftArm.rotation.x = -Math.sin(animPhase) * swing * 0.9;
      rightArm.rotation.x = Math.sin(animPhase) * swing * 0.9;
      bodyPivot.position.y = Math.abs(Math.sin(animPhase)) * 0.1 * Math.min(speedRatio, 1.5);
      bodyPivot.rotation.x = THREE.MathUtils.lerp(bodyPivot.rotation.x, speedRatio > 1.2 ? 0.12 : 0.04, dt * 10);
      headPivot.rotation.y = Math.sin(animPhase * 0.5) * 0.06;
    } else {
      // Relaxed breathing idle
      leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, 0, dt * 10);
      rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, 0, dt * 10);
      leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, Math.sin(elapsed * 2) * 0.05, dt * 10);
      rightArm.rotation.x = THREE.MathUtils.lerp(rightArm.rotation.x, -Math.sin(elapsed * 2) * 0.05, dt * 10);
      bodyPivot.position.y = Math.sin(elapsed * 2.5) * 0.03;
      bodyPivot.rotation.x = THREE.MathUtils.lerp(bodyPivot.rotation.x, 0, dt * 10);
      headPivot.rotation.y = Math.sin(elapsed * 0.9) * 0.1;
    }
  };

  return { root, cycleOutfit, updateAnim, setVisible: (v) => { root.visible = v; } };
}
