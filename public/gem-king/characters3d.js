// Articulated 3D characters & live 3D geometric solids (Three.js r128 compatible)
function getTHREE() {
  const T = window.THREE;
  if (!T) throw new Error('Three.js 尚未載入');
  return T;
}

// Capsule helper (Three.js r128 does not include CapsuleGeometry)
export function createCapsuleMesh(radiusTop, radiusBottom, length, mat, radialSegs = 14) {
  const THREE = getTHREE();
  const grp = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(radiusTop, radiusBottom, length, radialSegs),
    mat
  );
  body.castShadow = true;
  body.receiveShadow = true;
  const capTop = new THREE.Mesh(
    new THREE.SphereGeometry(radiusTop, radialSegs, 10),
    mat
  );
  capTop.position.y = length * 0.5;
  capTop.castShadow = true;
  const capBot = new THREE.Mesh(
    new THREE.SphereGeometry(radiusBottom, radialSegs, 10),
    mat
  );
  capBot.position.y = -length * 0.5;
  capBot.castShadow = true;
  grp.add(body, capTop, capBot);
  return grp;
}

/* ============================================================================
 * 1. 國王 3D 角色（18+ 關節部件：藍絨長袍、白貂披肩領、蓬鬆白鬍、動感眉眼、皇冠、權杖、汗珠）
 * ========================================================================== */
