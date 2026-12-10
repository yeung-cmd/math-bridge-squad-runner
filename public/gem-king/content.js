export const GAME_CONFIG = {
  CORE_W: 720,
  CORE_H: 1280,

  INFLOW: {
    slow:   { base: 0.0022, rampPerMin: 0.0028 },
    medium: { base: 0.0036, rampPerMin: 0.0042 },
    fast:   { base: 0.0052, rampPerMin: 0.0058 }
  },
  EXIT_RATE: 0.0045,
  WRONG_SWAP_PUSH: 0.020,

  PEBBLE_TIERS: {
    high: { radius: 6.2 },
    mid:  { radius: 7.2 },
    low:  { radius: 8.7 }
  },
  PEBBLE_POOL: 4800,

  WALL_START_ABOVE: 0.06,
  LOSE_FILL: 0.97,
  WALL_MAX_SHIFT: 150,
  GRACE_SECONDS: 3.0,
  JAM_LOSE_SECONDS: 3.0,

  FIXED_DT: 1 / 60,
  PHYSICS_SUBSTEPS: 2,
  PHYSICS_ITERATIONS: 3,
  CONTACT_FRICTION: 0.80,
  GRAVITY: 620,
  FRICTION_TANGENTIAL: 0.36,

  IDLE_HINT_SECONDS: 6.0,
  DEADLOCK_SECONDS: 5.0,

  RANGES: {
    range20:    { label: '20 以內', mulLabel: '2–5 乘法',  unit: 1,    max: 20,    minDiff: 2 },
    range100:   { label: '整十數',  mulLabel: '2–9 乘法',  unit: 10,   max: 100,   minDiff: 20 },
    range1000:  { label: '整百數',  mulLabel: '乘加混合',  unit: 100,  max: 1000,  minDiff: 200 },
    range10000: { label: '整千數',  mulLabel: '整十乘法',  unit: 1000, max: 10000, minDiff: 2000 }
  },

  LEVELS: {
    1: {
      name: '第一關：翠藤古堡',
      theme: 'timber',
      rows: 5, cols: 8,
      rowStarts: [2, 3, 1, 1, 0],
      exprRatio: 0.50,
      colorByValue: true,
      startFill: 0.65,
      idleHint: 6,
      drainTargetRatio: 0.52,
      iceCount: 0,
      chestCount: 0,
      vineSurgeInterval: 0,
      boardTopY: 732,
      boardBottomY: 1132
    },
    2: {
      name: '第二關：寒晶冰窟',
      theme: 'frost',
      rows: 6, cols: 8,
      rowStarts: [2, 3, 1, 1, 0, 0],
      exprRatio: 0.58,
      colorByValue: false,
      startFill: 0.68,
      idleHint: 9,
      drainTargetRatio: 0.72,
      iceCount: 5,
      chestCount: 1,
      vineSurgeInterval: 0,
      boardTopY: 732,
      boardBottomY: 1212
    },
    3: {
      name: '第三關：熔岩地宮',
      theme: 'magma',
      rows: 7, cols: 8,
      rowStarts: [2, 3, 1, 1, 0, 0, 0],
      exprRatio: 0.72,
      colorByValue: false,
      startFill: 0.67,
      idleHint: 11,
      drainTargetRatio: 0.76,
      iceCount: 4,
      chestCount: 2,
      vineSurgeInterval: 28,
      boardTopY: 732,
      boardBottomY: 1244
    },
    4: {
      name: '第四關：王座聖殿',
      theme: 'throne',
      rows: 8, cols: 8,
      rowStarts: [2, 3, 1, 1, 0, 0, 0, 0],
      exprRatio: 0.85,
      colorByValue: false,
      startFill: 0.66,
      idleHint: 12,
      drainTargetRatio: 0.82,
      iceCount: 6,
      chestCount: 2,
      vineSurgeInterval: 22,
      boardTopY: 732,
      boardBottomY: 1260
    }
  },

  DEFAULT_SETTINGS: {
    level: 1,
    topic: 'shape',
    range: 'range20',
    hintMode: false,
    speed: 'slow',
    funBoosters: true,
    sound: true
  },

  STORAGE_KEY: 'math_gem_save_king_settings_v1',
  PROGRESS_KEY: 'math_gem_king_progress_v2'
};

export function loadProgress() {
  const def = { starsByLevel: { 1: 0, 2: 0, 3: 0, 4: 0 }, totalRescues: 0, bestCombo: 0 };
  try {
    const raw = localStorage.getItem(GAME_CONFIG.PROGRESS_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      return {
        starsByLevel: { ...def.starsByLevel, ...(p.starsByLevel || {}) },
        totalRescues: Number(p.totalRescues || 0),
        bestCombo: Number(p.bestCombo || 0)
      };
    }
  } catch (_) {}
  return def;
}

