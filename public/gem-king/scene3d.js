import { ART_IMG } from './art-data.js';
import { drawNet } from './content.js';
import {
  createRoyalKing3D,
  createMinerKnight3D,
  createMonsterVine3D,
  createSolidShapeMesh
} from './characters3d.js';

function getTHREE() {
  const T = window.THREE;
  if (!T) throw new Error('Three.js 尚未載入');
  return T;
}

const CHAPTER_THEMES = {
  timber: {
    bg: 0x241006,
    pillar: 0xa84712,
    trim: 0xf4bd3e,
    backWall: 0x3b1f10,
    tunnelBack: 0x221209,
    chamberWall: 0x452412,
    tongue: 0xd95f14,
    crystal: 0x38bdf8,
    torchColor: 0xffa94d,
    ambientSky: 0xffe8c2,
    ambientGround: 0x3a1c0a
  },
  frost: {
    bg: 0x0b1c2e,
    pillar: 0x1e4d73,
    trim: 0x7dd3fc,
    backWall: 0x132c45,
    tunnelBack: 0x0b1b2b,
    chamberWall: 0x193754,
    tongue: 0x2574a9,
    crystal: 0x67e8f9,
    torchColor: 0x7dd3fc,
    ambientSky: 0xdbeafe,
    ambientGround: 0x0f253b
  },
  magma: {
    bg: 0x240b07,
    pillar: 0x6b2116,
    trim: 0xfb923c,
    backWall: 0x38130d,
    tunnelBack: 0x1e0906,
    chamberWall: 0x421811,
    tongue: 0xc2410c,
    crystal: 0xf97316,
    torchColor: 0xff6b2b,
    ambientSky: 0xffd2b3,
    ambientGround: 0x330d07
  },
  throne: {
    bg: 0x1a102b,
    pillar: 0x4c2875,
    trim: 0xfacc15,
    backWall: 0x2c1747,
    tunnelBack: 0x170c29,
    chamberWall: 0x361e59,
    tongue: 0x9333ea,
    crystal: 0xe879f9,
    torchColor: 0xfde047,
    ambientSky: 0xfef3c7,
    ambientGround: 0x23113b
  }
};

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

// 1 world unit = 100 core pixels; core center (360, 640) -> world (0, 0)
export function coreToWorldX(cx) { return (cx - 360) / 100; }
export function coreToWorldY(cy) { return (640 - cy) / 100; }

function createProceduralWoodTexture() {
  const THREE = getTHREE();
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#d49a6a';
  g.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 32) {
    const gr = g.createLinearGradient(x, 0, x + 32, 0);
    gr.addColorStop(0, 'rgba(60, 20, 0, 0.25)');
    gr.addColorStop(0.5, 'rgba(255, 220, 175, 0.14)');
    gr.addColorStop(1, 'rgba(60, 20, 0, 0.22)');
    g.fillStyle = gr;
    g.fillRect(x, 0, 32, 256);
  }
  for (let i = 0; i < 65; i++) {
    g.fillStyle = i % 2 ? 'rgba(255,255,255,0.06)' : 'rgba(20,10,0,0.08)';
    g.fillRect((i * 47) % 256, (i * 29) % 256, 4, 24 + (i % 40));
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 6);
  return tex;
}

function createStudioEnvironment(renderer) {
  const THREE = getTHREE();
  if (!THREE.PMREMGenerator) return null;
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x281810);

    const softBox1 = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 10),
      new THREE.MeshBasicMaterial({ color: 0xfff3d1 })
    );
    softBox1.position.set(-5, 7, 7);
    softBox1.lookAt(0, 0, 0);

    const softBox2 = new THREE.Mesh(
      new THREE.PlaneGeometry(8, 8),
      new THREE.MeshBasicMaterial({ color: 0x93c5fd })
    );
    softBox2.position.set(7, 3, 5);
    softBox2.lookAt(0, 0, 0);

    const softBox3 = new THREE.Mesh(
      new THREE.PlaneGeometry(12, 6),
      new THREE.MeshBasicMaterial({ color: 0xfdba74 })
    );
    softBox3.position.set(0, -8, 4);
    softBox3.lookAt(0, 0, 0);

    envScene.add(softBox1, softBox2, softBox3);
    const rt = pmrem.fromScene(envScene, 0.04);
    pmrem.dispose();
    return rt.texture;
  } catch (_) {
    return null;
  }
}

function createGemGeometries() {
  const THREE = getTHREE();
  // 0: 心形寶石（ExtrudeGeometry 帶切面斜邊）
  const heart = new THREE.Shape();
  heart.moveTo(0, -0.25);
  heart.bezierCurveTo(-0.32, -0.06, -0.32, 0.25, -0.14, 0.26);
  heart.bezierCurveTo(-0.04, 0.26, 0, 0.15, 0, 0.14);
  heart.bezierCurveTo(0, 0.15, 0.04, 0.26, 0.14, 0.26);
  heart.bezierCurveTo(0.32, 0.25, 0.32, -0.06, 0, -0.25);
  const heartGeo = new THREE.ExtrudeGeometry(heart, {
    depth: 0.12, bevelEnabled: true, bevelThickness: 0.045, bevelSize: 0.04, bevelSegments: 2
  });
  heartGeo.center();

  // 1: 金頂皇冠圓寶石（八邊形多面切工）
  const crownGeo = new THREE.CylinderGeometry(0.24, 0.28, 0.16, 8);
  crownGeo.rotateX(Math.PI / 2);

  // 2: 四葉草寶石
  const clover = new THREE.Shape();
  const r = 0.145, d = 0.12;
  clover.moveTo(d + r, d);
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2 + Math.PI / 4;
    const cx = Math.cos(a) * d, cy = Math.sin(a) * d;
    clover.absarc(cx, cy, r, a - Math.PI * 0.65, a + Math.PI * 0.65, false);
  }
  const cloverGeo = new THREE.ExtrudeGeometry(clover, {
    depth: 0.11, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 2
  });
  cloverGeo.center();

  // white: 八角鑽石切面
  const diamondGeo = new THREE.CylinderGeometry(0.21, 0.28, 0.15, 8);
  diamondGeo.rotateX(Math.PI / 2);

  return [heartGeo, crownGeo, cloverGeo, diamondGeo];
}

export class GemKingScene3D {
  constructor(canvas) {
    const THREE = getTHREE();
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputEncoding = THREE.sRGBEncoding;
    if (THREE.ACESFilmicToneMapping) {
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.12;
    }
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(CHAPTER_THEMES.timber.bg);
    const env = createStudioEnvironment(this.renderer);
    if (env) this.scene.environment = env;

    this.camera = new THREE.PerspectiveCamera(34, 9 / 16, 0.5, 80);
    this.halfH = 6.4;
    this.camBaseZ = 20.9;
    this.shakeAmp = 0;
    this.boardBottomY = 1132;
    this.themeKey = 'timber';

    this._initLights();
    this._initDiorama();
    this._initCharacters();
    this._initLegendPlaque();
    this._initPebbleInstancers();
    this._initBoardPool();
    this._initFXPools();
    this._initHintHand();
    this._initConfetti();

    this.setChapterTheme('timber', 1132);
    this.resize(canvas.clientWidth || 720, canvas.clientHeight || 1280);
  }

