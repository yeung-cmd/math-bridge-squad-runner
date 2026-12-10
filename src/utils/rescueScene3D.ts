import { createAdaptiveGovernor, createStudioEnvironment } from './loadThree';
import type { Defense } from './rescueDefense';

export interface RescueRenderState {
  elapsed: number;
  lane: number;
  team: number;
  charge: number | null;
  layers: number;
  defense: Defense;
  isBossWave: boolean;
  ultShockwaveSeq: number;
  reduced: boolean;
}

export interface RescueSceneController {
  resize: (width: number, height: number) => void;
  render: (state: RescueRenderState, dtSec: number) => void;
  triggerUltimate: () => void;
  triggerHitFeedback: (isCorrect: boolean) => void;
  dispose: () => void;
}

const MAX_MONSTERS = 48;
const MAX_BOLTS = 30;
const MAX_SHARDS = 42;

export function createRescueScene3D(THREE: any, canvas: HTMLCanvasElement): RescueSceneController {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance'
  });
  renderer.setClearColor(0x081326);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const governor = createAdaptiveGovernor(renderer);
  const studio = createStudioEnvironment(THREE, renderer);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x081326);
  scene.fog = new THREE.FogExp2(0x0b1c36, 0.0155);
  if (studio.envMap) scene.environment = studio.envMap;

  const camera = new THREE.PerspectiveCamera(48, 1, 0.2, 220);
  camera.position.set(0, 7.8, 15.8);
  camera.lookAt(0, 1.8, -6);

  const hemi = new THREE.HemisphereLight(0xccfbf1, 0x1e293b, 1.0);
  const dir = new THREE.DirectionalLight(0xe0f2fe, 1.75);
  dir.position.set(-9, 17, 11);
  dir.castShadow = true;
  dir.shadow.mapSize.set(1024, 1024);
  Object.assign(dir.shadow.camera, { left: -14, right: 14, top: 18, bottom: -18, near: 2, far: 60 });
  const fxLight = new THREE.PointLight(0x2dd4bf, 0, 24);
  fxLight.position.set(0, 3.8, 3);
  scene.add(hemi, dir, fxLight);

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(res: T): T => {
    disposables.push(res);
    return res;
  };

  // Starfield sky
  const starPos = new Float32Array(260 * 3);
  for (let i = 0; i < 260; i++) {
    starPos[i * 3] = Math.sin(i * 33.7) * 78;
    starPos[i * 3 + 1] = 8 + ((i * 21.3) % 38);
    starPos[i * 3 + 2] = -20 - ((i * 29.1) % 75);
  }
  const starGeo = track(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = track(new THREE.PointsMaterial({ color: 0xa5f3fc, size: 0.3, transparent: true, opacity: 0.9 }));
  scene.add(new THREE.Points(starGeo, starMat));

  // Canyon glowing abyss & floating crystal islands
  const abyssGeo = track(new THREE.PlaneGeometry(180, 160));
  abyssGeo.rotateX(-Math.PI / 2);
  const abyssMat = track(new THREE.MeshStandardMaterial({ color: 0x061529, roughness: 0.35, metalness: 0.45 }));
  const abyss = new THREE.Mesh(abyssGeo, abyssMat);
  abyss.position.set(0, -3.4, -26);
  scene.add(abyss);

  const crystalMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x0ea5e9,
      emissive: 0x0f766e,
      emissiveIntensity: 0.6,
      roughness: 0.14,
      clearcoat: 1.0
    })
  );
  const rockMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75, metalness: 0.15 }));
  const floatingPillars: any[] = [];
  for (let i = 0; i < 10; i++) {
    const grp = new THREE.Group();
    const side = i % 2 === 0 ? -1 : 1;
    const base = new THREE.Mesh(track(new THREE.CylinderGeometry(1.1, 0.3, 3.6, 7)), rockMat);
    const spire = new THREE.Mesh(track(new THREE.ConeGeometry(0.75, 2.2, 6)), crystalMat);
    spire.position.y = 2.6;
    grp.add(base, spire);
    grp.position.set(side * (7.5 + (i % 3) * 3.2), -0.6 + (i % 4) * 1.1, 4 - Math.floor(i / 2) * 11);
    scene.add(grp);
    floatingPillars.push(grp);
  }

  // Causeway Energy Bridge
  const deckGeo = track(new THREE.BoxGeometry(7.2, 0.65, 86));
  const deckMat = track(new THREE.MeshStandardMaterial({ color: 0x1e3252, roughness: 0.4, metalness: 0.35 }));
  const deck = new THREE.Mesh(deckGeo, deckMat);
  deck.position.set(0, -0.35, -24);
  deck.receiveShadow = true;
  scene.add(deck);

  const railMat = track(new THREE.MeshStandardMaterial({ color: 0x2dd4bf, emissive: 0x0d9488, emissiveIntensity: 0.45 }));
  for (const s of [-1, 1]) {
    const strip = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 0.2, 86)), railMat);
    strip.position.set(s * 3.6, 0.08, -24);
    scene.add(strip);
  }

  // True 3D 5-Tier Rotating Crystal Lighthouse at bridge rear-left/center edge
  const lighthouseGrp = new THREE.Group();
  lighthouseGrp.position.set(-4.8, 0, 8.6);
  scene.add(lighthouseGrp);

  const towerBaseMat = track(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.72 }));
  const towerCoreMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.6 }));
  const pedestal = new THREE.Mesh(track(new THREE.CylinderGeometry(1.4, 1.7, 1.3, 8)), towerBaseMat);
  pedestal.position.y = 0.65;
  const spine = new THREE.Mesh(track(new THREE.CylinderGeometry(0.65, 0.85, 6.2, 12)), towerCoreMat);
  spine.position.y = 3.8;
  lighthouseGrp.add(pedestal, spine);

  const tierRings: Array<{ ring: any; mat: any }> = [];
  for (let i = 0; i < 5; i++) {
    const mat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0x334155,
        emissive: 0x0f766e,
        emissiveIntensity: 0.08,
        roughness: 0.14,
        metalness: 0.2,
        clearcoat: 1.0
      })
    );
    const ring = new THREE.Mesh(track(new THREE.TorusGeometry(0.92 - i * 0.05, 0.18, 8, 18)), mat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 1.85 + i * 0.88;
    lighthouseGrp.add(ring);
    tierRings.push({ ring, mat });
  }

  const beaconMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x5eead4,
      emissive: 0x2dd4bf,
      emissiveIntensity: 1.4,
      roughness: 0.08,
      clearcoat: 1.0
    })
  );
  const beaconGem = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.7, 0)), beaconMat);
  beaconGem.position.y = 6.95;
  const coneBeamMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x5eead4,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  const beaconCone = new THREE.Mesh(track(new THREE.ConeGeometry(2.6, 12, 16, 1, true)), coneBeamMat);
  beaconCone.rotation.x = Math.PI / 2;
  beaconCone.position.set(0, 0, -6);
  const beaconPivot = new THREE.Group();
  beaconPivot.position.y = 6.95;
  beaconPivot.add(beaconCone);
  lighthouseGrp.add(beaconGem, beaconPivot);

  // Skyward finale charge beam
  const skyBeamMat = track(
    new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0, depthWrite: false })
  );
  const skyBeam = new THREE.Mesh(track(new THREE.CylinderGeometry(0.55, 1.1, 24, 16)), skyBeamMat);
  skyBeam.position.y = 18;
  lighthouseGrp.add(skyBeam);

  // Base Energy Shield Dome in front of Robot Captain
  const shieldMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.45,
      roughness: 0.1,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  const shieldDome = new THREE.Mesh(
    track(new THREE.SphereGeometry(3.8, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.46)),
    shieldMat
  );
  shieldDome.position.set(0, 0, 6.8);
  shieldDome.scale.set(1.05, 0.72, 0.52);
  scene.add(shieldDome);

  // 3D Robot Captain & Wingmen
  const captainGrp = new THREE.Group();
  captainGrp.position.set(0, 0.55, 6.2);
  scene.add(captainGrp);

  const botBodyMat = track(
    new THREE.MeshPhysicalMaterial({ color: 0x2dd4bf, roughness: 0.22, metalness: 0.55, clearcoat: 0.8 })
  );
  const botVisorMat = track(new THREE.MeshBasicMaterial({ color: 0xfef08a }));
  const botDarkMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.7 }));

  const capBody = new THREE.Mesh(track(new THREE.CylinderGeometry(0.42, 0.52, 0.9, 16)), botBodyMat);
  const capHead = new THREE.Mesh(track(new THREE.SphereGeometry(0.42, 18, 14)), botBodyMat);
  capHead.position.y = 0.64;
  const capVisor = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.20, 0.26)), botVisorMat);
  capVisor.position.set(0, 0.65, -0.30);
  const capRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.62, 0.055, 8, 24)), botVisorMat);
  capRing.rotation.x = Math.PI / 2;
  capRing.position.y = -0.35;
  captainGrp.add(capBody, capHead, capVisor, capRing);

  const wingmen: any[] = [];
  for (const side of [-1, 1]) {
    const wg = new THREE.Group();
    const wb = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.28, 0.55, 12)), botBodyMat);
    const wh = new THREE.Mesh(track(new THREE.SphereGeometry(0.25, 12, 10)), botDarkMat);
    wh.position.y = 0.40;
    const wEye = new THREE.Mesh(track(new THREE.SphereGeometry(0.09, 8, 8)), botVisorMat);
    wEye.position.set(0, 0.42, -0.22);
    wg.add(wb, wh, wEye);
    wg.position.set(side * 1.1, -0.1, 0.65);
    captainGrp.add(wg);
    wingmen.push(wg);
  }

  // 3D Armored Monster Swarm Pool
  const monsterArmorMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xa855f7,
      emissive: 0x4c1d95,
      emissiveIntensity: 0.45,
      roughness: 0.3,
      metalness: 0.45,
      clearcoat: 0.5
    })
  );
  const monsterEyeMat = track(new THREE.MeshBasicMaterial({ color: 0xfb7185 }));
  const mCoreGeo = track(new THREE.IcosahedronGeometry(0.38, 0));
  const mHornGeo = track(new THREE.ConeGeometry(0.11, 0.34, 6));
  const mEyeGeo = track(new THREE.SphereGeometry(0.08, 8, 8));

  const monsterPool: any[] = [];
  for (let i = 0; i < MAX_MONSTERS; i++) {
    const grp = new THREE.Group();
    const core = new THREE.Mesh(mCoreGeo, monsterArmorMat);
    const hornL = new THREE.Mesh(mHornGeo, monsterEyeMat);
    hornL.position.set(-0.22, 0.34, 0);
    hornL.rotation.z = 0.35;
    const hornR = new THREE.Mesh(mHornGeo, monsterEyeMat);
    hornR.position.set(0.22, 0.34, 0);
    hornR.rotation.z = -0.35;
    const eye = new THREE.Mesh(mEyeGeo, monsterEyeMat);
    eye.position.set(0, 0.06, 0.34);
    grp.add(core, hornL, hornR, eye);
    grp.visible = false;
    scene.add(grp);
    monsterPool.push(grp);
  }

  // Wave 10 Giant Overlord Boss Monster
  const waveBossGrp = new THREE.Group();
  waveBossGrp.position.set(0, 1.35, -10.5);
  waveBossGrp.visible = false;
  scene.add(waveBossGrp);

  const bossMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xc026d3,
      emissive: 0x581c87,
      emissiveIntensity: 0.6,
      roughness: 0.25,
      metalness: 0.65,
      clearcoat: 0.8
    })
  );
  const bossGoldMat = track(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.2, metalness: 0.85 }));
  const bossCore = new THREE.Mesh(track(new THREE.OctahedronGeometry(1.25, 0)), bossMat);
  const bossHalo = new THREE.Mesh(track(new THREE.TorusGeometry(1.75, 0.14, 10, 24)), bossGoldMat);
  waveBossGrp.add(bossCore, bossHalo);

  // Energy Bolts Pool
  const boltGeo = track(new THREE.CylinderGeometry(0.08, 0.08, 0.72, 8));
  boltGeo.rotateX(Math.PI / 2);
  const boltMat = track(new THREE.MeshBasicMaterial({ color: 0x5eead4 }));
  const boltPool: any[] = [];
  for (let i = 0; i < MAX_BOLTS; i++) {
    const b = new THREE.Mesh(boltGeo, boltMat);
    b.visible = false;
    scene.add(b);
    boltPool.push(b);
  }

  // Ultimate Wave Ring + Explosion Shards
  const ultRingMat = track(
    new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0, side: THREE.DoubleSide })
  );
  const ultRing = new THREE.Mesh(track(new THREE.RingGeometry(0.8, 1.4, 32)), ultRingMat);
  ultRing.rotation.x = -Math.PI / 2;
  ultRing.position.set(0, 0.25, 6);
  ultRing.visible = false;
  scene.add(ultRing);

  const shardGeo = track(new THREE.OctahedronGeometry(0.18, 0));
  const shards: Array<{ mesh: any; mat: any; vx: number; vy: number; vz: number; life: number; maxLife: number }> = [];
  for (let i = 0; i < MAX_SHARDS; i++) {
    const mat = track(new THREE.MeshBasicMaterial({ color: 0x5eead4, transparent: true, opacity: 1 }));
    const mesh = new THREE.Mesh(shardGeo, mat);
    mesh.visible = false;
    scene.add(mesh);
    shards.push({ mesh, mat, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.5 });
  }

  function spawnShards(x: number, y: number, z: number, colorHex: number, count: number, power = 1) {
    let spawned = 0;
    for (const s of shards) {
      if (s.mesh.visible) continue;
      const ang = Math.random() * Math.PI * 2;
      const spd = (2.5 + Math.random() * 6.0) * power;
      s.mesh.visible = true;
      s.mesh.position.set(x, y, z);
      s.mat.color.setHex(colorHex);
      s.mat.opacity = 1;
      s.vx = Math.cos(ang) * spd;
      s.vy = (2.2 + Math.random() * 4.5) * power;
      s.vz = Math.sin(ang) * spd;
      s.life = 0;
      s.maxLife = 0.45 + Math.random() * 0.3;
      if (++spawned >= count) break;
    }
  }

  let ultProgress = -1;
  let shakeAmp = 0;
  let smoothLane = 0;

  return {
    resize(width: number, height: number) {
      const w = Math.max(1, width);
      const h = Math.max(1, height);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.fov = camera.aspect < 0.95 ? 54 : 47;
      camera.updateProjectionMatrix();
    },

    triggerUltimate() {
      ultProgress = 0;
      shakeAmp = 0.34;
      fxLight.color.setHex(0x67e8f9);
      fxLight.intensity = 5.0;
      spawnShards(0, 1.4, 2.0, 0x67e8f9, 26, 1.5);
      spawnShards(0, 1.8, -5.0, 0xfde047, 14, 1.3);
    },

    triggerHitFeedback(isCorrect: boolean) {
      fxLight.color.setHex(isCorrect ? 0x2dd4bf : 0xf43f5e);
      fxLight.intensity = isCorrect ? 2.8 : 2.2;
      if (!isCorrect) shakeAmp = Math.max(shakeAmp, 0.16);
      spawnShards(smoothLane * 2.1, 1.0, 5.2, isCorrect ? 0x5eead4 : 0xfb7185, 10, 1.0);
    },

    render(state: RescueRenderState, dtSec: number) {
      governor(dtSec);
      const t = state.elapsed;

      // Floating pillars subtle bob
      floatingPillars.forEach((p, idx) => {
        p.position.y = -0.6 + (idx % 4) * 1.1 + Math.sin(t * 1.4 + idx) * 0.22;
      });

      // 5-tier Crystal Lighthouse glow & rotation
      for (let i = 0; i < 5; i++) {
        const { ring, mat } = tierRings[i];
        const lit = i < state.layers;
        mat.color.setHex(lit ? 0x5eead4 : 0x334155);
        mat.emissive.setHex(lit ? 0x14b8a6 : 0x0f172a);
        mat.emissiveIntensity = lit ? 1.45 + Math.sin(t * 4 + i) * 0.25 : 0.08;
        ring.rotation.z = t * (i % 2 === 0 ? 1.2 : -1.2) * (lit ? 1.4 : 0.3);
      }
      beaconGem.rotation.y = t * 1.8;
      beaconPivot.rotation.y = t * 0.9;

      if (state.charge !== null) {
        const c = Math.max(0, Math.min(1, state.charge));
        skyBeamMat.opacity = Math.sin(c * Math.PI) * 0.75;
        skyBeam.scale.set(0.6 + c * 1.4, 1, 0.6 + c * 1.4);
      } else {
        skyBeamMat.opacity = 0;
      }

      // Robot Captain lane tracking
      smoothLane += (state.lane - smoothLane) * (state.reduced ? 1 : Math.min(1, dtSec * 12));
      captainGrp.position.x = smoothLane * 2.1;
      captainGrp.position.y = 0.55 + (state.reduced ? 0 : Math.sin(t * 5) * 0.08);
      captainGrp.rotation.z = (smoothLane - state.lane) * 0.45;
      wingmen.forEach((w, idx) => {
        w.visible = state.team >= (idx === 0 ? 5 : 8);
        w.position.y = -0.1 + Math.sin(t * 6 + idx * 2) * 0.1;
      });

      // Base shield dome health color
      const shieldFrac = Math.max(0, Math.min(1, state.defense.shield / 100));
      const hurtFlash = state.defense.lastHit < 250;
      shieldMat.color.setHex(hurtFlash ? 0xf43f5e : shieldFrac < 0.35 ? 0xfb923c : 0x38bdf8);
      shieldMat.emissive.setHex(hurtFlash ? 0xe11d48 : shieldFrac < 0.35 ? 0xea580c : 0x0284c7);
      shieldMat.opacity = state.defense.shield > 0 ? 0.14 + shieldFrac * 0.18 + (hurtFlash ? 0.25 : 0) : 0;

      // 3D Monster Swarm
      const drones = state.defense.drones;
      for (let i = 0; i < MAX_MONSTERS; i++) {
        const m = monsterPool[i];
        const d = drones[i];
        if (!d) {
          m.visible = false;
          continue;
        }
        m.visible = true;
        const wx = (d.x / 170) * 2.9;
        const wz = -34 + d.depth * 39.5;
        m.position.set(wx, 0.52 + Math.abs(Math.sin(t * 7 + d.id)) * 0.16, wz);
        m.rotation.y = Math.sin(t * 4 + d.id) * 0.35;
        m.scale.setScalar(d.variant === 1 ? 1.24 : 0.95);
      }

      // Final Wave Overlord Monster
      waveBossGrp.visible = state.isBossWave && state.charge === null;
      if (waveBossGrp.visible) {
        waveBossGrp.position.x = Math.sin(t * 1.3) * 1.4;
        waveBossGrp.position.y = 1.45 + Math.sin(t * 2.6) * 0.25;
        bossCore.rotation.y = t * 1.6;
        bossHalo.rotation.z = -t * 2.2;
      }

      // Energy Bolts
      const bolts = state.defense.bolts;
      for (let i = 0; i < MAX_BOLTS; i++) {
        const m = boltPool[i];
        const b = bolts[i];
        if (!b || b.age < 0) {
          m.visible = false;
          continue;
        }
        m.visible = true;
        const frac = Math.min(1, b.age / Math.max(1, b.duration));
        const sx = smoothLane * 2.1;
        const tx = b.target ? (b.target.x / 170) * 2.9 : b.lane * 2.1;
        const tz = b.target ? -34 + b.target.depth * 39.5 : -24;
        m.position.set(sx + (tx - sx) * frac, 0.8 + Math.sin(frac * Math.PI) * 0.4, 5.6 + (tz - 5.6) * frac);
      }

      // Ultimate Shockwave Ring
      if (ultProgress >= 0) {
        ultProgress += dtSec * 1.9;
        if (ultProgress >= 1) {
          ultProgress = -1;
          ultRing.visible = false;
        } else {
          ultRing.visible = true;
          ultRing.position.z = 6 - ultProgress * 42;
          ultRing.scale.setScalar(1 + ultProgress * 7.5);
          ultRingMat.opacity = 1 - ultProgress;
        }
      }

      // Burst Shards
      for (const s of shards) {
        if (!s.mesh.visible) continue;
        s.life += dtSec;
        if (s.life >= s.maxLife) {
          s.mesh.visible = false;
          continue;
        }
        s.vy -= 11 * dtSec;
        s.mesh.position.x += s.vx * dtSec;
        s.mesh.position.y += s.vy * dtSec;
        s.mesh.position.z += s.vz * dtSec;
        s.mesh.rotation.x += 7 * dtSec;
        s.mat.opacity = 1 - s.life / s.maxLife;
      }

      if (fxLight.intensity > 0.02) fxLight.intensity *= Math.exp(-dtSec * 8);
      else fxLight.intensity = 0;

      // Camera shake
      let sx = 0;
      let sy = 0;
      if (shakeAmp > 0.004 && !state.reduced) {
        sx = (Math.random() - 0.5) * shakeAmp;
        sy = (Math.random() - 0.5) * shakeAmp;
        shakeAmp *= Math.exp(-dtSec * 11);
      } else {
        shakeAmp = 0;
      }
      camera.position.set(sx, 7.8 + sy, 15.8);
      camera.lookAt(0, 1.8, -6);

      renderer.render(scene, camera);
    },

    dispose() {
      studio.dispose();
      for (const res of disposables) {
        try {
          res.dispose();
        } catch {
          // ignore
        }
      }
      renderer.dispose();
    }
  };
}
