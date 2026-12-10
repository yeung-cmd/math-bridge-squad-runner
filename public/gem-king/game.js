import { ART_IMG, loadArt } from './art-data.js';
import {
  GAME_CONFIG,
  SHAPE_LEVEL_NAMES,
  SoundFX,
  computeStars,
  findMatchesInGrid,
  findValidSwapsInGrid,
  generateBoard,
  generateMathSet,
  isTunnelConnected,
  loadProgress,
  pickCellExpression,
  saveProgress
} from './content.js';
import { GemKingScene3D } from './scene3d.js';

/* ============================================================================
 * 顆粒碎石物理引擎（位置修正法 PBD + 空間格網分區 + 自動休眠）
 * ========================================================================== */
export class PebblePhysics {
  constructor(maxCount) {
    this.maxCount = maxCount;
    this.count = 0;
    this.aliveCount = 0;
    this.radius = 6.2;

    this.x = new Float32Array(maxCount);
    this.y = new Float32Array(maxCount);
    this.px = new Float32Array(maxCount);
    this.py = new Float32Array(maxCount);
    this.vx = new Float32Array(maxCount);
    this.vy = new Float32Array(maxCount);
    this.ang = new Float32Array(maxCount);
    this.ox = new Float32Array(maxCount);
    this.oy = new Float32Array(maxCount);
    this.contacts = new Uint8Array(maxCount);
    this.sprite = new Uint8Array(maxCount);
    this.shade = new Float32Array(maxCount);
    this.alive = new Uint8Array(maxCount);
    this.sleep = new Uint8Array(maxCount);
    this.stillFrames = new Uint8Array(maxCount);

    this.capacity = 1;
    this.passing = new Uint8Array(maxCount);
    this.exitTokens = new Float32Array(32);
    this.exitRate = 10;
    this.wallX = 336;
    this.freePtr = 0;
    this.recentX = new Float32Array(32);
    this.recentY = new Float32Array(32);
    this.recentN = 0;

    this.gridCellSize = 18;
    this.gridW = Math.ceil(740 / this.gridCellSize);
    this.gridH = Math.ceil(1340 / this.gridCellSize);
    this.head = new Int32Array(this.gridW * this.gridH);
    this.next = new Int32Array(maxCount);
  }

  reset(radius, boardInfo, startFill) {
    this.radius = radius;
    this.wallX = 336;
    this.freePtr = 0;
    this.passing.fill(0);
    this.exitTokens.fill(0);
    this.gridCellSize = Math.max(14, Math.ceil(radius * 2.2));
    this.gridW = Math.ceil(740 / this.gridCellSize);
    this.gridH = Math.ceil(1340 / this.gridCellSize);
    if (this.head.length < this.gridW * this.gridH) {
      this.head = new Int32Array(this.gridW * this.gridH);
    }

    const sp = radius * 2.04;
    const rowH = sp * 0.866;
    const pts = [];
    let rowIdx = 0;

    for (let y = 60; y <= 355; y += rowH, rowIdx++) {
      let xMin = 395 + (rowIdx % 2) * sp * 0.5, xMax = 670;
      if (y > 185) xMin = 46 + (rowIdx % 2) * sp * 0.5;
      else if (y > 125) xMin = 210 + (185 - y) * 2.6;
      for (let x = xMin; x <= xMax; x += sp) {
        if (y < 140 && x < 310 + (140 - y) * 1.2) continue;
        pts.push([x, y]);
      }
    }
    for (let y = 362; y <= boardInfo.topY - radius; y += rowH, rowIdx++) {
      let xMax = 198;
      if (y > 418 + radius && y < 690 - radius) xMax = 336 - radius - 2;
      else if (y >= 690 - radius) xMax = 180;
      for (let x = 46 + (rowIdx % 2) * sp * 0.5; x <= xMax; x += sp) {
        pts.push([x, y]);
      }
    }
    for (let r = 0; r < boardInfo.rows; r++) {
      const openCols = boardInfo.rowStarts[r];
      if (openCols <= 0) continue;
      const y0 = boardInfo.topY + r * boardInfo.cellH + radius;
      const y1 = y0 + boardInfo.cellH - radius * 2;
      const x0 = boardInfo.leftX + radius;
      const x1 = boardInfo.leftX + openCols * boardInfo.cellW - radius;
      for (let y = y0; y <= y1; y += rowH, rowIdx++) {
        for (let x = x0 + (rowIdx % 2) * sp * 0.5; x <= x1; x += sp) {
          pts.push([x, y]);
        }
      }
    }

    for (let k = pts.length - 1; k >= 0; k--) {
      const [x, y] = pts[k];
      let bad = false;
      if (y > 235 && y < 372 && x > 535 && Math.hypot(x - 535, y - 235) > 147 - radius) bad = true;
      if (x < 225 && y < 405 && Math.hypot(x - 225, y - 405) > 189 - radius) bad = true;
      if (bad) pts.splice(k, 1);
    }

    this.capacity = Math.min(pts.length, this.maxCount - 50);
    this.count = Math.min(this.maxCount, this.capacity + 650);
    pts.sort((a, b) => b[1] - a[1]);
    const initial = Math.round(this.capacity * startFill);
    this.aliveCount = initial;

    for (let i = 0; i < this.count; i++) {
      if (i >= initial) {
        this.alive[i] = 0; this.sleep[i] = 0; this.stillFrames[i] = 0;
        this.vx[i] = 0; this.vy[i] = 0;
        continue;
      }
      const p = pts[i];
      this.x[i] = p[0]; this.y[i] = p[1];
      this.px[i] = p[0]; this.py[i] = p[1];
      this.ox[i] = p[0]; this.oy[i] = p[1];
      this.vx[i] = 0; this.vy[i] = 0;
      this.ang[i] = Math.random() * Math.PI * 2;
      this.sprite[i] = (Math.random() * 8) | 0;
      this.shade[i] = 0.86 + Math.random() * 0.14;
      this.alive[i] = 1; this.sleep[i] = 0; this.stillFrames[i] = 0;
    }
  }

  spawn(x, y) {
    if (this.aliveCount >= this.count) return false;
    const minD = this.radius * 1.9, minD2 = minD * minD;
    for (let k = 0; k < this.recentN; k++) {
      const dx = this.recentX[k] - x, dy = this.recentY[k] - y;
      if (dx * dx + dy * dy < minD2) return false;
    }
    const cs = this.gridCellSize, gw = this.gridW, gh = this.gridH;
    const gx = Math.max(0, Math.min(gw - 1, (x / cs) | 0));
    const gy = Math.max(0, Math.min(gh - 1, (y / cs) | 0));
    for (let oy = -1; oy <= 1; oy++) {
      const ny = gy + oy; if (ny < 0 || ny >= gh) continue;
      for (let ox = -1; ox <= 1; ox++) {
        const nx = gx + ox; if (nx < 0 || nx >= gw) continue;
        let j = this.head[ny * gw + nx];
        while (j !== -1) {
          if (this.alive[j]) {
            const dx = this.x[j] - x, dy = this.y[j] - y;
            if (dx * dx + dy * dy < minD2) return false;
          }
          j = this.next[j];
        }
      }
    }
    for (let k = 0; k < this.count; k++) {
      const i = (this.freePtr + k) % this.count;
      if (this.alive[i]) continue;
      this.x[i] = x; this.y[i] = y; this.px[i] = x; this.py[i] = y; this.ox[i] = x; this.oy[i] = y;
      this.vx[i] = (Math.random() - 0.5) * 30; this.vy[i] = 140;
      this.ang[i] = Math.random() * Math.PI * 2;
      this.sprite[i] = (Math.random() * 8) | 0;
      this.shade[i] = 0.86 + Math.random() * 0.14;
      this.alive[i] = 1; this.sleep[i] = 0; this.stillFrames[i] = 0; this.passing[i] = 0;
      this.freePtr = (i + 1) % this.count;
      this.aliveCount++;
      if (this.recentN < 32) { this.recentX[this.recentN] = x; this.recentY[this.recentN] = y; this.recentN++; }
      return true;
    }
    return false;
  }

  wakeAll() {
    for (let i = 0; i < this.count; i++) {
      if (this.alive[i]) { this.sleep[i] = 0; this.stillFrames[i] = 0; }
    }
  }

  wakeNear(cx, cy, dist) {
    const d2 = dist * dist;
    for (let i = 0; i < this.count; i++) {
      if (!this.alive[i] || !this.sleep[i]) continue;
      const dx = this.x[i] - cx, dy = this.y[i] - cy;
      if (dx * dx + dy * dy < d2) { this.sleep[i] = 0; this.stillFrames[i] = 0; }
    }
  }