export function createRoyalKing3D() {
  const THREE = getTHREE();
  const root = new THREE.Group();

  const matRobe = new THREE.MeshPhysicalMaterial({
    color: 0x2047a8, roughness: 0.42, metalness: 0.06, clearcoat: 0.25, clearcoatRoughness: 0.45
  });
  const matRobeDark = new THREE.MeshStandardMaterial({
    color: 0x102766, roughness: 0.6, metalness: 0.08
  });
  const matCape = new THREE.MeshPhysicalMaterial({
    color: 0xb91c2e, roughness: 0.5, metalness: 0.05, clearcoat: 0.15, side: THREE.DoubleSide
  });
  const matGold = new THREE.MeshPhysicalMaterial({
    color: 0xffcc29, roughness: 0.18, metalness: 0.88, clearcoat: 0.85, clearcoatRoughness: 0.12
  });
  const matFur = new THREE.MeshStandardMaterial({
    color: 0xf8fafc, roughness: 0.78, metalness: 0.02
  });
  const matSkin = new THREE.MeshStandardMaterial({
    color: 0xf7c5a1, roughness: 0.52, metalness: 0.02
  });
  const matBlush = new THREE.MeshStandardMaterial({
    color: 0xf4687a, roughness: 0.6, transparent: true, opacity: 0.45
  });
  const matBoot = new THREE.MeshStandardMaterial({
    color: 0x5c3620, roughness: 0.48, metalness: 0.1
  });
  const matSole = new THREE.MeshStandardMaterial({
    color: 0x2a170c, roughness: 0.75
  });
  const matBeard = new THREE.MeshStandardMaterial({
    color: 0xf4f7fb, roughness: 0.65, metalness: 0.02
  });
  const matEyeWhite = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
  const matPupil = new THREE.MeshStandardMaterial({ color: 0x1e130c, roughness: 0.15 });
  const matRuby = new THREE.MeshPhysicalMaterial({
    color: 0xf43f5e, roughness: 0.1, metalness: 0.1, clearcoat: 1.0, emissive: 0x440510
  });
  const matSapphire = new THREE.MeshPhysicalMaterial({
    color: 0x3b82f6, roughness: 0.1, metalness: 0.1, clearcoat: 1.0, emissive: 0x061b4a
  });
  const matMouthRed = new THREE.MeshStandardMaterial({ color: 0xa83232, roughness: 0.4 });
  const matSweat = new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc, roughness: 0.08, clearcoat: 1.0, transparent: true, opacity: 0.9, emissive: 0x0ea5e9, emissiveIntensity: 0.35
  });

  // 腳與皮靴
  const makeBoot = (side) => {
    const g = new THREE.Group();
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.115, 0.18, 16), matBoot);
    cuff.position.y = 0.12;
    cuff.castShadow = true;
    const toe = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), matBoot);
    toe.scale.set(0.95, 0.72, 1.35);
    toe.position.set(0, 0.075, 0.07);
    toe.castShadow = true;
    const sole = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.12, 0.035, 16), matSole);
    sole.scale.set(0.96, 1, 1.32);
    sole.position.set(0, 0.018, 0.045);
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.055, 0.03), matGold);
    buckle.position.set(0, 0.14, 0.115);
    g.add(cuff, toe, sole, buckle);
    g.position.set(side * 0.16, 0, 0);
    return g;
  };
  const leftBoot = makeBoot(-1);
  const rightBoot = makeBoot(1);
  root.add(leftBoot, rightBoot);

  // 身體樞軸（方便俯仰與跳躍）
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.16;
  root.add(bodyPivot);

  // 鐘形皇室藍長袍（LatheGeometry 雕塑裙襬）
  const robePts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.36, 0.02),
    new THREE.Vector2(0.34, 0.18),
    new THREE.Vector2(0.29, 0.42),
    new THREE.Vector2(0.25, 0.62),
    new THREE.Vector2(0.17, 0.69),
    new THREE.Vector2(0.01, 0.70)
  ];
  const robeGeo = new THREE.LatheGeometry(robePts, 24);
  const robeMesh = new THREE.Mesh(robeGeo, matRobe);
  robeMesh.castShadow = true;
  robeMesh.receiveShadow = true;
  bodyPivot.add(robeMesh);

  // 長袍底金邊環 + 腰帶 + 紅寶石扣
  const hemTrim = new THREE.Mesh(new THREE.TorusGeometry(0.355, 0.028, 10, 28), matGold);
  hemTrim.rotation.x = Math.PI / 2;
  hemTrim.position.y = 0.045;
  bodyPivot.add(hemTrim);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.30, 0.09, 24), matRobeDark);
  belt.position.y = 0.38;
  const beltBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.10, 0.05), matGold);
  beltBuckle.position.set(0, 0.38, 0.29);
  const beltGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), matRuby);
  beltGem.position.set(0, 0.38, 0.32);
  bodyPivot.add(belt, beltBuckle, beltGem);

  // 金色皇家披肩 + 白貂毛領 + 背後紅絨披風
  const shoulderCape = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.34, 0.22, 22, 1, false),
    matGold
  );
  shoulderCape.position.y = 0.60;
  shoulderCape.castShadow = true;
  bodyPivot.add(shoulderCape);

  const furCollar = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.055, 12, 24), matFur);
  furCollar.rotation.x = Math.PI / 2;
  furCollar.position.y = 0.69;
  bodyPivot.add(furCollar);

  const capePivot = new THREE.Group();
  capePivot.position.set(0, 0.66, -0.15);
  const backCape = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.40, 0.68, 16, 1, true, Math.PI * 0.68, Math.PI * 0.64),
    matCape
  );
  backCape.position.set(0, -0.34, 0.02);
  backCape.castShadow = true;
  capePivot.add(backCape);
  bodyPivot.add(capePivot);

  // 頭部樞軸
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.88, 0.02);
  bodyPivot.add(headPivot);

  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.245, 28, 22), matSkin);
  headMesh.scale.set(1.03, 1.0, 0.98);
  headMesh.castShadow = true;
  headPivot.add(headMesh);

  // 圓潤鼻子與雙耳
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.058, 14, 12), matSkin);
  nose.scale.set(1.15, 0.95, 1.1);
  nose.position.set(0, -0.02, 0.24);
  headPivot.add(nose);

  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), matSkin);
    ear.scale.set(0.65, 1.0, 0.8);
    ear.position.set(s * 0.245, 0.0, -0.01);
    headPivot.add(ear);
  }

  // 動態紅潤面頰
  const leftCheekMat = matBlush.clone();
  const rightCheekMat = matBlush.clone();
  const leftCheek = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), leftCheekMat);
  leftCheek.scale.set(1.25, 0.85, 0.5);
  leftCheek.position.set(-0.145, -0.055, 0.19);
  const rightCheek = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), rightCheekMat);
  rightCheek.scale.set(1.25, 0.85, 0.5);
  rightCheek.position.set(0.145, -0.055, 0.19);
  headPivot.add(leftCheek, rightCheek);

  // 雙眼 + 瞳孔 + 眼皮（眨眼用）
  const eyes = [];
  for (const s of [-1, 1]) {
    const eyeGrp = new THREE.Group();
    eyeGrp.position.set(s * 0.095, 0.045, 0.215);
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.048, 16, 14), matEyeWhite);
    sclera.scale.set(1, 1.08, 0.65);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.027, 14, 12), matPupil);
    pupil.position.set(0, 0, 0.024);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.010, 8, 8), matEyeWhite);
    glint.position.set(-0.011, 0.012, 0.044);
    const lid = new THREE.Mesh(
      new THREE.SphereGeometry(0.052, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
      matSkin
    );
    lid.scale.set(1.04, 1.08, 0.72);
    lid.rotation.x = -Math.PI * 0.48; // lifted by default
    eyeGrp.add(sclera, pupil, glint, lid);
    headPivot.add(eyeGrp);
    eyes.push({ eyeGrp, pupil, lid });
  }

  // 濃密白眉毛
  const leftBrow = createCapsuleMesh(0.026, 0.022, 0.085, matBeard, 10);
  leftBrow.rotation.z = Math.PI * 0.5;
  leftBrow.position.set(-0.10, 0.125, 0.22);
  const rightBrow = createCapsuleMesh(0.026, 0.022, 0.085, matBeard, 10);
  rightBrow.rotation.z = Math.PI * 0.5;
  rightBrow.position.set(0.10, 0.125, 0.22);
  headPivot.add(leftBrow, rightBrow);

  // 蓬鬆 3D 白鬍子群（主鬍 + 雙側鬍 + 八字鬍）
  const beardGroup = new THREE.Group();
  beardGroup.position.set(0, -0.14, 0.18);
  const beardCore = new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 16), matBeard);
  beardCore.scale.set(1.05, 1.38, 0.72);
  beardCore.position.set(0, -0.07, 0.0);
  const beardTip = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.22, 16), matBeard);
  beardTip.rotation.x = Math.PI;
  beardTip.position.set(0, -0.22, 0.01);
  beardGroup.add(beardCore, beardTip);

  for (const s of [-1, 1]) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), matBeard);
    puff.position.set(s * 0.12, -0.02, -0.01);
    const stache = createCapsuleMesh(0.036, 0.022, 0.09, matFur, 10);
    stache.rotation.z = s * 1.18;
    stache.position.set(s * 0.075, 0.065, 0.085);
    beardGroup.add(puff, stache);
  }
  headPivot.add(beardGroup);

  // 嘴巴表情（win 開懷大笑 / lose 驚訝圓嘴）
  const smileMouth = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.018, 8, 16, Math.PI), matMouthRed);
  smileMouth.rotation.z = Math.PI;
  smileMouth.position.set(0, -0.095, 0.235);
  smileMouth.visible = false;
  const gaspMouth = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 12), matMouthRed);
  gaspMouth.scale.set(0.85, 1.15, 0.55);
  gaspMouth.position.set(0, -0.115, 0.235);
  gaspMouth.visible = false;
  headPivot.add(smileMouth, gaspMouth);

  // 華麗五齒 3D 金色皇冠（可於失敗時彈飛旋轉）
  const crownPivot = new THREE.Group();
  crownPivot.position.set(0, 0.215, 0);
  headPivot.add(crownPivot);

  const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.145, 0.085, 24), matGold);
  crownBase.castShadow = true;
  crownPivot.add(crownBase);
  const crownVelvet = new THREE.Mesh(new THREE.SphereGeometry(0.142, 18, 12), matCape);
  crownVelvet.scale.set(1, 0.55, 1);
  crownVelvet.position.y = 0.03;
  crownPivot.add(crownVelvet);

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const px = Math.cos(a) * 0.148;
    const pz = Math.sin(a) * 0.148;
    const prong = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.115, 8), matGold);
    prong.position.set(px, 0.085, pz);
    const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), matFur);
    pearl.position.set(px, 0.148, pz);
    crownPivot.add(prong, pearl);
  }
  const crownCenterGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.038, 0), matSapphire);
  crownCenterGem.position.set(0, 0.01, 0.16);
  crownPivot.add(crownCenterGem);

  // 雙臂（肩膀 -> 手臂 -> 金袖口 -> 圓潤手掌）+ 金色皇家權杖
  const makeArm = (side) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.24, 0.60, 0.02);
    const sleeve = createCapsuleMesh(0.068, 0.060, 0.22, matRobe, 12);
    sleeve.position.y = -0.11;
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.068, 0.055, 14), matGold);
    cuff.position.y = -0.22;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.064, 14, 12), matSkin);
    hand.position.y = -0.27;
    hand.castShadow = true;
    shoulder.add(sleeve, cuff, hand);
    bodyPivot.add(shoulder);
    return { shoulder, hand };
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // 黃金權杖（在揮手和勝利時手持）
  const scepter = new THREE.Group();
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.016, 0.44, 12), matGold);
  rod.position.y = 0.18;
  const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 1), matRuby);
  orb.position.y = 0.43;
  const orbRing = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.014, 8, 20), matGold);
  orbRing.position.y = 0.43;
  scepter.add(rod, orb, orbRing);
  scepter.position.set(0, -0.27, 0.04);
  scepter.rotation.x = Math.PI * 0.35;
  leftArm.shoulder.add(scepter);

  // 吃力流汗 3D 汗珠
  const sweatDrops = [];
  for (let i = 0; i < 3; i++) {
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), matSweat);
    drop.scale.set(0.75, 1.35, 0.75);
    drop.visible = false;
    headPivot.add(drop);
    sweatDrops.push(drop);
  }

  function update({ mode = 'brace', strain = 0, time = 0, crownPop = 0, reliefTimer = 0 }) {
    const blinkCycle = time % 3.6;
    const blink = blinkCycle > 3.44 ? Math.sin(((blinkCycle - 3.44) / 0.16) * Math.PI) : 0;
    const browTilt = mode === 'brace' ? strain * 0.28 : mode === 'win' ? -0.18 : 0.14;

    leftCheekMat.opacity = 0.38 + strain * 0.45;
    rightCheekMat.opacity = 0.38 + strain * 0.45;

    leftBrow.rotation.z = Math.PI * 0.5 - browTilt;
    rightBrow.rotation.z = Math.PI * 0.5 + browTilt;
    smileMouth.visible = mode === 'win' || mode === 'wave';
    gaspMouth.visible = mode === 'lose';
    scepter.visible = mode === 'win' || mode === 'wave';

    for (const e of eyes) {
      e.lid.rotation.x = -Math.PI * 0.48 + blink * 0.85;
      e.pupil.position.x = mode === 'brace' ? -0.012 : 0;
      e.pupil.position.y = mode === 'lose' ? 0.008 : 0;
    }

    // 復位基礎姿態
    root.position.y = 0;
    bodyPivot.position.set(0, 0.16, 0);
    bodyPivot.rotation.set(0, 0, 0);
    headPivot.rotation.set(0, 0, 0);
    crownPivot.position.set(0, 0.215, 0);
    crownPivot.rotation.set(0, 0, 0);
    leftBoot.position.set(-0.16, 0, 0);
    leftBoot.rotation.set(0, 0, 0);
    rightBoot.position.set(0.16, 0, 0);
    rightBoot.rotation.set(0, 0, 0);
    capePivot.rotation.x = 0.12 + Math.sin(time * 2.4) * 0.05;

    for (const d of sweatDrops) d.visible = false;

    if (mode === 'brace') {
      // 側身向左，雙腳扎穩馬步，雙手全力頂住左牆
      root.rotation.y = -1.18;
      const shake = strain > 0.48 ? Math.sin(time * 32) * (strain - 0.48) * 0.05 : 0;
      bodyPivot.position.x = shake;
      bodyPivot.rotation.z = 0.10 + strain * 0.12;
      bodyPivot.position.y = 0.14 + Math.sin(time * 3.5) * 0.012;
      headPivot.rotation.z = -0.06 - strain * 0.08;
      headPivot.rotation.y = 0.18;

      leftBoot.position.set(-0.20, 0, 0.10);
      leftBoot.rotation.x = -0.18;
      rightBoot.position.set(0.18, 0, -0.14);
      rightBoot.rotation.x = 0.22;

      const pushBreath = Math.sin(time * 5.0) * 0.04;
      leftArm.shoulder.rotation.set(-1.35 + pushBreath, 0.22, -0.15);
      if (reliefTimer > 0) {
        rightArm.shoulder.rotation.set(-2.45 + Math.sin(time * 14) * 0.25, -0.1, 0.4);
      } else {
        rightArm.shoulder.rotation.set(-1.45 - pushBreath, -0.22, 0.15);
      }

      if (strain > 0.42) {
        sweatDrops.forEach((d, idx) => {
          d.visible = true;
          const p = (time * 1.9 + idx * 0.34) % 1;
          d.position.set((idx === 1 ? -0.18 : 0.17), 0.18 - p * 0.36, 0.15 + Math.sin(p * Math.PI) * 0.05);
          const sc = Math.sin(p * Math.PI);
          d.scale.set(0.75 * sc, 1.35 * sc, 0.75 * sc);
        });
      }
    } else if (mode === 'wave') {
      root.rotation.y = 0.18 + Math.sin(time * 1.2) * 0.08;
      bodyPivot.position.y = 0.16 + Math.sin(time * 2.8) * 0.018;
      headPivot.rotation.z = Math.sin(time * 2.2) * 0.05;
      leftArm.shoulder.rotation.set(-0.45, 0, -0.22);
      rightArm.shoulder.rotation.set(-2.45, 0, 0.38 + Math.sin(time * 6.5) * 0.32);
    } else if (mode === 'win') {
      root.rotation.y = Math.sin(time * 2.4) * 0.28;
      const jump = Math.abs(Math.sin(time * 5.8)) * 0.24;
      root.position.y = jump;
      bodyPivot.rotation.x = -0.05;
      headPivot.rotation.x = -0.08;
      const cheer = Math.sin(time * 9.5) * 0.25;
      leftArm.shoulder.rotation.set(-2.65 + cheer, 0, -0.35);
      rightArm.shoulder.rotation.set(-2.65 - cheer, 0, 0.35);
      capePivot.rotation.x = 0.32 + Math.sin(time * 6) * 0.12;
    } else if (mode === 'lose') {
      root.rotation.y = 0.12;
      bodyPivot.rotation.x = -0.22;
      bodyPivot.position.y = 0.10;
      headPivot.rotation.x = -0.14;
      leftArm.shoulder.rotation.set(-2.1, 0, -0.55);
      rightArm.shoulder.rotation.set(-2.1, 0, 0.55);

      const p = Math.min(1, crownPop);
      const bounce = p < 0.75
        ? Math.sin((p / 0.75) * Math.PI) * 0.55
        : Math.sin(((p - 0.75) / 0.25) * Math.PI) * 0.12;
      crownPivot.position.set(p * 0.42, 0.215 - p * 0.92 + bounce, p * 0.15);
      crownPivot.rotation.set(p * 2.6, 0, -p * 1.9);
    }
  }

  return { group: root, update };
}

