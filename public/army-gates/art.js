// Local 3D art & three-ring castle architecture for the army-gates scene.
const armyArt = (() => {
  const loader = new THREE.TextureLoader();
  const textures = new Map();
  const materials = new Map();
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const marker = new THREE.Object3D();

  function texture(name) {
    if (!textures.has(name)) {
      const map = loader.load('art/' + name + '.webp');
      map.encoding = THREE.sRGBEncoding;
      textures.set(name, map);
    }
    return textures.get(name);
  }
  function paint(color) {
    if (!materials.has(color)) materials.set(color, new THREE.MeshLambertMaterial({ color }));
    return materials.get(color);
  }
  function block(group, x, y, z, w, h, d, materialOrColor) {
    const mat = typeof materialOrColor === 'number' ? paint(materialOrColor) : materialOrColor;
    const m = new THREE.Mesh(cube, mat);
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    group.add(m);
    return m;
  }
  const tintColorTmp = new THREE.Color();
  const cBaseTmp = new THREE.Color();
  const cTintTmp = new THREE.Color();

  // Merge transformed non-indexed parts with linear vertex colors into one BufferGeometry.
  function mergeColoredParts(parts) {
    let totalVerts = 0;
    const prepared = [];
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const eu = new THREE.Euler();
    const vPos = new THREE.Vector3();
    const vScale = new THREE.Vector3();
    for (const part of parts) {
      const g = part.geo.index ? part.geo.toNonIndexed() : part.geo.clone();
      g.deleteAttribute('uv');
      eu.set(part.rx || 0, part.ry || 0, part.rz || 0);
      q.setFromEuler(eu);
      m4.compose(
        vPos.set(part.x || 0, part.y || 0, part.z || 0),
        q,
        vScale.set(part.sx ?? 1, part.sy ?? 1, part.sz ?? 1)
      );
      g.applyMatrix4(m4);
      const posAttr = g.attributes.position;
      const normAttr = g.attributes.normal;
      totalVerts += posAttr.count;
      prepared.push({ g, posAttr, normAttr, color: part.color });
    }
    const positions = new Float32Array(totalVerts * 3);
    const normals = new Float32Array(totalVerts * 3);
    const colors = new Float32Array(totalVerts * 3);
    let offset = 0;
    for (const item of prepared) {
      const cnt = item.posAttr.count;
      positions.set(item.posAttr.array, offset * 3);
      if (item.normAttr) normals.set(item.normAttr.array, offset * 3);
      tintColorTmp.setHex(item.color).convertSRGBToLinear();
      for (let i = 0; i < cnt; i++) {
        const idx = (offset + i) * 3;
        colors[idx] = tintColorTmp.r;
        colors[idx + 1] = tintColorTmp.g;
        colors[idx + 2] = tintColorTmp.b;
      }
      offset += cnt;
      item.g.dispose();
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    out.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return out;
  }

  function addGroundShadow(group, rx, rz, opacity = 0.28) {
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(1, 24),
      new THREE.MeshBasicMaterial({ color: 0x2b2832, transparent: true, opacity, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.028;
    shadow.scale.set(rx, rz, 1);
    group.add(shadow);
    return shadow;
  }

  function sprite(name, w, h) {
    if (name === 'barrel') {
      const g = new THREE.Group();
      const oak = new THREE.MeshPhongMaterial({ color: 0x92400e, shininess: 22 });
      const iron = new THREE.MeshPhongMaterial({ color: 0x334155, shininess: 65 });
      const redBand = new THREE.MeshPhongMaterial({ color: 0xdc2626, shininess: 35 });
      const sparkMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.34, w * 0.31, h * 0.80, 14), oak);
      cyl.position.y = h * 0.42;
      g.add(cyl);
      for (const yRatio of [0.16, 0.42, 0.68]) {
        const hoop = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.365, w * 0.365, h * 0.08, 14), iron);
        hoop.position.y = h * yRatio;
        g.add(hoop);
      }
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.28, w * 0.30, h * 0.08, 14), redBand);
      cap.position.y = h * 0.82;
      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.355, w * 0.355, h * 0.14, 14), redBand);
      stripe.position.y = h * 0.42;
      const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, h * 0.16, 6), new THREE.MeshLambertMaterial({ color: 0xd6d3d1 }));
      fuse.position.set(0.05, h * 0.90, 0);
      fuse.rotation.z = -0.25;
      const spark = new THREE.Mesh(new THREE.OctahedronGeometry(w * 0.13, 0), sparkMat);
      spark.position.set(0.08, h * 0.98, 0);
      addGroundShadow(g, w * 0.42, w * 0.36, 0.3);
      g.add(cap, stripe, fuse, spark);
      return g;
    }
    if (name === 'chest') {
      const g = new THREE.Group();
      const wood = new THREE.MeshPhongMaterial({ color: 0x78350f, shininess: 28 });
      const gold = new THREE.MeshPhongMaterial({ color: 0xfbbf24, shininess: 90 });
      const gem = new THREE.MeshBasicMaterial({ color: 0x34d399 });
      const base = new THREE.Mesh(new THREE.BoxGeometry(w * 0.86, h * 0.50, w * 0.58), wood);
      base.position.y = h * 0.26;
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.29, w * 0.29, w * 0.86, 12, 1, false, 0, Math.PI), wood);
      lid.rotation.z = Math.PI / 2;
      lid.rotation.y = Math.PI / 2;
      lid.position.y = h * 0.51;
      const rim = new THREE.Mesh(new THREE.BoxGeometry(w * 0.90, h * 0.10, w * 0.62), gold);
      rim.position.y = h * 0.50;
      g.add(base, lid, rim);
      for (const sx of [-0.30, 0.30]) {
        const strap = new THREE.Mesh(new THREE.BoxGeometry(w * 0.09, h * 0.56, w * 0.62), gold);
        strap.position.set(w * sx, h * 0.30, 0);
        g.add(strap);
      }
      const clasp = new THREE.Mesh(new THREE.BoxGeometry(w * 0.22, h * 0.26, 0.12), gold);
      clasp.position.set(0, h * 0.46, w * 0.30);
      const jewel = new THREE.Mesh(new THREE.OctahedronGeometry(w * 0.09, 0), gem);
      jewel.position.set(0, h * 0.46, w * 0.35);
      addGroundShadow(g, w * 0.50, w * 0.38, 0.3);
      g.add(clasp, jewel);
      return g;
    }
    const mat = new THREE.SpriteMaterial({ map: texture(name), alphaTest: .22, transparent: false });
    const sp = new THREE.Sprite(mat);
    sp.center.set(.5, 0);
    sp.scale.set(w, h, 1);
    return sp;
  }

  // True 3D articulated characters for all boss giants & princess (no 2D billboards).
  function marchingFigure(name, width, height) {
    const group = new THREE.Group();
    const rig = new THREE.Group();
    group.add(rig);

    const tintRecords = [];
    function registerMat(mat) {
      tintRecords.push({
        mat,
        baseColor: mat.color ? mat.color.getHex() : 0xffffff,
        baseEmissive: mat.emissive ? mat.emissive.getHex() : 0x000000
      });
      mat.color.convertSRGBToLinear();
      return mat;
    }
    function lamMat(color, opts = {}) {
      return registerMat(new THREE.MeshLambertMaterial({ color, ...opts }));
    }
    function phoMat(color, opts = {}) {
      return registerMat(new THREE.MeshPhongMaterial({ color, shininess: 65, ...opts }));
    }
    function addPart(parent, geo, mat, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.scale.set(sx, sy, sz);
      m.rotation.set(rx, ry, rz);
      parent.add(m);
      return m;
    }

    const boxGeo = new THREE.BoxGeometry(1, 1, 1);
    const sphGeo = new THREE.SphereGeometry(0.5, 22, 16);
    const cylGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);
    const coneGeo = new THREE.ConeGeometry(0.5, 1, 10);
    const octGeo = new THREE.OctahedronGeometry(0.5, 0);

    const torso = new THREE.Group();
    const head = new THREE.Group();
    const legLPivot = new THREE.Group();
    const legRPivot = new THREE.Group();
    const armLPivot = new THREE.Group();
    const armRPivot = new THREE.Group();
    let wingLPivot = null;
    let wingRPivot = null;

    const unitScale = height / 4.8;
    rig.scale.setScalar(unitScale);

    if (name === 'princess') {
      const skin = lamMat(0xfde0c4);
      const gownMain = phoMat(0xf472b6, { shininess: 45 });
      const gownDeep = phoMat(0xdb2777, { shininess: 50 });
      const gold = phoMat(0xfbbf24, { shininess: 95 });
      const hair = lamMat(0xfacc15);
      const white = lamMat(0xfff1f2);
      const darkEye = lamMat(0x1e293b);
      const ruby = phoMat(0xef4444, { emissive: 0x7f1d1d, shininess: 100 });
      const wandStar = phoMat(0xfef08a, { emissive: 0xd97706, shininess: 90 });

      rig.add(legLPivot, legRPivot, torso);
      legLPivot.position.set(-0.26, 1.0, 0);
      legRPivot.position.set(0.26, 1.0, 0);
      addPart(legLPivot, boxGeo, gold, 0, -0.82, 0.08, 0.28, 0.24, 0.42);
      addPart(legRPivot, boxGeo, gold, 0, -0.82, 0.08, 0.28, 0.24, 0.42);

      // Layered royal ballgown & bodice
      torso.position.set(0, 1.65, 0);
      addPart(torso, new THREE.CylinderGeometry(0.45, 1.15, 1.65, 36), gownMain, 0, -0.82, 0);
      addPart(torso, new THREE.CylinderGeometry(1.025, 1.22, 0.35, 36), gownDeep, 0, -1.48, 0);
      addPart(torso, new THREE.CylinderGeometry(0.42, 0.36, 0.92, 12), gownDeep, 0, 0.38, 0);
      addPart(torso, new THREE.CylinderGeometry(0.46, 0.48, 0.18, 12), gold, 0, -0.04, 0);
      addPart(torso, sphGeo, white, 0, 0.72, 0.16, 0.55, 0.30, 0.35);

      head.position.set(0, 1.24, 0);
      torso.add(head);
      addPart(head, sphGeo, skin, 0, 0, 0, 0.86, 0.88, 0.84);
      addPart(head, sphGeo, hair, 0, 0.14, -0.08, 0.94, 0.82, 0.92);
      addPart(head, sphGeo, hair, -0.40, -0.08, -0.02, 0.34, 0.64, 0.36);
      addPart(head, sphGeo, hair, 0.40, -0.08, -0.02, 0.34, 0.64, 0.36);
      addPart(head, sphGeo, hair, 0, -0.35, -0.36, 0.66, 0.85, 0.44);
      addPart(head, sphGeo, darkEye, -0.17, 0.03, 0.37, 0.12, 0.15, 0.08);
      addPart(head, sphGeo, darkEye, 0.17, 0.03, 0.37, 0.12, 0.15, 0.08);
      addPart(head, sphGeo, gownMain, -0.27, -0.09, 0.34, 0.14, 0.09, 0.06);
      addPart(head, sphGeo, gownMain, 0.27, -0.09, 0.34, 0.14, 0.09, 0.06);
      head.scale.setScalar(1.28);
      head.position.y += .09;
      const smile = new THREE.TorusGeometry(.085,.014,6,16,Math.PI*.8);
      addPart(head,smile,lamMat(0xa63d51),0,-.079,.399,1,.72,1,0,0,Math.PI*1.1);
      for (const side of [-1,1]) {
        addPart(head,sphGeo,white,side*.17-.016,.063,.408,.034,.04,.02);
        addPart(head,sphGeo,hair,side*.21,.28,.25,.52,.24,.25,0,0,-side*.54);
        addPart(head,sphGeo,ruby,side*.445,-.21,.17,.105,.16,.11);
        addPart(torso,sphGeo,gownMain,side*.55,-.59,.27,.55,1.42,.73,0,0,side*.44);
      }
      addPart(torso,octGeo,ruby,0,.6,.425,.23,.29,.15);
      for(const [r,y] of [[1.19,-1.62],[1.02,-1.39],[.54,-.2]])
        addPart(torso,new THREE.TorusGeometry(r,.037,6,40),gold,0,y,0,1,1,1,Math.PI/2);
      const pearl = phoMat(0xfff6da);
      for(let i=-5;i<=5;i++){
        const a=i*.235;
        addPart(torso,octGeo,i%2?pearl:gold,1.13*Math.sin(a),-1.51,1.13*Math.cos(a),.10,.14,.10);
      }
      for(const side of [-1,1]){
        addPart(torso,sphGeo,gownMain,side*.26,-.07,.45,.52,.31,.22,0,0,side*.22);
      }
      addPart(armLPivot,cylGeo,gold,-.067,-.51,.057,.19,.07,.19,0,0,-.18);
      addPart(torso,octGeo,gold,0,-.07,.56,.21,.25,.18);
      // Golden tiara crown
      addPart(head, cylGeo, gold, 0, 0.46, 0.04, 0.56, 0.18, 0.56);
      for (const sx of [-0.18, 0, 0.18]) {
        addPart(head, coneGeo, gold, sx, 0.63, 0.20, 0.14, 0.24, 0.14);
      }
      addPart(head, octGeo, ruby, 0, 0.54, 0.28, 0.14, 0.18, 0.10);

      armLPivot.position.set(-0.56, 0.68, 0);
      armRPivot.position.set(0.56, 0.68, 0);
      torso.add(armLPivot, armRPivot);
      addPart(armLPivot, sphGeo, white, 0, 0, 0, 0.36, 0.36, 0.36);
      addPart(armLPivot, cylGeo, skin, -0.04, -0.34, 0.04, 0.16, 0.52, 0.16, 0, 0, -0.18);
      addPart(armLPivot, sphGeo, skin, -0.08, -0.62, 0.06, 0.20, 0.20, 0.20);
      addPart(armRPivot, sphGeo, white, 0, 0, 0, 0.36, 0.36, 0.36);
      addPart(armRPivot, cylGeo, skin, 0.04, -0.32, 0.08, 0.16, 0.52, 0.16, -0.35, 0, 0.18);
      addPart(armRPivot, sphGeo, skin, 0.08, -0.56, 0.22, 0.20, 0.20, 0.20);
      // Royal star scepter wand
      addPart(armRPivot, cylGeo, gold, 0.10, -0.30, 0.52, 0.08, 1.05, 0.08, Math.PI * 0.32, 0, 0);
      addPart(armRPivot, octGeo, wandStar, 0.10, 0.05, 0.94, 0.34, 0.34, 0.34);
    } else {
      const palettes = {
        warlord: {
          armor: 0x991b1b, trim: 0xd97706, skin: 0x7c2d12, eye: 0xfef08a,
          weapon: 0x64748b, accent: 0xf59e0b, horn: 0xfef3c7, crown: false
        },
        frost_giant: {
          armor: 0x0284c7, trim: 0xbae6fd, skin: 0x38bdf8, eye: 0xe0f2fe,
          weapon: 0x67e8f9, accent: 0x7dd3fc, horn: 0xe0f2fe, crystal: true
        },
        giant: {
          armor: 0x475569, trim: 0xfbbf24, skin: 0xe2e8f0, eye: 0xfef08a,
          weapon: 0xfde047, accent: 0x93c5fd, horn: 0xfef3c7, wings: true
        },
        lava_giant: {
          armor: 0x1c1917, trim: 0xff5a1f, skin: 0x292524, eye: 0xfbbf24,
          weapon: 0xff4500, accent: 0xf97316, horn: 0xfb923c, magma: true
        },
        overlord: {
          armor: 0x3b0764, trim: 0xf59e0b, skin: 0x4c1d95, eye: 0xe879f9,
          weapon: 0xa855f7, accent: 0xd8b4fe, horn: 0xfbbf24, crown: true
        }
      };
      const pal = palettes[name] || palettes.warlord;
      const armorMat = phoMat(pal.armor, { shininess: 65 });
      const trimMat = phoMat(pal.trim, { shininess: 90, emissive: pal.magma ? 0x9a3412 : 0x000000 });
      const skinMat = lamMat(pal.skin);
      const eyeMat = phoMat(pal.eye, { emissive: pal.eye, shininess: 100 });
      const weaponMat = phoMat(pal.weapon, {
        shininess: 95,
        emissive: (pal.magma || name === 'overlord') ? pal.weapon : 0x000000,
        transparent: !!pal.crystal,
        opacity: pal.crystal ? 0.88 : 1
      });
      const accentMat = phoMat(pal.accent, {
        shininess: 85,
        transparent: !!pal.crystal,
        opacity: pal.crystal ? 0.84 : 1,
        emissive: pal.magma ? 0x9a3412 : (name === 'overlord' ? 0x581c87 : 0x000000)
      });
      const hornMat = phoMat(pal.horn, { shininess: 80 });

      rig.add(legLPivot, legRPivot, torso);
      legLPivot.position.set(-0.48, 1.55, 0);
      legRPivot.position.set(0.48, 1.55, 0);
      for (const lp of [legLPivot, legRPivot]) {
        addPart(lp, cylGeo, skinMat, 0, -0.45, 0, 0.56, 0.88, 0.56);
        addPart(lp, boxGeo, armorMat, 0, -1.05, 0.04, 0.64, 0.72, 0.68);
        addPart(lp, boxGeo, trimMat, 0, -0.78, 0.36, 0.44, 0.24, 0.14);
        addPart(lp, boxGeo, armorMat, 0, -1.42, 0.15, 0.66, 0.28, 0.86);
      }

      // Massive armored torso & pauldrons
      torso.position.set(0, 2.55, 0);
      addPart(torso, boxGeo, armorMat, 0, -0.72, 0, 1.58, 0.56, 1.04);
      addPart(torso, boxGeo, trimMat, 0, -0.54, 0, 1.64, 0.22, 1.10);
      addPart(torso, new THREE.CylinderGeometry(0.95, 0.78, 1.38, 8), armorMat, 0, 0.20, 0, 1.15, 1, 0.82);
      // Chest core / emblem on front (+z)
      addPart(torso, octGeo, accentMat, 0, 0.32, 0.68, 0.56, 0.68, 0.34);

      if (name === 'overlord') {
        addPart(torso, new THREE.BoxGeometry(1.75, 2.35, 0.16), lamMat(0x1e1b4b), 0, -0.15, -0.72, 1, 1, 1, 0.18, 0, 0);
      }

      if (pal.wings) {
        wingLPivot = new THREE.Group();
        wingRPivot = new THREE.Group();
        wingLPivot.position.set(-0.65, 0.55, -0.62);
        wingRPivot.position.set(0.65, 0.55, -0.62);
        torso.add(wingLPivot, wingRPivot);
        for (const [wp, side] of [[wingLPivot, -1], [wingRPivot, 1]]) {
          addPart(wp, boxGeo, trimMat, side * 0.95, 0.42, -0.1, 1.85, 0.24, 0.14, 0, 0, side * 0.34);
          addPart(wp, coneGeo, accentMat, side * 0.75, -0.05, -0.12, 0.62, 1.55, 0.14, 0, 0, side * 0.22);
          addPart(wp, coneGeo, skinMat, side * 1.35, 0.10, -0.14, 0.54, 1.65, 0.12, 0, 0, side * 0.42);
          addPart(wp, coneGeo, accentMat, side * 1.92, 0.36, -0.16, 0.44, 1.42, 0.10, 0, 0, side * 0.65);
        }
      }

      // Head, helmet, horns, eyes
      head.position.set(0, 1.30, 0.08);
      torso.add(head);
      addPart(head, boxGeo, armorMat, 0, 0, 0, 0.92, 0.96, 0.92);
      addPart(head, boxGeo, trimMat, 0, -0.22, 0.48, 0.72, 0.36, 0.16);
      addPart(head, boxGeo, eyeMat, -0.21, 0.08, 0.48, 0.20, 0.12, 0.08);
      addPart(head, boxGeo, eyeMat, 0.21, 0.08, 0.48, 0.20, 0.12, 0.08);


      if (pal.crown || pal.crystal || pal.magma) {
        for (const sx of [-0.26, 0, 0.26]) {
          addPart(head, coneGeo, pal.crystal ? weaponMat : trimMat, sx, 0.68, 0.1, 0.24, 0.62, 0.24);
        }
      }
      if (name === 'giant') {
        addPart(head, boxGeo, trimMat, 0, 0.66, -0.04, 0.20, 0.55, 0.75);
      }

      head.scale.setScalar(1.2);
      addPart(head,sphGeo,armorMat,0,.32,0,1.29,.78,1.26);
      addPart(head,cylGeo,trimMat,0,.3,0,1.39,.1,1.39);
      addPart(head,octGeo,accentMat,0,.32,.66,.26,.41,.15);
      addPart(torso,new THREE.TorusGeometry(.36,.065,6,8),trimMat,0,.31,.72);
      for(const side of [-1,1]){
        addPart(head,boxGeo,trimMat,side*.24,.18,.52,.5,.093,.14,0,0,side*.28);
        addPart(torso,boxGeo,trimMat,side*.63,.56,.59,.72,.14,.16,0,side*.52,side*.43);
        addPart(torso,sphGeo,armorMat,side*1.26,.87,0,1.19,.87,1.19);
        addPart(torso,cylGeo,trimMat,side*1.26,.73,0,1.2,.13,1.2);
        addPart(torso,octGeo,accentMat,side*1.26,.95,.58,.3,.37,.2);
      }
      // Shoulders + Arms + Distinct Weapons
      armLPivot.position.set(-1.18, 0.78, 0);
      armRPivot.position.set(1.18, 0.78, 0);
      torso.add(armLPivot, armRPivot);
      for (const [ap, side] of [[armLPivot, -1], [armRPivot, 1]]) {
        addPart(ap, sphGeo, armorMat, side * 0.08, 0.08, 0, 0.88, 0.78, 0.88);
        addPart(ap, coneGeo, pal.crystal ? weaponMat : trimMat, side * 0.24, 0.54, 0, 0.32, 0.65, 0.32, 0, 0, -side * 0.38);
        addPart(ap, cylGeo, skinMat, side * 0.12, -0.58, 0.05, 0.46, 1.05, 0.46);
        addPart(ap, boxGeo, armorMat, side * 0.12, -1.05, 0.10, 0.52, 0.52, 0.54);
      }

      // Layered greaves, plated gauntlets and helmet rims read from overhead.
      for(const [side,leg,arm] of [[-1,legLPivot,armLPivot],[1,legRPivot,armRPivot]]){
        addPart(leg,sphGeo,armorMat,0,-.85,.29,.76,.66,.49);
        addPart(leg,cylGeo,trimMat,0,-1.24,.05,.95,.1,.94);
        addPart(leg,sphGeo,armorMat,0,-1.38,.28,.88,.42,1.02);
        addPart(arm,cylGeo,trimMat,side*.12,-.75,.07,.76,.16,.76);
        addPart(arm,sphGeo,armorMat,side*.13,-1,.15,.86,.76,.89);
        for(let k=-1;k<=1;k++)addPart(arm,sphGeo,trimMat,side*.13+k*.175,-1,.51,.15,.21,.13);
        addPart(torso,sphGeo,trimMat,side*1.26,.85,0,1.31,.43,1.32);
        addPart(torso,sphGeo,armorMat,side*1.26,1.05,0,1.28,.6,1.29);
        addPart(torso,octGeo,accentMat,side*1.26,1.34,0,.34,.22,.46);
        addPart(head,sphGeo,armorMat,side*.48,-.16,0,.29,.72,.96);
        addPart(head,boxGeo,trimMat,side*.47,-.09,.46,.1,.66,.14,0,0,-side*.14);
        addPart(head,sphGeo,eyeMat,side*.21,.055,.543,.27,.14,.12,0,0,side*.25);
        if(name==='warlord'||name==='overlord'){
          const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(side*.51,.29,0),new THREE.Vector3(side*.95,.41,.04),new THREE.Vector3(side*1.14,.75,.1)]);
          addPart(head,new THREE.TubeGeometry(curve,8,.145,10),hornMat);
          addPart(head,coneGeo,hornMat,side*1.15,.97,.1,.29,.56,.29,0,0,side*.04);
        }
      }
      addPart(head,sphGeo,trimMat,0,.34,0,.19,.92,1.36);
      addPart(head,octGeo,accentMat,0,.4,.7,.3,.42,.24);
      if(name==='warlord'){
        const beard=lamMat(0x9c361a);
        for(let k=-3;k<=3;k++)addPart(head,sphGeo,beard,k*.105,-.39,.57,.18,.73-.09*Math.abs(k),.21,-.2,0,k*.12);
        for(const k of [-1,1])addPart(head,sphGeo,beard,.18*k,-.15,.67,.5,.17,.24,0,0,-k*.34);
      }
      // Left shield / magma gauntlet
      if (name === 'warlord' || name === 'giant' || name === 'overlord') {
        addPart(armLPivot, boxGeo, trimMat, -0.44, -0.78, 0.35, 0.16, 1.25, 1.02, 0, 0.25, 0);
        addPart(armLPivot, octGeo, accentMat, -0.52, -0.78, 0.38, 0.24, 0.48, 0.48);
      }

      if(name==='warlord'||name==='overlord'){
        const cloth=lamMat(name==='warlord'?0x9c0c21:0x391359,{side:THREE.DoubleSide});
        const folds=new THREE.PlaneGeometry(1,1,22,7),v=folds.attributes.position;
        for(let i=0;i<v.count;i++){
          const x=v.getX(i),t=.5-v.getY(i);
          v.setXYZ(i,x*(2+1.4*t),.9-2.8*t,-.6-1.65*t*t+.12*Math.sin(30*x));
        }
        folds.computeVertexNormals();addPart(torso,folds,cloth);
      }
      // Right Giant Weapon facing forward (+z)
      if (name === 'warlord') {
        addPart(armRPivot, cylGeo, trimMat, 0.14, -0.95, 0.85, 0.14, 2.25, 0.14, Math.PI * 0.42, 0, 0);
        addPart(armRPivot, boxGeo, weaponMat, 0.14, -0.75, 1.82, 0.96, 0.68, 0.68);
        addPart(armRPivot, coneGeo, hornMat, 0.64, -0.75, 1.82, 0.36, 0.42, 0.36, 0, 0, -Math.PI / 2);
        addPart(armRPivot, coneGeo, hornMat, -0.36, -0.75, 1.82, 0.36, 0.42, 0.36, 0, 0, Math.PI / 2);
      } else if (name === 'frost_giant') {
        addPart(armRPivot, coneGeo, weaponMat, 0.14, -0.82, 1.15, 0.52, 2.15, 0.52, Math.PI * 0.42, 0, 0);
      } else if (name === 'giant') {
        addPart(armRPivot, cylGeo, trimMat, 0.14, -0.88, 0.95, 0.12, 2.65, 0.12, Math.PI * 0.40, 0, 0);
        addPart(armRPivot, coneGeo, weaponMat, 0.14, -0.58, 2.12, 0.46, 0.92, 0.16, Math.PI * 0.40, 0, 0);
      } else if (name === 'lava_giant') {
        addPart(armRPivot, cylGeo, armorMat, 0.14, -0.92, 0.82, 0.16, 1.95, 0.16, Math.PI * 0.42, 0, 0);
        addPart(armRPivot, new THREE.DodecahedronGeometry(0.55, 0), weaponMat, 0.14, -0.72, 1.72, 1, 1, 1);
      } else {
        // overlord void greatsword
        addPart(armRPivot, cylGeo, trimMat, 0.14, -0.96, 0.58, 0.14, 1.1, 0.14, Math.PI * 0.42, 0, 0);
        addPart(armRPivot, boxGeo, trimMat, 0.14, -0.88, 1.02, 0.84, 0.18, 0.20, 0, 0, 0);
        addPart(armRPivot, boxGeo, weaponMat, 0.14, -0.66, 2.02, 0.30, 0.12, 1.95, -0.18, 0, 0);
        addPart(armRPivot, coneGeo, accentMat, 0.14, -0.46, 3.05, 0.32, 0.48, 0.14, Math.PI * 0.42, 0, 0);
      }
    }

    addGroundShadow(group, width * 0.36, width * 0.24, 0.30);

    let lastHex = 0xffffff;
    const body = {
      material: {
        color: {
          setHex(hex) {
            if (hex === lastHex) return;
            lastHex = hex;
            const isNormal = hex === 0xffffff;
            const isFlash = hex === 0xffc6a1;
            const isFreeze = hex === 0x9beeff;
            cTintTmp.setHex(hex);
            for (const rec of tintRecords) {
              if (isNormal) {
                rec.mat.color.setHex(rec.baseColor).convertSRGBToLinear();
                if (rec.mat.emissive) rec.mat.emissive.setHex(rec.baseEmissive);
              } else {
                cBaseTmp.setHex(rec.baseColor).convertSRGBToLinear();
                rec.mat.color.copy(cBaseTmp).lerp(cTintTmp, isFlash ? 0.035 : (isFreeze ? 0.68 : 0.5));
                if (rec.mat.emissive) {
                  rec.mat.emissive.setHex(isFlash ? 0x150702 : (isFreeze ? 0x0e7490 : hex));
                }
              }
            }
          }
        }
      }
    };

    function pose(_camera, phase, strength, windup=0, strike=0) {
      const amp = Math.max(0, Math.min(1.2, strength || 0));
      const swing = Math.sin(phase) * amp;
      const bounce = Math.abs(Math.sin(phase)) * amp;
      if (name === 'princess') {
        rig.position.y = bounce * 0.12;
        legLPivot.rotation.x = swing * 0.38;
        legRPivot.rotation.x = -swing * 0.38;
        armLPivot.rotation.x = -swing * 0.35;
        armRPivot.rotation.x = -0.35 + Math.sin(phase * 1.4) * amp * 0.55;
        armRPivot.rotation.z = 0.25 + Math.cos(phase) * amp * 0.22;
        torso.rotation.y = Math.sin(phase * 0.5) * amp * 0.14;
        head.rotation.z = Math.sin(phase) * amp * 0.08;
      } else {
        rig.position.y = bounce*.15-strike*.37;
        head.rotation.set(-.62-.21*windup,-.09*swing,.04*swing);
        legLPivot.rotation.x = swing*.62-.25*strike;
        legRPivot.rotation.x = -swing*.62+.18*strike;
        armLPivot.rotation.x = -swing*.54-.33*windup-.65*strike;
        armRPivot.rotation.x = swing*.5-.12-1.85*windup+.63*strike;
        armRPivot.rotation.z = windup*.32;
        torso.rotation.set(-.24*windup+.62*strike,Math.cos(phase)*amp*.17+.24*windup-.18*strike,.09*swing);
        if (wingLPivot && wingRPivot) {
          const flap = 0.24 + Math.sin(phase * 1.2) * amp * 0.38;
          wingLPivot.rotation.y = -flap;
          wingRPivot.rotation.y = flap;
        }
      }
    }

    // Bake pieces sharing a material into their joint's local space.
    // The bones stay independent while armour details cost fewer draw calls.
    for(const joint of [torso,head,armLPivot,armRPivot,legLPivot,legRPivot,wingLPivot,wingRPivot]){
      if(!joint)continue;
      const groups=new Map();
      for(const mesh of joint.children){
        if(!mesh.isMesh)continue;
        if(!groups.has(mesh.material))groups.set(mesh.material,[]);
        groups.get(mesh.material).push(mesh);
      }
      for(const [material,meshes] of groups){
        if(meshes.length<2)continue;
        const parts=meshes.map(m=>{
          m.updateMatrix();
          const geo=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();
          return geo.applyMatrix4(m.matrix);
        });
        const merged=THREE.BufferGeometryUtils.mergeBufferGeometries(parts);
        if(merged){
          joint.remove(...meshes);
          joint.add(new THREE.Mesh(merged,material));
        }
        parts.forEach(p=>p.dispose());
      }
    }
    rig.traverse(o=>{ if(o.isMesh) o.castShadow=true; });
    return { group, body, pose, height };
  }

  // Procedural baked stone paving texture
  function paving(base, mortar, edge, repeatsX, repeatsZ) {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'); g.fillStyle = mortar; g.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 4; r++) for (let k = -1; k < 3; k++) {
      const x = k * 128 + (r % 2) * 64, y = r * 64;
      g.fillStyle = base; g.fillRect(x + 2, y + 2, 125, 61);
      const light = g.createLinearGradient(x, y, x + 68, y + 65);
      light.addColorStop(0, '#ffffff24'); light.addColorStop(1, '#3c24161a');
      g.fillStyle = light; g.fillRect(x + 2, y + 2, 125, 61);
      g.fillStyle = edge; g.fillRect(x + 3, y + 2, 122, 2);
      for (let i = 0; i < 30; i++) {
        g.fillStyle = i % 2 ? '#fff8df27' : '#56442c1a';
        g.fillRect(x + 5 + ((i * 53 + r * 13) % 116), y + 6 + ((i * 17 + r * 3) % 50), 2 + i % 4, 1);
      }
    }
    const map = new THREE.CanvasTexture(c); map.encoding = THREE.sRGBEncoding;
    map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(repeatsX, repeatsZ);
    map.anisotropy = 4;
    return new THREE.MeshLambertMaterial({ map });
  }

  // Procedural beveled masonry block texture for castle walls & towers
  function masonryMat(base, mortar, highlight, repeatsX, repeatsY) {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'); g.fillStyle = mortar; g.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 4; r++) for (let k = -1; k < 4; k++) {
      const x = k * 84 + (r % 2) * 42, y = r * 64;
      g.fillStyle = base; g.fillRect(x + 3, y + 3, 78, 58);
      const grad = g.createLinearGradient(x, y, x, y + 60);
      grad.addColorStop(0, '#ffffff1f'); grad.addColorStop(1, '#00000024');
      g.fillStyle = grad; g.fillRect(x + 3, y + 3, 78, 58);
      g.fillStyle = highlight; g.fillRect(x + 4, y + 3, 76, 3);
      for (let i = 0; i < 16; i++) {
        g.fillStyle = i % 2 ? '#ffffff18' : '#00000018';
        g.fillRect(x + 8 + ((i * 29 + r * 11) % 64), y + 10 + ((i * 19 + k * 7) % 42), 3 + i % 4, 2);
      }
    }
    const map = new THREE.CanvasTexture(c); map.encoding = THREE.sRGBEncoding;
    map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(repeatsX, repeatsY);
    map.anisotropy = 4;
    return new THREE.MeshLambertMaterial({ map });
  }

  // Procedural studded plank door texture
  function doorMat(wood, plankLine, strap, stud) {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'); g.fillStyle = wood; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 6; i++) {
      g.fillStyle = plankLine; g.fillRect(i * 42, 0, 3, 256);
      g.fillStyle = '#ffffff14'; g.fillRect(i * 42 + 4, 0, 2, 256);
    }
    for (const y of [34, 118, 202]) {
      g.fillStyle = strap; g.fillRect(0, y, 256, 24);
      g.fillStyle = '#ffffff26'; g.fillRect(0, y, 256, 3);
      for (let sx = 18; sx < 250; sx += 44) {
        g.fillStyle = stud;
        g.beginPath(); g.arc(sx, y + 12, 6, 0, Math.PI * 2); g.fill();
      }
    }
    const map = new THREE.CanvasTexture(c); map.encoding = THREE.sRGBEncoding;
    map.anisotropy = 4;
    return new THREE.MeshPhongMaterial({ map, shininess: 35 });
  }

  const THEMES = {
    '1': {
      bg: 0x9ec7c7, fog: 0x9ec7c7,
      hemiSky: 0xffffff, hemiGround: 0x6a5a48, hemiInt: 0.65,
      sunCol: 0xffffff, sunInt: 0.58,
      sea: 0xd3eff0, flameCol: 0xff8a24, haloCol: 0xffcf54, firePow: 0
    },
    '2': {
      bg: 0xd48763, fog: 0xc97b5c,
      hemiSky: 0xffd9b3, hemiGround: 0x5c3742, hemiInt: 0.68,
      sunCol: 0xffb46b, sunInt: 0.72,
      sea: 0xc98b78, flameCol: 0xff8c26, haloCol: 0xffd159, firePow: 1
    },
    '3': {
      bg: 0x1b2748, fog: 0x1a2645,
      hemiSky: 0x9bb8ff, hemiGround: 0x2a1d3d, hemiInt: 0.56,
      sunCol: 0xbcd3ff, sunInt: 0.50,
      sea: 0x263f6d, flameCol: 0xb066ff, haloCol: 0x6efaff, firePow: 1
    },
    '4': {
      bg: 0xf6c98e, fog: 0xf2c286,
      hemiSky: 0xfff5db, hemiGround: 0x8a6450, hemiInt: 0.78,
      sunCol: 0xffe09c, sunInt: 0.76,
      sea: 0x9fdde2, flameCol: 0xffd25a, haloCol: 0xfff0a6, firePow: 1
    }
  };

  // Static details share a vertex-coloured mesh per district, including the night road.
  function scenery(parent, district) {
    const pieces = [];
    const rock = new THREE.DodecahedronGeometry(1);
    const spire = new THREE.ConeGeometry(1, 1, 8);
    const ring = new THREE.TorusGeometry(1, .045, 5, 32);
    const add = (geo,color,x,y,z,sx,sy,sz,rz=0,ry=0,rx=0) =>
      pieces.push({geo,color,x,y,z,sx,sy,sz,rz,ry,rx});
    const gold = 0xe8b057;
    const night = district === 4;
    for (const s of [-1,1]) {
      if (district === 1 || night) {
        // Sheltered islands and layered forest banks.
        for (let i=0;i<11;i++) {
          const z = 9-i*4.7, x = s*((night?7.5:14)+1.6*Math.sin(i*7+s));
          const y = night ? -.7 : -2.2;
          add(rock,night?0x233960:0x506681,x,y-1,z,3.25,2,3.1,0,i);
          add(rock,night?0x146269:0x65ab59,x,y+.26,z,3,.96,2.9,0,i);
          if (!night) add(ring,0xaffff5,x,-3.02,z,3.7,3.6,.6,0,0,Math.PI/2);
          for(let j=-1;j<=1;j++){
            const h=1.5+(i*13+j*2+9)%5*.69;
            for(let k=0;k<3;k++){
              const r=(1.25-.25*k)*h*.32;
              add(spire,(night?[0x133257,0x115264,0x228782]:[0x08575b,0x16846e,0x59bb79])[k],
                x+j*1.45,y+1+h*(.25+k*.25),z+Math.cos(j*3+i),r,h*.7,r);
            }
          }
        }
      }
      if (night) {
        for(let i=0;i<48;i++){
          const z=8-i*.83;
          if(z<-6 && z>-14) continue;
          add(cube,0x957755,s*3.26,.17,z,.42,.13,.79);
          add(rock,i%3?0x3a9286:0x758cbc,s*(3.95+.32*Math.sin(i)),.12,z,.45,.38,.59);
          add(rock,i%2?0xffb870:0xff82b7,s*3.91,.46,z,.11,.13,.11);
        }
        for(const x of [3.8,7]){
          for(const y of [1,5.65,6.32]) add(cube,gold,s*x,y,-30,.98,.14,.16);
          add(spire,gold,s*x,10.1,-32,.25,1.35,.25);
          add(cube,0xe13861,s*x+.6,10.32,-32,1.18,.6,.07);
        }
        continue;
      }
      const start=18-54*(district-1);
      const trim=[0,0x14638a,0x962c2e,0x392474][district];
      // Inlaid borders, brass pier caps and coloured stonework.
      for(let i=0;i<13;i++){
        const z=start-2.5-i*4;
        add(cube,trim,s*3.02,.043,z,.48,.025,3.99);
        for(const edge of [2.76,3.28])add(cube,gold,s*edge,.05,z,.055,.025,4);
        add(cube,gold,s*3.02,.065,z,.29,.025,.29,0,Math.PI/4);
        add(cube,trim,s*3.6,1.45,z,.76,.5,.76);
        add(cube,gold,s*3.6,1.72,z,.82,.09,.82);
        add(spire,trim,s*3.6,1.96,z,.54,.43,.54,0,Math.PI/4);
        if(district===1) continue;
        const fire=district===2;
        add(cube,trim,s*9.16,3.12,z,.18,5.6,2.52);
        for(const d of [-1,1]){
          add(cube,gold,s*9,3.12,z+d*1.22,.22,5.6,.11);
          add(cube,gold,s*9,5.94,z+d*.62,.22,1.8,.12,0,0,d*-.8);
        }
        for(let k=-1;k<=1;k++)
          add(rock,fire?(k?0xfd531f:0xffbb34):(k?0x487ae3:0x70f4ff),
            s*8.82,3.4,z+k*.52,.34,k?1:1.85,.28,0,0,-k*.25);
      }
    }
    if (!night) {
      const z=-16-54*(district-1);
      for (const r of [2.12,2.48]) add(ring,gold,0,.055,z,r,r,.35,0,0,Math.PI/2);
      for(let j=0;j<8;j++){
        const a=j*Math.PI/4;
        add(rock,gold,Math.sin(a)*.92,.05,z+Math.cos(a)*.92,.31,.035,1.02,0,a);
      }
    }
    const detail = new THREE.Mesh(mergeColoredParts(pieces),
      new THREE.MeshPhongMaterial({vertexColors:true,shininess:18,specular:0x171922}));
    parent.add(detail);
    rock.dispose(); spire.dispose(); ring.dispose();
    return detail;
  }

  function landscape(scene, L, lights) {
    const WALL_SPACING = 54;
    const castleRig = new THREE.Group();
    scene.add(castleRig);

    // Animated sea surface (fixed in world so water stretches seamlessly everywhere)
    const water = texture('water');
    water.wrapS = water.wrapT = THREE.MirroredRepeatWrapping; water.repeat.set(16, 16);
    const seaMat = new THREE.MeshBasicMaterial({ map: water, color: 0xd3eff0 });
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(460, 460), seaMat);
    sea.rotation.x = -Math.PI / 2; sea.position.y = -3.1; scene.add(sea);

    // Soft radial glow texture for braziers & rescue sanctum light
    const haloCanvas = document.createElement('canvas'); haloCanvas.width = haloCanvas.height = 64;
    const hctx = haloCanvas.getContext('2d');
    const hgrad = hctx.createRadialGradient(32, 32, 2, 32, 32, 32);
    hgrad.addColorStop(0, 'rgba(255,255,255,0.95)');
    hgrad.addColorStop(0.4, 'rgba(255,255,255,0.42)');
    hgrad.addColorStop(1, 'rgba(255,255,255,0)');
    hctx.fillStyle = hgrad; hctx.fillRect(0, 0, 64, 64);
    const haloTex = new THREE.CanvasTexture(haloCanvas);

    const flameGeo = new THREE.OctahedronGeometry(0.42, 0);
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xff8a24 });
    const haloGeo = new THREE.PlaneGeometry(2.6, 2.6);
    const haloMat = new THREE.MeshBasicMaterial({
      map: haloTex, color: 0xffcf54, transparent: true, opacity: 0.72,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
    });
    const braziers = [];
    const banners = [];

    function addBrazier(parent, x, y, z, minStage = 1) {
      block(parent, x, y - 0.14, z, 0.76, 0.28, 0.76, 0x3b444f);
      const grp = new THREE.Group();
      grp.position.set(x, y + 0.26, z);
      const core = new THREE.Mesh(flameGeo, flameMat);
      core.scale.set(0.82, 1.45, 0.82);
      const halo = new THREE.Mesh(haloGeo, haloMat);
      grp.add(core, halo);
      grp.visible = minStage === 0;
      parent.add(grp);
      braziers.push({ grp, core, halo, minStage, phase: braziers.length * 1.65 });
    }

    function addBanner(parent, x, y, z, poleCol, clothCol) {
      block(parent, x, y, z, 0.11, 2.2, 0.11, poleCol);
      const cloth = block(parent, x + 0.56, y + 0.72, z, 1.12, 0.56, 0.06, clothCol);
      banners.push({ cloth, baseX: x + 0.56, phase: banners.length * 1.3 });
    }

    function addRoadStrip(parent, x, zStart, zEnd, w, top, surface, baseCol) {
      const len = Math.abs(zStart - zEnd);
      const zMid = (zStart + zEnd) * 0.5;
      block(parent, x, top - 1, zMid, w, 2, len, baseCol);
      const deck = new THREE.Mesh(new THREE.PlaneGeometry(w, len), surface);
      deck.rotation.x = -Math.PI / 2;
      deck.position.set(x, top + 0.005, zMid);
      parent.add(deck);
    }

    // Build Zone 1: Outer Moat Bridge (+18 to -34)
    const zone1 = new THREE.Group();
    castleRig.add(zone1);
    addRoadStrip(zone1, 0, 18, -34, 22, 0, paving('#dcb988', '#927b5a', '#f3dbb2', 6, 18), 0x80766d);
    addRoadStrip(zone1, 0, -4, -34, L.CEN_W, 0.02, paving('#ebcb9b', '#b49876', '#ffdfaa', 2, 10), 0x80766d);
    const sideStone1 = paving('#7a9bb1', '#4a626f', '#abc8cb', 1, 12);
    const batt1 = [];
    for (const side of [-1, 1]) {
      addRoadStrip(zone1, side * 6.4, -4, -34, L.SIDE_W, 0.6, sideStone1, 0x6c7782);
      block(zone1, side * 6.4, 0.02, -3.8, L.SIDE_W, 1.6, 2.4, 0xbdb4a5);
      for (const [edge, h] of [[3.6, 1.2], [8.85, 2.2]]) {
        block(zone1, side * edge, h / 2 - 1, -11, 0.54, h + 2, 54, 0x435969);
        block(zone1, side * edge, h - 0.08, -11, 0.64, 0.19, 54, 0xbca47c);
      }
      for (let z = 14; z >= -32; z -= 2.2) batt1.push([side * 8.85, 2.55, z]);
      for (const z of [6, -12, -26]) {
        const tx = side * 9.35;
        block(zone1, tx, 0.6, z, 1.44, 4.2, 1.44, 0x576b77);
        block(zone1, tx, 2.55, z, 1.72, 0.36, 1.72, 0xe1b66e);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(1.14, 1.42, 4), paint(0x285d79));
        roof.rotation.y = Math.PI / 4; roof.position.set(tx, 3.42, z); zone1.add(roof);
        addBrazier(zone1, side * 8.85, 2.75, z, 1);
      }
    }
    const merl1 = new THREE.InstancedMesh(cube, paint(0x859298), batt1.length);
    marker.rotation.set(0, 0, 0); marker.scale.set(0.82, 0.72, 0.94);
    batt1.forEach(([x, y, z], i) => { marker.position.set(x, y, z); marker.updateMatrix(); merl1.setMatrixAt(i, marker.matrix); });
    zone1.add(merl1);

    // Build Zone 2: Middle Bastion Bailey (-34 to -88)
    const zone2 = new THREE.Group();
    castleRig.add(zone2);
    const courtyard2 = paving('#cfa378', '#805c43', '#ecc89e', 6, 16);
    const center2 = paving('#dfb88b', '#946b4c', '#f7d8b2', 2, 16);
    const side2 = paving('#786c70', '#483e42', '#a89a9d', 1, 16);
    const wallMat2 = masonryMat('#7d6968', '#4a3a3d', '#b39588', 4, 2);
    addRoadStrip(zone2, 0, -34, -88, 22, 0, courtyard2, 0x6b564a);
    addRoadStrip(zone2, 0, -34, -88, L.CEN_W, 0.02, center2, 0x6b564a);
    for (const side of [-1, 1]) {
      addRoadStrip(zone2, side * 6.4, -34, -88, L.SIDE_W, 0.6, side2, 0x5a4c4f);
      block(zone2, side * 3.6, 0.2, -61, 0.56, 2.4, 54, 0x5a4748);
      block(zone2, side * 3.6, 1.25, -61, 0.68, 0.2, 54, 0xc79e6a);
      // High outer bailey walls enclosing Zone 2
      block(zone2, side * 10.1, 3.1, -61, 1.8, 6.8, 54, wallMat2);
      block(zone2, side * 10.1, 6.6, -61, 2.0, 0.35, 54, 0xc79e6a);
      for (let z = -37; z >= -85; z -= 3.2) {
        block(zone2, side * 10.1, 7.2, z, 1.4, 0.9, 1.6, wallMat2);
      }
      for (const z of [-44, -58, -72]) {
        block(zone2, side * 9.1, 2.9, z, 1.1, 6.2, 1.3, 0x594446);
        addBrazier(zone2, side * 8.9, 3.6, z, 1);
        addBanner(zone2, side * 8.6, 5.4, z, 0xd4a44a, side < 0 ? 0xb5322c : 0x265c91);
      }
    }

    // Build Zone 3: Inner Royal Sanctuary Hallway (-88 to -142) & Keep Courtyard (-142 to -186)
    const zone3 = new THREE.Group();
    castleRig.add(zone3);
    const courtyard3 = paving('#8a98b8', '#4d5873', '#c0cce3', 6, 16);
    const center3 = paving('#a6b4d4', '#5c698a', '#dce5f7', 2, 16);
    const side3 = paving('#556585', '#313c54', '#8697b8', 1, 16);
    const wallMat3 = masonryMat('#aebad1', '#5f6c85', '#e4ecfc', 4, 2);
    addRoadStrip(zone3, 0, -88, -186, 24, 0, courtyard3, 0x455069);
    addRoadStrip(zone3, 0, -88, -172, L.CEN_W, 0.02, center3, 0x455069);
    for (const side of [-1, 1]) {
      addRoadStrip(zone3, side * 6.4, -88, -142, L.SIDE_W, 0.6, side3, 0x3b4761);
      block(zone3, side * 3.6, 0.2, -115, 0.56, 2.4, 54, 0x435170);
      block(zone3, side * 3.6, 1.25, -115, 0.68, 0.2, 54, 0xe8c36b);
      // Tall Gothic sanctuary walls
      block(zone3, side * 10.2, 3.7, -115, 2.0, 8.0, 54, wallMat3);
      block(zone3, side * 10.2, 7.8, -115, 2.2, 0.36, 54, 0xe8c36b);
      for (let z = -91; z >= -139; z -= 3.2) {
        block(zone3, side * 10.2, 8.45, z, 1.45, 0.95, 1.6, wallMat3);
      }
      for (const z of [-98, -112, -126]) {
        block(zone3, side * 9.0, 3.6, z, 1.0, 7.6, 1.2, 0x7080a3);
        block(zone3, side * 9.0, 7.5, z, 1.3, 0.35, 1.5, 0xe8c36b);
        addBrazier(zone3, side * 8.9, 4.1, z, 1);
        addBanner(zone3, side * 8.6, 6.2, z, 0xf0c960, 0x26599c);
      }
    }

    // ---------------- Three Grand Fortress Walls & Animated Double Gates ----------------
    const wallConfigs = [
      {
        z: -34,
        masonry: masonryMat('#9aa6ad', '#626d75', '#cfd8de', 3, 2),
        trimCol: 0xd9c293,
        roofCol: 0x285d79,
        towerCol: 0x61798c,
        door: doorMat('#6e4a2e', '#3c2515', '#424b54', '#d4a94f'),
        accentCol: 0xffcf73,
        crestCol: 0x2f8cf0,
        spireH: 3.6,
        wallH: 6.4
      },
      {
        z: -88,
        masonry: masonryMat('#826c6a', '#4a3a3d', '#b8988b', 3, 2),
        trimCol: 0xe0aa58,
        roofCol: 0x8f2e27,
        towerCol: 0x5c4749,
        door: doorMat('#4d2e24', '#26140f', '#9c6c31', '#ffd25a'),
        accentCol: 0xffb84d,
        crestCol: 0xd9483b,
        spireH: 4.3,
        wallH: 7.2
      },
      {
        z: -142,
        masonry: masonryMat('#c5d0e6', '#6d7a94', '#f2f6ff', 3, 2),
        trimCol: 0xf4cf6b,
        roofCol: 0x1b4788,
        towerCol: 0x8a99b8,
        door: doorMat('#294578', '#142340', '#e5b84b', '#fff0a6'),
        accentCol: 0x78e8ff,
        crestCol: 0x7058d8,
        spireH: 5.0,
        wallH: 8.0
      }
    ];

    const walls = [];
    const goldMat = new THREE.MeshPhongMaterial({ color: 0xf0c454, shininess: 90 });
    const ironMat = new THREE.MeshPhongMaterial({ color: 0x2c3642, shininess: 60 });

    wallConfigs.forEach((cfg, idx) => {
      const wg = new THREE.Group();
      wg.position.set(0, 0, cfg.z);
      castleRig.add(wg);

      const h = cfg.wallH;
      // Central gate piers (leaving x = -3.0..+3.0 open for double doors)
      for (const s of [-1, 1]) {
        block(wg, s * 3.7, h * 0.46, 0, 1.4, h * 0.92, 2.4, cfg.masonry);
        block(wg, s * 3.7, 0.35, 0, 1.65, 0.7, 2.7, cfg.trimCol);
        block(wg, s * 3.7, h * 0.93, 0, 1.65, 0.35, 2.6, cfg.trimCol);
      }

      // Semicircular voussoir arch stones over the gate opening
      const archR = 3.25;
      for (let k = 0; k < 9; k++) {
        const ang = (k / 8) * Math.PI;
        const ax = Math.cos(ang) * archR;
        const ay = 4.1 + Math.sin(ang) * 1.45;
        const stone = block(wg, ax, ay, 0, 0.95, 0.75, 2.45, k === 4 ? cfg.trimCol : cfg.masonry);
        stone.rotation.z = ang - Math.PI / 2;
      }

      // Upper parapet bridge spanning across the entire castle width (x = -10.5 .. +10.5)
      block(wg, 0, h - 0.55, 0, 22.0, 1.9, 2.3, cfg.masonry);
      block(wg, 0, h + 0.45, 0, 22.4, 0.32, 2.6, cfg.trimCol);
      for (let mx = -9.6; mx <= 9.6; mx += 1.6) {
        block(wg, mx, h + 1.0, 0.95, 0.85, 0.85, 0.48, cfg.masonry);
      }

      // Crest medallion / rose window above main gate
      const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), new THREE.MeshBasicMaterial({ color: cfg.crestCol }));
      crest.position.set(0, h - 0.1, 1.25);
      crest.scale.set(1.0, 1.0, 0.35);
      wg.add(crest);
      if (idx === 2) {
        const rose = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.14, 8, 24), goldMat);
        rose.position.set(0, h - 0.1, 1.2);
        wg.add(rose);
      }

      // Twin Main Gate Towers (x = ±4.55) + Outer Flank Towers (x = ±9.6)
      for (const s of [-1, 1]) {
        // Main inner flanking octagonal tower
        const tx = s * 4.7;
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.62, h + 1.4, 8), cfg.masonry);
        cyl.position.set(tx, (h + 1.4) * 0.5, 0.1);
        wg.add(cyl);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.72, 1.55, 0.48, 8), paint(cfg.trimCol));
        cap.position.set(tx, h + 1.4, 0.1);
        wg.add(cap);
        const spire = new THREE.Mesh(new THREE.ConeGeometry(1.82, cfg.spireH, 8), paint(cfg.roofCol));
        spire.position.set(tx, h + 1.65 + cfg.spireH * 0.5, 0.1);
        wg.add(spire);
        block(wg, tx, h + 1.65 + cfg.spireH + 0.45, 0.1, 0.08, 1.0, 0.08, goldMat);
        addBanner(wg, tx + s * 0.25, h + 1.85 + cfg.spireH, 0.1, 0xf0c960, idx === 2 ? 0x2f8cf0 : 0xd9483b);
        addBrazier(wg, tx, h + 1.7, 1.4, idx === 0 ? 1 : 0);

        // Side-lane wall buttress & outer corner tower
        const ox = s * 9.8;
        block(wg, ox, h * 0.55, 0, 2.6, h + 1.1, 2.8, cfg.masonry);
        block(wg, ox, h + 1.1, 0, 2.9, 0.42, 3.1, cfg.trimCol);
        const oSpire = new THREE.Mesh(new THREE.ConeGeometry(1.9, cfg.spireH * 0.85, 4), paint(cfg.roofCol));
        oSpire.rotation.y = Math.PI / 4;
        oSpire.position.set(ox, h + 1.3 + cfg.spireH * 0.42, 0);
        wg.add(oSpire);
      }

      // Double-leaf animated doors (hinged at x = ±3.0)
      const doorH = 4.9;
      const doorL = new THREE.Group();
      doorL.position.set(-3.0, 0, 0.0);
      const leafL = new THREE.Mesh(new THREE.BoxGeometry(3.0, doorH, 0.28), cfg.door);
      leafL.position.set(1.5, doorH * 0.5, 0);
      doorL.add(leafL);
      wg.add(doorL);

      const doorR = new THREE.Group();
      doorR.position.set(3.0, 0, 0.0);
      const leafR = new THREE.Mesh(new THREE.BoxGeometry(3.0, doorH, 0.28), cfg.door);
      leafR.position.set(-1.5, doorH * 0.5, 0);
      doorR.add(leafR);
      wg.add(doorR);

      // Iron portcullis gate in front of doors
      const portcullis = new THREE.Group();
      portcullis.position.set(0, 0, 0.42);
      for (let bx = -2.4; bx <= 2.4; bx += 0.8) {
        block(portcullis, bx, 2.35, 0, 0.11, 4.7, 0.11, ironMat);
      }
      for (const by of [0.8, 2.2, 3.6]) {
        block(portcullis, 0, by, 0, 5.6, 0.12, 0.12, ironMat);
      }
      wg.add(portcullis);

      // Golden victory light beam inside the archway (flares when gate opens)
      const beamMat = new THREE.MeshBasicMaterial({
        color: idx === 2 ? 0xffe48f : 0x8ef5ff,
        transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
      });
      const beam = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 5.0), beamMat);
      beam.position.set(0, 2.5, -0.5);
      wg.add(beam);

      walls.push({ group: wg, localZ: cfg.z, doorL, doorR, portcullis, beam, beamMat, open: false, openAmt: 0 });
    });

    // ---------------- Princess Rose Keep (inner sanctum at local z = -164) ----------------
    const keep = new THREE.Group();
    keep.position.set(0, 0, -164);
    castleRig.add(keep);
    const keepMarble = masonryMat('#e6ecf7', '#9aa6bf', '#ffffff', 4, 3);
    const royalBlueMat = paint(0x2868b8);
    const warmWindowMat = new THREE.MeshBasicMaterial({ color: 0xffe594 });

    // Raised marble terrace & grand staircase
    block(keep, 0, 0.8, 0, 20, 1.6, 15, keepMarble);
    block(keep, 0, 1.65, 0, 20.4, 0.28, 15.4, goldMat);
    block(keep, 0, 0.45, 9.2, 8.2, 0.9, 3.8, 0xdce4f2);
    block(keep, 0, 0.2, 11.4, 9.0, 0.4, 2.2, 0xe8eef9);

    // Central high tower + gilded spire
    block(keep, 0, 7.6, -1.0, 6.8, 12.2, 6.8, keepMarble);
    block(keep, 0, 13.8, -1.0, 7.2, 0.45, 7.2, goldMat);
    const mainRoof = new THREE.Mesh(new THREE.ConeGeometry(4.8, 7.2, 8), royalBlueMat);
    mainRoof.position.set(0, 17.6, -1.0);
    keep.add(mainRoof);
    block(keep, 0, 21.8, -1.0, 0.16, 2.2, 0.16, goldMat);
    addBanner(keep, 0, 22.4, -1.0, 0xf0c960, 0xe64564);

    // Glowing arched sanctuary doorway & upper windows
    block(keep, 0, 3.2, 2.48, 3.2, 3.6, 0.22, warmWindowMat);
    block(keep, 0, 9.2, 2.48, 1.6, 2.8, 0.18, warmWindowMat);
    for (const s of [-1, 1]) {
      block(keep, s * 1.9, 6.5, 2.48, 0.9, 2.0, 0.18, warmWindowMat);
      // Mid flanking sky-blue towers
      const mCyl = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.3, 10.6, 10), keepMarble);
      mCyl.position.set(s * 5.6, 6.8, 0.2);
      keep.add(mCyl);
      const mRoof = new THREE.Mesh(new THREE.ConeGeometry(2.6, 4.6, 10), royalBlueMat);
      mRoof.position.set(s * 5.6, 14.3, 0.2);
      keep.add(mRoof);
      block(keep, s * 5.6, 16.9, 0.2, 0.12, 1.2, 0.12, goldMat);
      block(keep, s * 5.6, 7.8, 2.45, 1.0, 2.1, 0.16, warmWindowMat);

      // Outer turrets
      const oCyl = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.65, 8.2, 8), keepMarble);
      oCyl.position.set(s * 9.0, 5.6, 2.2);
      keep.add(oCyl);
      const oRoof = new THREE.Mesh(new THREE.ConeGeometry(1.9, 3.6, 8), royalBlueMat);
      oRoof.position.set(s * 9.0, 11.4, 2.2);
      keep.add(oRoof);
    }

    [zone1, zone2, zone3].forEach((zone,i)=>scenery(zone,i+1));
    const corrected = new Set();
    castleRig.traverse(obj=>{
      if (!obj.isMesh || obj.material.transparent || obj.material.isMeshBasicMaterial) return;
      obj.receiveShadow = true;
      obj.castShadow = !obj.geometry.isPlaneGeometry && obj.geometry.type !== 'PlaneGeometry';
      if (!corrected.has(obj.material)) {
        obj.material.color.convertSRGBToLinear();
        corrected.add(obj.material);
      }
    });
    // ---------------- Theme Blending, Scrolling & Per-Frame Animation ----------------
    const curBg = new THREE.Color(THEMES['1'].bg);
    const curFog = new THREE.Color(THEMES['1'].fog);
    const curHemiSky = new THREE.Color(THEMES['1'].hemiSky);
    const curHemiGround = new THREE.Color(THEMES['1'].hemiGround);
    const curSun = new THREE.Color(THEMES['1'].sunCol);
    const curSea = new THREE.Color(THEMES['1'].sea);
    const curFlame = new THREE.Color(THEMES['1'].flameCol);
    const curHalo = new THREE.Color(THEMES['1'].haloCol);
    const cA = new THREE.Color(), cB = new THREE.Color();

    let activeFirePow = 0;
    let lastTime = 0;

    function blendStageTheme(fromKey, toKey, t) {
      const A = THEMES[String(fromKey)] || THEMES['1'];
      const B = THEMES[String(toKey)] || THEMES['1'];
      const k = Math.max(0, Math.min(1, t));

      curBg.copy(cA.setHex(A.bg)).lerp(cB.setHex(B.bg), k);
      curFog.copy(cA.setHex(A.fog)).lerp(cB.setHex(B.fog), k);
      scene.background.copy(curBg);
      scene.fog.color.copy(curFog);

      curHemiSky.copy(cA.setHex(A.hemiSky)).lerp(cB.setHex(B.hemiSky), k);
      curHemiGround.copy(cA.setHex(A.hemiGround)).lerp(cB.setHex(B.hemiGround), k);
      curSun.copy(cA.setHex(A.sunCol)).lerp(cB.setHex(B.sunCol), k);
      if (lights && lights.hemi) {
        lights.hemi.color.copy(curHemiSky);
        lights.hemi.groundColor.copy(curHemiGround);
        lights.hemi.intensity = A.hemiInt + (B.hemiInt - A.hemiInt) * k;
      }
      if (lights && lights.sun) {
        lights.sun.color.copy(curSun);
        lights.sun.intensity = A.sunInt + (B.sunInt - A.sunInt) * k;
      }

      curSea.copy(cA.setHex(A.sea)).lerp(cB.setHex(B.sea), k);
      seaMat.color.copy(curSea);

      curFlame.copy(cA.setHex(A.flameCol)).lerp(cB.setHex(B.flameCol), k);
      curHalo.copy(cA.setHex(A.haloCol)).lerp(cB.setHex(B.haloCol), k);
      flameMat.color.copy(curFlame);
      haloMat.color.copy(curHalo);
      activeFirePow = A.firePow + (B.firePow - A.firePow) * k;
      for (const b of braziers) {
        b.grp.visible = b.minStage === 0 || activeFirePow > 0.05;
      }
      haloMat.opacity = 0.72 * Math.max(0.25, activeFirePow);
    }

    function setScroll(offsetZ) {
      castleRig.position.z = offsetZ;
      for (const w of walls) {
        const wz = w.localZ + offsetZ;
        // Hide conquered walls once they pass behind the camera/staging edge so they never clip the view.
        w.group.visible = wz <= 9.5;
      }
      zone1.visible = offsetZ < 68;
      zone2.visible = offsetZ < 122;
    }

    function openWall(idx) {
      if (walls[idx]) walls[idx].open = true;
    }

    function reset() {
      lastTime = 0;
      castleRig.position.z = 0;
      zone1.visible = true;
      zone2.visible = true;
      for (const w of walls) {
        w.open = false;
        w.openAmt = 0;
        w.group.visible = true;
        w.doorL.rotation.y = 0;
        w.doorR.rotation.y = 0;
        w.portcullis.position.y = 0;
        w.beamMat.opacity = 0;
      }
      blendStageTheme('1', '1', 1);
    }

    function animate(camera, time, reducedMotion, stepDt) {
      const dt = stepDt !== undefined ? stepDt : Math.max(0, Math.min(0.1, time - lastTime));
      lastTime = time;
      water.offset.set(time * .0018, time * .0025);

      // Animate opening gates & portcullis
      for (const w of walls) {
        if (w.open && w.openAmt < 1) {
          w.openAmt = Math.min(1, w.openAmt + dt * 1.45);
          const e = 1 - Math.pow(1 - w.openAmt, 3);
          w.doorL.rotation.y = e * 1.38;
          w.doorR.rotation.y = -e * 1.38;
          w.portcullis.position.y = e * 4.3;
          w.beamMat.opacity = 0.42 * Math.sin(w.openAmt * Math.PI * 0.7);
        } else if (w.open) {
          w.beamMat.opacity = 0.16 + 0.08 * Math.sin(time * 3.0);
        }
      }

      // Brazier flames & subtle flag flutter
      for (let i = 0; i < braziers.length; i++) {
        const b = braziers[i];
        if (!b.grp.visible) continue;
        const flick = reducedMotion ? 1 : 0.86 + 0.24 * Math.sin(time * 11 + b.phase);
        b.core.scale.set(0.78 * flick, 1.38 * flick, 0.78 * flick);
        b.core.rotation.y = time * 2.4 + b.phase;
        b.halo.quaternion.copy(camera.quaternion);
        b.halo.scale.setScalar(0.92 + 0.2 * flick);
      }
      if (!reducedMotion) {
        for (let i = 0; i < banners.length; i++) {
          const bn = banners[i];
          bn.cloth.rotation.y = Math.sin(time * 3.2 + bn.phase) * 0.18;
        }
      }
    }

    reset();
    return { WALL_SPACING, animate, blendStageTheme, setScroll, openWall, reset };
  }

  function army(scene, name, capacity, width, height) {
    const box = new THREE.BoxGeometry(1, 1, 1);
    const sph = new THREE.SphereGeometry(0.5, 8, 6);
    const cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 8);
    const cone = new THREE.ConeGeometry(0.5, 1, 7);
    const isArcher = name === 'archer';
    const isShield = name === 'shield_raider';
    const parts = [];

    if (isArcher) {
      // Blue Kingdom Archer facing -z toward fortress
      parts.push(
        { geo: box, color: 0x1e3a8a, x: -0.15, y: 0.20, z: 0, sx: 0.16, sy: 0.40, sz: 0.22 },
        { geo: box, color: 0x1e3a8a, x: 0.15, y: 0.20, z: 0, sx: 0.16, sy: 0.40, sz: 0.22 },
        { geo: cyl, color: 0x2563eb, x: 0, y: 0.66, z: 0, sx: 0.56, sy: 0.54, sz: 0.42 },
        { geo: box, color: 0xfbbf24, x: 0, y: 0.46, z: 0, sx: 0.58, sy: 0.10, sz: 0.44 },
        { geo: box, color: 0x38bdf8, x: 0, y: 0.62, z: 0.24, sx: 0.44, sy: 0.60, sz: 0.08, rx: 0.14 },
        { geo: sph, color: 0xfde68a, x: 0, y: 1.12, z: 0, sx: 0.44, sy: 0.44, sz: 0.44 },
        { geo: sph, color: 0x93c5fd, x: 0, y: 1.24, z: 0.02, sx: 0.50, sy: 0.34, sz: 0.50 },
        { geo: cone, color: 0xfef08a, x: 0, y: 1.48, z: 0.06, sx: 0.16, sy: 0.26, sz: 0.26, rx: -0.25 },
        { geo: box, color: 0xd97706, x: 0.28, y: 0.72, z: -0.30, sx: 0.08, sy: 0.68, sz: 0.14 },
        { geo: box, color: 0x67e8f9, x: 0.24, y: 0.72, z: -0.38, sx: 0.06, sy: 0.06, sz: 0.42 }
      );
    } else if (isShield) {
      // Heavy Shield Raider facing +z toward player
      parts.push(
        { geo: box, color: 0x1f2937, x: -0.18, y: 0.22, z: 0, sx: 0.20, sy: 0.44, sz: 0.24 },
        { geo: box, color: 0x1f2937, x: 0.18, y: 0.22, z: 0, sx: 0.20, sy: 0.44, sz: 0.24 },
        { geo: cyl, color: 0x991b1b, x: 0, y: 0.72, z: 0, sx: 0.68, sy: 0.58, sz: 0.48 },
        { geo: box, color: 0x64748b, x: -0.34, y: 0.88, z: 0, sx: 0.24, sy: 0.24, sz: 0.30 },
        { geo: box, color: 0x64748b, x: 0.34, y: 0.88, z: 0, sx: 0.24, sy: 0.24, sz: 0.30 },
        { geo: sph, color: 0x475569, x: 0, y: 1.24, z: 0, sx: 0.52, sy: 0.50, sz: 0.50 },
        { geo: box, color: 0xfde047, x: 0, y: 1.20, z: 0.24, sx: 0.28, sy: 0.08, sz: 0.06 },
        { geo: cone, color: 0xfef3c7, x: -0.22, y: 1.50, z: 0.02, sx: 0.14, sy: 0.30, sz: 0.14, rz: 0.45 },
        { geo: cone, color: 0xfef3c7, x: 0.22, y: 1.50, z: 0.02, sx: 0.14, sy: 0.30, sz: 0.14, rz: -0.45 },
        // Large front tower shield (+z)
        { geo: box, color: 0x1e293b, x: -0.14, y: 0.72, z: 0.36, sx: 0.72, sy: 0.94, sz: 0.12 },
        { geo: box, color: 0x93c5fd, x: -0.14, y: 0.72, z: 0.38, sx: 0.78, sy: 0.12, sz: 0.10 },
        { geo: sph, color: 0xf59e0b, x: -0.14, y: 0.72, z: 0.44, sx: 0.24, sy: 0.24, sz: 0.12 },
        // Heavy mace/axe on right
        { geo: cyl, color: 0x9ca3af, x: 0.40, y: 0.82, z: 0.24, sx: 0.08, sy: 0.72, sz: 0.08, rx: 0.4 }
      );
    } else {
      // Red Horde Raider facing +z toward player
      parts.push(
        { geo: box, color: 0x374151, x: -0.14, y: 0.19, z: 0, sx: 0.17, sy: 0.38, sz: 0.22 },
        { geo: box, color: 0x374151, x: 0.14, y: 0.19, z: 0, sx: 0.17, sy: 0.38, sz: 0.22 },
        { geo: cyl, color: 0xdc2626, x: 0, y: 0.64, z: 0, sx: 0.56, sy: 0.52, sz: 0.42 },
        { geo: sph, color: 0x4b5563, x: 0, y: 1.10, z: 0, sx: 0.46, sy: 0.46, sz: 0.46 },
        { geo: box, color: 0xfef08a, x: 0, y: 1.07, z: 0.22, sx: 0.26, sy: 0.07, sz: 0.06 },
        { geo: cone, color: 0xfef3c7, x: -0.20, y: 1.36, z: 0, sx: 0.12, sy: 0.26, sz: 0.12, rz: 0.42 },
        { geo: cone, color: 0xfef3c7, x: 0.20, y: 1.36, z: 0, sx: 0.12, sy: 0.26, sz: 0.12, rz: -0.42 },
        { geo: cyl, color: 0x78350f, x: 0.34, y: 0.72, z: 0.22, sx: 0.07, sy: 0.66, sz: 0.07, rx: 0.45 },
        { geo: box, color: 0xcbd5e1, x: 0.34, y: 0.90, z: 0.38, sx: 0.08, sy: 0.26, sz: 0.26 }
      );
    }

    const enamel = isArcher ? 0x155cd4 : 0xab1f37;
    const metal = isArcher ? 0xffc343 : 0xf59750;
    for(const sign of [-1,1]){
      parts.push({geo:sph,color:metal,x:sign*.31,y:.86,sx:.26,sy:.24,sz:.36},
        {geo:sph,color:enamel,x:sign*.31,y:.91,sx:.28,sy:.22,sz:.36});
    }
    parts.push({geo:cyl,color:metal,y:isShield?1.25:1.14,sx:.55,sy:.075,sz:.55});
    if(isArcher) parts.push({geo:sph,color:0x1553ce,y:1.48,z:.14,sx:.16,sy:.26,sz:.46,rx:.48},
      {geo:box,color:metal,y:.66,z:.304,sx:.18,sy:.18,sz:.04,rz:.785});
    const geom = mergeColoredParts(parts);
    geom.scale(width * 0.98, height / 1.54, width * 0.98);
    box.dispose(); sph.dispose(); cyl.dispose(); cone.dispose();

    const units = new THREE.InstancedMesh(
      geom,
      new THREE.MeshLambertMaterial({ vertexColors: true, color: 0xffffff }),
      capacity
    );
    const shadows = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 12),
      new THREE.MeshBasicMaterial({ color: 0x503f36, transparent: true, opacity: .21, depthWrite: false }), capacity);
    for (const m of [units, shadows]) {
      m.count = 0; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m);
    }
    units.castShadow=true;
    return { units, shadows, width, height };
  }
  function soldier(_camera, a, i, x, z, bob) {
    marker.position.set(x, .018, z);
    marker.rotation.set(-Math.PI / 2, 0, 0); marker.scale.set(a.width * .41, a.width * .26, 1);
    marker.updateMatrix(); a.shadows.setMatrixAt(i, marker.matrix);
    const sway = Math.sin(i * 1.9 + bob * 24);
    marker.rotation.set(bob * 1.15, sway * 0.09, sway * bob * 0.72);
    marker.scale.set(1, 1, 1);
    marker.position.set(x, bob, z);
    marker.updateMatrix(); a.units.setMatrixAt(i, marker.matrix);
  }
  function flush(a, n) {
    for (const mesh of [a.units, a.shadows]) { mesh.count = n; mesh.instanceMatrix.needsUpdate = true; }
  }
  function gateTrim(group) {
    for (const s of [-1, 1]) {
      for (const y of [.18, 2.91]) {
        const cap = block(group, 1.95 * s, y, .02, .54, .24, .5, 0xe4bc68);
        cap.raycast = () => {};
      }
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(.22), paint(0x91eadb));
      gem.position.set(s * 1.95, 3.35, 0); gem.raycast = () => {}; group.add(gem);
    }
  }

  function crystalProp() {
    const g = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.95, 0),
      new THREE.MeshBasicMaterial({ color: 0x7df3ff, transparent: true, opacity: 0.9 })
    );
    core.position.y = 1.25;
    core.scale.set(0.85, 1.35, 0.85);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xb8fbff,
      wireframe: true,
      transparent: true,
      opacity: 0.55
    });
    const shell = new THREE.Mesh(new THREE.OctahedronGeometry(1.18, 0), haloMat);
    shell.position.y = 1.25;
    shell.scale.set(0.9, 1.4, 0.9);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.8, 1.25, 24),
      new THREE.MeshBasicMaterial({ color: 0x85f6ff, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;
    g.add(core, shell, ring);
    g.userData = { core, shell, ring };
    return g;
  }

  function iceWall() {
    const g = new THREE.Group();
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 3.3, 0.65),
      new THREE.MeshBasicMaterial({ color: 0x7de8ff, transparent: true, opacity: 0.58 })
    );
    slab.position.y = 1.65;
    const edge = new THREE.Mesh(
      new THREE.BoxGeometry(4.5, 3.4, 0.72),
      new THREE.MeshBasicMaterial({ color: 0xdffbff, wireframe: true, transparent: true, opacity: 0.65 })
    );
    edge.position.y = 1.65;
    g.add(slab, edge);
    for (let i = -2; i <= 2; i++) {
      const spike = new THREE.Mesh(
        new THREE.ConeGeometry(0.32, 1.15, 5),
        new THREE.MeshBasicMaterial({ color: 0xaef4ff, transparent: true, opacity: 0.85 })
      );
      spike.position.set(i * 0.85, 3.55, 0);
      g.add(spike);
    }
    const bar = new THREE.Mesh(
      new THREE.PlaneGeometry(4.5, 0.14),
      new THREE.MeshBasicMaterial({ color: 0xc2fbff, transparent: true, opacity: 0.8, side: THREE.DoubleSide })
    );
    bar.rotation.x = -Math.PI / 2;
    bar.position.y = 0.05;
    g.add(bar);
    return g;
  }

  function magmaBoulder() {
    const g = new THREE.Group();
    const warn = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 46),
      new THREE.MeshBasicMaterial({ color: 0xff3b1f, transparent: true, opacity: 0.34, side: THREE.DoubleSide })
    );
    warn.rotation.x = -Math.PI / 2;
    warn.position.set(0, 0.05, 22);
    const borderL = new THREE.Mesh(
      new THREE.PlaneGeometry(0.18, 46),
      new THREE.MeshBasicMaterial({ color: 0xffc145, transparent: true, opacity: 0.75, side: THREE.DoubleSide })
    );
    borderL.rotation.x = -Math.PI / 2;
    borderL.position.set(-1.55, 0.06, 22);
    const borderR = borderL.clone();
    borderR.position.x = 1.55;
    const ball = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.DodecahedronGeometry(1.35, 0),
      new THREE.MeshBasicMaterial({ color: 0x3b120c })
    );
    const glow = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.42, 0),
      new THREE.MeshBasicMaterial({ color: 0xff6b1a, wireframe: true, transparent: true, opacity: 0.9 })
    );
    const hot = new THREE.Mesh(
      new THREE.SphereGeometry(1.12, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xffa629, transparent: true, opacity: 0.75 })
    );
    ball.add(core, hot, glow);
    ball.position.y = 1.35;
    g.add(warn, borderL, borderR, ball);
    g.userData = { warn, borderL, borderR, ball };
    return g;
  }

  function shadowShield() {
    const g = new THREE.Group();
    const shell = new THREE.Mesh(
      new THREE.IcosahedronGeometry(3.7, 1),
      new THREE.MeshBasicMaterial({
        color: 0xa855f7,
        transparent: true,
        opacity: 0.34,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    const cage = new THREE.Mesh(
      new THREE.IcosahedronGeometry(3.85, 1),
      new THREE.MeshBasicMaterial({
        color: 0xe8b4ff,
        wireframe: true,
        transparent: true,
        opacity: 0.58
      })
    );
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(3.3, 3.85, 32),
      new THREE.MeshBasicMaterial({
        color: 0xc084fc,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    ring.rotation.x = Math.PI / 2;
    g.add(shell, cage, ring);
    g.userData = { shell, cage, ring };
    return g;
  }

  function blessingOrb() {
    const g = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.9, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xffe066 })
    );
    core.position.y = 1.8;
    const aura = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.38, 0),
      new THREE.MeshBasicMaterial({
        color: 0xffb8e6,
        wireframe: true,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    aura.position.y = 1.8;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.0, 1.45, 24),
      new THREE.MeshBasicMaterial({
        color: 0xffe680,
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    g.add(core, aura, ring);
    g.userData = { core, aura, ring };
    return g;
  }

  return { masonryMat, scenery, sprite, marchingFigure, landscape, army, soldier, flush, gateTrim, crystalProp, iceWall, magmaBoulder, shadowShield, blessingOrb };
})();