  step(dt, boardInfo, valGrid, onDrain) {
    this.recentN = 0;
    const n = this.count;
    const rad = this.radius;
    const diam = rad * 2;
    const diam2 = diam * diam;
    const SUB = GAME_CONFIG.PHYSICS_SUBSTEPS;
    const ITER = GAME_CONFIG.PHYSICS_ITERATIONS;
    const h = dt / SUB;
    const gw = this.gridW, gh = this.gridH, cs = this.gridCellSize;
    const bLeft = boardInfo.leftX, bTop = boardInfo.topY;
    const cw = boardInfo.cellW, ch = boardInfo.cellH;
    const R = boardInfo.rows, C = boardInfo.cols;
    const bRight = bLeft + C * cw;
    const bBot = bTop + R * ch;
    const lastRow = valGrid[R - 1];
    const maxV = 700;

    for (let i = 0; i < n; i++) { this.px[i] = this.x[i]; this.py[i] = this.y[i]; }

    for (let sub = 0; sub < SUB; sub++) {
      for (let c = 0; c < C; c++) {
        if (lastRow[c] < 0) this.exitTokens[c] = Math.min(2, this.exitTokens[c] + this.exitRate * h);
        else this.exitTokens[c] = 0;
      }

      for (let i = 0; i < n; i++) {
        if (!this.alive[i] || this.sleep[i]) continue;
        this.ox[i] = this.x[i]; this.oy[i] = this.y[i];
        this.vy[i] += GAME_CONFIG.GRAVITY * h;
        if (this.y[i] > 235 && this.y[i] < 368 && this.x[i] > 175) this.vx[i] -= 120 * h;
        this.x[i] += this.vx[i] * h;
        this.y[i] += this.vy[i] * h;
        this.contacts[i] = 0;
      }

      this.head.fill(-1);
      for (let i = 0; i < n; i++) {
        if (!this.alive[i]) continue;
        const gx = Math.max(0, Math.min(gw - 1, (this.x[i] / cs) | 0));
        const gy = Math.max(0, Math.min(gh - 1, (this.y[i] / cs) | 0));
        const k = gy * gw + gx;
        this.next[i] = this.head[k];
        this.head[k] = i;
      }

      for (let it = 0; it < ITER; it++) {
        for (let i = 0; i < n; i++) {
          if (!this.alive[i] || this.sleep[i]) continue;
          const gx = Math.max(0, Math.min(gw - 1, (this.x[i] / cs) | 0));
          const gy = Math.max(0, Math.min(gh - 1, (this.y[i] / cs) | 0));
          for (let oy = -1; oy <= 1; oy++) {
            const ngy = gy + oy;
            if (ngy < 0 || ngy >= gh) continue;
            for (let ox = -1; ox <= 1; ox++) {
              const ngx = gx + ox;
              if (ngx < 0 || ngx >= gw) continue;
              let j = this.head[ngy * gw + ngx];
              while (j !== -1) {
                if (j !== i && this.alive[j] && (j > i || this.sleep[j])) {
                  const dx = this.x[j] - this.x[i];
                  const dy = this.y[j] - this.y[i];
                  const d2 = dx * dx + dy * dy;
                  if (d2 < diam2 && d2 > 1e-6) {
                    const d = Math.sqrt(d2);
                    const pen = diam - d;
                    const nx = dx / d, ny = dy / d;
                    if (this.sleep[j]) {
                      if (pen > 0.6) {
                        this.sleep[j] = 0; this.stillFrames[j] = 0;
                        this.ox[j] = this.x[j]; this.oy[j] = this.y[j];
                        this.vx[j] = 0; this.vy[j] = 0;
                      } else {
                        this.x[i] -= nx * pen; this.y[i] -= ny * pen;
                        this.contacts[i]++;
                        j = this.next[j];
                        continue;
                      }
                    }
                    const half = pen * 0.5;
                    this.x[i] -= nx * half; this.y[i] -= ny * half;
                    this.x[j] += nx * half; this.y[j] += ny * half;
                    this.contacts[i]++; this.contacts[j]++;
                  }
                }
                j = this.next[j];
              }
            }
          }
        }

        for (let i = 0; i < n; i++) {
          if (!this.alive[i] || this.sleep[i]) continue;
          let x = this.x[i], y = this.y[i];
          const pyPrev = this.oy[i], pxPrev = this.ox[i];

          if (x < 36 + rad) x = 36 + rad;
          if (x > 678 - rad) x = 678 - rad;
          if (y < 20 + rad) y = 20 + rad;
          if (y < 195 && x < 392 + rad) x = 392 + rad;
          if (y > 235 && y < 372 && x > 535) {
            const dx = x - 535, dy = y - 235, d = Math.sqrt(dx * dx + dy * dy), lim = 147 - rad;
            if (d > lim) { x = 535 + dx / d * lim; y = 235 + dy / d * lim; }
          }
          if (x < 225 && y < 405) {
            const dx = x - 225, dy = y - 405, d = Math.sqrt(dx * dx + dy * dy), lim = 189 - rad;
            if (d > lim) { x = 225 + dx / d * lim; y = 405 + dy / d * lim; }
          }
          if (x > 206 - rad && y > 366 - rad && y < 418 + rad) {
            if (pyPrev < 392) y = 366 - rad;
            else if (x < 236 && pxPrev < 226) x = 206 - rad;
            else y = 418 + rad;
          }
          if (y > 392 - rad && y < 694 + rad && x > this.wallX - rad) x = this.wallX - rad;
          if (x > 186 - rad && y > 690 - rad && y < 728 + rad) {
            if (x < 202 && pxPrev < 196) x = 186 - rad;
            else if (pyPrev < 709) y = 690 - rad;
            else y = 728 + rad;
          }

          if (y >= bTop - rad && y <= bBot + rad && x >= bLeft - rad && x <= bRight + rad) {
            const c0 = Math.max(0, Math.min(C - 1, Math.floor((x - bLeft) / cw)));
            const r0 = Math.max(0, Math.min(R - 1, Math.floor((y - bTop) / ch)));
            for (let dr = -1; dr <= 1; dr++) {
              const r = r0 + dr;
              if (r < 0 || r >= R) continue;
              for (let dc = -1; dc <= 1; dc++) {
                const c = c0 + dc;
                if (c < 0 || c >= C || valGrid[r][c] < 0) continue;
                const rx = bLeft + c * cw, ry = bTop + r * ch;
                const qx = x < rx ? rx : (x > rx + cw ? rx + cw : x);
                const qy = y < ry ? ry : (y > ry + ch ? ry + ch : y);
                const ddx = x - qx, ddy = y - qy;
                const dd2 = ddx * ddx + ddy * ddy;
                if (dd2 >= rad * rad) continue;
                if (dd2 > 1e-6) {
                  const dd = Math.sqrt(dd2);
                  x += (ddx / dd) * (rad - dd);
                  y += (ddy / dd) * (rad - dd);
                } else {
                  const solidAt = (rr, cc, px) => {
                    if (cc < 0 || cc >= C || rr >= R) return true;
                    if (rr < 0) return px > 186;
                    return valGrid[rr][cc] >= 0;
                  };
                  let best = 1e9, nxp = x, nyp = y;
                  if (!solidAt(r - 1, c, x) && y - ry < best) { best = y - ry; nxp = x; nyp = ry - rad; }
                  if (!solidAt(r + 1, c, x) && ry + ch - y < best) { best = ry + ch - y; nxp = x; nyp = ry + ch + rad; }
                  if (!solidAt(r, c - 1, x) && x - rx < best) { best = x - rx; nxp = rx - rad; nyp = y; }
                  if (!solidAt(r, c + 1, x) && rx + cw - x < best) { best = rx + cw - x; nxp = rx + cw + rad; nyp = y; }
                  if (best === 1e9) { nxp = x; nyp = (r === 0 && x > 186) ? 690 - rad - 1 : ry - rad; }
                  x = nxp; y = nyp;
                  this.ox[i] = x; this.oy[i] = y;
                }
              }
            }
          }

          if (!this.passing[i] && y > bBot - rad && y < bBot + 16 && x > bLeft && x < bRight) {
            const c = Math.min(C - 1, Math.max(0, Math.floor((x - bLeft) / cw)));
            const ccx = bLeft + (c + 0.5) * cw;
            if (lastRow[c] < 0 && Math.abs(x - ccx) < cw * 0.32 && this.exitTokens[c] >= 1) {
              this.exitTokens[c] -= 1;
              this.passing[i] = 1;
            } else {
              y = bBot - rad;
            }
          }

          this.x[i] = x; this.y[i] = y;
        }
      }

      for (let i = 0; i < n; i++) {
        if (!this.alive[i] || this.sleep[i]) continue;
        let vx = (this.x[i] - this.ox[i]) / h;
        let vy = (this.y[i] - this.oy[i]) / h;
        if (this.contacts[i] > 0) {
          vx *= GAME_CONFIG.CONTACT_FRICTION;
          vy *= 0.985;
          this.ang[i] += vx * h * 0.06;
        }
        const sp2 = vx * vx + vy * vy;
        if (sp2 > maxV * maxV) { const k = maxV / Math.sqrt(sp2); vx *= k; vy *= k; }
        this.vx[i] = vx; this.vy[i] = vy;

        if (this.y[i] > GAME_CONFIG.CORE_H + 18) {
          this.alive[i] = 0;
          this.passing[i] = 0;
          this.aliveCount--;
          if (onDrain) onDrain(i);
        }
      }
    }

    for (let i = 0; i < n; i++) {
      if (!this.alive[i] || this.sleep[i]) continue;
      const spd2 = this.vx[i] * this.vx[i] + this.vy[i] * this.vy[i];
      if (spd2 < 64 && this.y[i] < bTop - 10) {
        if (++this.stillFrames[i] > 14) {
          this.sleep[i] = 1; this.vx[i] = 0; this.vy[i] = 0;
          this.ox[i] = this.x[i]; this.oy[i] = this.y[i];
        }
      } else {
        this.stillFrames[i] = 0;
      }
    }
  }
}

/* ============================================================================
 * 主遊戲控制器（3D 舞台、進階消除與雙特殊連攜、皇家神技、教學與診斷報表）
 * ========================================================================== */
export class MathGemGame {
  constructor(canvas, scene3d) {
    this.canvas = canvas;
    this.scene3d = scene3d;
    this.settings = this._loadSettings();
    this.progress = loadProgress();
    this.physics = new PebblePhysics(GAME_CONFIG.PEBBLE_POOL);
    this.pebbleTier = 'high';

    this.state = 'start';
    this.levelNum = this.settings.level || 1;
    this.mathSet = [];
    this.valGrid = [];
    this.exprGrid = [];
    this.specialGrid = [];
    this.iceGrid = [];
    this.chestGrid = [];
    this.boardInfo = null;

    this.shardPool = Array.from({ length: 160 }, () => ({ active: false, x: 0, y: 0, vx: 0, vy: 0, rot: 0, vrot: 0, life: 0, maxLife: 1, sprite: 0, size: 16 }));
    this.floatPool = Array.from({ length: 36 }, () => ({ active: false, x: 0, y: 0, vy: -55, text: '', life: 0, maxLife: 0.75, color: '#fff582' }));
    this.confettiPool = Array.from({ length: 120 }, () => ({ active: false, x: 0, y: 0, vx: 0, vy: 0, rot: 0, vrot: 0, r: 1, g: 1, b: 1 }));

    this.swapAnim = null;
    this.popAnim = null;
    this.flipAnim = 0;
    this.dropAnim = { t: 0, dur: 0.62 };
    this.dragState = null;

    this.elapsed = 0;
    this.idleTimer = 0;
    this.deadlockTimer = 0;
    this.comboCount = 0;
    this.maxCombo = 0;
    this.lastMatchTime = 0;
    this.hint = null;
    this.selected = null;
    this.tutorialDone = false;
    this.tutorialStep = 0;
    this.crownPopTimer = 0;
    this.kingReliefTimer = 0;
    this.vineFreezeTimer = 0;
    this.vineRecoil = 0;
    this.surgeTimer = 0;

    this.skillCharge = 0;
    this.skillCasts = 0;

    this.drained = 0;
    this.drainTarget = 1;
    this.fill = 0;
    this.wallShift = 0;
    this.spawnAcc = 0;
    this.spawnBlockedTime = 0;
    this.graceTimer = 0;
    this.inflowTime = 0;
    this.inflowActive = false;
    this.lastWarnTime = -99;
    this.creakTimer = 0;

    this.coachEl = document.getElementById('coach');
    this.vignetteEl = document.getElementById('danger-vignette');
    this._coachTimer = null;
    this._hudKey = null;

    this.stats = { matches: 0, errors: 0, clearedExprs: new Map(), mistakes: new Map() };

    this.fpsVisible = false;
    this.fpsFrames = 0;
    this.fpsLastTime = performance.now();
    this.currentFps = 60;
    this.benchActive = false;
    this.benchStart = 0;
    this.benchFrames = 0;

    this._bindUI();
    this._bindInput();
    this._handleResize();
    window.addEventListener('resize', () => this._handleResize());

    this.lastFrameTime = performance.now();
    this.accumulator = 0;
    requestAnimationFrame((t) => this._loop(t));
  }