  _initLights() {
    const THREE = getTHREE();
    this.hemi = new THREE.HemisphereLight(0xffe8c2, 0x3a1c0a, 0.72);
    this.scene.add(this.hemi);

    this.keyLight = new THREE.DirectionalLight(0xfff6e0, 1.18);
    this.keyLight.position.set(-5.5, 9.5, 14);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 35;
    this.keyLight.shadow.camera.left = -5.5;
    this.keyLight.shadow.camera.right = 5.5;
    this.keyLight.shadow.camera.top = 7.5;
    this.keyLight.shadow.camera.bottom = -7.5;
    this.keyLight.shadow.bias = -0.0012;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.42);
    this.rimLight.position.set(6, 4, -5);
    this.scene.add(this.rimLight);

    this.torchChamber = new THREE.PointLight(0xffa94d, 1.4, 7.5, 1.5);
    this.torchChamber.position.set(1.6, 1.8, 1.2);
    this.scene.add(this.torchChamber);

    this.torchTunnel = new THREE.PointLight(0xffb85c, 1.1, 7.0, 1.6);
    this.torchTunnel.position.set(-2.0, 3.8, 1.3);
    this.scene.add(this.torchTunnel);

    this.dangerLight = new THREE.PointLight(0xff2a00, 0, 6.0, 1.6);
    this.dangerLight.position.set(2.5, 1.2, 1.4);
    this.scene.add(this.dangerLight);