export function saveProgress(prog) {
  try {
    localStorage.setItem(GAME_CONFIG.PROGRESS_KEY, JSON.stringify(prog));
  } catch (_) {}
}

export function computeStars({ won, errors, skillCasts, elapsed, levelNum }) {
  if (!won) return 0;
  let stars = 1;
  if (errors <= 3) stars++;
  if (errors <= 1 && elapsed <= 75 + levelNum * 25) stars++;
  else if (skillCasts >= 1 && errors <= 2) stars = Math.max(stars, 3);
  return Math.min(3, stars);
}

/* ============================================================================
 * 題目產生（加法、減法、加減混合、乘法、求缺數、立體圖形）
 * ========================================================================== */
function buildAddSubExpressions(val, topic, rangeCfg) {
  const u = rangeCfg.unit;
  const maxVal = rangeCfg.max;
  const list = [];
  const seen = new Set();

  if (topic === 'add' || topic === 'mixed') {
    for (let a = u; a < val; a += u) {
      const b = val - a;
      if (b >= u && a <= maxVal && b <= maxVal) {
        const text = `${a}＋${b}`;
        if (!seen.has(text)) {
          seen.add(text);
          list.push({ text, top: `${a}`, bottom: `＋${b}`, val, op: '+' });
        }
      }
    }
  }
  if (topic === 'sub' || topic === 'mixed') {
    for (let b = u; val + b <= maxVal; b += u) {
      const a = val + b;
      if (a <= maxVal && b >= u) {
        const text = `${a}－${b}`;
        if (!seen.has(text)) {
          seen.add(text);
          list.push({ text, top: `${a}`, bottom: `－${b}`, val, op: '-' });
        }
      }
    }
  }
  return list;
}

function buildMulCandidates(rangeKey) {
  const specs = {
    range20: {
      targets: [4, 6, 8, 9, 10, 12, 15, 16, 18, 20],
      minDiff: 2,
      factors: (v) => {
        const out = [];
        for (let a = 2; a <= 5; a++) {
          for (let b = 2; b <= 9; b++) {
            if (a * b === v) out.push([a, b]);
          }
        }
        return out;
      },
      includeAddFallback: true
    },
    range100: {
      targets: [12, 16, 18, 20, 24, 28, 30, 32, 36, 40, 42, 45, 48, 54, 56, 63, 64, 72],
      minDiff: 4,
      factors: (v) => {
        const out = [];
        for (let a = 2; a <= 9; a++) {
          for (let b = 2; b <= 9; b++) {
            if (a * b === v) out.push([a, b]);
          }
        }
        return out;
      },
      includeAddFallback: true
    },
    range1000: {
      targets: [12, 16, 18, 20, 24, 30, 36],
      minDiff: 4,
      factors: (v) => {
        const out = [];
        for (let a = 2; a <= 9; a++) {
          for (let b = 2; b <= 9; b++) {
            if (a * b === v) out.push([a, b]);
          }
        }
        return out;
      },
      includeMixAddSub: true
    },
    range10000: {
      targets: [60, 80, 120, 160, 180, 240, 360],
      minDiff: 40,
      factors: (v) => {
        const out = [];
        for (let a = 10; a <= 90; a += 10) {
          for (let b = 2; b <= 9; b++) {
            if (a * b === v) out.push([a, b]);
          }
        }
        return out;
      },
      includeTenAddSub: true
    }
  };
  const cfg = specs[rangeKey] || specs.range20;
  const candidates = [];

  for (const v of cfg.targets) {
    const exprs = [];
    const seen = new Set();
    const pushExpr = (text, top, bottom, op) => {
      if (!seen.has(text)) {
        seen.add(text);
        exprs.push({ text, top, bottom, val: v, op });
      }
    };

    for (const [a, b] of cfg.factors(v)) {
      pushExpr(`${a}×${b}`, `${a}`, `×${b}`, '*');
    }

    if (cfg.includeMixAddSub) {
      for (const a of [4, 6, 8, 9, 10, 12, 15]) {
        const b = v - a;
        if (b >= 2 && b <= 24) pushExpr(`${a}＋${b}`, `${a}`, `＋${b}`, '+');
      }
      for (const b of [4, 5, 6, 8, 10]) {
        const a = v + b;
        if (a <= 45) pushExpr(`${a}－${b}`, `${a}`, `－${b}`, '-');
      }
    } else if (cfg.includeTenAddSub) {
      for (let a = 20; a < v; a += 20) {
        const b = v - a;
        if (b >= 20 && exprs.length < 7) pushExpr(`${a}＋${b}`, `${a}`, `＋${b}`, '+');
      }
    } else if (cfg.includeAddFallback && exprs.length < 4) {
      // e.g. 4 = 2×2 -> also add 2+2, 1+3, 6-2 so there are >= 4 distinct representations
      for (let a = 1; a < v && exprs.length < 5; a++) {
        const b = v - a;
        if (b >= 1 && a !== b) pushExpr(`${a}＋${b}`, `${a}`, `＋${b}`, '+');
      }
      if (v % 2 === 0 && exprs.length < 5) {
        const half = v / 2;
        pushExpr(`${half}＋${half}`, `${half}`, `＋${half}`, '+');
      }
      for (const b of [2, 3, 4, 5]) {
        if (exprs.length < 6) pushExpr(`${v + b}－${b}`, `${v + b}`, `－${b}`, '-');
      }
    }

    if (exprs.length >= 4) {
      candidates.push({ val: v, exprs, minDiff: cfg.minDiff });
    }
  }
  return candidates;
}