  _loadSettings() {
    const def = { ...GAME_CONFIG.DEFAULT_SETTINGS };
    try {
      const raw = localStorage.getItem(GAME_CONFIG.STORAGE_KEY);
      if (raw) Object.assign(def, JSON.parse(raw));
    } catch (_) {}
    if (typeof window !== 'undefined' && window.MathParkProfile?.isMuted()) {
      def.sound = false;
    }
    return def;
  }

  _saveSettings() {
    try {
      localStorage.setItem(GAME_CONFIG.STORAGE_KEY, JSON.stringify(this.settings));
    } catch (_) {}
  }

  _syncProgressShelf() {
    const shelf = document.getElementById('royal-medal-shelf');
    if (shelf) {
      const totalStars = [1, 2, 3, 4].reduce((s, lv) => s + (this.progress.starsByLevel[lv] || 0), 0);
      shelf.textContent = `👑 累積救出國王 ${this.progress.totalRescues} 次 · 皇家星章 ${totalStars}／12 ★`;
    }
    document.querySelectorAll('[data-setting="level"] .seg-btn').forEach((btn, idx) => {
      const lv = idx + 1;
      const st = this.progress.starsByLevel[lv] || 0;
      const starStr = st > 0 ? ' ' + '★'.repeat(st) : '';
      const base = this.settings.topic === 'shape'
        ? SHAPE_LEVEL_NAMES[idx]
        : ['第一關', '第二關', '第三關', '第四關'][idx];
      btn.textContent = base + starStr;
    });
  }

  _bindUI() {
    const syncButtons = () => {
      document.querySelectorAll('.seg-row').forEach((row) => {
        const key = row.dataset.setting;
        const cur = String(this.settings[key]);
        row.querySelectorAll('.seg-btn').forEach((btn) => {
          btn.classList.toggle('selected', btn.dataset.val === cur);
        });
      });
      SoundFX.enabled = !!this.settings.sound;
      const shape = this.settings.topic === 'shape';
      const mul = this.settings.topic === 'mul';
      const rg = document.querySelector('[data-setting="range"]').closest('.setting-group');
      rg.style.opacity = shape ? '0.35' : '1';
      rg.style.pointerEvents = shape ? 'none' : 'auto';
      document.querySelectorAll('[data-setting="range"] .seg-btn').forEach((btn) => {
        const cfg = GAME_CONFIG.RANGES[btn.dataset.val];
        if (cfg) btn.textContent = mul ? cfg.mulLabel : cfg.label;
      });
      this._syncProgressShelf();
    };
    syncButtons();

    document.querySelectorAll('.seg-row').forEach((row) => {
      const key = row.dataset.setting;
      row.addEventListener('click', (e) => {
        const btn = e.target.closest('.seg-btn');
        if (!btn) return;
        SoundFX.unlock();
        let val = btn.dataset.val;
        if (key === 'level') val = Number(val);
        else if (val === 'true') val = true;
        else if (val === 'false') val = false;
        this.settings[key] = val;
        if (key === 'sound' && typeof window !== 'undefined') {
          window.MathParkProfile?.setMuted(!val);
        }
        this._saveSettings();
        syncButtons();
        if (key === 'level') {
          const lv = GAME_CONFIG.LEVELS[val] || GAME_CONFIG.LEVELS[1];
          this.scene3d.setChapterTheme(lv.theme, lv.boardBottomY);
        }
        SoundFX.swap();
      });
    });

    let titleTaps = 0, titleTimer = null;
    document.getElementById('main-title').addEventListener('click', () => {
      titleTaps++;
      clearTimeout(titleTimer);
      titleTimer = setTimeout(() => { titleTaps = 0; }, 700);
      if (titleTaps >= 3) { titleTaps = 0; this._toggleFps(); }
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'f' || e.key === 'F') this._toggleFps();
      if (e.code === 'Space' && this.state === 'playing' && this.skillCharge >= 100) {
        e.preventDefault();
        this.castRoyalSkill();
      }
    });