    this.fxLight = new THREE.PointLight(0xfff59d, 0, 7.5, 1.4);
    this.fxLight.position.set(0, -2.5, 2.2);
    this.scene.add(this.fxLight);
  }

  _initDiorama() {
    const THREE = getTHREE();
    const woodTex = createProceduralWoodTexture();
    this.mats = {
      pillar: new THREE.MeshStandardMaterial({ color: 0xa84712, map: woodTex, roughness: 0.62, metalness: 0.08 }),
      trim: new THREE.MeshPhysicalMaterial({ color: 0xf4bd3e, roughness: 0.25, metalness: 0.72, clearcoat: 0.55 }),
      backWall: new THREE.MeshStandardMaterial({ color: 0x3b1f10, roughness: 0.85, metalness: 0.04 }),
      tunnelBack: new THREE.MeshStandardMaterial({ color: 0x221209, roughness: 0.92 }),
      chamberWall: new THREE.MeshStandardMaterial({ color: 0x452412, map: woodTex, roughness: 0.75 }),
      tongue: new THREE.MeshPhysicalMaterial({ color: 0xd95f14, map: woodTex, roughness: 0.45, metalness: 0.12, clearcoat: 0.3 }),
      steel: new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.26, metalness: 0.86 }),
      chrome: new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, roughness: 0.14, metalness: 0.95, clearcoat: 0.8 }),
      crystal: new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.55, roughness: 0.15, clearcoat: 1.0
      }),
      flame: new THREE.MeshBasicMaterial({ color: 0xffd166 })
    };

    const g = new THREE.Group();
    this.dioramaGroup = g;
    this.scene.add(g);

    const addBox = (w, h, d, mat, x, y, z = 0) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
      return m;
    };

    // 寬螢幕左右立體木雕柱與深邃背景板（確保 4:3 iPad 及寬螢幕都有華麗 3D 舞台框）
    addBox(18, 16, 0.4, this.mats.backWall, 0, 0, -1.05);
    addBox(4.8, 14.5, 0.9, this.mats.pillar, -5.64, 0, 0.05); // left frame x <= -3.24
    addBox(4.8, 14.5, 0.9, this.mats.pillar, 5.58, 0, 0.05);  // right frame x >= +3.18

    // S 型坑道暗色內腔背壁
    addBox(6.6, 13.5, 0.3, this.mats.tunnelBack, 0, 0.1, -0.68);

    // 頂部左洞口圓弧山岩（藤蔓進出處）
    const caveRim = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.32, 12, 24), this.mats.pillar);
    caveRim.scale.set(1.15, 0.78, 1.1);
    caveRim.position.set(-1.35, 5.75, 0.1);
    caveRim.castShadow = true;
    g.add(caveRim);

    const caveDark = new THREE.Mesh(
      new THREE.CircleGeometry(1.42, 22),
      new THREE.MeshBasicMaterial({ color: 0x0a0402 })
    );
    caveDark.scale.set(1.12, 0.75, 1);
    caveDark.position.set(-1.35, 5.75, -0.25);
    g.add(caveDark);

    // 坑道內側金色立體邊條（左邊 & 右邊）
    addBox(0.11, 8.8, 0.52, this.mats.trim, -3.22, -1.65, 0.25);
    addBox(0.11, 6.2, 0.52, this.mats.trim, 3.16, -2.95, 0.25);
    addBox(0.11, 2.5, 0.52, this.mats.trim, 3.22, 5.15, 0.25);

    // 橙色舌形隔板（core y: 366..418 -> world y: 2.74..2.22, x: 206..698 -> -1.54..3.38）
    addBox(4.92, 0.52, 0.85, this.mats.tongue, 0.92, 2.48, 0.05);
    const tongueCap = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.86, 18), this.mats.tongue);
    tongueCap.rotation.x = Math.PI / 2;
    tongueCap.position.set(-1.54, 2.48, 0.05);
    tongueCap.castShadow = true;
    g.add(tongueCap);
    const tongueTrim = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.045, 8, 18), this.mats.trim);
    tongueTrim.position.set(-1.54, 2.48, 0.48);
    g.add(tongueTrim);
    addBox(4.92, 0.08, 0.90, this.mats.trim, 0.92, 2.73, 0.05);
    addBox(4.92, 0.08, 0.90, this.mats.trim, 0.92, 2.23, 0.05);

    // 國王房：背牆 + 地板 + 頂部鋼樑 + 圓釘 + 7枚 3D 銀色尖刺（x: 346..698, y: 392..691）
    addBox(3.52, 3.00, 0.22, this.mats.chamberWall, 1.62, 0.98, -0.52);
    // 頂部金屬橫樑
    addBox(3.42, 0.28, 0.95, this.mats.steel, 1.64, 2.34, 0.05);
    for (let i = 0; i < 4; i++) {
      const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 10), this.mats.chrome);
      rivet.position.set(0.3 + i * 0.95, 2.34, 0.52);
      g.add(rivet);
    }

    // 右牆 7 枚 3D 高光銀色尖刺（core x: 612..692, y: 438..664）
    const spikePlate = addBox(0.18, 2.42, 0.95, this.mats.steel, 3.30, 0.89, 0.05);
    spikePlate.castShadow = true;
    for (let i = 0; i < 7; i++) {
      const cy = 438 + (i + 0.5) * ((664 - 438) / 7);
      const wy = coreToWorldY(cy);
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.145, 0.82, 8), this.mats.chrome);
      spike.rotation.z = Math.PI * 0.5;
      spike.position.set(2.84, wy, 0.04);
      spike.castShadow = true;
      g.add(spike);
    }

    // 國王房地板與金黃木橫台（core y: 690..728, x: 186..698 -> world x: -1.74..3.38, y: -0.69）
    addBox(5.12, 0.38, 1.05, this.mats.trim, 0.82, -0.69, 0.12);

    // 活動 3D 擠壓牆（跟隨 physics.wallX = 336 + wallShift 移動）
    this.crusherWall = new THREE.Group();
    const cwBody = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.98, 1.12), this.mats.trim);
    cwBody.castShadow = true;
    cwBody.receiveShadow = true;
    const cwPlate = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.96, 0.16), this.mats.steel);
    cwPlate.position.z = 0.52;
    this.crusherGears = [];
    for (const gy of [-0.95, 0, 0.95]) {
      const gear = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.10, 12), this.mats.chrome);
      gear.rotation.x = Math.PI / 2;
      gear.position.set(0, gy, 0.62);
      this.crusherWall.add(gear);
      this.crusherGears.push(gear);
    }
    this.crusherWall.add(cwBody, cwPlate);
    this.crusherWall.position.set(coreToWorldX(336), 0.98, 0.05);
    this.scene.add(this.crusherWall);

    // 兩座壁掛火把 + 礦洞裝飾發光水晶
    const makeTorch = (x, y) => {
      const tGrp = new THREE.Group();
      const bracket = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.025, 0.24, 8), this.mats.steel);
      const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.10, 1), this.mats.flame);
      flame.scale.set(0.8, 1.4, 0.8);
      flame.position.y = 0.17;
      tGrp.add(bracket, flame);
      tGrp.position.set(x, y, -0.35);
      g.add(tGrp);
      return flame;
    };
    this.flameMeshes = [makeTorch(1.55, 1.85), makeTorch(-2.15, 3.65)];

    this.decorCrystals = [];
    const crystalSpots = [[-3.45, 2.2, 0.3], [-3.42, -1.8, -0.4], [3.38, 3.9, 0.25], [3.38, -2.6, -0.35]];
    for (const [cx, cy, rz] of crystalSpots) {
      const cr = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), this.mats.crystal);
      cr.scale.set(0.7, 1.6, 0.7);
      cr.position.set(cx, cy, 0.22);
      cr.rotation.z = rz;
      g.add(cr);
      this.decorCrystals.push(cr);
    }

    // 底部 8 個 3D 碎石出口閘門與發光信標
    this.exitGates = [];
    for (let c = 0; c < 8; c++) {
      const gateGrp = new THREE.Group();
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.36), this.mats.steel);
      const beaconMat = new THREE.MeshStandardMaterial({
        color: 0xfbbf24, emissive: 0x92400e, emissiveIntensity: 0.4, roughness: 0.25
      });
      const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), beaconMat);
      beacon.position.set(0, 0.10, 0.22);
      gateGrp.add(door, beacon);
      this.scene.add(gateGrp);
      this.exitGates.push({ grp: gateGrp, door, beacon, beaconMat, open: false, connected: false });
    }
  }

  _initCharacters() {
    this.king3D = createRoyalKing3D();
    this.king3D.group.scale.setScalar(1.38);
    this.king3D.group.position.set(coreToWorldX(412), coreToWorldY(686), 0.16);
    this.scene.add(this.king3D.group);

    this.miner3D = createMinerKnight3D();
    this.miner3D.group.scale.setScalar(1.22);
    this.miner3D.group.position.set(coreToWorldX(104), coreToWorldY(686), 0.28);
    this.scene.add(this.miner3D.group);

    this.vine3D = createMonsterVine3D();
    this.scene.add(this.vine3D.group);
  }

  _initLegendPlaque() {
    const THREE = getTHREE();
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 96;
    this.legendCanvas = canvas;
    this.legendCtx = canvas.getContext('2d');
    this.legendTex = new THREE.CanvasTexture(canvas);
    this.legendTex.encoding = THREE.sRGBEncoding;

    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(5.06, 0.46),
      new THREE.MeshBasicMaterial({ map: this.legendTex, transparent: true })
    );
    plaque.position.set(coreToWorldX(443), coreToWorldY(709), 0.72);
    this.legendPlaque = plaque;
    this.scene.add(plaque);
    this._legendKey = '';
  }

  _initPebbleInstancers() {
    const THREE = getTHREE();
    const maxN = 4800;
    const rockGeo0 = new THREE.IcosahedronGeometry(1.06, 0);
    const rockGeo1 = new THREE.DodecahedronGeometry(1.04, 0);
    const goldGeo = new THREE.DodecahedronGeometry(1.12, 0);

    const mat0 = new THREE.MeshStandardMaterial({
      color: 0xd8dee6, roughness: 0.68, metalness: 0.08, flatShading: true
    });
    const mat1 = new THREE.MeshStandardMaterial({
      color: 0xc2cbd6, roughness: 0.74, metalness: 0.10, flatShading: true
    });
    const matGold = new THREE.MeshPhysicalMaterial({
      color: 0xffd23f, roughness: 0.18, metalness: 0.88, emissive: 0x663a00, emissiveIntensity: 0.45,
      clearcoat: 0.8, flatShading: true
    });

    this.pebbleMeshes = [
      new THREE.InstancedMesh(rockGeo0, mat0, maxN),
      new THREE.InstancedMesh(rockGeo1, mat1, maxN),
      new THREE.InstancedMesh(goldGeo, matGold, 300)
    ];
    for (const im of this.pebbleMeshes) {
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      im.frustumCulled = false;
      im.castShadow = false;
      im.receiveShadow = true;
      im.count = 0;
      this.scene.add(im);
    }
    this._tmpObj = new THREE.Object3D();
    this._tmpCol = new THREE.Color();
  }

  _initBoardPool() {
    const THREE = getTHREE();
    const gemGeos = createGemGeometries();
    const gemMats = [
      new THREE.MeshPhysicalMaterial({ color: 0xf4244a, emissive: 0x3b0410, roughness: 0.12, metalness: 0.12, clearcoat: 1.0 }),
      new THREE.MeshPhysicalMaterial({ color: 0xffb81c, emissive: 0x452600, roughness: 0.14, metalness: 0.18, clearcoat: 1.0 }),
      new THREE.MeshPhysicalMaterial({ color: 0x26c93a, emissive: 0x05360c, roughness: 0.14, metalness: 0.12, clearcoat: 1.0 }),
      new THREE.MeshPhysicalMaterial({ color: 0xdbeafe, emissive: 0x1e3a5f, roughness: 0.10, metalness: 0.15, clearcoat: 1.0 })
    ];
    const rainbowMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff, emissive: 0x8b5cf6, emissiveIntensity: 0.65, roughness: 0.08, metalness: 0.25, clearcoat: 1.0
    });
    const bombMat = new THREE.MeshPhysicalMaterial({
      color: 0x1e293b, emissive: 0x7c3aed, emissiveIntensity: 0.55, roughness: 0.18, metalness: 0.65, clearcoat: 0.9
    });
    const iceMat = new THREE.MeshPhysicalMaterial({
      color: 0xa5f3fc, emissive: 0x0284c7, emissiveIntensity: 0.28, roughness: 0.08,
      metalness: 0.05, clearcoat: 1.0, transparent: true, opacity: 0.52
    });
    const tileMat = new THREE.MeshStandardMaterial({ color: 0xd6dce4, roughness: 0.48, metalness: 0.12 });
    const tileMatAlt = new THREE.MeshStandardMaterial({ color: 0xc5ced9, roughness: 0.52, metalness: 0.12 });
    const trenchMat = new THREE.MeshStandardMaterial({ color: 0x1c1009, roughness: 0.95 });
    const goldMat = this.mats.trim;
    const rocketTipMat = new THREE.MeshStandardMaterial({ color: 0xffeb3b, emissive: 0xd97706, emissiveIntensity: 0.4, roughness: 0.25, metalness: 0.6 });

    this.gemMaterials = gemMats;
    this.rainbowMat = rainbowMat;

    this.tileSockets = [];
    this.gemSlots = [];

    for (let r = 0; r < 8; r++) {
      this.tileSockets[r] = [];
      this.gemSlots[r] = [];
      for (let c = 0; c < 8; c++) {
        // 底格與坑道深槽
        const socketGrp = new THREE.Group();
        const solidBox = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.76, 0.26), (r + c) % 2 === 0 ? tileMat : tileMatAlt);
        solidBox.position.z = -0.14;
        solidBox.receiveShadow = true;
        const rim = new THREE.Mesh(new THREE.BoxGeometry(0.79, 0.79, 0.06), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 }));
        rim.position.z = -0.04;
        const trenchBox = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.78, 0.14), trenchMat);
        trenchBox.position.z = -0.45;
        socketGrp.add(solidBox, rim, trenchBox);
        socketGrp.visible = false;
        this.scene.add(socketGrp);
        this.tileSockets[r][c] = { grp: socketGrp, solidBox, rim, trenchBox };

        // 寶石本體槽位
        const slotGrp = new THREE.Group();
        const gemBodyGroup = new THREE.Group();
        const gemMeshes = gemGeos.map((geo, idx) => {
          const m = new THREE.Mesh(geo, gemMats[idx]);
          m.castShadow = true;
          m.visible = false;
          gemBodyGroup.add(m);
          return m;
        });

        // 彩虹棱鏡寶石
        const rainbowMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 0), rainbowMat);
        rainbowMesh.visible = false;
        gemBodyGroup.add(rainbowMesh);

        // 水晶炸彈附加物（3D 雙陀螺環 + 核球）
        const bombGrp = new THREE.Group();
        const bCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 1), bombMat);
        const bRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.028, 8, 22), goldMat);
        const bRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.028, 8, 22), goldMat);
        bRing2.rotation.x = Math.PI * 0.5;
        bombGrp.add(bCore, bRing1, bRing2);
        bombGrp.visible = false;
        gemBodyGroup.add(bombGrp);

        // 火箭雙噴射頭附加物
        const rocketGrp = new THREE.Group();
        const rRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.025, 8, 24), goldMat);
        const coneL = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 8), rocketTipMat);
        coneL.rotation.z = Math.PI * 0.5;
        coneL.position.x = -0.36;
        const coneR = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 8), rocketTipMat);
        coneR.rotation.z = -Math.PI * 0.5;
        coneR.position.x = 0.36;
        rocketGrp.add(rRing, coneL, coneR);
        rocketGrp.visible = false;
        gemBodyGroup.add(rocketGrp);

        // 清晰高解像度題目徽章（CanvasTexture，只於內容變動時重繪）
        const texCanvas = document.createElement('canvas');
        texCanvas.width = 256;
        texCanvas.height = 256;
        const texCtx = texCanvas.getContext('2d');
        const tex = new THREE.CanvasTexture(texCanvas);
        tex.encoding = THREE.sRGBEncoding;
        const labelPlane = new THREE.Mesh(
          new THREE.PlaneGeometry(0.64, 0.64),
          new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
        );
        labelPlane.position.z = 0.22;

        // 3D 立體圖形動態容器（用於「立體圖形」模式的即時旋轉實體）
        const solidMount = new THREE.Group();
        solidMount.position.z = 0.16;
        solidMount.visible = false;

        // 3D 冰封外殼
        const iceShell = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.68, 0.42), iceMat);
        iceShell.position.z = 0.10;
        iceShell.visible = false;

        // 3D 皇家寶箱（右上角裝飾小寶箱）
        const chestGrp = new THREE.Group();
        const chBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.18), new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.5 }));
        const chLid = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.20), goldMat);
        chLid.position.y = 0.09;
        chestGrp.add(chBox, chLid);
        chestGrp.position.set(0.24, 0.24, 0.28);
        chestGrp.rotation.set(0.2, -0.3, 0);
        chestGrp.visible = false;

        // 選取／提示發光圓環
        const ringMat = new THREE.MeshBasicMaterial({ color: 0xffe14d, transparent: true, opacity: 0.9, side: THREE.DoubleSide });
        const haloRing = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.42, 24), ringMat);
        haloRing.position.z = 0.14;
        haloRing.visible = false;

        slotGrp.add(gemBodyGroup, labelPlane, solidMount, iceShell, chestGrp, haloRing);
        slotGrp.visible = false;
        this.scene.add(slotGrp);

        this.gemSlots[r][c] = {
          grp: slotGrp,
          gemBodyGroup,
          gemMeshes,
          rainbowMesh,
          bombGrp,
          rocketGrp,
          labelPlane,
          texCanvas,
          texCtx,
          tex,
          solidMount,
          solidShapeKey: '',
          iceShell,
          chestGrp,
          haloRing,
          ringMat,
          cachedKey: ''
        };
      }
    }

    // 提示箭頭（3D 金色箭頭）
    const arrowGrp = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.10, 0.08), goldMat);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.24, 6), goldMat);
    tip.rotation.z = -Math.PI * 0.5;
    tip.position.x = 0.24;
    arrowGrp.add(shaft, tip);
    arrowGrp.position.z = 0.46;
    arrowGrp.visible = false;
    this.scene.add(arrowGrp);
    this.hintArrow = arrowGrp;
  }

  _initFXPools() {
    const THREE = getTHREE();
    // 3D 爆裂碎片池
    const shardGeo = new THREE.OctahedronGeometry(0.085, 0);
    const shardCols = [0xf43f5e, 0xfacc15, 0x4ade80, 0xffffff, 0x67e8f9];
    this.shardMeshes = [];
    for (let i = 0; i < 160; i++) {
      const m = new THREE.Mesh(
        shardGeo,
        new THREE.MeshPhysicalMaterial({ color: shardCols[i % shardCols.length], roughness: 0.15, clearcoat: 1.0 })
      );
      m.visible = false;
      this.scene.add(m);
      this.shardMeshes.push(m);
    }

    // 3D 衝擊波光環池
    this.shockwaves = [];
    for (let i = 0; i < 12; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xfde047, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false
      });
      const mesh = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.42, 28), mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.shockwaves.push({ active: false, mesh, mat, t: 0, dur: 0.45, maxScale: 4 });
    }

    // 3D 浮動文字 Sprites 池
    this.floatSprites = [];
    for (let i = 0; i < 36; i++) {
      const cv = document.createElement('canvas');
      cv.width = 256; cv.height = 96;
      const tex = new THREE.CanvasTexture(cv);
      tex.encoding = THREE.sRGBEncoding;
      const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
      const sp = new THREE.Sprite(mat);
      sp.scale.set(1.5, 0.56, 1);
      sp.visible = false;
      this.scene.add(sp);
      this.floatSprites.push({ sp, mat, tex, cv, ctx: cv.getContext('2d'), lastKey: '' });
    }
  }

  _initHintHand() {
    const THREE = getTHREE();
    const grp = new THREE.Group();
    const matGlove = new THREE.MeshStandardMaterial({ color: 0xfde2c8, roughness: 0.45 });
    const matCuff = new THREE.MeshPhysicalMaterial({ color: 0x2047a8, roughness: 0.4, clearcoat: 0.3 });
    const matTrim = this.mats.trim;

    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), matGlove);
    palm.scale.set(1.0, 1.1, 0.65);
    const finger = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.065, 0.28, 12), matGlove);
    finger.position.set(-0.02, 0.24, 0.02);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), matGlove);
    tip.position.set(-0.02, 0.38, 0.02);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.16, 14), matCuff);
    cuff.position.set(0, -0.20, 0);
    const goldBand = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 8, 18), matTrim);
    goldBand.rotation.x = Math.PI * 0.5;
    goldBand.position.set(0, -0.13, 0);
    grp.add(palm, finger, tip, cuff, goldBand);
    grp.rotation.set(0.25, 0, 0.22);
    grp.position.z = 0.72;
    grp.visible = false;
    this.scene.add(grp);
    this.hintHand = grp;
  }

  _initConfetti() {
    const THREE = getTHREE();
    const geo = new THREE.BoxGeometry(0.14, 0.08, 0.015);
    const cols = [0xf43f5e, 0xfacc15, 0x4ade80, 0x38bdf8, 0xc084fc];
    this.confettiMeshes = [];
    for (let i = 0; i < 120; i++) {
      const m = new THREE.Mesh(
        geo,
        new THREE.MeshBasicMaterial({ color: cols[i % cols.length] })
      );
      m.visible = false;
      this.scene.add(m);
      this.confettiMeshes.push(m);
    }
  }

  setChapterTheme(themeKey, boardBottomY) {
    this.themeKey = themeKey;
    this.boardBottomY = boardBottomY;
    const t = CHAPTER_THEMES[themeKey] || CHAPTER_THEMES.timber;
    this.scene.background.setHex(t.bg);
    this.mats.pillar.color.setHex(t.pillar);
    this.mats.trim.color.setHex(t.trim);
    this.mats.backWall.color.setHex(t.backWall);
    this.mats.tunnelBack.color.setHex(t.tunnelBack);
    this.mats.chamberWall.color.setHex(t.chamberWall);
    this.mats.tongue.color.setHex(t.tongue);
    this.mats.crystal.color.setHex(t.crystal);
    this.mats.crystal.emissive.setHex(t.crystal);
    this.torchChamber.color.setHex(t.torchColor);
    this.torchTunnel.color.setHex(t.torchColor);
    this.hemi.color.setHex(t.ambientSky);
    this.hemi.groundColor.setHex(t.ambientGround);
  }

  triggerShake(amp = 0.12) {
    this.shakeAmp = Math.max(this.shakeAmp, amp);
  }

  triggerShockwave(cx, cy, colorHex = 0xfde047, maxScale = 3.2) {
    for (const sw of this.shockwaves) {
      if (sw.active) continue;
      sw.active = true;
      sw.t = 0;
      sw.dur = 0.42;
      sw.maxScale = maxScale;
      sw.mat.color.setHex(colorHex);
      sw.mat.opacity = 0.95;
      sw.mesh.position.set(coreToWorldX(cx), coreToWorldY(cy), 0.45);
      sw.mesh.scale.setScalar(0.5);
      sw.mesh.visible = true;
      this.fxLight.color.setHex(colorHex);
      this.fxLight.position.set(coreToWorldX(cx), coreToWorldY(cy), 1.6);
      this.fxLight.intensity = 2.6;
      return;
    }
  }

  triggerComboBolt() {
    this.triggerShockwave(220, 140, 0x38bdf8, 3.8);
    this.triggerShake(0.14);
  }

  resize(width, height) {
    const w = Math.max(1, width);
    const h = Math.max(1, height);
    this.renderer.setSize(w, h, false);
    const aspect = w / h;
    this.camera.aspect = aspect;
    // 保證核心 720x1280 區域完整呈現；iPad 3:4 或寬螢幕自動向兩旁延伸 3D 木雕舞台
    this.halfH = Math.max(6.4, 3.6 / aspect);
    const fovRad = (this.camera.fov * Math.PI) / 180;
    this.camBaseZ = this.halfH / Math.tan(fovRad * 0.5);
    this.camera.position.set(0, 0, this.camBaseZ);
    this.camera.lookAt(0, 0, 0);
    this.camera.updateProjectionMatrix();
  }

  screenToCore(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const ndcX = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ndcY = -(((clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1);
    const worldX = ndcX * this.halfH * this.camera.aspect;
    const worldY = ndcY * this.halfH;
    return {
      x: worldX * 100 + 360,
      y: 640 - worldY * 100
    };
  }

  _updateLegendPlaque(game) {
    if (!game.boardInfo || game.state === 'start' || game.mathSet.length !== 3) {
      this.legendPlaque.visible = false;
      return;
    }
    this.legendPlaque.visible = true;
    const shapeMode = game._isShapeMode();
    const useColor = game._isColorByValue();
    const key = `${shapeMode}|${useColor}|${game.mathSet.map((m) => m.val).join(',')}`;
    if (key === this._legendKey) return;
    this._legendKey = key;

    const ctx = this.legendCtx;
    ctx.clearRect(0, 0, 1024, 96);
    ctx.fillStyle = 'rgba(38, 16, 4, 0.92)';
    drawRoundedRectPath(ctx, 4, 4, 1016, 88, 18);
    ctx.fill();
    ctx.strokeStyle = '#ffd24c';
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = '900 36px "PingFang HK", "Noto Sans TC", sans-serif';
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(shapeMode ? '找出：' : '目標：', 24, 49);

    const gemCols = ['#f4244a', '#ffb81c', '#26c93a'];
    game.mathSet.forEach((m, i) => {
      const bx = 152 + i * 285;
      if (shapeMode && ART_IMG[m.icon]) {
        ctx.drawImage(ART_IMG[m.icon], bx, 10, 74, 74);
      } else {
        ctx.fillStyle = useColor ? gemCols[i] : '#dbeafe';
        ctx.beginPath();
        ctx.arc(bx + 30, 48, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 4;
        ctx.stroke();
      }
      ctx.font = '900 42px "PingFang HK", "Noto Sans TC", sans-serif';
      ctx.lineWidth = 8;
      ctx.strokeStyle = '#1f1006';
      ctx.fillStyle = '#ffffff';
      ctx.strokeText(String(m.val), bx + 78, 50);
      ctx.fillText(String(m.val), bx + 78, 50);
    });
    this.legendTex.needsUpdate = true;
  }

  _drawGemBadge(slot, expr, shapeMode, useColor, valIdx, isSpecialRainbow) {
    if (isSpecialRainbow) {
      slot.labelPlane.visible = false;
      slot.solidMount.visible = false;
      return;
    }
    if (shapeMode && expr.kind === 'img' && expr.shapeKey) {
      // 立體圖形實體直接在 3D 舞台即時旋轉！
      slot.labelPlane.visible = false;
      slot.solidMount.visible = true;
      if (slot.solidShapeKey !== expr.shapeKey) {
        while (slot.solidMount.children.length) slot.solidMount.remove(slot.solidMount.children[0]);
        slot.solidMount.add(createSolidShapeMesh(expr.shapeKey));
        slot.solidShapeKey = expr.shapeKey;
      }
      return;
    }

    slot.solidMount.visible = false;
    slot.labelPlane.visible = true;

    const key = `${shapeMode ? 'S' : 'M'}|${useColor ? valIdx : 'W'}|${expr.text}`;
    if (slot.cachedKey === key) return;
    slot.cachedKey = key;

    const ctx = slot.texCtx;
    ctx.clearRect(0, 0, 256, 256);

    if (shapeMode) {
      const TINT = [['#ffe4e6', '#fecdd3'], ['#fef3c7', '#fde68a'], ['#dcfce7', '#bbf7d0']];
      const tint = useColor && valIdx >= 0 ? TINT[valIdx] : ['#ffffff', '#e2e8f0'];
      const g = ctx.createLinearGradient(0, 12, 0, 244);
      g.addColorStop(0, tint[0]);
      g.addColorStop(1, tint[1]);
      drawRoundedRectPath(ctx, 14, 14, 228, 228, 34);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.strokeStyle = 'rgba(120, 82, 32, 0.72)';
      ctx.stroke();

      if (expr.kind === 'obj' && ART_IMG[expr.img]) {
        ctx.drawImage(ART_IMG[expr.img], 24, 24, 208, 208);
      } else if (expr.kind === 'name') {
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `900 ${expr.name.length >= 3 ? 66 : 78}px "PingFang HK", "Noto Sans TC", sans-serif`;
        ctx.fillStyle = '#4a2006';
        ctx.fillText(expr.name, 128, 130);
      } else if (expr.kind === 'props') {
        ctx.textBaseline = 'middle';
        ctx.font = '900 50px "PingFang HK", "Noto Sans TC", sans-serif';
        const rows = [[`${expr.F}`, '個面', '#1d4ed8'], [`${expr.E}`, '條棱', '#c2410c'], [`${expr.V}`, '個頂', '#15803d']];
        rows.forEach(([num, word, col], idx) => {
          const y = 66 + idx * 62;
          ctx.textAlign = 'right';
          ctx.fillStyle = col;
          ctx.fillText(num, 114, y);
          ctx.textAlign = 'left';
          ctx.fillStyle = '#4a2006';
          ctx.fillText(word, 122, y);
        });
      } else if (expr.kind === 'net') {
        ctx.save();
        ctx.translate(128, 128);
        drawNet(ctx, expr.net, 188);
        ctx.restore();
      }
    } else {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      const isTwoLine = expr.bottom && expr.text.length >= 5;
      if (isTwoLine) {
        const fs = expr.top.length >= 4 ? 54 : 62;
        ctx.font = `900 ${fs}px "PingFang HK", "Noto Sans TC", sans-serif`;
        ctx.lineWidth = 17;
        ctx.strokeStyle = '#1f1006';
        ctx.fillStyle = '#ffffff';
        ctx.strokeText(expr.top, 128, 92);
        ctx.fillText(expr.top, 128, 92);
        ctx.strokeText(expr.bottom, 128, 166);
        ctx.fillText(expr.bottom, 128, 166);
      } else {
        const fs = expr.text.length >= 4 ? 62 : expr.text.length >= 3 ? 72 : 86;
        ctx.font = `900 ${fs}px "PingFang HK", "Noto Sans TC", sans-serif`;
        ctx.lineWidth = 18;
        ctx.strokeStyle = '#1f1006';
        ctx.fillStyle = '#ffffff';
        ctx.strokeText(expr.text, 128, 130);
        ctx.fillText(expr.text, 128, 130);
      }
    }
    slot.tex.needsUpdate = true;
  }

  render(game, interp, nowSec, dt) {
    // 更新環境燈光與動態鏡頭震動
    this.torchChamber.intensity = 1.3 + Math.sin(nowSec * 8.3) * 0.16;
    this.torchTunnel.intensity = 1.05 + Math.cos(nowSec * 7.1) * 0.14;
    if (this.flameMeshes) {
      this.flameMeshes.forEach((f, idx) => {
        const s = 1 + Math.sin(nowSec * 12 + idx * 2) * 0.14;
        f.scale.set(0.8 * s, 1.45 * s, 0.8 * s);
      });
    }
    if (this.decorCrystals) {
      this.decorCrystals.forEach((c, idx) => { c.rotation.y = nowSec * 0.6 + idx; });
    }

    if (this.fxLight.intensity > 0.01) this.fxLight.intensity *= Math.exp(-dt * 8);
    else this.fxLight.intensity = 0;

    if (this.shakeAmp > 0.002) {
      this.camera.position.set(
        (Math.random() - 0.5) * this.shakeAmp,
        (Math.random() - 0.5) * this.shakeAmp,
        this.camBaseZ
      );
      this.shakeAmp *= Math.exp(-dt * 12);
    } else {
      this.shakeAmp = 0;
      this.camera.position.set(0, 0, this.camBaseZ);
    }

    const fillNow = game.state === 'start' ? 0.5 : game.fill;
    const danger = Math.max(0, Math.min(1, (fillNow - 0.68) / 0.28));
    this.dangerLight.intensity = danger > 0.02 ? danger * (1.2 + Math.sin(nowSec * 6) * 0.6) : 0;

    // 更新擠壓牆與齒輪
    const shift = game.state === 'start' ? 0 : game.wallShift;
    this.crusherWall.position.x = coreToWorldX(336 + shift);
    for (const gear of this.crusherGears) gear.rotation.y = shift * 0.05;

    // 更新 3D 國王
    let kingMode = 'brace';
    if (game.state === 'start') kingMode = 'wave';
    else if (game.state === 'win') kingMode = 'win';
    else if (game.state === 'lose') kingMode = 'lose';
    const strain = Math.min(1, Math.max(0, (fillNow - 0.35) / 0.6));
    const kingX = game.state === 'start' ? 495 : 408 + shift;
    this.king3D.group.position.x = coreToWorldX(kingX);
    this.king3D.update({
      mode: kingMode,
      strain,
      time: nowSec,
      crownPop: game.crownPopTimer,
      reliefTimer: game.kingReliefTimer || 0
    });

    // 更新 3D 皇家礦工騎士
    this.miner3D.update(dt, nowSec, danger);

    // 更新 3D 食人藤蔓 Boss
    this.vine3D.update({
      time: nowSec,
      fillNow,
      inflowActive: game.inflowActive && game.state === 'playing',
      frozenRatio: Math.min(1, (game.vineFreezeTimer || 0) / 1.5),
      recoil: game.vineRecoil || 0
    });

    // 更新 3D 目標牌
    this._updateLegendPlaque(game);

    // 更新 3D 碎石 InstancedMesh（普通岩石兩批 + 黃金礦石第三批）
    const ph = game.physics;
    const scale = ph.radius / 100;
    let c0 = 0, c1 = 0, cG = 0;
    const m0 = this.pebbleMeshes[0], m1 = this.pebbleMeshes[1], mG = this.pebbleMeshes[2];
    for (let i = 0; i < ph.count; i++) {
      if (!ph.alive[i]) continue;
      const ix = ph.px[i] + (ph.x[i] - ph.px[i]) * interp;
      const iy = ph.py[i] + (ph.y[i] - ph.py[i]) * interp;
      this._tmpObj.position.set(coreToWorldX(ix), coreToWorldY(iy), ((i % 5) - 2) * 0.025);
      this._tmpObj.rotation.set(ph.ang[i] * 0.5, ph.ang[i] * 0.3, ph.ang[i]);
      this._tmpObj.scale.setScalar(scale);
      this._tmpObj.updateMatrix();
      const sh = ph.shade[i];
      if (i % 24 === 0) {
        mG.setMatrixAt(cG, this._tmpObj.matrix);
        cG++;
      } else if (ph.sprite[i] < 4) {
        m0.setMatrixAt(c0, this._tmpObj.matrix);
        this._tmpCol.setRGB(sh, sh, sh * 1.02);
        m0.setColorAt(c0, this._tmpCol);
        c0++;
      } else {
        m1.setMatrixAt(c1, this._tmpObj.matrix);
        this._tmpCol.setRGB(sh * 0.96, sh * 0.98, sh);
        m1.setColorAt(c1, this._tmpCol);
        c1++;
      }
    }
    m0.count = c0; m0.instanceMatrix.needsUpdate = true; if (m0.instanceColor) m0.instanceColor.needsUpdate = true;
    m1.count = c1; m1.instanceMatrix.needsUpdate = true; if (m1.instanceColor) m1.instanceColor.needsUpdate = true;
    mG.count = cG; mG.instanceMatrix.needsUpdate = true;

    // 彩虹閃爍動態材質
    const hue = (nowSec * 0.35) % 1;
    this.rainbowMat.emissive.setHSL(hue, 0.85, 0.45);

    // 更新 8×8 寶石板、立體圖形、冰封、寶箱與提示圈
    const bi = game.boardInfo;
    const showBoard = bi && game.state !== 'start';
    const shapeMode = showBoard ? game._isShapeMode() : false;
    const useColor = showBoard ? game._isColorByValue() : true;
    const flipAngle = game.flipAnim > 0 ? (1 - game.flipAnim / 0.45) * Math.PI : 0;
    const pulse = 0.65 + 0.35 * Math.sin(nowSec * 6);
    const hintVisible = game.state === 'playing' && game.hint && !game.swapAnim && !game.popAnim &&
      (game.tutorialStep > 0 || game.idleTimer >= game._idleHintSecs());

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const sock = this.tileSockets[r][c];
        const slot = this.gemSlots[r][c];
        if (!showBoard || r >= bi.rows || c < bi.rowStarts[r] || c >= bi.cols) {
          sock.grp.visible = false;
          slot.grp.visible = false;
          continue;
        }

        const cx = bi.leftX + (c + 0.5) * bi.cellW;
        const cy = bi.topY + (r + 0.5) * bi.cellH;
        const wx = coreToWorldX(cx);
        const wy = coreToWorldY(cy);
        const cellScale = Math.min(bi.cellW, bi.cellH) / 80;

        const vIdx = game.valGrid[r][c];
        sock.grp.visible = true;
        sock.grp.position.set(wx, wy, 0);
        sock.grp.scale.set(bi.cellW / 80, bi.cellH / 80, 1);
        sock.solidBox.visible = vIdx >= 0;
        sock.rim.visible = vIdx >= 0;
        sock.trenchBox.visible = vIdx < 0;

        if (vIdx < 0) {
          slot.grp.visible = false;
          continue;
        }

        slot.grp.visible = true;
        const pos = game._getGemRenderPos(r, c);
        const isDragged = game.dragState && game.dragState.r === r && game.dragState.c === c;
        const isSelected = game.selected && game.selected.r === r && game.selected.c === c;
        const zLift = isDragged ? 0.52 : isSelected ? 0.34 : 0.08;

        slot.grp.position.set(coreToWorldX(pos.x), coreToWorldY(pos.y), zLift);
        slot.grp.scale.set(cellScale * pos.scaleX, cellScale * pos.scaleY, cellScale * pos.scale);
        slot.grp.rotation.y = flipAngle;

        const sp = game.specialGrid[r][c];
        const isRainbow = sp === 'rainbow';
        const isBomb = sp === 'bomb';
        const isRocket = sp === 'rocket_h' || sp === 'rocket_v';

        // 切換正確的 3D 寶石形狀
        slot.gemMeshes.forEach((m, idx) => {
          if (shapeMode || isRainbow || isBomb) {
            m.visible = false;
          } else if (useColor) {
            m.visible = idx === vIdx;
          } else {
            m.visible = idx === 3;
          }
        });
        slot.rainbowMesh.visible = isRainbow;
        if (isRainbow) {
          slot.rainbowMesh.rotation.y = nowSec * 2.1;
          slot.rainbowMesh.rotation.x = nowSec * 1.3;
        }
        slot.bombGrp.visible = isBomb;
        if (isBomb) {
          slot.bombGrp.rotation.z = nowSec * 2.2;
          slot.bombGrp.children[1].rotation.x = nowSec * 3.1;
          slot.bombGrp.children[2].rotation.y = nowSec * 2.7;
        }
        slot.rocketGrp.visible = isRocket;
        if (isRocket) {
          slot.rocketGrp.rotation.z = sp === 'rocket_v' ? Math.PI * 0.5 : 0;
          slot.rocketGrp.rotation.x = Math.sin(nowSec * 4) * 0.15;
        }

        // 冰封與寶箱 3D 覆蓋
        const iced = game.iceGrid && game.iceGrid[r][c] > 0;
        slot.iceShell.visible = !!iced;
        const hasChest = game.chestGrid && game.chestGrid[r][c];
        slot.chestGrp.visible = !!hasChest;
        if (hasChest) slot.chestGrp.rotation.y = -0.3 + Math.sin(nowSec * 3.5 + c) * 0.15;

        // 寶石本體微傾斜或浮動
        slot.gemBodyGroup.rotation.y = Math.sin(nowSec * 1.8 + r + c * 0.7) * 0.12;
        slot.gemBodyGroup.rotation.x = isDragged ? 0.18 : Math.cos(nowSec * 1.5 + c) * 0.08;

        // 題目徽章或即時旋轉 3D 立體圖形
        this._drawGemBadge(slot, game.exprGrid[r][c], shapeMode, useColor, vIdx, isRainbow);
        if (slot.solidMount.visible && slot.solidMount.children[0]) {
          slot.solidMount.children[0].rotation.y = nowSec * 1.2 + c * 0.4;
          slot.solidMount.children[0].rotation.x = 0.38 + Math.sin(nowSec * 1.6 + r) * 0.14;
        }

        // 選取／提示發光圓環
        let ringCol = null;
        if (isSelected) ringCol = 0xffffff;
        else if (hintVisible) {
          if (game.hint.from[0] === r && game.hint.from[1] === c) ringCol = 0xffe14d;
          else if (game.hint.cells.some(([hr, hc]) => hr === r && hc === c)) ringCol = 0x7dff5a;
        }
        slot.haloRing.visible = ringCol !== null;
        if (ringCol !== null) {
          slot.ringMat.color.setHex(ringCol);
          slot.ringMat.opacity = pulse;
          slot.haloRing.rotation.z = nowSec * 1.8;
        }
      }
    }

    // 底部 8 個 3D 出口閘門
    for (let c = 0; c < 8; c++) {
      const eg = this.exitGates[c];
      if (!showBoard || c >= bi.cols) {
        eg.grp.visible = false;
        continue;
      }
      eg.grp.visible = true;
      const open = game.valGrid[bi.rows - 1][c] < 0;
      const conn = !!(game.exitConnected && game.exitConnected[c]);
      const gx = coreToWorldX(bi.leftX + (c + 0.5) * bi.cellW);
      const gy = coreToWorldY(bi.topY + bi.rows * bi.cellH + 8);
      eg.grp.position.set(gx, gy, 0.08);
      eg.door.position.x = open ? -0.35 : 0;
      eg.door.scale.x = open ? 0.22 : 1.0;
      eg.beaconMat.color.setHex(conn ? 0x4ade80 : open ? 0xfbbf24 : 0x64748b);
      eg.beaconMat.emissive.setHex(conn ? 0x16a34a : open ? 0xb45309 : 0x1e293b);
      eg.beaconMat.emissiveIntensity = conn ? 1.5 : open ? 0.8 : 0.15;
    }

    // 提示箭頭與 3D 小手
    if (hintVisible) {
      const h = game.hint;
      const fx = bi.leftX + (h.from[1] + 0.5) * bi.cellW;
      const fy = bi.topY + (h.from[0] + 0.5) * bi.cellH;
      const tx = bi.leftX + (h.to[1] + 0.5) * bi.cellW;
      const ty = bi.topY + (h.to[0] + 0.5) * bi.cellH;
      this.hintArrow.visible = true;
      this.hintArrow.position.set(coreToWorldX((fx + tx) * 0.5), coreToWorldY((fy + ty) * 0.5), 0.48);
      this.hintArrow.rotation.z = Math.atan2(-(ty - fy), tx - fx);

      const cycle = (nowSec * 1.15) % 1;
      const ease = cycle < 0.7 ? cycle / 0.7 : 1;
      const hx = fx + (tx - fx) * ease + 22;
      const hy = fy + (ty - fy) * ease + 42;
      this.hintHand.visible = true;
      this.hintHand.position.set(coreToWorldX(hx), coreToWorldY(hy), 0.72);
    } else {
      this.hintArrow.visible = false;
      this.hintHand.visible = false;
    }

    // 3D 碎裂粒子
    for (let i = 0; i < this.shardMeshes.length; i++) {
      const p = game.shardPool[i];
      const m = this.shardMeshes[i];
      if (!p || !p.active) { m.visible = false; continue; }
      m.visible = true;
      m.position.set(coreToWorldX(p.x), coreToWorldY(p.y), 0.35 + (1 - p.life / p.maxLife) * 0.25);
      m.rotation.set(p.rot, p.rot * 1.4, p.rot * 0.7);
      m.scale.setScalar((p.size / 14) * (1 - p.life / p.maxLife));
    }

    // 3D 衝擊波光環
    for (const sw of this.shockwaves) {
      if (!sw.active) continue;
      sw.t += dt;
      if (sw.t >= sw.dur) {
        sw.active = false;
        sw.mesh.visible = false;
        continue;
      }
      const u = sw.t / sw.dur;
      sw.mesh.scale.setScalar(0.5 + u * sw.maxScale);
      sw.mat.opacity = 1 - u;
    }

    // 3D 浮動分數／算式提示
    for (let i = 0; i < this.floatSprites.length; i++) {
      const f = game.floatPool[i];
      const fs = this.floatSprites[i];
      if (!f || !f.active) { fs.sp.visible = false; continue; }
      const key = `${f.text}|${f.color}`;
      if (fs.lastKey !== key) {
        fs.lastKey = key;
        const ctx = fs.ctx;
        ctx.clearRect(0, 0, 256, 96);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        ctx.font = '900 44px "PingFang HK", "Noto Sans TC", sans-serif';
        ctx.lineWidth = 11;
        ctx.strokeStyle = '#3b1700';
        ctx.fillStyle = f.color || '#fff582';
        ctx.strokeText(f.text, 128, 48);
        ctx.fillText(f.text, 128, 48);
        fs.tex.needsUpdate = true;
      }
      fs.sp.visible = true;
      fs.sp.position.set(coreToWorldX(f.x), coreToWorldY(f.y), 0.78);
      fs.mat.opacity = Math.max(0, 1 - f.life / f.maxLife);
    }

    // 3D 勝利彩帶
    const isWin = game.state === 'win';
    for (let i = 0; i < this.confettiMeshes.length; i++) {
      const c = game.confettiPool[i];
      const m = this.confettiMeshes[i];
      if (!isWin || !c || !c.active) { m.visible = false; continue; }
      m.visible = true;
      m.position.set(coreToWorldX(c.x), coreToWorldY(c.y), 0.9 + (i % 5) * 0.12);
      m.rotation.set(c.rot, c.rot * 1.7, c.rot * 0.9);
    }

    this.renderer.render(this.scene, this.camera);
  }
}