function buildMissingCandidates(rangeCfg) {
  const u = rangeCfg.unit;
  const maxUnits = Math.round(rangeCfg.max / u);
  const candidates = [];

  for (let k = 2; k <= Math.min(maxUnits - 2, 16); k++) {
    const val = k * u;
    const exprs = [];
    const seen = new Set();
    const pushExpr = (text, top, bottom, op) => {
      if (!seen.has(text)) {
        seen.add(text);
        exprs.push({ text, top, bottom, val, op });
      }
    };

    // a ＋ □ ＝ total (□ = val)
    for (let aUnits = 1; aUnits <= maxUnits - k; aUnits++) {
      const a = aUnits * u;
      const total = a + val;
      if (total <= rangeCfg.max) {
        pushExpr(`${a}＋□＝${total}`, `${a}＋□`, `＝${total}`, 'missing');
      }
    }
    // □ ＋ b ＝ total (□ = val)
    for (let bUnits = 1; bUnits <= Math.min(4, maxUnits - k); bUnits++) {
      const b = bUnits * u;
      const total = val + b;
      if (total <= rangeCfg.max) {
        pushExpr(`□＋${b}＝${total}`, `□＋${b}`, `＝${total}`, 'missing');
      }
    }
    // total － □ ＝ rem (□ = val)
    for (let remUnits = 1; remUnits <= Math.min(4, maxUnits - k); remUnits++) {
      const rem = remUnits * u;
      const total = val + rem;
      if (total <= rangeCfg.max) {
        pushExpr(`${total}－□＝${rem}`, `${total}－□`, `＝${rem}`, 'missing');
      }
    }

    if (exprs.length >= 4) {
      candidates.push({ val, exprs, minDiff: rangeCfg.minDiff });
    }
  }
  return candidates;
}

/* ============================================================================
 * 立體圖形題目：分類、命名、特徵、綜合
 * ========================================================================== */
export const SHAPES = {
  prism3:   { name: '三角柱', cat: 'col',  n: 3, F: 5, E: 9,  V: 6,  objs: ['tent'] },
  prism4:   { name: '四角柱', cat: 'col',  n: 4, F: 6, E: 12, V: 8,  objs: ['tissue'] },
  prism5:   { name: '五角柱', cat: 'col',  n: 5, F: 7, E: 15, V: 10, objs: [] },
  prism6:   { name: '六角柱', cat: 'col',  n: 6, F: 8, E: 18, V: 12, objs: ['hexgift'] },
  pyr3:     { name: '三角錐', cat: 'cone', n: 3, F: 4, E: 6,  V: 4,  objs: [] },
  pyr4:     { name: '四角錐', cat: 'cone', n: 4, F: 5, E: 8,  V: 5,  objs: ['pyramid'] },
  pyr5:     { name: '五角錐', cat: 'cone', n: 5, F: 6, E: 10, V: 6,  objs: [] },
  pyr6:     { name: '六角錐', cat: 'cone', n: 6, F: 7, E: 12, V: 7,  objs: [] },
  cylinder: { name: '圓柱',   cat: 'col',  objs: ['can'] },
  cone:     { name: '圓錐',   cat: 'cone', objs: ['hat'] },
  sphere:   { name: '球體',   cat: 'ball', objs: ['beachball', 'orange'] },
  cube:     { name: '正方體', cat: 'col',  objs: ['dice'] }
};