    document.getElementById('btn-start').addEventListener('click', () => {
      SoundFX.unlock();
      this.startGame(this.settings.level);
    });
    document.getElementById('btn-skill').addEventListener('click', () => {
      if (this.state === 'playing' && this.skillCharge >= 100) this.castRoyalSkill();
    });
    document.getElementById('btn-pause').addEventListener('click', () => {
      if (this.state === 'playing') {
        this.state = 'paused';
        document.getElementById('pause-overlay').classList.add('active');
      }
    });
    document.getElementById('btn-resume').addEventListener('click', () => {
      document.getElementById('pause-overlay').classList.remove('active');
      this.state = 'playing';
      this.lastFrameTime = performance.now();
    });
    document.getElementById('btn-pause-restart').addEventListener('click', () => {
      document.getElementById('pause-overlay').classList.remove('active');
      this.startGame(this.levelNum);
    });
    document.getElementById('btn-pause-settings').addEventListener('click', () => {
      document.getElementById('pause-overlay').classList.remove('active');
      this._showStartScreen();
    });
    document.getElementById('btn-replay').addEventListener('click', () => {
      document.getElementById('result-overlay').classList.remove('active');
      this.startGame(this.levelNum);
    });
    document.getElementById('btn-next-level').addEventListener('click', () => {
      document.getElementById('result-overlay').classList.remove('active');
      const nextLv = this.levelNum < 4 ? this.levelNum + 1 : 1;
      this.settings.level = nextLv;
      this._saveSettings();
      syncButtons();
      this.startGame(nextLv);
    });
    document.getElementById('btn-back-settings').addEventListener('click', () => {
      document.getElementById('result-overlay').classList.remove('active');
      this._showStartScreen();
    });
  }

  _toggleFps() {
    this.fpsVisible = !this.fpsVisible;
    document.getElementById('fps-badge').style.display = this.fpsVisible ? 'block' : 'none';
  }

  _showStartScreen() {
    this.state = 'start';
    this._coach(null);
    this.vignetteEl.style.opacity = '0';
    document.getElementById('hud-bar').style.display = 'none';
    document.getElementById('start-overlay').classList.add('active');
    this._syncProgressShelf();
  }

  _handleResize() {
    const wrap = this.canvas.parentElement;
    this.scene3d.resize(wrap.clientWidth || window.innerWidth, wrap.clientHeight || window.innerHeight);
  }

  startGame(levelNum) {
    this.levelNum = Math.max(1, Math.min(4, levelNum || 1));
    const lv = GAME_CONFIG.LEVELS[this.levelNum];
    SoundFX.enabled = !!this.settings.sound;

    const boardLeft = 40;
    const boardWidth = 640;
    const cellW = boardWidth / lv.cols;
    const availH = lv.boardBottomY - lv.boardTopY;
    const cellH = Math.min(cellW, availH / lv.rows);
    const actualBoardH = cellH * lv.rows;
    const topY = lv.boardBottomY - actualBoardH;

    this.boardInfo = {
      rows: lv.rows,
      cols: lv.cols,
      rowStarts: lv.rowStarts,
      leftX: boardLeft,
      topY,
      cellW,
      cellH,
      bottomY: lv.boardBottomY
    };

    this.scene3d.setChapterTheme(lv.theme, lv.boardBottomY);

    this.mathSet = generateMathSet(this.settings.topic, this.settings.range, this.levelNum);
    const board = generateBoard(this.levelNum, this.mathSet, !!this.settings.funBoosters);
    this.valGrid = board.valGrid;
    this.exprGrid = board.exprGrid;
    this.iceGrid = board.iceGrid;
    this.chestGrid = board.chestGrid;
    this.specialGrid = Array.from({ length: lv.rows }, () => Array(lv.cols).fill(null));

    this.drained = 0;
    this._resetPebbles();

    this.elapsed = 0;
    this.idleTimer = 0;
    this.deadlockTimer = 0;
    this.comboCount = 0;
    this.maxCombo = 0;
    this.swapAnim = null;
    this.popAnim = null;
    this.flipAnim = 0;
    this.dropAnim = { t: 0, dur: 0.62 };
    this.dragState = null;
    this.crownPopTimer = 0;
    this.kingReliefTimer = 0;
    this.vineFreezeTimer = 0;
    this.vineRecoil = 0;
    this.surgeTimer = 0;
    this.skillCharge = 0;
    this.skillCasts = 0;

    this.hint = null;
    this.selected = null;
    this.wallShift = 0;
    this.spawnAcc = 0;
    this.spawnBlockedTime = 0;
    this.inflowTime = 0;
    this.inflowActive = false;
    this.lastWarnTime = -99;
    this.tutorialStep = this.tutorialDone ? 0 : 1;
    this.graceTimer = GAME_CONFIG.GRACE_SECONDS;
    this.exitConnected = [];
    this.exitCount = 0;
    this._wakeTimer = 0;
    this._hudKey = null;

    this.stats = { matches: 0, errors: 0, clearedExprs: new Map(), mistakes: new Map() };
    this.mathSet.forEach((m) => this.stats.clearedExprs.set(m.val, new Set()));

    this.shardPool.forEach((p) => { p.active = false; });
    this.floatPool.forEach((p) => { p.active = false; });
    this.confettiPool.forEach((p) => { p.active = false; });

    this.benchActive = true;
    this.benchStart = performance.now();
    this.benchFrames = 0;

    document.getElementById('chapter-pill').textContent = lv.name;
    document.getElementById('start-overlay').classList.remove('active');
    document.getElementById('pause-overlay').classList.remove('active');
    document.getElementById('result-overlay').classList.remove('active');
    document.getElementById('hud-bar').style.display = 'flex';
    this.state = 'playing';
    this.lastFrameTime = performance.now();
    this._updateHud();

    if (this.tutorialStep > 0) {
      this._coach('<span class="hl">第一步：</span>計出寶石上的答案。<br>發亮的三粒寶石答案相同，把<span class="hl">黃框</span>寶石拖向箭頭方向！', 0);
    } else if (this._isShapeMode()) {
      const msg = {
        1: '把三粒<span class="hl">同一類</span>（柱體、錐體、球體）的立體圖形排成一行！',
        2: '把三粒<span class="hl">同一種立體圖形</span>排成一行！立體模型、生活物件、名稱都算。',
        3: '數一數<span class="hl">面、棱、頂</span>，看展開圖，配對相同的立體圖形！',
        4: '終極王座聖殿！綜合運用立體模型、生活物件、特徵與展開圖救出國王！'
      }[this.levelNum];
      this._coach(msg, 4.5);
    } else if (this.settings.topic === 'missing') {
      this._coach('求出每個算式裡 <span class="hl">□</span> 代表的數，把三個相同的數排成一行！', 4.2);
    } else if (this.settings.topic === 'mul') {
      this._coach('計出乘法算式的積，把三個答案相同的寶石排成一行！', 4.0);
    } else if (this._isColorByValue()) {
      this._coach('計出寶石上的答案，把三粒<span class="hl">答案相同</span>的寶石排成一行！', 3.5);
    } else {
      this._coach(`${lv.name}：寶石全部是白色結晶，<span class="hl">細心計算</span>才可配對！`, 4.0);
    }
  }

  _resetPebbles() {
    const lv = GAME_CONFIG.LEVELS[this.levelNum];
    const tier = GAME_CONFIG.PEBBLE_TIERS[this.pebbleTier];
    this.physics.reset(tier.radius, this.boardInfo, lv.startFill);
    this.initialPebbles = this.physics.capacity;
    this.physics.exitRate = this.physics.capacity * GAME_CONFIG.EXIT_RATE;
    this.drainTarget = Math.round(this.physics.capacity * lv.drainTargetRatio);
    this.fill = this.physics.aliveCount / Math.max(1, this.physics.capacity);
  }

  _updateExits() {
    const bi = this.boardInfo;
    const rows = bi.rows, cols = bi.cols;
    const seen = new Uint8Array(rows * cols);
    const q = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (this.valGrid[r][c] === -2) { seen[r * cols + c] = 1; q.push(r * cols + c); }
    }
    for (let h = 0; h < q.length; h++) {
      const r = (q[h] / cols) | 0, c = q[h] % cols;
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const nr = r + dr, nc = c + dc;
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
        const k = nr * cols + nc;
        if (!seen[k] && this.valGrid[nr][nc] < 0) { seen[k] = 1; q.push(k); }
      }
    }
    const conn = [];
    let n = 0;
    for (let c = 0; c < cols; c++) { conn[c] = !!seen[(rows - 1) * cols + c]; if (conn[c]) n++; }
    const before = this.exitCount;
    this.exitConnected = conn;
    this.exitCount = n;
    if (n > before && this.state === 'playing') {
      if (before === 0) {
        this._coach('挖通第一個<span class="hl">3D 出口閘門</span>！碎石開始湧出。<br>出口越多，碎石排走得越快！', 4.5);
      } else {
        this._showToast(`開啟 ${n} 個出口！`);
      }
      SoundFX.special();
    }
  }

  _coach(html, secs) {
    const el = this.coachEl;
    clearTimeout(this._coachTimer);
    if (!html) { el.classList.remove('show'); return; }
    el.innerHTML = html;
    el.classList.add('show');
    if (secs > 0) this._coachTimer = setTimeout(() => el.classList.remove('show'), secs * 1000);
  }

  _bindInput() {
    const cellAt = (pos) => {
      const bi = this.boardInfo;
      if (!bi) return null;
      const c = Math.floor((pos.x - bi.leftX) / bi.cellW);
      const r = Math.floor((pos.y - bi.topY) / bi.cellH);
      if (r >= 0 && r < bi.rows && c >= 0 && c < bi.cols && this.valGrid[r][c] >= 0) return { r, c };
      return null;
    };

    const onDown = (e) => {
      if (this.state !== 'playing' || this.swapAnim || this.popAnim) return;
      SoundFX.unlock();
      const pos = this.scene3d.screenToCore(e.clientX, e.clientY);
      const cell = cellAt(pos);
      this.idleTimer = 0;
      if (this.tutorialStep === 0) this.hint = null;
      if (!cell) { this.selected = null; return; }
      this.dragState = { r: cell.r, c: cell.c, startX: pos.x, startY: pos.y, curX: pos.x, curY: pos.y };
    };

    const onMove = (e) => {
      if (!this.dragState || this.state !== 'playing') return;
      if (e.cancelable) e.preventDefault();
      const pos = this.scene3d.screenToCore(e.clientX, e.clientY);
      this.dragState.curX = pos.x;
      this.dragState.curY = pos.y;
      const dx = pos.x - this.dragState.startX;
      const dy = pos.y - this.dragState.startY;
      const threshold = this.boardInfo.cellW * 0.45;
      if (Math.abs(dx) > threshold || Math.abs(dy) > threshold) {
        let dr = 0, dc = 0;
        if (Math.abs(dx) > Math.abs(dy)) dc = dx > 0 ? 1 : -1;
        else dr = dy > 0 ? 1 : -1;
        const r1 = this.dragState.r, c1 = this.dragState.c;
        const r2 = r1 + dr, c2 = c1 + dc;
        this.dragState = null;
        this.selected = null;
        if (r2 >= 0 && r2 < this.boardInfo.rows && c2 >= 0 && c2 < this.boardInfo.cols && this.valGrid[r2][c2] >= 0) {
          this._beginSwap(r1, c1, r2, c2);
        }
      }
    };

    const onUp = () => {
      const d = this.dragState;
      this.dragState = null;
      if (!d || this.state !== 'playing' || this.swapAnim || this.popAnim) return;
      const s = this.selected;
      if (s && Math.abs(s.r - d.r) + Math.abs(s.c - d.c) === 1) {
        this.selected = null;
        this._beginSwap(s.r, s.c, d.r, d.c);
      } else if (s && s.r === d.r && s.c === d.c) {
        this.selected = null;
      } else {
        this.selected = { r: d.r, c: d.c };
        SoundFX.tone(620, 0.06, 'sine', 0.07);
      }
    };

    this.canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', () => { this.dragState = null; });
  }

  _beginSwap(r1, c1, r2, c2) {
    SoundFX.swap();
    this.idleTimer = 0;
    if (this.tutorialStep === 0) this.hint = null;

    const sp1 = this.specialGrid[r1][c1];
    const sp2 = this.specialGrid[r2][c2];
    const isRainbow = sp1 === 'rainbow' || sp2 === 'rainbow';
    const isSpecialCombo = !!(sp1 && sp2);

    const tmpV = this.valGrid[r1][c1];
    this.valGrid[r1][c1] = this.valGrid[r2][c2];
    this.valGrid[r2][c2] = tmpV;

    const tmpE = this.exprGrid[r1][c1];
    this.exprGrid[r1][c1] = this.exprGrid[r2][c2];
    this.exprGrid[r2][c2] = tmpE;

    const tmpS = this.specialGrid[r1][c1];
    this.specialGrid[r1][c1] = this.specialGrid[r2][c2];
    this.specialGrid[r2][c2] = tmpS;

    const matchRes = findMatchesInGrid(this.valGrid, this.boardInfo.rows, this.boardInfo.cols);
    const valid = isRainbow || isSpecialCombo || matchRes.allMatched.size > 0;

    if (!valid) {
      this.stats.errors++;
      this._recordMistake(r1, c1, r2, c2);
      this.valGrid[r2][c2] = this.valGrid[r1][c1]; this.valGrid[r1][c1] = tmpV;
      this.exprGrid[r2][c2] = this.exprGrid[r1][c1]; this.exprGrid[r1][c1] = tmpE;
      this.specialGrid[r2][c2] = this.specialGrid[r1][c1]; this.specialGrid[r1][c1] = tmpS;

      const bi = this.boardInfo;
      for (const [rr, cc] of [[r1, c1], [r2, c2]]) {
        const ex = this.exprGrid[rr][cc];
        if (ex) this._spawnFloat(bi.leftX + (cc + 0.5) * bi.cellW, bi.topY + (rr + 0.5) * bi.cellH - 10, this._fmtVal(ex.val), '#ffb27a');
      }
      this._showToast(this._isShapeMode() ? '不是同一種，再看清楚！' : '答案不一樣，再計一計！');
      if (this.tutorialStep === 0 && this.graceTimer <= 0) {
        this.spawnAcc = Math.min(40, this.spawnAcc + this.physics.capacity * GAME_CONFIG.WRONG_SWAP_PUSH);
      }
    } else {
      this.hint = null;
    }

    this.swapAnim = {
      r1, c1, r2, c2,
      t: 0,
      dur: valid ? 0.16 : 0.30,
      valid,
      isRainbow,
      isSpecialCombo,
      sp1,
      sp2,
      matchRes
    };
  }

  _recordMistake(r1, c1, r2, c2) {
    const check = (r, c) => {
      const expr = this.exprGrid[r][c];
      if (!expr) return;
      const counts = new Map();
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < this.boardInfo.rows && nc >= 0 && nc < this.boardInfo.cols && this.valGrid[nr][nc] >= 0) {
          const nv = this.mathSet[this.valGrid[nr][nc]].val;
          if (nv !== expr.val) counts.set(nv, (counts.get(nv) || 0) + 1);
        }
      }
      let bestTarget = null, bestC = 0;
      counts.forEach((cnt, val) => { if (cnt > bestC) { bestC = cnt; bestTarget = val; } });
      if (bestTarget !== null) {
        const label = expr.label ? `${expr.label}（${expr.val}）` : (expr.op === 'num' ? expr.text : `${expr.text}（＝${expr.val}）`);
        const key = `${label} 被當成 ${bestTarget}`;
        this.stats.mistakes.set(key, (this.stats.mistakes.get(key) || 0) + 1);
      }
    };
    check(r1, c1);
    check(r2, c2);
  }

  _addCellArea(set, rCenter, cCenter, radius) {
    const bi = this.boardInfo;
    for (let r = rCenter - radius; r <= rCenter + radius; r++) {
      for (let c = cCenter - radius; c <= cCenter + radius; c++) {
        if (r >= 0 && r < bi.rows && c >= 0 && c < bi.cols && this.valGrid[r][c] >= 0) {
          set.add(r * bi.cols + c);
        }
      }
    }
  }

  _resolveMatch(swap) {
    const bi = this.boardInfo;
    if (this.tutorialStep > 0) {
      this.tutorialStep = 0;
      this.tutorialDone = true;
      this.hint = null;
      this.graceTimer = 2.5;
      this._coach('做得好！三粒答案相同便會消除。<br>藤蔓怪獸開始推入碎石了，<span class="hl">快繼續挖出直通底部的隧道！</span>', 5);
    }

    const toClear = new Set();
    const newSpecials = [];
    const centerCx = bi.leftX + (swap.c2 + 0.5) * bi.cellW;
    const centerCy = bi.topY + (swap.r2 + 0.5) * bi.cellH;

    if (swap.isSpecialCombo) {
      const a = swap.sp1, b = swap.sp2;
      toClear.add(swap.r1 * bi.cols + swap.c1);
      toClear.add(swap.r2 * bi.cols + swap.c2);

      if (a === 'rainbow' || b === 'rainbow') {
        const other = a === 'rainbow' ? b : a;
        // 找出目前最多寶石的數值全清 + 對其中最多 3 粒附加特效
        const counts = [0, 0, 0];
        for (let r = 0; r < bi.rows; r++) for (let c = 0; c < bi.cols; c++) {
          if (this.valGrid[r][c] >= 0) counts[this.valGrid[r][c]]++;
        }
        const targetIdx = counts.indexOf(Math.max(...counts));
        let burstCount = 0;
        for (let r = 0; r < bi.rows; r++) {
          for (let c = 0; c < bi.cols; c++) {
            if (this.valGrid[r][c] === targetIdx) {
              toClear.add(r * bi.cols + c);
              if (burstCount < 3 && (other === 'bomb' || other === 'rocket_h' || other === 'rocket_v')) {
                burstCount++;
                if (other === 'bomb') this._addCellArea(toClear, r, c, 1);
                else {
                  for (let cc = 0; cc < bi.cols; cc++) if (this.valGrid[r][cc] >= 0) toClear.add(r * bi.cols + cc);
                }
              }
            }
          }
        }
        this.scene3d.triggerShockwave(centerCx, centerCy, 0xc084fc, 4.5);
        this.scene3d.triggerShake(0.18);
        SoundFX.bomb();
        this._showToast('超級彩虹連攜！');
      } else if (a === 'bomb' && b === 'bomb') {
        this._addCellArea(toClear, swap.r2, swap.c2, 2);
        this.scene3d.triggerShockwave(centerCx, centerCy, 0xfb923c, 5.0);
        this.scene3d.triggerShake(0.22);
        SoundFX.bomb();
        this._showToast('雙重水晶大爆破！');
      } else if (a === 'bomb' || b === 'bomb') {
        for (let dr = -1; dr <= 1; dr++) {
          const rr = swap.r2 + dr;
          if (rr >= 0 && rr < bi.rows) {
            for (let cc = 0; cc < bi.cols; cc++) if (this.valGrid[rr][cc] >= 0) toClear.add(rr * bi.cols + cc);
          }
        }
        for (let dc = -1; dc <= 1; dc++) {
          const cc = swap.c2 + dc;
          if (cc >= 0 && cc < bi.cols) {
            for (let rr = 0; rr < bi.rows; rr++) if (this.valGrid[rr][cc] >= 0) toClear.add(rr * bi.cols + cc);
          }
        }
        this.scene3d.triggerShockwave(centerCx, centerCy, 0xfacc15, 4.6);
        this.scene3d.triggerShake(0.18);
        SoundFX.bomb();
        this._showToast('十字超巨型火箭砲！');
      } else {
        // 雙火箭十字清行+清列
        for (let cc = 0; cc < bi.cols; cc++) if (this.valGrid[swap.r2][cc] >= 0) toClear.add(swap.r2 * bi.cols + cc);
        for (let rr = 0; rr < bi.rows; rr++) if (this.valGrid[rr][swap.c2] >= 0) toClear.add(rr * bi.cols + swap.c2);
        this.scene3d.triggerShockwave(centerCx, centerCy, 0x38bdf8, 4.0);
        SoundFX.special();
        this._showToast('十字雙火箭！');
      }
    } else if (swap.isRainbow) {
      const sp1 = this.specialGrid[swap.r1][swap.c1];
      const targetValIdx = sp1 === 'rainbow' ? this.valGrid[swap.r2][swap.c2] : this.valGrid[swap.r1][swap.c1];
      toClear.add(swap.r1 * bi.cols + swap.c1);
      toClear.add(swap.r2 * bi.cols + swap.c2);
      for (let r = 0; r < bi.rows; r++) {
        for (let c = 0; c < bi.cols; c++) {
          if (this.valGrid[r][c] === targetValIdx) toClear.add(r * bi.cols + c);
        }
      }
      this.scene3d.triggerShockwave(centerCx, centerCy, 0xc084fc, 4.0);
      SoundFX.special();
    } else {
      for (const idx of swap.matchRes.allMatched) toClear.add(idx);
      if (this.settings.funBoosters) {
        const claimed = new Set();
        // L / T 交叉消除優先生成 3D 水晶炸彈
        for (const inter of swap.matchRes.intersections || []) {
          const key = inter.r * bi.cols + inter.c;
          claimed.add(key);
          newSpecials.push({ r: inter.r, c: inter.c, type: 'bomb', valIdx: inter.valIdx });
          toClear.delete(key);
        }
        for (const grp of swap.matchRes.groups) {
          if (grp.cells.some(([r, c]) => claimed.has(r * bi.cols + c))) continue;
          if (grp.len >= 5) {
            const [sr, sc] = grp.cells[Math.floor(grp.cells.length / 2)];
            newSpecials.push({ r: sr, c: sc, type: 'rainbow', valIdx: grp.valIdx });
            toClear.delete(sr * bi.cols + sc);
          } else if (grp.len === 4) {
            const [sr, sc] = grp.cells[1];
            newSpecials.push({ r: sr, c: sc, type: grp.dir === 'h' ? 'rocket_h' : 'rocket_v', valIdx: grp.valIdx });
            toClear.delete(sr * bi.cols + sc);
          }
        }
      }
    }

    // 連鎖引爆區域內的既有火箭與炸彈
    const expanded = new Set(toClear);
    const queue = Array.from(toClear);
    for (let h = 0; h < queue.length; h++) {
      const idx = queue[h];
      const r = (idx / bi.cols) | 0, c = idx % bi.cols;
      const sp = this.specialGrid[r][c];
      const addIdx = (nIdx) => {
        if (!expanded.has(nIdx)) { expanded.add(nIdx); queue.push(nIdx); }
      };
      if (sp === 'rocket_h') {
        for (let cc = 0; cc < bi.cols; cc++) if (this.valGrid[r][cc] >= 0) addIdx(r * bi.cols + cc);
        SoundFX.special();
      } else if (sp === 'rocket_v') {
        for (let rr = 0; rr < bi.rows; rr++) if (this.valGrid[rr][c] >= 0) addIdx(rr * bi.cols + c);
        SoundFX.special();
      } else if (sp === 'bomb') {
        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
          const rr = r + dr, cc = c + dc;
          if (rr >= 0 && rr < bi.rows && cc >= 0 && cc < bi.cols && this.valGrid[rr][cc] >= 0) addIdx(rr * bi.cols + cc);
        }
        this.scene3d.triggerShockwave(bi.leftX + (c + 0.5) * bi.cellW, bi.topY + (r + 0.5) * bi.cellH, 0xfb923c, 3.2);
        this.scene3d.triggerShake(0.14);
        SoundFX.bomb();
      }
    }

    // 處理冰封格（一般三連破冰 1 層；特殊武器或神技可直接穿透破冰並開洞）
    const crackedIce = [];
    const finalClear = [];
    const specialTriggered = swap.isRainbow || swap.isSpecialCombo || expanded.size > toClear.size;
    for (const idx of expanded) {
      const r = (idx / bi.cols) | 0, c = idx % bi.cols;
      if (this.iceGrid && this.iceGrid[r][c] > 0 && !specialTriggered) {
        crackedIce.push([r, c]);
      } else {
        finalClear.push(idx);
      }
    }

    // 連擊與皇家神技充能
    const nowSec = this.elapsed;
    if (nowSec - this.lastMatchTime < 5.5) this.comboCount++;
    else this.comboCount = 1;
    this.lastMatchTime = nowSec;
    if (this.comboCount > this.maxCombo) this.maxCombo = this.comboCount;
    this.stats.matches++;
    SoundFX.match(this.comboCount);

    // 礦工騎士揮鎬動畫 & 充能
    this.scene3d.miner3D.triggerMine();
    SoundFX.pickaxe();
    this._addSkillCharge(expanded.size >= 4 ? 28 : 18);

    if (this.comboCount >= 2 || specialTriggered) {
      this.kingReliefTimer = Math.max(this.kingReliefTimer, 1.3);
      this.scene3d.miner3D.triggerCheer();
    }
    if (this.comboCount >= 3) {
      this.scene3d.triggerComboBolt();
      this.vineRecoil = 1.0;
      this.wallShift = Math.max(0, this.wallShift - 14);
    }
    if (this.comboCount >= 2) {
      this._showToast(`🔥 連擊 ×${this.comboCount}！威力大增！`);
    }

    if (crackedIce.length > 0) {
      SoundFX.iceBreak();
      for (const [ir, ic] of crackedIce) {
        this.iceGrid[ir][ic] = 0;
        const cx = bi.leftX + (ic + 0.5) * bi.cellW;
        const cy = bi.topY + (ir + 0.5) * bi.cellH;
        this._spawnShards(cx, cy, 4);
        this._spawnFloat(cx, cy - 12, '破冰！', '#67e8f9');
      }
    }

    const cells = [];
    for (const idx of finalClear) {
      const r = (idx / bi.cols) | 0, c = idx % bi.cols;
      const expr = this.exprGrid[r][c];
      const valIdx = this.valGrid[r][c];
      if (expr && valIdx >= 0) {
        const set = this.stats.clearedExprs.get(expr.val);
        if (set) set.add(expr.label || expr.text);
        const cx = bi.leftX + (c + 0.5) * bi.cellW;
        const cy = bi.topY + (r + 0.5) * bi.cellH;
        this._spawnFloat(cx, cy - 12, this._fmtVal(expr.val));
        cells.push({ r, c, valIdx, cx, cy });
      }
    }

    this.popAnim = { t: 0, dur: 0.24, cells, newSpecials };
  }

  _finishPop() {
    const { cells, newSpecials } = this.popAnim;
    for (const item of cells) {
      if (this.iceGrid && this.iceGrid[item.r][item.c] > 0) this.iceGrid[item.r][item.c] = 0;
      if (this.chestGrid && this.chestGrid[item.r][item.c]) {
        this.chestGrid[item.r][item.c] = false;
        this._addSkillCharge(35);
        SoundFX.chestOpen();
        this._spawnFloat(item.cx, item.cy - 34, '寶箱 +35%！', '#fde047');
        this.scene3d.triggerShockwave(item.cx, item.cy, 0xfacc15, 2.8);
      }
      this.valGrid[item.r][item.c] = -1;
      this.exprGrid[item.r][item.c] = null;
      this.specialGrid[item.r][item.c] = null;
      this._spawnShards(item.cx, item.cy, item.valIdx);
      this.physics.wakeNear(item.cx, item.cy, 220);
    }
    for (const sp of newSpecials) {
      this.specialGrid[sp.r][sp.c] = sp.type;
    }
    this.physics.wakeAll();
    this.popAnim = null;
    this.hint = null;
    this.deadlockTimer = 0;
    this._updateExits();
  }

  _addSkillCharge(amount) {
    const before = this.skillCharge;
    this.skillCharge = Math.min(100, this.skillCharge + amount);
    if (before < 100 && this.skillCharge >= 100 && this.state === 'playing') {
      this._showToast('❄️ 皇家神技就緒！');
    }
    this._updateHud();
  }

  castRoyalSkill() {
    if (this.state !== 'playing' || this.skillCharge < 100) return false;
    this.skillCharge = 0;
    this.skillCasts++;
    this.vineFreezeTimer = 6.0;
    this.vineRecoil = 0.6;
    this.kingReliefTimer = 1.6;
    this.wallShift = Math.max(0, this.wallShift - 20);
    SoundFX.skillCast();
    this.scene3d.miner3D.triggerSkill();
    this.scene3d.triggerShockwave(220, 140, 0x67e8f9, 5.2);
    this.scene3d.triggerShake(0.18);
    this._showToast('❄️ 冰封藤蔓 + 雙連破石！');

    // 尋找最靠近底部的 2 個實心寶石格並即時開通
    const bi = this.boardInfo;
    const candidates = [];
    for (let r = bi.rows - 1; r >= 0; r--) {
      for (let c = bi.rowStarts[r]; c < bi.cols; c++) {
        if (this.valGrid[r][c] >= 0) {
          const score = r * 10 + (c === 2 || c === 3 ? 6 : 0) + (this.iceGrid[r][c] > 0 ? 3 : 0);
          candidates.push({ r, c, score });
        }
      }
    }
    candidates.sort((a, b) => b.score - a.score);
    const blast = candidates.slice(0, 2);
    for (const t of blast) {
      const cx = bi.leftX + (t.c + 0.5) * bi.cellW;
      const cy = bi.topY + (t.r + 0.5) * bi.cellH;
      const ex = this.exprGrid[t.r][t.c];
      if (ex) {
        const set = this.stats.clearedExprs.get(ex.val);
        if (set) set.add(ex.label || ex.text);
      }
      if (this.chestGrid[t.r][t.c]) {
        this.chestGrid[t.r][t.c] = false;
        this._addSkillCharge(35);
      }
      this.iceGrid[t.r][t.c] = 0;
      this.specialGrid[t.r][t.c] = null;
      this.valGrid[t.r][t.c] = -1;
      this.exprGrid[t.r][t.c] = null;
      this._spawnShards(cx, cy, 4);
      this._spawnFloat(cx, cy - 12, '神技破石！', '#7dd3fc');
      this.scene3d.triggerShockwave(cx, cy, 0x38bdf8, 2.4);
      this.physics.wakeNear(cx, cy, 240);
    }
    this.physics.wakeAll();
    this._updateExits();
    this._updateHud();
    return true;
  }

  _spawnShards(cx, cy, valIdx) {
    let spawned = 0;
    for (const p of this.shardPool) {
      if (p.active) continue;
      const ang = Math.random() * Math.PI * 2;
      const spd = 90 + Math.random() * 210;
      p.active = true;
      p.x = cx; p.y = cy;
      p.vx = Math.cos(ang) * spd;
      p.vy = Math.sin(ang) * spd - 90;
      p.rot = Math.random() * Math.PI * 2;
      p.vrot = (Math.random() - 0.5) * 14;
      p.life = 0; p.maxLife = 0.48 + Math.random() * 0.25;
      p.sprite = valIdx;
      p.size = 13 + Math.random() * 11;
      if (++spawned >= 10) break;
    }
  }

  _spawnFloat(x, y, text, color = '#fff582') {
    for (const f of this.floatPool) {
      if (!f.active) {
        f.active = true; f.x = x; f.y = y; f.vy = -52; f.text = text;
        f.life = 0; f.maxLife = 1.0; f.color = color;
        return;
      }
    }
  }

  _spawnConfetti() {
    for (const c of this.confettiPool) {
      c.active = true;
      c.x = Math.random() * GAME_CONFIG.CORE_W;
      c.y = -20 - Math.random() * 350;
      c.vx = (Math.random() - 0.5) * 90;
      c.vy = 110 + Math.random() * 140;
      c.rot = Math.random() * Math.PI * 2;
      c.vrot = (Math.random() - 0.5) * 9;
    }
  }

  _showToast(text) {
    const el = document.getElementById('toast-banner');
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => el.classList.remove('show'), 1050);
  }

  _isColorByValue() {
    return this.settings.hintMode || GAME_CONFIG.LEVELS[this.levelNum].colorByValue;
  }

  _isShapeMode() {
    return !!(this.mathSet && this.mathSet[0] && this.mathSet[0].shape);
  }

  _fmtVal(v) {
    return this._isShapeMode() ? String(v) : `＝${v}`;
  }

  _idleHintSecs() {
    const lv = GAME_CONFIG.LEVELS[this.levelNum];
    return (lv && lv.idleHint) || GAME_CONFIG.IDLE_HINT_SECONDS;
  }

  _reshuffleExpressions() {
    const bi = this.boardInfo;
    const lv = GAME_CONFIG.LEVELS[this.levelNum];
    for (let r = 0; r < bi.rows; r++) {
      for (let c = 0; c < bi.cols; c++) {
        if (this.valGrid[r][c] < 0) continue;
        const nb = new Set();
        if (r > 0 && this.exprGrid[r - 1][c]) nb.add(this.exprGrid[r - 1][c].text);
        if (c > 0 && this.exprGrid[r][c - 1]) nb.add(this.exprGrid[r][c - 1].text);
        this.exprGrid[r][c] = pickCellExpression(this.valGrid[r][c], this.mathSet, lv.exprRatio, nb);
      }
    }
    if (findValidSwapsInGrid(this.valGrid, bi.rows, bi.cols, this.specialGrid).length === 0) {
      const activeCoords = [];
      for (let r = 0; r < bi.rows; r++) {
        for (let c = 0; c < bi.cols; c++) {
          if (this.valGrid[r][c] >= 0) activeCoords.push([r, c]);
        }
      }
      if (activeCoords.length >= 4) {
        for (let tries = 0; tries < 40; tries++) {
          for (const [r, c] of activeCoords) this.valGrid[r][c] = (Math.random() * 3) | 0;
          if (findMatchesInGrid(this.valGrid, bi.rows, bi.cols).allMatched.size === 0 &&
              findValidSwapsInGrid(this.valGrid, bi.rows, bi.cols, this.specialGrid).length >= 2) {
            break;
          }
        }
        for (const [r, c] of activeCoords) {
          const nb = new Set();
          if (r > 0 && this.exprGrid[r - 1][c]) nb.add(this.exprGrid[r - 1][c].text);
          if (c > 0 && this.exprGrid[r][c - 1]) nb.add(this.exprGrid[r][c - 1].text);
          this.exprGrid[r][c] = pickCellExpression(this.valGrid[r][c], this.mathSet, lv.exprRatio, nb);
        }
      }
    }
    this.flipAnim = 0.45;
    this.dropAnim = { t: 0, dur: 0.62 };
    this.deadlockTimer = 0;
    this.hint = null;
    this.selected = null;
    this._showToast('寶石翻轉重配！');
  }

  _updateHud() {
    const shown = Math.min(this.drained, this.drainTarget);
    const sf = GAME_CONFIG.LEVELS[this.levelNum].startFill;
    const p = Math.max(0, Math.min(1, (this.fill - sf) / (GAME_CONFIG.LOSE_FILL - sf)));
    const chargeInt = Math.round(this.skillCharge);
    const freezeSec = Math.ceil(this.vineFreezeTimer);
    const key = `${shown}|${Math.round(p * 100)}|${chargeInt}|${freezeSec}|${this.comboCount}`;
    if (key === this._hudKey) return;
    this._hudKey = key;

    document.getElementById('pebble-pct-text').textContent = `已排走 ${shown}／${this.drainTarget}`;
    document.getElementById('pressure-fill').style.width = `${Math.round(p * 100)}%`;
    document.getElementById('plant-bar-label').textContent =
      freezeSec > 0 ? `❄️ 冰封 ${freezeSec}s` : `壓力 ${Math.round(p * 100)}%`;

    const comboEl = document.getElementById('combo-pill');
    if (comboEl) {
      comboEl.style.display = this.comboCount >= 2 ? 'inline-flex' : 'none';
      comboEl.textContent = `🔥 連擊 ×${this.comboCount}`;
    }

    const skillBtn = document.getElementById('btn-skill');
    if (skillBtn) {
      skillBtn.disabled = chargeInt < 100;
      skillBtn.classList.toggle('ready', chargeInt >= 100);
      skillBtn.textContent = chargeInt >= 100 ? '❄️ 冰封破石！' : `❄️ 神技 ${chargeInt}%`;
    }
  }

  _endGame(won) {
    this.state = won ? 'win' : 'lose';
    this._coach(null);
    this.vignetteEl.style.opacity = '0';
    this.selected = null;
    this.hint = null;

    const stars = computeStars({
      won,
      errors: this.stats.errors,
      skillCasts: this.skillCasts,
      elapsed: this.elapsed,
      levelNum: this.levelNum
    });

    if (won) {
      SoundFX.win();
      this._spawnConfetti();
      this.progress.totalRescues++;
      this.progress.starsByLevel[this.levelNum] = Math.max(
        this.progress.starsByLevel[this.levelNum] || 0,
        stars
      );
      this.progress.bestCombo = Math.max(this.progress.bestCombo || 0, this.maxCombo);
      saveProgress(this.progress);
    } else {
      SoundFX.lose();
      this.crownPopTimer = 0;
    }
    const totalGemStars = [1, 2, 3, 4].reduce((s, lv) => s + (this.progress.starsByLevel[lv] || 0), 0);
    if (typeof window !== 'undefined') {
      window.MathParkProfile?.recordResult('gem', {
        stars: totalGemStars,
        won: !!won,
        streak: this.maxCombo || 0
      });
    }

    setTimeout(() => {
      if (this.state !== 'win' && this.state !== 'lose') return;
      const titleEl = document.getElementById('result-title');
      titleEl.textContent = won ? '成功救出國王！' : '差少少，再試一次！';
      titleEl.style.color = won ? '#4ade80' : '#fb923c';

      const starsEl = document.getElementById('res-stars');
      if (starsEl) {
        starsEl.textContent = won
          ? '★'.repeat(stars) + '☆'.repeat(3 - stars)
          : '☆☆☆';
        starsEl.className = won ? 'res-stars earned' : 'res-stars';
      }

      const mins = String(Math.floor(this.elapsed / 60)).padStart(2, '0');
      const secs = String(Math.floor(this.elapsed % 60)).padStart(2, '0');
      const totalTries = this.stats.matches + this.stats.errors;
      const acc = totalTries > 0 ? Math.round((this.stats.matches / totalTries) * 100) : 100;

      document.getElementById('res-time').textContent = `${mins}:${secs}`;
      document.getElementById('res-matches').textContent = String(this.stats.matches);
      document.getElementById('res-combo').textContent = `×${this.maxCombo}`;
      document.getElementById('res-acc').textContent = `${acc}%`;
      document.getElementById('res-drained').textContent = String(this.drained);
      document.getElementById('res-skills').textContent = String(this.skillCasts);

      document.getElementById('res-values-title').textContent = this._isShapeMode()
        ? '本局三種圖形及已消除的寶石'
        : '本局三個目標及已消除寫法';

      const valList = document.getElementById('res-values-list');
      valList.innerHTML = '';
      this.mathSet.forEach((m) => {
        const li = document.createElement('li');
        const arr = Array.from(this.stats.clearedExprs.get(m.val) || []);
        li.textContent = `${this._fmtVal(m.val)}：${arr.length > 0 ? arr.join('、') : '（本局尚未消除）'}`;
        valList.appendChild(li);
      });

      const mList = document.getElementById('res-mistakes-list');
      mList.innerHTML = '';
      const sortedMistakes = Array.from(this.stats.mistakes.entries())
        .sort((a, b) => b[1] - a[1]).slice(0, 3);
      if (sortedMistakes.length === 0) {
        const li = document.createElement('li');
        li.textContent = '本局沒有配錯紀錄，計算十分準確！';
        mList.appendChild(li);
      } else {
        sortedMistakes.forEach(([desc, cnt]) => {
          const li = document.createElement('li');
          li.textContent = `${desc}（${cnt} 次）`;
          mList.appendChild(li);
        });
      }

      document.getElementById('btn-next-level').style.display = (won && this.levelNum < 4) ? 'block' : 'none';
      document.getElementById('result-overlay').classList.add('active');
    }, 1350);
  }

  _fixedUpdate(dt) {
    if (this.state === 'win') {
      for (const c of this.confettiPool) {
        if (!c.active) continue;
        c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.vrot * dt;
        if (c.y > GAME_CONFIG.CORE_H + 30) c.y = -20;
      }
      return;
    }
    if (this.state === 'lose') {
      this.crownPopTimer = Math.min(1, this.crownPopTimer + dt * 1.15);
      return;
    }
    if (this.state !== 'playing') return;

    this.elapsed += dt;
    if (this.kingReliefTimer > 0) this.kingReliefTimer = Math.max(0, this.kingReliefTimer - dt);
    if (this.vineRecoil > 0) this.vineRecoil = Math.max(0, this.vineRecoil - dt * 1.6);
    if (this.vineFreezeTimer > 0) this.vineFreezeTimer = Math.max(0, this.vineFreezeTimer - dt);

    this._updateInflowAndPressure(dt);
    this._wakeTimer += dt;
    if (this._wakeTimer >= 0.4) { this._wakeTimer = 0; this.physics.wakeAll(); }

    if (this.swapAnim) {
      this.swapAnim.t += dt;
      if (this.swapAnim.t >= this.swapAnim.dur) {
        const done = this.swapAnim;
        this.swapAnim = null;
        if (done.valid) this._resolveMatch(done);
        else SoundFX.wrong();
      }
    }

    if (this.popAnim) {
      this.popAnim.t += dt;
      if (this.popAnim.t >= this.popAnim.dur) this._finishPop();
    }

    if (this.flipAnim > 0) this.flipAnim = Math.max(0, this.flipAnim - dt);
    if (this.dropAnim) {
      this.dropAnim.t += dt;
      if (this.dropAnim.t >= this.dropAnim.dur) this.dropAnim = null;
    }

    for (const p of this.shardPool) {
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) { p.active = false; continue; }
      p.vy += 480 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vrot * dt;
    }
    for (const f of this.floatPool) {
      if (!f.active) continue;
      f.life += dt;
      if (f.life >= f.maxLife) { f.active = false; continue; }
      f.y += f.vy * dt;
    }

    this.physics.step(dt, this.boardInfo, this.valGrid, (pebbleIdx) => {
      this.drained++;
      SoundFX.pebbleDrain();
      if (pebbleIdx % 24 === 0) this._addSkillCharge(4);
    });

    if (!this.swapAnim && !this.popAnim) {
      this.idleTimer += dt;
      const swaps = findValidSwapsInGrid(this.valGrid, this.boardInfo.rows, this.boardInfo.cols, this.specialGrid);
      if (swaps.length === 0) {
        this.deadlockTimer += dt;
        if (this.deadlockTimer >= GAME_CONFIG.DEADLOCK_SECONDS) this._reshuffleExpressions();
      } else {
        this.deadlockTimer = 0;
        const wantHint = this.tutorialStep > 0 || this.idleTimer >= this._idleHintSecs();
        if (wantHint && !this.hint) {
          this.hint = this._buildHint(this._pickHintSwap(swaps));
          if (this.tutorialStep > 0 && this.hint) this._coachTutorial(this.hint);
        }
      }
    }

    if (this.drained >= this.drainTarget) {
      this._updateHud();
      this._endGame(true);
      return;
    }
    if (this.fill >= GAME_CONFIG.LOSE_FILL || this.spawnBlockedTime >= GAME_CONFIG.JAM_LOSE_SECONDS) {
      this._updateHud();
      this._endGame(false);
      return;
    }
    this._updateHud();
  }

  _pickHintSwap(swaps) {
    const bi = this.boardInfo;
    const rows = bi.rows, cols = bi.cols;
    const reach = (grid) => {
      const seen = new Uint8Array(rows * cols);
      const q = [];
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        if (grid[r][c] === -2) { seen[r * cols + c] = 1; q.push(r * cols + c); }
      }
      let depth = 0;
      for (let h = 0; h < q.length; h++) {
        const r = (q[h] / cols) | 0, c = q[h] % cols;
        if (r > depth) depth = r;
        for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
          const nr = r + dr, nc = c + dc;
          if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
          const k = nr * cols + nc;
          if (!seen[k] && grid[nr][nc] < 0) { seen[k] = 1; q.push(k); }
        }
      }
      let exits = 0;
      for (let c = 0; c < cols; c++) if (seen[(rows - 1) * cols + c]) exits++;
      return { exits, depth, size: q.length };
    };
    let best = null, bestScore = -1e9;
    for (const s of swaps) {
      let score = 0;
      if (s.matched) {
        const g = this.valGrid.map((row) => row.slice());
        for (const idx of s.matched) g[(idx / cols) | 0][idx % cols] = -1;
        const res = reach(g);
        score = res.exits * 100 + res.depth * 12 + res.size * 0.5;
        if (this.tutorialStep > 0 && s.matched.size > 3) score -= 40;
      } else {
        score = 60;
      }
      score += Math.random() * 0.5;
      if (score > bestScore) { bestScore = score; best = s; }
    }
    return best;
  }

  _buildHint(s) {
    if (!s) return null;
    const cols = this.boardInfo.cols;
    let from = [s.r1, s.c1], to = [s.r2, s.c2];
    const cells = [];
    if (s.matched) {
      const in1 = s.matched.has(s.r1 * cols + s.c1);
      const in2 = s.matched.has(s.r2 * cols + s.c2);
      if (!in2 && in1) { from = [s.r2, s.c2]; to = [s.r1, s.c1]; }
      const g = this.valGrid.map((row) => row.slice());
      const t = g[s.r1][s.c1]; g[s.r1][s.c1] = g[s.r2][s.c2]; g[s.r2][s.c2] = t;
      const res = findMatchesInGrid(g, this.boardInfo.rows, cols);
      for (const grp of res.groups) {
        if (!grp.cells.some(([r, c]) => r === to[0] && c === to[1])) continue;
        for (const [r, c] of grp.cells) {
          if (r === to[0] && c === to[1]) continue;
          if (!cells.some(([a, b]) => a === r && b === c)) cells.push([r, c]);
        }
      }
    }
    return { from, to, cells };
  }

  _coachTutorial(h) {
    const shape = this._isShapeMode();
    const fmt = (e) => (shape ? e.label : (e.op === 'num' ? e.text : `${e.text}＝${e.val}`));
    const fromExpr = this.exprGrid[h.from[0]][h.from[1]];
    if (!fromExpr) return;
    const list = [fmt(fromExpr)];
    for (const [r, c] of h.cells) {
      const e = this.exprGrid[r][c];
      if (e && list.length < 4) list.push(fmt(e));
    }
    const what = shape
      ? `這幾粒寶石都是 <span class="hl">${fromExpr.val}</span>`
      : `這幾粒寶石的答案都是 <span class="hl">${fromExpr.val}</span>`;
    this._coach(`<span class="hl">第一步：</span>${what}（${list.join('、')}）。<br>把<span class="hl">黃框</span>寶石拖向箭頭方向（或點選相鄰兩格）。`, 0);
  }

  _updateInflowAndPressure(dt) {
    const G = GAME_CONFIG;
    const lv = G.LEVELS[this.levelNum];
    const ph = this.physics;
    const cfg = G.INFLOW[this.settings.speed] || G.INFLOW.slow;

    if (this.graceTimer > 0 && this.tutorialStep === 0) this.graceTimer -= dt;
    this.inflowActive = this.tutorialStep === 0 && this.graceTimer <= 0 && this.vineFreezeTimer <= 0;

    if (this.inflowActive) {
      this.inflowTime += dt;
      if (lv.vineSurgeInterval > 0) {
        this.surgeTimer += dt;
        if (this.surgeTimer >= lv.vineSurgeInterval) {
          this.surgeTimer = 0;
          this.spawnAcc += ph.capacity * 0.025;
          this._showToast('藤蔓狂潮來襲！');
          SoundFX.warn();
        }
      }
      const rate = ph.capacity * (cfg.base + cfg.rampPerMin * (this.inflowTime / 60));
      this.spawnAcc = Math.min(Math.max(20, this.spawnAcc), this.spawnAcc + rate * dt);
      let spawned = 0;
      for (let tries = 0; tries < 10 && this.spawnAcc >= 1; tries++) {
        const x = 442 + Math.random() * 222;
        const y = 30 + Math.random() * 8;
        if (ph.spawn(x, y)) { this.spawnAcc -= 1; spawned++; }
      }
      if (this.spawnAcc >= 1 && spawned === 0) this.spawnBlockedTime += dt;
      else this.spawnBlockedTime = 0;
    }

    this.fill = ph.aliveCount / Math.max(1, ph.capacity);
    const wallStart = lv.startFill + G.WALL_START_ABOVE;
    const danger = Math.max(0, Math.min(1, (this.fill - wallStart) / (G.LOSE_FILL - wallStart)));
    const target = danger * G.WALL_MAX_SHIFT;
    const prev = this.wallShift;
    this.wallShift += (target - this.wallShift) * Math.min(1, dt * 2.5);
    ph.wallX = 336 + this.wallShift;
    if (Math.abs(this.wallShift - prev) > 0.05) ph.wakeNear(ph.wallX, 540, 130);

    const t = this.elapsed;
    this.vignetteEl.style.opacity = danger > 0.01 ? (danger * (0.55 + 0.45 * Math.abs(Math.sin(t * 3)))).toFixed(3) : '0';
    if (danger > 0.05 && t - this.lastWarnTime > 10) {
      this.lastWarnTime = t;
      this._showToast('危險！快挖隧道！');
      SoundFX.warn();
    }
    if (danger > 0.05 && Math.abs(target - this.wallShift) > 1) {
      this.creakTimer -= dt;
      if (this.creakTimer <= 0) { SoundFX.creak(); this.creakTimer = 0.9; }
    }
  }

  _getGemRenderPos(r, c) {
    const bi = this.boardInfo;
    let x = bi.leftX + (c + 0.5) * bi.cellW;
    let y = bi.topY + (r + 0.5) * bi.cellH;
    let alpha = 1;
    let scale = 1;
    let sxMul = 1;
    let syMul = 1;

    if (this.dropAnim) {
      const delay = Math.min(0.28, c * 0.028 + (bi.rows - 1 - r) * 0.016);
      const span = Math.max(0.18, this.dropAnim.dur - delay);
      const u = Math.max(0, Math.min(1, (this.dropAnim.t - delay) / span));
      if (u < 0.68) {
        const p = u / 0.68;
        const dropDist = bi.cellH * (1.8 + (bi.rows - r) * 0.12);
        y -= (1 - p * p) * dropDist;
        sxMul *= 0.92 + p * 0.08;
        syMul *= 1.12 - p * 0.12;
      } else {
        const b = (u - 0.68) / 0.32;
        const squash = Math.sin(b * Math.PI) * (1 - b * 0.45) * 0.24;
        sxMul *= 1 + squash;
        syMul *= Math.max(0.7, 1 - squash * 0.85);
        y += Math.max(0, squash) * 14;
      }
    }

    if (this.dragState && this.dragState.r === r && this.dragState.c === c) {
      const dx = Math.max(-bi.cellW * 0.45, Math.min(bi.cellW * 0.45, this.dragState.curX - this.dragState.startX));
      const dy = Math.max(-bi.cellH * 0.45, Math.min(bi.cellH * 0.45, this.dragState.curY - this.dragState.startY));
      x += dx; y += dy; scale = 1.09;
    }

    if (this.swapAnim) {
      const s = this.swapAnim;
      const p = Math.min(1, s.t / s.dur);
      const frac = s.valid ? (1 - p) : Math.sin(p * Math.PI);
      const shake = !s.valid && p > 0.5 ? Math.sin(p * Math.PI * 6) * 5 : 0;
      if (r === s.r1 && c === s.c1) {
        x += (s.c2 - s.c1) * bi.cellW * frac + shake;
        y += (s.r2 - s.r1) * bi.cellH * frac;
      } else if (r === s.r2 && c === s.c2) {
        x += (s.c1 - s.c2) * bi.cellW * frac + shake;
        y += (s.r1 - s.r2) * bi.cellH * frac;
      }
    }

    if (this.popAnim) {
      const hit = this.popAnim.cells.some((item) => item.r === r && item.c === c);
      if (hit) {
        const p = this.popAnim.t / this.popAnim.dur;
        scale = 1 + Math.sin(p * Math.PI) * 0.25 - p * 0.6;
        alpha = Math.max(0, 1 - p * 1.1);
      }
    }
    return { x, y, scale, scaleX: scale * sxMul, scaleY: scale * syMul, alpha };
  }

  _loop(now) {
    const dt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
    this.lastFrameTime = now;
    const nowSec = now / 1000;

    this.accumulator += dt;
    while (this.accumulator >= GAME_CONFIG.FIXED_DT) {
      this._fixedUpdate(GAME_CONFIG.FIXED_DT);
      this.accumulator -= GAME_CONFIG.FIXED_DT;
    }
    const interp = this.accumulator / GAME_CONFIG.FIXED_DT;
    this.scene3d.render(this, interp, nowSec, dt);

    this.fpsFrames++;
    if (now - this.fpsLastTime >= 500) {
      this.currentFps = Math.round((this.fpsFrames * 1000) / (now - this.fpsLastTime));
      this.fpsFrames = 0;
      this.fpsLastTime = now;
      if (this.fpsVisible) {
        document.getElementById('fps-badge').textContent = `FPS: ${this.currentFps} | 碎石: ${this.physics.aliveCount}/${this.initialPebbles || 0}`;
      }
    }

    if (this.benchActive && this.state === 'playing') {
      this.benchFrames++;
      if (now - this.benchStart >= 2000) {
        this.benchActive = false;
        const avgFps = this.benchFrames / 2;
        if (avgFps < 38 && this.pebbleTier !== 'low') {
          this.pebbleTier = 'low';
          this._resetPebbles();
        } else if (avgFps < 50 && this.pebbleTier === 'high') {
          this.pebbleTier = 'mid';
          this._resetPebbles();
        }
      }
    }

    requestAnimationFrame((t) => this._loop(t));
  }
}

window.__MATH_GEM_API__ = {
  GAME_CONFIG,
  generateMathSet,
  generateBoard,
  findMatchesInGrid,
  findValidSwapsInGrid,
  isTunnelConnected
};

if (typeof window !== 'undefined' && typeof document !== 'undefined' && document.getElementById('gl-canvas')) {
  window.addEventListener('load', () => {
    loadArt().then(() => {
      const ld = document.getElementById('loading');
      if (ld) ld.remove();
      const canvas = document.getElementById('gl-canvas');
      try {
        const scene3d = new GemKingScene3D(canvas);
        window.__GAME__ = new MathGemGame(canvas, scene3d);
      } catch (err) {
        console.error(err);
        const msg = document.createElement('div');
        msg.style.cssText = 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:24px;color:#fff;background:#1e1008;font:700 18px var(--font-main);text-align:center;z-index:100';
        msg.textContent = '此裝置未能啟動 3D WebGL 畫面，請重新載入或改用支援 WebGL 的瀏覽器開啟。';
        document.body.appendChild(msg);
      }
    });
  });
}
