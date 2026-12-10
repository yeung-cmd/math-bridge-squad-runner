import type { Lane, QuestionItem, QuestionModeId, WeaponInfo } from '../types/game';
import { createAdaptiveGovernor, createStudioEnvironment } from './loadThree';
import type { Defense } from './rescueDefense';

export interface BridgeRenderState {
  question: QuestionItem;
  mode: QuestionModeId;
  troops: number;
  selectedLane: Lane | null;
  gate: number;
  isAdvancing: boolean;
  weapon: WeaponInfo;
  defense: Defense;
  boss: boolean;
  bossHp: number;
  bossMaxHp: number;
  armed: boolean;
  reduced: boolean;
}

export interface BridgeSceneController {
  resize: (width: number, height: number) => void;
  render: (state: BridgeRenderState, dtSec: number) => void;
  triggerGateBurst: (lane: Lane, isCorrect: boolean) => void;
  triggerBossHit: (isCrit: boolean) => void;
  dispose: () => void;
}

const MAX_SOLDIERS = 60;
const MAX_DRONES = 40;
const MAX_BOLTS = 28;
const MAX_SHARDS = 36;

export function createBridgeScene3D(THREE: any, canvas: HTMLCanvasElement): BridgeSceneController {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance'
  });
  renderer.setClearColor(0x0b1a34);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const governor = createAdaptiveGovernor(renderer);
  const studio = createStudioEnvironment(THREE, renderer);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1a34);
  scene.fog = new THREE.FogExp2(0x10254a, 0.0145);
  if (studio.envMap) scene.environment = studio.envMap;

  const camera = new THREE.PerspectiveCamera(48, 1, 0.2, 220);
  camera.position.set(0, 7.6, 13.8);
  camera.lookAt(0, 1.4, -10);

  // Lights
  const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e3a5f, 1.05);
  const dir = new THREE.DirectionalLight(0xfff4d6, 1.8);
  dir.position.set(10, 18, 12);
  dir.castShadow = true;
  dir.shadow.mapSize.set(1024, 1024);
  Object.assign(dir.shadow.camera, { left: -14, right: 14, top: 18, bottom: -18, near: 2, far: 60 });
  const fxLight = new THREE.PointLight(0x38bdf8, 0, 20);
  fxLight.position.set(0, 3.5, 2);
  scene.add(hemi, dir, fxLight);

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(res: T): T => {
    disposables.push(res);
    return res;
  };

  // Starfield sky
  const starPos = new Float32Array(240 * 3);
  for (let i = 0; i < 240; i++) {
    starPos[i * 3] = Math.sin(i * 41.3) * 75;
    starPos[i * 3 + 1] = 10 + ((i * 19.7) % 34);
    starPos[i * 3 + 2] = -25 - ((i * 23.1) % 70);
  }
  const starGeo = track(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = track(new THREE.PointsMaterial({ color: 0xe0f2fe, size: 0.28, transparent: true, opacity: 0.85 }));
  scene.add(new THREE.Points(starGeo, starMat));

  // Ocean surface & scrolling foam streaks
  const seaGeo = track(new THREE.PlaneGeometry(180, 160, 18, 18));
  seaGeo.rotateX(-Math.PI / 2);
  const seaMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x0b3a66,
      roughness: 0.24,
      metalness: 0.42
    })
  );
  const sea = new THREE.Mesh(seaGeo, seaMat);
  sea.position.set(0, -1.6, -30);
  sea.receiveShadow = true;
  scene.add(sea);

  const foamMat = track(new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.28 }));
  const foamGeo = track(new THREE.BoxGeometry(0.32, 0.04, 4.2));
  const foams: any[] = [];
  for (let i = 0; i < 18; i++) {
    const f = new THREE.Mesh(foamGeo, foamMat);
    const side = i % 2 === 0 ? -1 : 1;
    f.position.set(side * (6 + ((i * 3.7) % 14)), -1.52, 8 - i * 4.5);
    scene.add(f);
    foams.push(f);
  }

  // Horizon Fortress Silhouette
  const fortGroup = new THREE.Group();
  fortGroup.position.set(0, 0, -68);
  const fortMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.3 }));
  const fortAccent = track(new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
  const towerGeo = track(new THREE.CylinderGeometry(2.4, 2.9, 14, 12));
  const spireGeo = track(new THREE.ConeGeometry(2.8, 5, 12));
  for (const x of [-12, -5.5, 5.5, 12]) {
    const t = new THREE.Mesh(towerGeo, fortMat);
    t.position.set(x, 5, 0);
    const s = new THREE.Mesh(spireGeo, fortMat);
    s.position.set(x, 14.5, 0);
    const beacon = new THREE.Mesh(track(new THREE.SphereGeometry(0.45, 10, 10)), fortAccent);
    beacon.position.set(x, 17.2, 0);
    fortGroup.add(t, s, beacon);
  }
  const keepWall = new THREE.Mesh(track(new THREE.BoxGeometry(20, 7.5, 4)), fortMat);
  keepWall.position.set(0, 2.5, 0);
  fortGroup.add(keepWall);
  scene.add(fortGroup);

  // 3D Cable-Stayed Sea Bridge
  const bridgeGroup = new THREE.Group();
  scene.add(bridgeGroup);

  const deckGeo = track(new THREE.BoxGeometry(7.6, 0.7, 116));
  const deckMat = track(new THREE.MeshStandardMaterial({ color: 0x263854, roughness: 0.45, metalness: 0.28 }));
  const deck = new THREE.Mesh(deckGeo, deckMat);
  deck.position.set(0, -0.35, -36);
  deck.receiveShadow = true;
  bridgeGroup.add(deck);

  const railGeo = track(new THREE.BoxGeometry(0.32, 0.55, 116));
  const railMat = track(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.35, metalness: 0.55 }));
  for (const s of [-1, 1]) {
    const rail = new THREE.Mesh(railGeo, railMat);
    rail.position.set(s * 3.85, 0.12, -36);
    bridgeGroup.add(rail);
  }

  // Scrolling center dashes & edge lights
  const dashGeo = track(new THREE.BoxGeometry(0.24, 0.04, 2.0));
  const dashMat = track(new THREE.MeshBasicMaterial({ color: 0x67e8f9 }));
  const dashes: any[] = [];
  for (let i = 0; i < 16; i++) {
    const d = new THREE.Mesh(dashGeo, dashMat);
    d.position.set(0, 0.02, 10 - i * 4.8);
    bridgeGroup.add(d);
    dashes.push(d);
  }

  // Scrolling Pylon Pairs with suspension cables
  const pylonMat = track(new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.3, metalness: 0.65 }));
  const cableMat = track(new THREE.MeshBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.6 }));
  const lampMat = track(new THREE.MeshBasicMaterial({ color: 0xfde047 }));
  const pylonGeo = track(new THREE.BoxGeometry(0.65, 9.5, 0.65));
  const cableGeo = track(new THREE.CylinderGeometry(0.03, 0.03, 12.2, 6));
  const lampGeo = track(new THREE.SphereGeometry(0.22, 10, 10));

  const pylons: any[] = [];
  for (let i = 0; i < 4; i++) {
    const grp = new THREE.Group();
    grp.position.z = 6 - i * 20;
    for (const s of [-1, 1]) {
      const post = new THREE.Mesh(pylonGeo, pylonMat);
      post.position.set(s * 4.15, 4.3, 0);
      post.castShadow = true;
      const lmp = new THREE.Mesh(lampGeo, lampMat);
      lmp.position.set(s * 4.15, 9.2, 0);
      const cab1 = new THREE.Mesh(cableGeo, cableMat);
      cab1.position.set(s * 4.0, 4.4, 3.8);
      cab1.rotation.x = 0.68;
      const cab2 = new THREE.Mesh(cableGeo, cableMat);
      cab2.position.set(s * 4.0, 4.4, -3.8);
      cab2.rotation.x = -0.68;
      grp.add(post, lmp, cab1, cab2);
    }
    const arch = new THREE.Mesh(track(new THREE.BoxGeometry(8.9, 0.55, 0.55)), pylonMat);
    arch.position.set(0, 8.6, 0);
    grp.add(arch);
    bridgeGroup.add(grp);
    pylons.push(grp);
  }

  // Left & Right 3D Energy Math Gates
  const gatesGroup = new THREE.Group();
  scene.add(gatesGroup);

  function makeSignTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 144;
    const ctx = c.getContext('2d')!;
    const tex = track(new THREE.CanvasTexture(c));
    tex.encoding = THREE.sRGBEncoding;
    return { c, ctx, tex };
  }

  const gateSlots = (['LEFT', 'RIGHT'] as const).map((lane, idx) => {
    const isLeft = lane === 'LEFT';
    const baseHex = isLeft ? 0x0ea5e9 : 0xf59e0b;
    const grp = new THREE.Group();
    grp.position.set(isLeft ? -1.88 : 1.88, 0, -40);

    const frameMat = track(
      new THREE.MeshStandardMaterial({
        color: isLeft ? 0x38bdf8 : 0xfbbf24,
        roughness: 0.25,
        metalness: 0.72,
        emissive: baseHex,
        emissiveIntensity: 0.28
      })
    );
    const panelMat = track(
      new THREE.MeshPhysicalMaterial({
        color: baseHex,
        emissive: baseHex,
        emissiveIntensity: 0.42,
        roughness: 0.1,
        metalness: 0.05,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.44
      })
    );
    const glass = new THREE.Mesh(track(new THREE.BoxGeometry(2.9, 2.7, 0.14)), panelMat);
    glass.position.y = 1.45;
    const topBar = new THREE.Mesh(track(new THREE.BoxGeometry(3.2, 0.24, 0.28)), frameMat);
    topBar.position.y = 2.86;
    const pillarGeo = track(new THREE.BoxGeometry(0.24, 2.9, 0.28));
    const leftPost = new THREE.Mesh(pillarGeo, frameMat);
    leftPost.position.set(-1.52, 1.45, 0);
    const rightPost = new THREE.Mesh(pillarGeo, frameMat);
    rightPost.position.set(1.52, 1.45, 0);

    const ringMat = track(
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.0, side: THREE.DoubleSide })
    );
    const floorRing = new THREE.Mesh(track(new THREE.RingGeometry(1.1, 1.5, 28)), ringMat);
    floorRing.rotation.x = -Math.PI / 2;
    floorRing.position.y = 0.04;

    const sign = makeSignTexture();
    const signMat = track(new THREE.MeshBasicMaterial({ map: sign.tex, transparent: true }));
    const signBoard = new THREE.Mesh(track(new THREE.PlaneGeometry(2.6, 1.46)), signMat);
    signBoard.position.set(0, 1.55, 0.12);

    grp.add(glass, topBar, leftPost, rightPost, floorRing, signBoard);
    gatesGroup.add(grp);
    return { lane, idx, grp, panelMat, frameMat, ringMat, sign, baseHex, lastSignKey: '' };
  });

  // 3D Armored Soldier Squad (InstancedMesh: torso + helmet + weapon barrel)
  const bodyGeo = track(new THREE.CylinderGeometry(0.18, 0.22, 0.62, 10));
  const headGeo = track(new THREE.SphereGeometry(0.17, 12, 10));
  const gunGeo = track(new THREE.BoxGeometry(0.10, 0.10, 0.44));

  const bodyMat = track(new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35, metalness: 0.55 }));
  const headMat = track(new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.22, metalness: 0.72 }));
  const gunMat = track(
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.85, roughness: 0.2 })
  );

  const soldierBodies = new THREE.InstancedMesh(bodyGeo, bodyMat, MAX_SOLDIERS);
  const soldierHeads = new THREE.InstancedMesh(headGeo, headMat, MAX_SOLDIERS);
  const soldierGuns = new THREE.InstancedMesh(gunGeo, gunMat, MAX_SOLDIERS);
  for (const im of [soldierBodies, soldierHeads, soldierGuns]) {
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    im.frustumCulled = false;
    im.castShadow = true;
    im.count = 0;
    scene.add(im);
  }

  // Incoming Enemy Drones & Our Bolts
  const droneMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xe11d48,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.55,
      roughness: 0.28,
      metalness: 0.45,
      clearcoat: 0.6
    })
  );
  const droneGeo = track(new THREE.OctahedronGeometry(0.28, 0));
  const droneWingGeo = track(new THREE.BoxGeometry(0.75, 0.08, 0.22));
  const wingMat = track(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.7 }));

  const dronePool: any[] = [];
  for (let i = 0; i < MAX_DRONES; i++) {
    const grp = new THREE.Group();
    const core = new THREE.Mesh(droneGeo, droneMat);
    const wing = new THREE.Mesh(droneWingGeo, wingMat);
    grp.add(core, wing);
    grp.visible = false;
    scene.add(grp);
    dronePool.push(grp);
  }

  const boltGeo = track(new THREE.CylinderGeometry(0.06, 0.06, 0.55, 8));
  boltGeo.rotateX(Math.PI / 2);
  const boltMat = track(new THREE.MeshBasicMaterial({ color: 0x7dd3fc }));
  const boltPool: any[] = [];
  for (let i = 0; i < MAX_BOLTS; i++) {
    const b = new THREE.Mesh(boltGeo, boltMat);
    b.visible = false;
    scene.add(b);
    boltPool.push(b);
  }

  // 3D Armored Mechanical Giant Boss
  const bossGroup = new THREE.Group();
  bossGroup.position.set(0, 0, -6.5);
  bossGroup.visible = false;
  scene.add(bossGroup);

  const bossArmorMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x991b1b,
      roughness: 0.32,
      metalness: 0.68,
      clearcoat: 0.7,
      emissive: 0x000000
    })
  );
  const bossSteelMat = track(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.85 }));
  const bossCoreMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf97316,
      emissiveIntensity: 1.8,
      roughness: 0.15
    })
  );
  const bossEyeMat = track(new THREE.MeshBasicMaterial({ color: 0xfef08a }));

  const bossTorso = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 2.3, 1.9)), bossArmorMat);
  bossTorso.position.y = 2.4;
  bossTorso.castShadow = true;
  const bossHead = new THREE.Mesh(track(new THREE.BoxGeometry(1.3, 1.0, 1.2)), bossSteelMat);
  bossHead.position.set(0, 3.85, 0.25);
  const bossCore = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.62, 0)), bossCoreMat);
  bossCore.position.set(0, 2.45, 1.02);

  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.16, 0.12)), bossEyeMat);
    eye.position.set(s * 0.34, 3.9, 0.84);
    const leg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.36, 0.44, 1.4, 10)), bossSteelMat);
    leg.position.set(s * 0.82, 0.7, 0);
    const shoulder = new THREE.Mesh(track(new THREE.BoxGeometry(0.9, 0.85, 1.1)), bossArmorMat);
    shoulder.position.set(s * 1.65, 3.1, 0);
    const claw = new THREE.Mesh(track(new THREE.ConeGeometry(0.45, 1.4, 6)), bossSteelMat);
    claw.rotation.x = Math.PI / 2;
    claw.position.set(s * 1.65, 2.15, 0.85);
    bossGroup.add(eye, leg, shoulder, claw);
  }
  bossGroup.add(bossTorso, bossHead, bossCore);

  // 3D Burst Shards
  const shardGeo = track(new THREE.OctahedronGeometry(0.16, 0));
  const shards: Array<{ mesh: any; mat: any; vx: number; vy: number; vz: number; life: number; maxLife: number }> = [];
  for (let i = 0; i < MAX_SHARDS; i++) {
    const mat = track(new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 1 }));
    const mesh = new THREE.Mesh(shardGeo, mat);
    mesh.visible = false;
    scene.add(mesh);
    shards.push({ mesh, mat, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.5 });
  }

  function spawnBurst(x: number, y: number, z: number, colorHex: number, count: number, power = 1) {
    let spawned = 0;
    for (const s of shards) {
      if (s.mesh.visible) continue;
      const ang = Math.random() * Math.PI * 2;
      const spd = (2.5 + Math.random() * 5.5) * power;
      s.mesh.visible = true;
      s.mesh.position.set(x, y, z);
      s.mat.color.setHex(colorHex);
      s.mat.opacity = 1;
      s.vx = Math.cos(ang) * spd;
      s.vy = (2.2 + Math.random() * 4.5) * power;
      s.vz = Math.sin(ang) * spd;
      s.life = 0;
      s.maxLife = 0.45 + Math.random() * 0.25;
      if (++spawned >= count) break;
    }
  }

  let squadX = 0;
  let scrollDist = 0;
  let elapsed = 0;
  let shakeAmp = 0;
  let bossFlash = 0;
  let bossRecoil = 0;
  const dummy = new THREE.Object3D();

  function drawGateSign(slot: typeof gateSlots[number], value: number, selected: boolean) {
    const key = `${value}|${selected ? 1 : 0}`;
    if (slot.lastSignKey === key) return;
    slot.lastSignKey = key;

    const { ctx, tex } = slot.sign;
    ctx.clearRect(0, 0, 256, 144);
    ctx.fillStyle = selected ? 'rgba(6, 78, 59, 0.94)' : 'rgba(12, 26, 52, 0.92)';
    ctx.beginPath();
    ctx.roundRect(8, 8, 240, 128, 22);
    ctx.fill();
    ctx.lineWidth = selected ? 9 : 6;
    ctx.strokeStyle = selected ? '#fde047' : slot.lane === 'LEFT' ? '#38bdf8' : '#fbbf24';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 66px "SF Pro Rounded", "PingFang HK", sans-serif';
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#091124';
    ctx.fillStyle = '#ffffff';
    const label = String(value);
    ctx.strokeText(label, 128, 76);
    ctx.fillText(label, 128, 76);
    tex.needsUpdate = true;
  }

  return {
    resize(width: number, height: number) {
      const w = Math.max(1, width);
      const h = Math.max(1, height);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.fov = camera.aspect < 0.95 ? 54 : 46;
      camera.updateProjectionMatrix();
    },

    triggerGateBurst(lane: Lane, isCorrect: boolean) {
      const gx = lane === 'LEFT' ? -1.88 : 1.88;
      spawnBurst(gx, 1.5, 2.5, isCorrect ? 0x4ade80 : 0xfb7185, 16, 1.15);
      fxLight.color.setHex(isCorrect ? 0x38bdf8 : 0xf43f5e);
      fxLight.intensity = 3.2;
      fxLight.position.set(gx, 2.6, 3.0);
      shakeAmp = Math.max(shakeAmp, isCorrect ? 0.16 : 0.22);
    },

    triggerBossHit(isCrit: boolean) {
      bossFlash = 0.25;
      bossRecoil = isCrit ? 0.85 : 0.35;
      shakeAmp = Math.max(shakeAmp, isCrit ? 0.28 : 0.12);
      fxLight.color.setHex(isCrit ? 0xfacc15 : 0x38bdf8);
      fxLight.intensity = isCrit ? 4.5 : 2.2;
      fxLight.position.set(0, 3.0, -5.2);
      spawnBurst(0, 2.4, -5.8, isCrit ? 0xfacc15 : 0x38bdf8, isCrit ? 22 : 10, isCrit ? 1.4 : 0.9);
    },

    render(state: BridgeRenderState, dtSec: number) {
      governor(dtSec);
      elapsed += dtSec;
      const forwardSpeed = state.boss ? 0 : state.isAdvancing ? 26 : 11;
      scrollDist += dtSec * forwardSpeed;

      // Smooth steering
      const targetX = state.boss ? 0 : state.selectedLane === 'LEFT' ? -1.88 : state.selectedLane === 'RIGHT' ? 1.88 : 0;
      squadX += (targetX - squadX) * (state.reduced ? 1 : Math.min(1, dtSec * 12));

      // Scrolling bridge elements
      dashes.forEach((d, idx) => {
        const z = 12 - (((idx * 4.8 + scrollDist) % (16 * 4.8)));
        d.position.z = z;
      });
      pylons.forEach((p, idx) => {
        const span = 80;
        const z = 14 - (((idx * 20 + scrollDist) % span));
        p.position.z = z;
      });
      foams.forEach((f, idx) => {
        const z = 12 - (((idx * 4.5 + scrollDist * 0.7) % 81));
        f.position.z = z;
      });

      // Gates visibility & approach
      gatesGroup.visible = !state.boss;
      if (!state.boss) {
        const gateZ = -44 + state.gate * 47.0;
        for (const slot of gateSlots) {
          const isSel = state.selectedLane === slot.lane;
          const val = slot.lane === 'LEFT' ? state.question.leftOption : state.question.rightOption;
          slot.grp.position.z = gateZ;
          slot.grp.scale.setScalar(isSel ? 1.07 : 0.97);
          slot.panelMat.opacity = isSel ? 0.62 : 0.34;
          slot.frameMat.emissiveIntensity = isSel ? 0.95 : 0.25;
          slot.ringMat.opacity = isSel ? 0.75 + Math.sin(elapsed * 8) * 0.2 : 0;
          drawGateSign(slot, val, isSel);
        }
      }

      // Soldiers InstancedMesh formation
      const visibleCount = Math.max(1, Math.min(MAX_SOLDIERS, state.troops));
      const cols = Math.min(6, Math.max(2, Math.ceil(Math.sqrt(visibleCount * 1.4))));
      gunMat.color.set(state.weapon.color);
      gunMat.emissive.set(state.weapon.color);
      boltMat.color.set(state.weapon.projectileColor);

      const squadZ = state.boss ? 4.0 : 5.4;
      for (let i = 0; i < visibleCount; i++) {
        const row = Math.floor(i / cols);
        const col = i % cols;
        const rowCount = Math.min(cols, visibleCount - row * cols);
        const sx = squadX + (col - (rowCount - 1) * 0.5) * 0.44;
        const sz = squadZ + row * 0.52;
        const hop = state.reduced ? 0 : Math.abs(Math.sin(elapsed * 11 + i * 0.7)) * 0.14;

        dummy.position.set(sx, 0.32 + hop, sz);
        dummy.rotation.set(0, 0, Math.sin(elapsed * 11 + i) * 0.05);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        soldierBodies.setMatrixAt(i, dummy.matrix);

        dummy.position.set(sx, 0.76 + hop, sz);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        soldierHeads.setMatrixAt(i, dummy.matrix);

        dummy.position.set(sx + 0.18, 0.44 + hop, sz - 0.22);
        dummy.scale.set(1, 1, 0.8 + state.weapon.tier * 0.16);
        dummy.updateMatrix();
        soldierGuns.setMatrixAt(i, dummy.matrix);
      }
      soldierBodies.count = visibleCount;
      soldierHeads.count = visibleCount;
      soldierGuns.count = visibleCount;
      soldierBodies.instanceMatrix.needsUpdate = true;
      soldierHeads.instanceMatrix.needsUpdate = true;
      soldierGuns.instanceMatrix.needsUpdate = true;

      // Defense enemy drones
      const drones = state.defense.drones;
      for (let i = 0; i < MAX_DRONES; i++) {
        const m = dronePool[i];
        const d = drones[i];
        if (!d || state.boss) {
          m.visible = false;
          continue;
        }
        m.visible = true;
        const wx = (d.x / 180) * 3.1;
        const wz = -42 + d.depth * 47.0;
        m.position.set(wx, 0.55 + Math.sin(elapsed * 5 + d.id) * 0.14, wz);
        m.rotation.y = elapsed * 2.4 + d.id;
      }

      // Weapon energy bolts
      const bolts = state.defense.bolts;
      for (let i = 0; i < MAX_BOLTS; i++) {
        const m = boltPool[i];
        const b = bolts[i];
        if (!b || b.age < 0) {
          m.visible = false;
          continue;
        }
        m.visible = true;
        const t = Math.min(1, b.age / Math.max(1, b.duration));
        const startX = squadX + (Math.random() - 0.5) * 0.2;
        const targetX = b.target ? (b.target.x / 180) * 3.1 : b.lane * 1.88;
        const targetZ = state.boss ? -6.0 : b.target ? -42 + b.target.depth * 47.0 : -22;
        m.position.set(
          startX + (targetX - startX) * t,
          0.55 + Math.sin(t * Math.PI) * 0.35,
          squadZ + (targetZ - squadZ) * t
        );
      }

      // 3D Giant Boss updates
      bossGroup.visible = state.boss;
      if (state.boss) {
        if (bossFlash > 0) bossFlash = Math.max(0, bossFlash - dtSec);
        if (bossRecoil > 0) bossRecoil = Math.max(0, bossRecoil - dtSec * 3.2);
        const deadScale = state.bossHp <= 0 ? Math.max(0.05, 1 - (1 - bossRecoil) * 0.05) : 1;
        bossGroup.position.set(Math.sin(elapsed * 1.4) * 0.35, Math.abs(Math.sin(elapsed * 3.2)) * 0.16, -6.5 - bossRecoil * 1.6);
        bossGroup.scale.setScalar(state.bossHp <= 0 ? Math.max(0.01, deadScale * 0.5) : 1);
        bossCore.rotation.y = elapsed * 2.8;
        bossCore.rotation.x = elapsed * 1.9;
        bossArmorMat.emissive.setHex(bossFlash > 0 ? 0xffffff : 0x450a0a);
        bossArmorMat.emissiveIntensity = bossFlash > 0 ? 0.9 : 0.35;
      }

      // Shards update
      for (const s of shards) {
        if (!s.mesh.visible) continue;
        s.life += dtSec;
        if (s.life >= s.maxLife) {
          s.mesh.visible = false;
          continue;
        }
        s.vy -= 12 * dtSec;
        s.mesh.position.x += s.vx * dtSec;
        s.mesh.position.y += s.vy * dtSec;
        s.mesh.position.z += s.vz * dtSec;
        s.mesh.rotation.x += 8 * dtSec;
        s.mesh.rotation.y += 6 * dtSec;
        s.mat.opacity = 1 - s.life / s.maxLife;
      }

      if (fxLight.intensity > 0.02) fxLight.intensity *= Math.exp(-dtSec * 9);
      else fxLight.intensity = 0;

      // Smooth camera transition & shake
      const targetCamY = state.boss ? 5.9 : 7.6;
      const targetCamZ = state.boss ? 10.6 : 13.8;
      camera.position.y += (targetCamY - camera.position.y) * Math.min(1, dtSec * 5);
      camera.position.z += (targetCamZ - camera.position.z) * Math.min(1, dtSec * 5);
      let sx = 0;
      let sy = 0;
      if (shakeAmp > 0.004 && !state.reduced) {
        sx = (Math.random() - 0.5) * shakeAmp;
        sy = (Math.random() - 0.5) * shakeAmp;
        shakeAmp *= Math.exp(-dtSec * 12);
      } else {
        shakeAmp = 0;
      }
      camera.position.x = sx;
      camera.position.y += sy;
      camera.lookAt(0, state.boss ? 2.1 : 1.4, state.boss ? -6.5 : -10);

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