export const OBJ_NAMES = {
  tent: '帳篷', tissue: '紙巾盒', hexgift: '六角禮物盒', pyramid: '金字塔',
  can: '罐頭', hat: '生日帽', beachball: '沙灘波', orange: '橙', dice: '骰子'
};
export const SHAPE_CATS = { col: '柱體', cone: '錐體', ball: '球體' };
export const SHAPE_ICON = { col: 'prism4_0', cone: 'pyr4_0', ball: 'sphere_0' };
export const SHAPE_LEVEL_NAMES = ['第一關（分類）', '第二關（命名）', '第三關（特徵）', '第四關（綜合）'];

function shapeItems(key, kinds) {
  const s = SHAPES[key], out = [];
  if (kinds.includes('img')) {
    for (const i of [0, 1]) {
      out.push({ kind: 'img', shapeKey: key, variant: i, img: `${key}_${i}`, text: `img:${key}_${i}`, label: `${s.name}（立體圖）` });
    }
  }
  if (kinds.includes('obj')) {
    for (const o of s.objs) {
      out.push({ kind: 'obj', shapeKey: key, img: o, text: `obj:${o}`, label: OBJ_NAMES[o] });
    }
  }
  if (kinds.includes('name')) {
    out.push({ kind: 'name', shapeKey: key, text: `name:${key}`, name: s.name, label: `「${s.name}」` });
  }
  if (kinds.includes('props') && s.F) {
    out.push({ kind: 'props', shapeKey: key, text: `props:${key}`, F: s.F, E: s.E, V: s.V, label: `${s.F}個面、${s.E}條棱、${s.V}個頂` });
  }
  if (kinds.includes('net') && s.n) {
    out.push({ kind: 'net', shapeKey: key, text: `net:${key}`, net: { type: key.startsWith('prism') ? 'prism' : 'pyramid', n: s.n }, label: `${s.name}展開圖` });
  }
  return out;
}

function generateShapeSet(levelNum) {
  const shuffle = (a) => a.slice().sort(() => Math.random() - 0.5);
  if (levelNum === 1) {
    return ['col', 'cone', 'ball'].map((cat) => {
      const exprs = [];
      for (const k of Object.keys(SHAPES)) {
        if (SHAPES[k].cat === cat) exprs.push(...shapeItems(k, ['img', 'obj']));
      }
      exprs.forEach((e) => { e.val = SHAPE_CATS[cat]; e.op = e.kind; });
      return { val: SHAPE_CATS[cat], key: cat, icon: SHAPE_ICON[cat], exprs, shape: true };
    });
  }
  const pool = levelNum === 2
    ? ['prism3', 'prism4', 'prism5', 'prism6', 'pyr3', 'pyr4', 'pyr5', 'pyr6', 'cylinder', 'cone', 'sphere']
    : ['prism3', 'prism4', 'prism5', 'prism6', 'pyr3', 'pyr4', 'pyr5', 'pyr6'];
  const kinds = levelNum === 2
    ? ['img', 'obj', 'name']
    : levelNum === 3
      ? ['img', 'name', 'props', 'net']
      : ['img', 'obj', 'name', 'props', 'net'];

  return shuffle(pool).slice(0, 3).map((k) => {
    const exprs = shapeItems(k, kinds);
    exprs.forEach((e) => { e.val = SHAPES[k].name; e.op = e.kind; });
    return { val: SHAPES[k].name, key: k, icon: `${k}_0`, exprs, shape: true };
  });
}

export function netPolygons(net) {
  const n = net.n, polys = [];
  const regular = (x0, y0, x1, y1, sign) => {
    const pts = [[x0, y0], [x1, y1]];
    let ang = Math.atan2(y1 - y0, x1 - x0);
    const a = Math.hypot(x1 - x0, y1 - y0);
    let px = x1, py = y1;
    for (let k = 0; k < n - 2; k++) {
      ang += sign * 2 * Math.PI / n;
      px += Math.cos(ang) * a; py += Math.sin(ang) * a;
      pts.push([px, py]);
    }
    return pts;
  };
  const cy = (pts) => pts.reduce((s, p) => s + p[1], 0) / pts.length;
  if (net.type === 'prism') {
    const h = n <= 4 ? 1.5 : 1.25;
    for (let k = 0; k < n; k++) polys.push({ pts: [[k, 0], [k + 1, 0], [k + 1, h], [k, h]], base: false });
    const m = Math.floor((n - 1) / 2);
    let top = regular(m + 1, 0, m, 0, 1);
    if (cy(top) > 0) top = regular(m + 1, 0, m, 0, -1);
    let bot = regular(m, h, m + 1, h, 1);
    if (cy(bot) < h) bot = regular(m, h, m + 1, h, -1);
    polys.push({ pts: top, base: true }, { pts: bot, base: true });
  } else {
    const R = 1 / (2 * Math.sin(Math.PI / n));
    const base = [];
    for (let k = 0; k < n; k++) {
      const a = -Math.PI / 2 + Math.PI / n + k * 2 * Math.PI / n;
      base.push([Math.cos(a) * R, Math.sin(a) * R]);
    }
    for (let k = 0; k < n; k++) {
      const p = base[k], q = base[(k + 1) % n];
      const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
      const len = Math.hypot(mx, my) || 1;
      const t = n === 3 ? Math.sqrt(3) / 2 : 1.0;
      polys.push({ pts: [p, q, [mx + mx / len * t, my + my / len * t]], base: false });
    }
    polys.push({ pts: base, base: true });
  }
  return polys;
}