/* ============================================================================
 * 2. 皇家礦工騎士 3D 夥伴（左平台守護者：結晶頭燈頭盔、黃金礦鎬、揮鎬採礦與發動神技動作）
 * ========================================================================== */
export function createMinerKnight3D() {
  const THREE = getTHREE();
  const root = new THREE.Group();

  const matArmor = new THREE.MeshPhysicalMaterial({
    color: 0x3b82f6, roughness: 0.26, metalness: 0.55, clearcoat: 0.65
  });
  const matSteel = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1, roughness: 0.25, metalness: 0.85
  });
  const matGold = new THREE.MeshPhysicalMaterial({
    color: 0xfacc15, roughness: 0.18, metalness: 0.88, clearcoat: 0.8
  });
  const matCyanGlow = new THREE.MeshStandardMaterial({
    color: 0x67e8f9, emissive: 0x06b6d4, emissiveIntensity: 1.4, roughness: 0.12
  });
  const matSkin = new THREE.MeshStandardMaterial({ color: 0xfbd3b3, roughness: 0.55 });
  const matDark = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 });
  const matWood = new THREE.MeshStandardMaterial({ color: 0x7c451d, roughness: 0.68 });

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  for (const s of [-1, 1]) {
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.11, 0.18), matSteel);
    boot.position.set(s * 0.11, 0.055, 0.02);
    boot.castShadow = true;
    root.add(boot);
  }

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.34, 16), matArmor);
  torso.position.y = 0.28;
  torso.castShadow = true;
  const trim = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.022, 8, 20), matGold);
  trim.rotation.x = Math.PI / 2;
  trim.position.y = 0.15;
  bodyPivot.add(torso, trim);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.57, 0);
  bodyPivot.add(headPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.175, 20, 16), matSkin);
  head.castShadow = true;
  headPivot.add(head);

  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 10), matDark);
    eye.position.set(s * 0.068, 0.015, 0.156);
    headPivot.add(eye);
  }

  // 頭盔 + 頭燈水晶
  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.205, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
    matSteel
  );
  helmet.position.y = 0.02;
  helmet.castShadow = true;
  const helmetRim = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.022, 8, 24), matGold);
  helmetRim.rotation.x = Math.PI / 2;
  helmetRim.position.y = 0.02;
  const lampGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), matCyanGlow);
  lampGem.position.set(0, 0.11, 0.19);
  headPivot.add(helmet, helmetRim, lampGem);

  // 左手圓盾
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.22, 0.39, 0.02);
  const lSleeve = createCapsuleMesh(0.048, 0.042, 0.15, matArmor, 10);
  lSleeve.position.y = -0.08;
  const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.035, 16), matArmor);
  shield.rotation.x = Math.PI / 2;
  shield.position.set(-0.04, -0.14, 0.08);
  const shieldBoss = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.018, 8, 18), matGold);
  shieldBoss.position.set(-0.04, -0.14, 0.10);
  leftArm.add(lSleeve, shield, shieldBoss);
  bodyPivot.add(leftArm);

  // 右手黃金水晶礦鎬
  const rightArm = new THREE.Group();
  rightArm.position.set(0.22, 0.39, 0.02);
  const rSleeve = createCapsuleMesh(0.048, 0.042, 0.15, matArmor, 10);
  rSleeve.position.y = -0.08;
  const pickaxe = new THREE.Group();
  pickaxe.position.set(0, -0.16, 0.06);
  pickaxe.rotation.x = Math.PI * 0.45;
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.44, 10), matWood);
  handle.position.y = 0.16;
  const headBar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.048, 0.052), matGold);
  headBar.position.y = 0.36;
  const tipL = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.12, 6), matCyanGlow);
  tipL.rotation.z = Math.PI * 0.5;
  tipL.position.set(-0.20, 0.36, 0);
  const tipR = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.12, 6), matCyanGlow);
  tipR.rotation.z = -Math.PI * 0.5;
  tipR.position.set(0.20, 0.36, 0);
  pickaxe.add(handle, headBar, tipL, tipR);
  rightArm.add(rSleeve, pickaxe);
  bodyPivot.add(rightArm);

  let mineTimer = 0;
  let cheerTimer = 0;
  let skillTimer = 0;

  return {
    group: root,
    triggerMine() { mineTimer = 0.46; },
    triggerCheer() { cheerTimer = 0.9; },
    triggerSkill() { skillTimer = 1.15; },
    update(dt, time, danger = 0) {
      if (mineTimer > 0) mineTimer = Math.max(0, mineTimer - dt);
      if (cheerTimer > 0) cheerTimer = Math.max(0, cheerTimer - dt);
      if (skillTimer > 0) skillTimer = Math.max(0, skillTimer - dt);

      root.rotation.y = 0.42;
      bodyPivot.position.y = Math.sin(time * 3.0) * 0.015;
      headPivot.rotation.x = danger > 0.4 ? -0.25 : Math.sin(time * 1.8) * 0.05;
      headPivot.rotation.y = Math.sin(time * 1.1) * 0.12;
      matCyanGlow.emissive.setHex(cheerTimer > 0 ? 0xfacc15 : 0x06b6d4);
      matCyanGlow.emissiveIntensity = skillTimer > 0 ? 3.2 : cheerTimer > 0 ? 2.6 : 1.35 + Math.sin(time * 4) * 0.25;

      if (skillTimer > 0) {
        const p = Math.sin((skillTimer / 1.15) * Math.PI);
        bodyPivot.position.y = p * 0.18;
        rightArm.rotation.set(-2.75, 0, 0.25);
        leftArm.rotation.set(-1.9, 0, -0.3);
      } else if (cheerTimer > 0) {
        const hop = Math.abs(Math.sin(time * 12)) * 0.15;
        bodyPivot.position.y = hop;
        rightArm.rotation.set(-2.45 + Math.sin(time * 16) * 0.3, 0, 0.35);
        leftArm.rotation.set(-2.0, 0, -0.3);
      } else if (mineTimer > 0) {
        const swing = Math.sin((mineTimer / 0.46) * Math.PI * 2);
        rightArm.rotation.set(-1.35 + swing * 1.15, 0, 0.1);
        leftArm.rotation.set(-0.4, 0, -0.15);
      } else {
        rightArm.rotation.set(-0.55 + Math.sin(time * 2.6) * 0.08, 0, 0.18);
        leftArm.rotation.set(-0.25, 0, -0.15);
      }
    }
  };
}

