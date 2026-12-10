// True 3D Three.js r128 Mountain Mud-Pit Tug-of-War Arena
export function createArena(canvas) {
  const THREE = typeof window !== 'undefined' ? window.THREE : null;
  if (!THREE || !canvas) {
    return () => {};
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance'
    });
  } catch {
    return () => {};
  }

  renderer.setClearColor(0x1b3654);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  // Adaptive DPR Governor
  const dprTiers = [Math.min(2, window.devicePixelRatio || 1), 1.35, 1.0];
  let dprIdx = 0;
  renderer.setPixelRatio(dprTiers[0]);
  let fpsTime = 0;
  let fpsFrames = 0;

  // Studio PMREM reflection
  let studioRT = null;
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x162b46);
    const skyLightMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(20, 20),
      new THREE.MeshBasicMaterial({ color: 0xffe8b8, side: THREE.DoubleSide })
    );
    skyLightMesh.position.set(0, 10, 0);
    skyLightMesh.rotation.x = Math.PI / 2;
    envScene.add(skyLightMesh);
    studioRT = pmrem.fromScene(envScene, 0.04);
    pmrem.dispose();
    skyLightMesh.geometry.dispose();
    skyLightMesh.material.dispose();
  } catch {
    studioRT = null;
  }

  const scene = new THREE.Scene();
  const daySky = new THREE.Color(0x2a547a);
  const fastSky = new THREE.Color(0x4b2220);
  scene.background = daySky.clone();
  scene.fog = new THREE.FogExp2(0x264b6e, 0.016);
  if (studioRT) scene.environment = studioRT.texture;

  const camera = new THREE.PerspectiveCamera(42, 1, 0.2, 180);
  camera.position.set(0, 4.6, 12.2);
  camera.lookAt(0, 1.15, 0);

  // Lights
  const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x3b2f2a, 1.05);
  const sun = new THREE.DirectionalLight(0xfff1d0, 1.9);
  sun.position.set(7, 14, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 8, bottom: -6, near: 2, far: 40 });
  const fxLight = new THREE.PointLight(0xfde047, 0, 16);
  fxLight.position.set(0, 3.2, 1.5);
  scene.add(hemi, sun, fxLight);

  // Arena Deck & Team Zones
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x6b6057, roughness: 0.78, metalness: 0.08 });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(16, 1.2, 7.6), deckMat);
  deck.position.set(0, -0.6, 0);
  deck.receiveShadow = true;
  scene.add(deck);

  const blueZoneMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    roughness: 0.72,
    transparent: true,
    opacity: 0.22
  });
  const blueZone = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 6.2), blueZoneMat);
  blueZone.rotation.x = -Math.PI / 2;
  blueZone.position.set(-4.3, 0.015, 0);
  blueZone.receiveShadow = true;

  const orangeZoneMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    roughness: 0.72,
    transparent: true,
    opacity: 0.22
  });
  const orangeZone = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 6.2), orangeZoneMat);
  orangeZone.rotation.x = -Math.PI / 2;
  orangeZone.position.set(4.3, 0.015, 0);
  orangeZone.receiveShadow = true;
  scene.add(blueZone, orangeZone);

  // Center Mud Pit
  const mudRim = new THREE.Mesh(
    new THREE.TorusGeometry(1.38, 0.14, 10, 28),
    new THREE.MeshStandardMaterial({ color: 0x452b18, roughness: 0.85 })
  );
  mudRim.rotation.x = Math.PI / 2;
  mudRim.position.set(0, 0.03, 0);

  const mudPool = new THREE.Mesh(
    new THREE.CylinderGeometry(1.34, 1.34, 0.08, 28),
    new THREE.MeshPhysicalMaterial({
      color: 0x3f2312,
      roughness: 0.18,
      metalness: 0.05,
      clearcoat: 0.85
    })
  );
  mudPool.position.set(0, 0.01, 0);
  mudPool.receiveShadow = true;
  scene.add(mudRim, mudPool);

  const mudBubbles = [];
  const bubbleMat = new THREE.MeshPhysicalMaterial({ color: 0x5c3419, roughness: 0.2, clearcoat: 0.9 });
  const bubbleGeo = new THREE.SphereGeometry(0.12, 10, 8);
  for (let i = 0; i < 6; i++) {
    const b = new THREE.Mesh(bubbleGeo, bubbleMat);
    b.position.set(Math.cos(i * 1.1) * 0.7, 0.04, Math.sin(i * 1.4) * 0.55);
    scene.add(b);
    mudBubbles.push({ mesh: b, phase: i * 1.05 });
  }

  // Golden Double-Pull Beacon above mud pit
  const goldenGrp = new THREE.Group();
  goldenGrp.position.set(0, 2.55, -0.4);
  goldenGrp.visible = false;
  const goldCrystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.45, 0),
    new THREE.MeshPhysicalMaterial({
      color: 0xfde047,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.35,
      roughness: 0.1,
      metalness: 0.4,
      clearcoat: 1.0
    })
  );
  const goldHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.68, 0.05, 8, 24),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  goldenGrp.add(goldCrystal, goldHalo);
  scene.add(goldenGrp);

  // Rear Wooden Fence & Team Flags
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x573b26, roughness: 0.8 });
  const postGeo = new THREE.BoxGeometry(0.16, 1.05, 0.16);
  const flagGeo = new THREE.ConeGeometry(0.28, 0.65, 4);
  flagGeo.rotateZ(-Math.PI / 2);
  const blueFlagMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.45 });
  const orangeFlagMat = new THREE.MeshStandardMaterial({ color: 0xfb923c, roughness: 0.45 });
  const flags = [];
  for (let i = -6; i <= 6; i++) {
    const px = i * 1.2;
    const post = new THREE.Mesh(postGeo, woodMat);
    post.position.set(px, 0.52, -3.45);
    scene.add(post);
    if (i !== 0 && i % 2 === 0) {
      const flag = new THREE.Mesh(flagGeo, i < 0 ? blueFlagMat : orangeFlagMat);
      flag.position.set(px + (i < 0 ? 0.3 : -0.3), 0.92, -3.45);
      if (i > 0) flag.rotation.y = Math.PI;
      scene.add(flag);
      flags.push(flag);
    }
  }
  const railBar = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.12, 0.12), woodMat);
  railBar.position.set(0, 0.76, -3.45);
  scene.add(railBar);

  // Distant Snow Mountain Peaks & Clouds
  const mtnMat = new THREE.MeshStandardMaterial({ color: 0x334e6b, roughness: 0.85, flatShading: true });
  const snowCapMat = new THREE.MeshStandardMaterial({ color: 0xe2eef8, roughness: 0.55, flatShading: true });
  const peakSpecs = [
    [-14, -18, 9, 13],
    [-6, -24, 11, 16],
    [4, -22, 10, 14.5],
    [14, -19, 8.5, 12.5]
  ];
  for (const [px, pz, rad, h] of peakSpecs) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 7), mtnMat);
    m.position.set(px, h * 0.5 - 3.2, pz);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.42, h * 0.4, 7), snowCapMat);
    cap.position.set(px, h * 0.8 - 3.2, pz);
    scene.add(m, cap);
  }

  const clouds = [];
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9, transparent: true, opacity: 0.9 });
  const cloudSphere = new THREE.SphereGeometry(0.9, 10, 8);
  for (let i = 0; i < 6; i++) {
    const cg = new THREE.Group();
    for (const [ox, oy, sc] of [[-0.8, 0, 0.8], [0, 0.25, 1.05], [0.85, -0.05, 0.78]]) {
      const s = new THREE.Mesh(cloudSphere, cloudMat);
      s.position.set(ox, oy, 0);
      s.scale.setScalar(sc);
      cg.add(s);
    }
    cg.position.set(-14 + i * 5.6, 5.2 + (i % 3) * 0.9, -12 - (i % 2) * 5);
    scene.add(cg);
    clouds.push({ grp: cg, speed: 0.25 + (i % 3) * 0.12 });
  }

  // Create Articulated 3D Tug-of-War Character (supports Human Squad OR Metal CPU Robot mode)
  function createPuller(side, index) {
    const isBlue = side < 0;
    const root = new THREE.Group();
    const tiltPivot = new THREE.Group();
    root.add(tiltPivot);

    const armorMat = new THREE.MeshPhysicalMaterial({
      color: isBlue ? 0x0284c7 : 0xea580c,
      roughness: 0.32,
      metalness: 0.35,
      clearcoat: 0.65
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: isBlue ? 0x7dd3fc : 0xfed7aa,
      roughness: 0.28,
      metalness: 0.6
    });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xfcd5b5, roughness: 0.55 });
    const bootMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    const ledMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

    // Legs & Boots
    for (const lz of [-0.14, 0.14]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.09, 0.44, 10), armorMat);
      leg.position.set(side < 0 ? 0.08 : -0.08, 0.24, lz);
      leg.castShadow = true;
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.18), bootMat);
      boot.position.set(side < 0 ? 0.13 : -0.13, 0.07, lz);
      tiltPivot.add(leg, boot);
    }

    // Torso
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.62, 12), armorMat);
    torso.position.y = 0.72;
    torso.castShadow = true;
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.1, 12), trimMat);
    belt.position.y = 0.52;
    tiltPivot.add(torso, belt);

    // Head Group
    const headGrp = new THREE.Group();
    headGrp.position.set(0, 1.24, 0);
    tiltPivot.add(headGrp);

    const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 14), skinMat);
    headSphere.castShadow = true;
    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.275, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
      armorMat
    );
    helmet.position.y = 0.02;
    const faceDir = side < 0 ? 1 : -1;
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), eyeMat);
    eyeL.position.set(faceDir * 0.22, 0.02, -0.08);
    const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), eyeMat);
    eyeR.position.set(faceDir * 0.22, 0.02, 0.08);

    // CPU Robot parts (visible only in single-player CPU mode on orange team)
    const botVisor = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.34), ledMat);
    botVisor.position.set(faceDir * 0.21, 0.02, 0);
    botVisor.visible = false;
    const botAntenna = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.24, 6), trimMat);
    botAntenna.position.set(0, 0.36, 0);
    const botTip = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), ledMat);
    botTip.position.set(0, 0.49, 0);
    botAntenna.visible = false;
    botTip.visible = false;

    headGrp.add(headSphere, helmet, eyeL, eyeR, botVisor, botAntenna, botTip);

    // Arms reaching toward rope
    const armsGrp = new THREE.Group();
    armsGrp.position.set(faceDir * 0.2, 0.82, 0);
    for (const az of [-0.19, 0.19]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.48, 8), trimMat);
      arm.rotation.z = Math.PI / 2;
      arm.position.set(faceDir * 0.18, 0, az * 0.55);
      armsGrp.add(arm);
    }
    tiltPivot.add(armsGrp);

    // Floor Streak Aura Ring
    const auraMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide
    });
    const aura = new THREE.Mesh(new THREE.RingGeometry(0.38, 0.56, 22), auraMat);
    aura.rotation.x = -Math.PI / 2;
    aura.position.y = 0.03;
    root.add(aura);

    return {
      side,
      index,
      root,
      tiltPivot,
      headSphere,
      armorMat,
      skinMat,
      eyeL,
      eyeR,
      botVisor,
      botAntenna,
      botTip,
      ledMat,
      auraMat
    };
  }

  const pullers = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const p = createPuller(side, i);
      scene.add(p.root);
      pullers.push(p);
    }
  }

  // Segmented 3D Braided Rope + Center Knot
  const ROPE_SEGS = 18;
  const ropeSegGeo = new THREE.CylinderGeometry(0.068, 0.068, 1, 10);
  ropeSegGeo.rotateZ(Math.PI / 2);
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xd9a76a, roughness: 0.72 });
  const ropeSegs = [];
  for (let i = 0; i < ROPE_SEGS; i++) {
    const seg = new THREE.Mesh(ropeSegGeo, ropeMat);
    seg.castShadow = true;
    scene.add(seg);
    ropeSegs.push(seg);
  }

  const knotGrp = new THREE.Group();
  const knotCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.35 })
  );
  const knotRibbon = new THREE.Mesh(
    new THREE.ConeGeometry(0.16, 0.52, 4),
    new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.4 })
  );
  knotRibbon.position.y = -0.3;
  knotGrp.add(knotCore, knotRibbon);
  scene.add(knotGrp);

  // Dust / Mud Splash / Victory Confetti Particles
  const particles = [];
  const pGeo = new THREE.OctahedronGeometry(0.11, 0);
  for (let i = 0; i < 56; i++) {
    const mat = new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 1 });
    const mesh = new THREE.Mesh(pGeo, mat);
    mesh.visible = false;
    scene.add(mesh);
    particles.push({ mesh, mat, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.6, gravity: 10 });
  }

  function spawnParticles(x, y, z, colors, count, power = 1, gravity = 10) {
    let spawned = 0;
    for (const p of particles) {
      if (p.mesh.visible) continue;
      const ang = Math.random() * Math.PI * 2;
      const spd = (1.6 + Math.random() * 4.2) * power;
      p.mesh.visible = true;
      p.mesh.position.set(x, y, z);
      p.mat.color.setHex(colors[spawned % colors.length]);
      p.mat.opacity = 1;
      p.vx = Math.cos(ang) * spd;
      p.vy = (1.8 + Math.random() * 3.8) * power;
      p.vz = Math.sin(ang) * spd * 0.7;
      p.life = 0;
      p.maxLife = 0.55 + Math.random() * 0.35;
      p.gravity = gravity;
      if (++spawned >= count) break;
    }
  }

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let goal = 0;
  let position = 0;
  let impulse = 0;
  let over = false;
  let winner = 0;
  let stateOpts = { fast: false, golden: false, blueStreak: 0, orangeStreak: 0, cpuBot: null };
  let oldW = 0;
  let oldH = 0;
  let lastNow = performance.now();
  let splashDone = false;

  function mapVisualPos(raw) {
    return 2.85 * Math.tanh(raw / 4.5);
  }

  function applyCpuAppearance(botId) {
    const botPalette = {
      bot_easy: { body: 0x64748b, led: 0x38bdf8 },
      bot_mid: { body: 0xf59e0b, led: 0x67e8f9 },
      bot_hard: { body: 0xbe123c, led: 0xfef08a }
    }[botId];

    for (const p of pullers) {
      if (p.side < 0) continue;
      const isCpu = !!botPalette;
      p.eyeL.visible = !isCpu;
      p.eyeR.visible = !isCpu;
      p.botVisor.visible = isCpu;
      p.botAntenna.visible = isCpu;
      p.botTip.visible = isCpu;
      if (isCpu) {
        p.armorMat.color.setHex(botPalette.body);
        p.armorMat.metalness = 0.78;
        p.skinMat.color.setHex(0x334155);
        p.ledMat.color.setHex(botPalette.led);
      } else {
        p.armorMat.color.setHex(0xea580c);
        p.armorMat.metalness = 0.35;
        p.skinMat.color.setHex(0xfcd5b5);
      }
    }
  }

  function renderFrame(now) {
    requestAnimationFrame(renderFrame);
    if (document.hidden) {
      lastNow = now;
      return;
    }
    const dt = Math.min(0.06, Math.max(0.001, (now - lastNow) / 1000));
    lastNow = now;

    // Adaptive FPS check
    fpsTime += dt;
    fpsFrames += 1;
    if (fpsTime >= 1.5) {
      const fps = fpsFrames / fpsTime;
      fpsTime = 0;
      fpsFrames = 0;
      if (fps < 50 && dprIdx + 1 < dprTiers.length) {
        dprIdx += 1;
        renderer.setPixelRatio(dprTiers[dprIdx]);
      }
    }

    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (w && h && (w !== oldW || h !== oldH)) {
      oldW = w;
      oldH = h;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.fov = camera.aspect < 1.35 ? 46 : 38;
      camera.updateProjectionMatrix();
    }

    const still = motion.matches;
    const t = still ? 0 : now / 1000;
    impulse *= Math.exp(-dt * 2.8);
    position = still ? goal : position + (goal - position) * (1 - Math.exp(-dt * 5.2));

    // Sky & lighting mood for Fast Phase (Q11-Q20)
    const targetSky = stateOpts.fast && !over ? fastSky : daySky;
    scene.background.lerp(targetSky, Math.min(1, dt * 3));
    scene.fog.color.copy(scene.background);

    // Camera slight zoom during fast phase or impulse
    const targetCamZ = (stateOpts.fast && !over ? 11.1 : 12.2) - (still ? 0 : impulse * 0.45);
    camera.position.z += (targetCamZ - camera.position.z) * Math.min(1, dt * 5);
    camera.lookAt(position * 0.18, 1.15, 0);

    // Clouds & Flags & Mud Bubbles
    clouds.forEach((c) => {
      c.grp.position.x += c.speed * dt;
      if (c.grp.position.x > 17) c.grp.position.x = -17;
    });
    flags.forEach((f, idx) => {
      f.rotation.x = Math.sin(t * 4.5 + idx) * 0.16;
    });
    mudBubbles.forEach((b) => {
      const cycle = ((t * 0.8 + b.phase) % 1);
      b.mesh.scale.setScalar(0.4 + Math.sin(cycle * Math.PI) * 0.9);
      b.mesh.position.y = 0.02 + Math.sin(cycle * Math.PI) * 0.08;
    });

    // Golden round crystal
    goldenGrp.visible = !!(stateOpts.golden && !over);
    if (goldenGrp.visible) {
      goldCrystal.rotation.y = t * 2.4;
      goldHalo.rotation.x = t * 1.8;
      goldHalo.rotation.y = t * 1.3;
      goldenGrp.position.y = 2.55 + Math.sin(t * 3.5) * 0.14;
    }

    // Update 3D Pullers
    for (const p of pullers) {
      const baseDist = 1.65 + p.index * 1.25;
      const px = position + p.side * baseDist;
      const isWinSide = over && (winner === p.side || winner === 0);
      const isLoseSide = over && winner !== 0 && winner !== p.side;
      const teamStreak = p.side < 0 ? (stateOpts.blueStreak || 0) : (stateOpts.orangeStreak || 0);

      let py = 0;
      let leanZ = -p.side * (0.14 + Math.sin(t * 4.2 + p.index * 0.6) * 0.05 + impulse * 0.18);
      let rotX = 0;
      if (isWinSide && !still) {
        py = Math.abs(Math.sin(t * 7.2 + p.index * 0.8)) * 0.42;
        leanZ = 0;
      } else if (isLoseSide) {
        // Front puller faceplants humorously into the central mud pit!
        if (p.index === 0) {
          py = -0.35;
          leanZ = p.side * 1.22;
          rotX = Math.sin(t * 9) * 0.12;
        } else {
          leanZ = p.side * 0.32;
        }
      }

      p.root.position.set(px, py, (p.index - 1) * 0.12);
      p.tiltPivot.rotation.set(rotX, 0, leanZ);
      p.auraMat.opacity = teamStreak >= 3 && !over ? 0.55 + Math.sin(t * 8) * 0.3 : 0;
    }

    if (over && !splashDone && winner !== 0) {
      splashDone = true;
      spawnParticles(0, 0.3, 0, [0x5c3419, 0x3f2312, 0x78350f], 18, 1.15, 11);
      const winColors = winner < 0 ? [0x38bdf8, 0xfde047, 0xe0f2fe] : [0xfb923c, 0xfde047, 0xfed7aa];
      spawnParticles(winner < 0 ? -3.0 : 3.0, 2.8, 0, winColors, 32, 1.2, 4.5);
    }

    // Update 3D Segmented Rope
    const ropeLeftX = position - 4.05;
    const ropeRightX = position + 4.05;
    const ropeEndY = 0.82;
    const sag = Math.max(0.02, 0.16 - impulse * 0.13);
    for (let i = 0; i < ROPE_SEGS; i++) {
      const u0 = i / ROPE_SEGS;
      const u1 = (i + 1) / ROPE_SEGS;
      const x0 = ropeLeftX + (ropeRightX - ropeLeftX) * u0;
      const x1 = ropeLeftX + (ropeRightX - ropeLeftX) * u1;
      const y0 = ropeEndY - Math.sin(u0 * Math.PI) * sag;
      const y1 = ropeEndY - Math.sin(u1 * Math.PI) * sag;
      const seg = ropeSegs[i];
      const len = Math.hypot(x1 - x0, y1 - y0);
      seg.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5, 0);
      seg.scale.set(len * 1.04, 1, 1);
      seg.rotation.z = Math.atan2(y1 - y0, x1 - x0);
    }

    knotGrp.position.set(position, ropeEndY - sag, 0);
    knotGrp.rotation.z = Math.sin(t * 4) * 0.15;

    // Particles
    for (const pt of particles) {
      if (!pt.mesh.visible) continue;
      pt.life += dt;
      if (pt.life >= pt.maxLife) {
        pt.mesh.visible = false;
        continue;
      }
      pt.vy -= pt.gravity * dt;
      pt.mesh.position.x += pt.vx * dt;
      pt.mesh.position.y += pt.vy * dt;
      pt.mesh.position.z += pt.vz * dt;
      pt.mesh.rotation.x += 7 * dt;
      pt.mesh.rotation.y += 5 * dt;
      pt.mat.opacity = 1 - pt.life / pt.maxLife;
    }

    if (fxLight.intensity > 0.02) fxLight.intensity *= Math.exp(-dt * 6);
    else fxLight.intensity = 0;

    renderer.render(scene, camera);
  }

  requestAnimationFrame(renderFrame);

  return (rawPosition, finished = false, matchWinner = 0, opts = {}) => {
    const nextGoal = mapVisualPos(rawPosition);
    const changed = nextGoal !== goal;
    impulse = changed ? (opts.powerPull ? 1.45 : 1.0) : 0.22;
    goal = nextGoal;
    over = finished;
    winner = matchWinner;
    stateOpts = { ...stateOpts, ...opts };
    applyCpuAppearance(stateOpts.cpuBot || null);
    if (!finished) splashDone = false;

    if (changed && !motion.matches) {
      const burstX = opts.pullDir < 0 ? -2.4 : opts.pullDir > 0 ? 2.4 : 0;
      const burstCol = opts.powerPull ? [0xfde047, 0xfb923c, 0x38bdf8] : [0xa88b73, 0x785a40];
      spawnParticles(position + burstX, 0.2, 0.2, burstCol, opts.powerPull ? 18 : 8, opts.powerPull ? 1.2 : 0.8, 10);
      if (opts.powerPull) {
        fxLight.color.setHex(0xfde047);
        fxLight.intensity = 3.5;
      }
    }
  };
}