export function drawNet(ctx, net, size) {
  const polys = netPolygons(net);
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const p of polys) for (const [x, y] of p.pts) {
    x0 = Math.min(x0, x); y0 = Math.min(y0, y);
    x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  }
  const k = size / Math.max(x1 - x0, y1 - y0);
  const ox = -(x0 + x1) / 2, oy = -(y0 + y1) / 2;
  ctx.save();
  ctx.lineJoin = 'round';
  for (const p of polys) {
    ctx.beginPath();
    p.pts.forEach(([x, y], i) => {
      const X = (x + ox) * k, Y = (y + oy) * k;
      if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y);
    });
    ctx.closePath();
    ctx.fillStyle = p.base ? '#ffd36e' : '#a9dcff';
    ctx.fill();
    ctx.lineWidth = 2.0;
    ctx.strokeStyle = '#1d3f66';
    ctx.stroke();
  }
  ctx.restore();
}

export function generateMathSet(topic, rangeKey, levelNum) {
  if (topic === 'shape') return generateShapeSet(levelNum || 1);

  const r = GAME_CONFIG.RANGES[rangeKey] || GAME_CONFIG.RANGES.range20;
  let candidates = [];
  let minDiff = r.minDiff;

  if (topic === 'mul') {
    candidates = buildMulCandidates(rangeKey);
    if (candidates.length > 0) minDiff = candidates[0].minDiff;
  } else if (topic === 'missing') {
    candidates = buildMissingCandidates(r);
  } else {
    const u = r.unit;
    const maxUnits = Math.round(r.max / u);
    for (let v = 1; v <= maxUnits; v++) {
      const val = v * u;
      const exprs = buildAddSubExpressions(val, topic, r);
      if (exprs.length + 1 >= 5 && exprs.length >= 4) {
        candidates.push({ val, exprs });
      }
    }
  }

  for (let attempt = 0; attempt < 250; attempt++) {
    const shuffled = candidates.slice().sort(() => Math.random() - 0.5);
    const chosen = [];
    for (const c of shuffled) {
      if (chosen.every((x) => Math.abs(x.val - c.val) >= minDiff)) {
        chosen.push(c);
        if (chosen.length === 3) break;
      }
    }
    if (chosen.length === 3) {
      chosen.sort((a, b) => a.val - b.val);
      return chosen;
    }
  }
  return [candidates[0], candidates[Math.floor(candidates.length / 2)], candidates[candidates.length - 1]];
}

/* ============================================================================
 * 寶石板匹配、L/T 炸彈交叉檢測、合法交換檢測與可挖通生成
 * ========================================================================== */
export function findMatchesInGrid(valGrid, rows, cols) {
  const groups = [];
  const allMatched = new Set();
  const hMatched = new Set();
  const vMatched = new Set();

  for (let r = 0; r < rows; r++) {
    let run = 1;
    for (let c = 1; c <= cols; c++) {
      if (c < cols && valGrid[r][c] >= 0 && valGrid[r][c] === valGrid[r][c - 1]) {
        run++;
      } else {
        if (run >= 3) {
          const cells = [];
          for (let k = c - run; k < c; k++) {
            cells.push([r, k]);
            const idx = r * cols + k;
            allMatched.add(idx);
            hMatched.add(idx);
          }
          groups.push({ dir: 'h', len: run, valIdx: valGrid[r][c - 1], cells });
        }
        run = 1;
      }
    }
  }

  for (let c = 0; c < cols; c++) {
    let run = 1;
    for (let r = 1; r <= rows; r++) {
      if (r < rows && valGrid[r][c] >= 0 && valGrid[r][c] === valGrid[r - 1][c]) {
        run++;
      } else {
        if (run >= 3) {
          const cells = [];
          for (let k = r - run; k < r; k++) {
            cells.push([k, c]);
            const idx = k * cols + c;
            allMatched.add(idx);
            vMatched.add(idx);
          }
          groups.push({ dir: 'v', len: run, valIdx: valGrid[r - 1][c], cells });
        }
        run = 1;
      }
    }
  }

  const intersections = [];
  for (const idx of hMatched) {
    if (vMatched.has(idx)) {
      const r = (idx / cols) | 0, c = idx % cols;
      intersections.push({ r, c, valIdx: valGrid[r][c] });
    }
  }

  return { allMatched, groups, intersections };
}