/* ============================================================================
 * 3. 巨型食人藤蔓 Boss 3D 模型（多節帶刺藤蔓、大葉片、張口植物怪頭、撞擊木盾）
 * ========================================================================== */
export function createMonsterVine3D() {
  const THREE = getTHREE();
  const root = new THREE.Group();

  const matStem = new THREE.MeshStandardMaterial({ color: 0x2f9e22, roughness: 0.48, metalness: 0.05 });
  const matLeaf = new THREE.MeshPhysicalMaterial({
    color: 0x56d124, roughness: 0.35, metalness: 0.04, clearcoat: 0.3, side: THREE.DoubleSide
  });
  const matHead = new THREE.MeshPhysicalMaterial({
    color: 0x7e22ce, roughness: 0.36, metalness: 0.08, clearcoat: 0.45
  });
  const matJaw = new THREE.MeshStandardMaterial({ color: 0xbe185d, roughness: 0.45 });
  const matTooth = new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.25 });
  const matWood = new THREE.MeshStandardMaterial({ color: 0x6b3a19, roughness: 0.68 });
  const matIron = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.32, metalness: 0.85 });
  const matFrost = new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc, emissive: 0x0284c7, emissiveIntensity: 0.85, roughness: 0.12,
    clearcoat: 1.0, transparent: true, opacity: 0.72
  });

  // 藤蔓節段 + 葉片
  const segments = [];
  for (let i = 0; i < 7; i++) {
    const seg = new THREE.Group();
    const stem = new THREE.Mesh(new THREE.SphereGeometry(0.24 - i * 0.01, 14, 12), matStem);
    stem.scale.set(1.25, 0.9, 0.9);
    stem.castShadow = true;
    seg.add(stem);

    for (const s of [-1, 1]) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.56, 6), matLeaf);
      leaf.scale.set(1.15, 1.0, 0.22);
      leaf.rotation.z = s * 1.1;
      leaf.rotation.y = s * 0.4;
      leaf.position.set(0, s * 0.26, 0.06);
      leaf.castShadow = true;
      seg.add(leaf);
    }
    root.add(seg);
    segments.push(seg);
  }

  // 食人植物頭 + 撞擊橡木盾
  const headGrp = new THREE.Group();
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 16), matHead);
  cranium.scale.set(1.15, 0.95, 0.95);
  cranium.castShadow = true;
  headGrp.add(cranium);

  const jawPivot = new THREE.Group();
  jawPivot.position.set(0.14, -0.06, 0);
  const lowerJaw = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), matJaw);
  lowerJaw.scale.set(1.2, 0.55, 0.9);
  lowerJaw.position.set(0.12, -0.08, 0);
  jawPivot.add(lowerJaw);
  for (let i = 0; i < 3; i++) {
    const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.09, 6), matTooth);
    tooth.position.set(0.12 + i * 0.08, 0.01, (i % 2 === 0 ? 1 : -1) * 0.07);
    jawPivot.add(tooth);
  }
  headGrp.add(jawPivot);

  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), matTooth);
    eye.position.set(0.05, 0.16, s * 0.16);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 10), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
    pupil.position.set(0.09, 0.16, s * 0.20);
    headGrp.add(eye, pupil);
  }

  // 橡木鐵釘撞擊盾
  const shield = new THREE.Group();
  shield.position.set(0.42, -0.04, 0);
  const plank = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 0.72), matWood);
  plank.castShadow = true;
  shield.add(plank);
  for (let y = -0.32; y <= 0.32; y += 0.32) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.74), matIron);
    band.position.y = y;
    shield.add(band);
  }
  headGrp.add(shield);

  // 皇家冰封水晶外殼
  const frostShell = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), matFrost);
    crystal.scale.set(1.2, 1.5, 1.0);
    crystal.position.set(-i * 0.30, (i % 2) * 0.12, 0.12);
    crystal.rotation.set(i, i * 0.7, 0.3);
    frostShell.add(crystal);
  }
  frostShell.visible = false;
  headGrp.add(frostShell);

  root.add(headGrp);

  return {
    group: root,
    update({ time = 0, fillNow = 0.5, inflowActive = false, frozenRatio = 0, recoil = 0 }) {
      const frozen = frozenRatio > 0.02;
      frostShell.visible = frozen;
      const pushPulse = (inflowActive && !frozen) ? Math.max(0, Math.sin(time * 3.4)) * 0.18 : 0;
      const reach = 1.65 + Math.min(1, fillNow) * 1.15 + pushPulse - recoil * 0.75;

      // 定位：由左上方洞口向右下方彎入碎石通道
      const baseX = -2.25;
      const baseY = 6.18;
      for (let i = 0; i < segments.length; i++) {
        const u = i / (segments.length - 1);
        const sway = frozen ? 0 : Math.sin(time * 2.5 - i * 0.55) * 0.06;
        const sx = baseX + u * reach;
        const sy = baseY - u * (reach * 0.44) + sway;
        segments[i].position.set(sx, sy, 0.15);
        segments[i].rotation.z = -0.42 + sway * 0.4;
      }

      const endX = baseX + reach;
      const endY = baseY - reach * 0.44;
      headGrp.position.set(endX, endY, 0.18);
      headGrp.rotation.z = -0.42 + (recoil * 0.35);
      jawPivot.rotation.z = frozen ? -0.08 : -0.24 - Math.abs(Math.sin(time * 4.5)) * 0.25;
    }
  };
}