export function findValidSwapsInGrid(valGrid, rows, cols, specialGrid) {
  const swaps = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (valGrid[r][c] < 0) continue;
      for (const [dr, dc] of [[0, 1], [1, 0]]) {
        const nr = r + dr, nc = c + dc;
        if (nr >= rows || nc >= cols || valGrid[nr][nc] < 0) continue;
        const sp1 = specialGrid ? specialGrid[r][c] : null;
        const sp2 = specialGrid ? specialGrid[nr][nc] : null;

        if (sp1 === 'rainbow' || sp2 === 'rainbow' || (sp1 && sp2)) {
          swaps.push({ r1: r, c1: c, r2: nr, c2: nc, matchedCount: 6, isSpecialCombo: !!(sp1 && sp2) });
          continue;
        }
        if (valGrid[r][c] === valGrid[nr][nc]) continue;
        const tmp = valGrid[r][c];
        valGrid[r][c] = valGrid[nr][nc];
        valGrid[nr][nc] = tmp;
        const res = findMatchesInGrid(valGrid, rows, cols);
        valGrid[nr][nc] = valGrid[r][c];
        valGrid[r][c] = tmp;
        if (res.allMatched.size > 0) {
          swaps.push({ r1: r, c1: c, r2: nr, c2: nc, matchedCount: res.allMatched.size, matched: res.allMatched });
        }
      }
    }
  }
  return swaps;
}

export function isTunnelConnected(valGrid, rows, cols, rowStarts) {
  const visited = new Uint8Array(rows * cols);
  const queue = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < rowStarts[r]; c++) {
      visited[r * cols + c] = 1;
      queue.push(r * cols + c);
    }
  }
  for (let c = rowStarts[0]; c < cols; c++) {
    if (valGrid[0][c] === -1 && !visited[c]) {
      visited[c] = 1;
      queue.push(c);
    }
  }
  let head = 0;
  const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  while (head < queue.length) {
    const idx = queue[head++];
    const r = (idx / cols) | 0;
    const c = idx % cols;
    if (r === rows - 1 && valGrid[r][c] === -1) return true;
    for (const [dr, dc] of dirs) {
      const nr = r + dr, nc = c + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
        const nIdx = nr * cols + nc;
        if (!visited[nIdx] && valGrid[nr][nc] === -1) {
          visited[nIdx] = 1;
          queue.push(nIdx);
        }
      }
    }
  }
  return false;
}

function verifyTunnelSolvable(initGrid, rows, cols, rowStarts) {
  const grid = initGrid.map((row) => row.slice());
  for (let step = 0; step < 18; step++) {
    if (isTunnelConnected(grid, rows, cols, rowStarts)) return true;
    const swaps = findValidSwapsInGrid(grid, rows, cols, null);
    if (swaps.length === 0) return false;
    const reach = new Set();
    const q = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < rowStarts[r]; c++) {
        reach.add(r * cols + c);
        q.push(r * cols + c);
      }
    }
    let h = 0;
    while (h < q.length) {
      const idx = q[h++];
      const r = (idx / cols) | 0, c = idx % cols;
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc] === -1) {
          const nIdx = nr * cols + nc;
          if (!reach.has(nIdx)) { reach.add(nIdx); q.push(nIdx); }
        }
      }
    }
    let best = swaps[0], bestScore = -1e9;
    for (const s of swaps) {
      let score = s.matchedCount * 2;
      let touches = false, maxR = 0;
      for (const idx of s.matched) {
        const r = (idx / cols) | 0, c = idx % cols;
        if (r > maxR) maxR = r;
        if (c >= 1 && c <= 3) score += 4;
        if (r === rows - 1) score += 12;
        for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
          const nr = r + dr, nc = c + dc;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && reach.has(nr * cols + nc)) touches = true;
        }
      }
      if (touches) score += 25 + maxR * 6;
      if (score > bestScore) { bestScore = score; best = s; }
    }
    const tmp = grid[best.r1][best.c1];
    grid[best.r1][best.c1] = grid[best.r2][best.c2];
    grid[best.r2][best.c2] = tmp;
    for (const idx of best.matched) grid[(idx / cols) | 0][idx % cols] = -1;
  }
  return isTunnelConnected(grid, rows, cols, rowStarts);
}

export function pickCellExpression(valIdx, mathSet, exprRatio, neighborTexts) {
  const item = mathSet[valIdx];
  if (item.shape) {
    const W = { img: 1, obj: 1, name: 1.15, props: 1.35, net: 1.15 };
    let pool = item.exprs.filter((p) => !neighborTexts.has(p.text));
    if (!pool.length) pool = item.exprs;
    let tot = 0;
    for (const p of pool) tot += W[p.kind] || 1;
    let r = Math.random() * tot;
    for (const p of pool) { r -= W[p.kind] || 1; if (r <= 0) return p; }
    return pool[pool.length - 1];
  }
  const useExpr = Math.random() < exprRatio;
  const numObj = { text: `${item.val}`, top: `${item.val}`, bottom: '', val: item.val, op: 'num' };
  const pool = useExpr ? item.exprs : [numObj];
  let choices = pool.filter((p) => !neighborTexts.has(p.text));
  if (choices.length === 0) choices = item.exprs.filter((p) => !neighborTexts.has(p.text));
  if (choices.length === 0) choices = [numObj];
  return choices[Math.floor(Math.random() * choices.length)];
}

export function generateBoard(levelNum, mathSet, funBoosters = true) {
  const lv = GAME_CONFIG.LEVELS[levelNum] || GAME_CONFIG.LEVELS[1];
  const { rows, cols, rowStarts, exprRatio } = lv;

  for (let attempt = 0; attempt < 300; attempt++) {
    const valGrid = Array.from({ length: rows }, (_, r) =>
      Array.from({ length: cols }, (_, c) => (c < rowStarts[r] ? -2 : -1))
    );

    // 預先在隧道帶種入可挖通之消除結構（tCol = 2 留空不封冰）
    const tCol = 2;
    for (let r = 2; r < rows; r++) {
      const v = (r + attempt) % 3;
      if (r % 2 === 0 && tCol + 2 < cols && tCol - 1 >= rowStarts[r]) {
        valGrid[r][tCol - 1] = v;
        valGrid[r][tCol] = (v + 1) % 3;
        valGrid[r][tCol + 1] = v;
        valGrid[r][tCol + 2] = v;
      } else if (tCol + 2 < cols && tCol >= rowStarts[r]) {
        valGrid[r][tCol] = v;
        valGrid[r][tCol + 1] = v;
        valGrid[r][tCol + 2] = (v + 2) % 3;
        if (tCol + 3 < cols) valGrid[r][tCol + 3] = v;
      }
    }

    for (let r = 0; r < rows; r++) {
      for (let c = rowStarts[r]; c < cols; c++) {
        if (valGrid[r][c] >= 0) continue;
        const order = [0, 1, 2].sort(() => Math.random() - 0.5);
        let placed = false;
        for (const v of order) {
          valGrid[r][c] = v;
          if (findMatchesInGrid(valGrid, rows, cols).allMatched.size === 0) {
            placed = true;
            break;
          }
        }
        if (!placed) valGrid[r][c] = order[0];
      }
    }

    if (findMatchesInGrid(valGrid, rows, cols).allMatched.size > 0) continue;
    const swaps = findValidSwapsInGrid(valGrid, rows, cols, null);
    if (swaps.length < 4) continue;
    if (!verifyTunnelSolvable(valGrid, rows, cols, rowStarts)) continue;

    const exprGrid = Array.from({ length: rows }, () => Array(cols).fill(null));
    for (let r = 0; r < rows; r++) {
      for (let c = rowStarts[r]; c < cols; c++) {
        const nb = new Set();
        if (r > 0 && exprGrid[r - 1][c]) nb.add(exprGrid[r - 1][c].text);
        if (c > 0 && exprGrid[r][c - 1]) nb.add(exprGrid[r][c - 1].text);
        exprGrid[r][c] = pickCellExpression(valGrid[r][c], mathSet, exprRatio, nb);
      }
    }

    const iceGrid = Array.from({ length: rows }, () => Array(cols).fill(0));
    const chestGrid = Array.from({ length: rows }, () => Array(cols).fill(false));

    if (funBoosters && (lv.iceCount > 0 || lv.chestCount > 0)) {
      const icePool = [];
      const chestPool = [];
      for (let r = 0; r < rows; r++) {
        for (let c = rowStarts[r]; c < cols; c++) {
          // 絕不凍結 tCol = 2 及其旁保證可解路徑
          if (c >= 4 || (c === 0 && r >= 2)) icePool.push([r, c]);
          if (r >= 2 && c >= 3) chestPool.push([r, c]);
        }
      }
      icePool.sort(() => Math.random() - 0.5);
      for (let i = 0; i < Math.min(lv.iceCount, icePool.length); i++) {
        const [ir, ic] = icePool[i];
        iceGrid[ir][ic] = 1;
      }
      chestPool.sort(() => Math.random() - 0.5);
      let placedChests = 0;
      for (const [cr, cc] of chestPool) {
        if (placedChests >= lv.chestCount) break;
        if (!iceGrid[cr][cc]) {
          chestGrid[cr][cc] = true;
          placedChests++;
        }
      }
    }

    return { valGrid, exprGrid, iceGrid, chestGrid };
  }
  throw new Error('寶石板生成逾時');
}