/* ============================================================================
 * 4. 即時旋轉 3D 立體圖形模型（三角柱..六角柱、三角錐..六角錐、圓柱、圓錐、球體、正方體）
 * ========================================================================== */
const SHAPE_COLORS = {
  prism3: 0x38bdf8, prism4: 0xf59e0b, prism5: 0x34d399, prism6: 0xa78bfa,
  pyr3: 0xfb7185,   pyr4: 0xfbbf24,   pyr5: 0x2dd4bf,   pyr6: 0x818cf8,
  cylinder: 0x60a5fa, cone: 0xf97316, sphere: 0xef4444, cube: 0x10b981
};

export function createSolidShapeMesh(shapeKey) {
  const THREE = getTHREE();
  const grp = new THREE.Group();
  const color = SHAPE_COLORS[shapeKey] || 0x38bdf8;
  const isRound = shapeKey === 'cylinder' || shapeKey === 'cone' || shapeKey === 'sphere';

  const mat = new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.25,
    metalness: 0.08,
    clearcoat: 0.65,
    clearcoatRoughness: 0.15,
    flatShading: !isRound
  });
  const edgeMat = new THREE.LineBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.85 });

  let geom;
  if (shapeKey === 'cube') {
    geom = new THREE.BoxGeometry(0.30, 0.30, 0.30);
  } else if (shapeKey === 'cylinder') {
    geom = new THREE.CylinderGeometry(0.16, 0.16, 0.34, 24);
  } else if (shapeKey === 'cone') {
    geom = new THREE.ConeGeometry(0.18, 0.36, 24);
  } else if (shapeKey === 'sphere') {
    geom = new THREE.SphereGeometry(0.19, 22, 18);
  } else if (shapeKey.startsWith('prism')) {
    const n = Number(shapeKey.slice(5)) || 4;
    geom = new THREE.CylinderGeometry(0.18, 0.18, 0.32, n);
  } else if (shapeKey.startsWith('pyr')) {
    const n = Number(shapeKey.slice(3)) || 4;
    geom = new THREE.ConeGeometry(0.20, 0.36, n);
  } else {
    geom = new THREE.BoxGeometry(0.28, 0.28, 0.28);
  }

  const mesh = new THREE.Mesh(geom, mat);
  grp.add(mesh);

  if (shapeKey === 'sphere') {
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xfff8dc, transparent: true, opacity: 0.65 });
    const eq = new THREE.Mesh(new THREE.TorusGeometry(0.194, 0.009, 6, 28), ringMat);
    eq.rotation.x = Math.PI * 0.5;
    const mer = new THREE.Mesh(new THREE.TorusGeometry(0.194, 0.008, 6, 28), ringMat);
    grp.add(eq, mer);
  } else {
    const threshold = isRound ? 28 : 10;
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geom, threshold), edgeMat);
    grp.add(edges);
  }

  grp.rotation.set(0.38, 0.45, 0.08);
  return grp;
}