/* ============================================================================
 * Web Audio 音效合成器
 * ========================================================================== */
export const SoundFX = {
  ctx: null,
  enabled: true,
  lastPebbleTime: 0,
  unlock() {
    if (!this.enabled) return;
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    } catch (_) {}
  },
  tone(freq, dur, type = 'sine', vol = 0.14, slideTo = null, delay = 0) {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  },
  swap() { this.tone(360, 0.09, 'triangle', 0.10, 540); },
  invalid() {
    this.tone(240, 0.10, 'sine', 0.10, 195, 0);
    this.tone(195, 0.11, 'sine', 0.08, 165, 0.08);
  },
  match(combo = 1) {
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98, 1760.0];
    const base = scale[Math.min(Math.max(0, combo - 1), scale.length - 1)];
    // 彈性低音「波！」＋逐級升 Key 清脆水晶泛音
    this.tone(180, 0.11, 'sine', 0.16, 260, 0);
    this.tone(base, 0.14, 'triangle', 0.14, base * 1.04, 0.01);
    this.tone(base * 1.25, 0.18, 'sine', 0.13, null, 0.065);
    this.tone(base * 1.5, 0.22, 'sine', 0.12, null, 0.125);
    if (combo >= 3) {
      this.tone(base * 2, 0.24, 'sine', 0.08, base * 2.04, 0.16);
    }
  },
  wrong() {
    this.tone(330, 0.11, 'sine', 0.12, 220, 0);
    this.tone(240, 0.14, 'triangle', 0.10, 175, 0.09);
  },
  special() {
    this.tone(440, 0.22, 'triangle', 0.15, 1174, 0);
    this.tone(880, 0.24, 'sine', 0.12, 1318, 0.08);
  },
  bomb() {
    this.tone(140, 0.28, 'triangle', 0.22, 48, 0);
    this.tone(587.33, 0.16, 'sine', 0.12, 987.77, 0.05);
    this.tone(1174.66, 0.22, 'sine', 0.10, null, 0.11);
  },
  iceBreak() {
    [1174.66, 1567.98, 2093.0].forEach((f, i) => {
      this.tone(f, 0.13, 'sine', 0.10, f * 1.05, i * 0.045);
    });
  },
  chestOpen() {
    [523.25, 659.25, 783.99, 987.77, 1318.5].forEach((f, i) => {
      this.tone(f, 0.20, 'triangle', 0.13, null, i * 0.065);
    });
  },
  skillCast() {
    this.tone(392.0, 0.22, 'triangle', 0.16, 587.33, 0);
    this.tone(783.99, 0.26, 'sine', 0.14, 1567.98, 0.10);
    this.tone(1046.5, 0.34, 'sine', 0.12, null, 0.20);
  },
  pickaxe() {
    this.tone(920, 0.07, 'triangle', 0.10, 1480, 0);
    this.tone(1320, 0.09, 'sine', 0.07, 880, 0.03);
  },
  pebbleDrain() {
    if (!this.enabled || !this.ctx) return;
    const now = performance.now();
    if (now - this.lastPebbleTime < 220) return;
    this.lastPebbleTime = now;
    this.tone(190 + Math.random() * 140, 0.045, 'triangle', 0.035, 120);
  },
  win() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      this.tone(f, 0.26, 'triangle', 0.15, null, i * 0.10);
    });
  },
  warn() {
    this.tone(660, 0.12, 'triangle', 0.10, 600, 0);
    this.tone(560, 0.16, 'triangle', 0.09, 500, 0.13);
  },
  creak() {
    if (!this.enabled || !this.ctx) return;
    this.tone(120 + Math.random() * 30, 0.18, 'sawtooth', 0.025, 90);
  },
  lose() {
    this.tone(420, 0.14, 'triangle', 0.12, 560, 0);
    this.tone(360, 0.18, 'sine', 0.11, 240, 0.15);
  }
};
