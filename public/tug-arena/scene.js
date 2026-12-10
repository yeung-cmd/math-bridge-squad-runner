// High-DPI 60fps Studio Canvas Arena preserving the original baked-studio artwork (blue/orange/summit).
export function createArena(canvas) {
  const ctx = canvas?.getContext?.('2d');
  if (!ctx) return () => {};

  const motion = typeof matchMedia === 'function'
    ? matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false };

  const art = {};
  let dirty = true;
  for (const name of ['blue', 'orange', 'summit']) {
    if (typeof Image === 'function') {
      const img = new Image();
      img.onload = () => {
        art[name] = img;
        dirty = true;
      };
      img.src = new URL(name + '.webp', import.meta.url).href;
    }
  }

  let goal = 0;
  let position = 0;
  let impulse = 0;
  let pullKick = 0;
  let over = false;
  let winner = 0; // -1 = blue, 1 = orange, 0 = draw
  let stateOpts = { fast: false, golden: false, blueStreak: 0, orangeStreak: 0, cpuBot: null };
  let last = 0;

  const backdrop = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  let oldWidth = 0;
  let oldHeight = 0;

  // Lightweight deck-dust & spark particles
  const particles = Array.from({ length: 32 }, () => ({
    active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 0.5, size: 3, color: '#ffe7a5'
  }));

  function spawnParticles(x, y, colors, count, spreadX, upVy) {
    let spawned = 0;
    for (const p of particles) {
      if (p.active) continue;
      p.active = true;
      p.x = x + (Math.random() - 0.5) * 18;
      p.y = y + (Math.random() - 0.5) * 6;
      p.vx = (Math.random() - 0.5) * spreadX;
      p.vy = -(upVy * (0.45 + Math.random() * 0.75));
      p.life = 0;
      p.maxLife = 0.38 + Math.random() * 0.28;
      p.size = 2.5 + Math.random() * 3.5;
      p.color = colors[spawned % colors.length];
      if (++spawned >= count) break;
    }
  }

  function mapVisualPos(raw) {
    return 3.2 * Math.tanh(raw / 4.5);
  }

  function landscape(w, h) {
    if (!backdrop) return;
    backdrop.width = canvas.width;
    backdrop.height = canvas.height;
    const g = backdrop.getContext('2d');
    if (!g) return;
    g.scale(canvas.width / w, canvas.height / h);

    const horizon = h * 0.63;
    if (art.summit) {
      g.drawImage(art.summit, 0, 0, w, h * 0.93);
    } else {
      const sky = g.createLinearGradient(0, 0, 0, horizon);
      sky.addColorStop(0, '#3d6a87');
      sky.addColorStop(1, '#7fa3b8');
      g.fillStyle = sky;
      g.fillRect(0, 0, w, horizon);
    }
    const floor = g.createLinearGradient(0, horizon, 0, h);
    floor.addColorStop(0, '#717778');
    floor.addColorStop(0.25, '#b3a18a');
    floor.addColorStop(1, '#584e46');
    g.fillStyle = floor;
    g.fillRect(0, horizon, w, h - horizon);

    // Team territory tints on the arena floor
    const leftZone = g.createLinearGradient(0, horizon, w * 0.5, horizon);
    leftZone.addColorStop(0, 'rgba(38, 178, 224, 0.22)');
    leftZone.addColorStop(1, 'rgba(38, 178, 224, 0)');
    g.fillStyle = leftZone;
    g.fillRect(0, horizon, w * 0.5, h - horizon);

    const rightZone = g.createLinearGradient(w * 0.5, horizon, w, horizon);
    rightZone.addColorStop(0, 'rgba(245, 134, 66, 0)');
    rightZone.addColorStop(1, 'rgba(245, 134, 66, 0.22)');
    g.fillStyle = rightZone;
    g.fillRect(w * 0.5, horizon, w * 0.5, h - horizon);

    // Perspective deck planks & horizontal bevels
    for (let i = 0; i <= 16; i++) {
      const x = (i - 8) * w * 0.11;
      g.beginPath();
      g.moveTo(w / 2 + x * 0.52, horizon);
      g.lineTo(w / 2 + x * 1.6, h);
      g.strokeStyle = '#473e3a66';
      g.lineWidth = 1.4;
      g.stroke();
    }
    for (let i = 0; i < 7; i++) {
      const y = horizon + (h - horizon) * (i / 7) ** 1.7;
      g.fillStyle = '#e3ca9e88';
      g.fillRect(0, y, w, 1);
      g.fillStyle = '#4a464b55';
      g.fillRect(0, y + 1, w, 2);
    }

    // Rear wooden posts & brass safety rail (pennants animated live in draw())
    for (let i = 0; i < 13; i++) {
      const x = (i + 0.25) * w / 12;
      g.fillStyle = '#524a42';
      g.fillRect(x, horizon - h * 0.09, 3, h * 0.09);
    }
    g.fillStyle = '#e2c38a';
    g.fillRect(0, horizon - h * 0.031, w, 2);

    // Ground markers with prominent center line
    for (let i = -3; i <= 3; i++) {
      const isCenter = i === 0;
      g.fillStyle = isCenter ? '#fff6d6' : i < 0 ? '#7ad8f5bb' : '#ffb87cbb';
      const mw = isCenter ? 6 : 3.5;
      g.fillRect(w * (0.5 + i * 0.045) - mw / 2, h * 0.76, mw, h * (isCenter ? 0.12 : 0.08));
    }
  }

  function drawRoundedPill(x, y, label, bg, border) {
    ctx.save();
    ctx.font = '800 11px system-ui, "PingFang HK", "Noto Sans TC", sans-serif';
    const textW = ctx.measureText(label).width;
    const padX = 8;
    const pillW = Math.max(46, textW + padX * 2);
    const pillH = 20;
    const rx = x - pillW * 0.5;
    const ry = y - pillH;
    const rad = 10;

    ctx.beginPath();
    ctx.moveTo(rx + rad, ry);
    ctx.arcTo(rx + pillW, ry, rx + pillW, ry + pillH, rad);
    ctx.arcTo(rx + pillW, ry + pillH, rx, ry + pillH, rad);
    ctx.arcTo(rx, ry + pillH, rx, ry, rad);
    ctx.arcTo(rx, ry, rx + pillW, ry, rad);
    ctx.closePath();

    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = border;
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x, ry + pillH * 0.54);
    ctx.restore();
  }

  function draw(now) {
    requestAnimationFrame(draw);
    if (typeof document !== 'undefined' && document.hidden) {
      last = now;
      return;
    }
    const dt = last ? Math.min(0.06, Math.max(0.001, (now - last) / 1000)) : 1 / 60;
    last = now;

    const w = canvas.clientWidth || 800;
    const h = canvas.clientHeight || 360;
    if (!w || !h) return;

    const ratio = Math.min(typeof devicePixelRatio === 'number' ? devicePixelRatio : 1, 2);
    if (dirty || w !== oldWidth || h !== oldHeight || canvas.width !== Math.round(w * ratio)) {
      oldWidth = w;
      oldHeight = h;
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      landscape(w, h);
      dirty = false;
    }

    const still = motion.matches;
    const t = still ? 0 : now / 1000;
    impulse *= Math.exp(-dt * 3.2);
    pullKick *= Math.exp(-dt * 4.5);
    position = still ? goal : position + (goal - position) * (1 - Math.exp(-dt * 6.4));

    ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
    ctx.imageSmoothingEnabled = true;
    if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
    ctx.clearRect(0, 0, w, h);
    ctx.save();

    const zoom = 1 + (still ? 0 : impulse * 0.02);
    ctx.translate(w / 2, h * 0.68);
    ctx.scale(zoom, zoom);
    ctx.translate(-w / 2, -h * 0.68);
    if (backdrop && backdrop.width && backdrop.height) {
      ctx.drawImage(backdrop, 0, 0, w, h);
    }

    // Animated team pennants fluttering along the rear brass rail
    const horizon = h * 0.63;
    const flutterSpeed = stateOpts.fast && !over ? 7.5 : 4.2;
    for (let i = 0; i < 13; i += 2) {
      const px = (i + 0.25) * w / 12 + 1.5;
      const tipWave = still ? 0 : Math.sin(t * flutterSpeed + i * 0.7) * h * 0.008;
      ctx.beginPath();
      ctx.moveTo(px, horizon - h * 0.09);
      ctx.lineTo(px + w * 0.022, horizon - h * 0.075 + tipWave);
      ctx.lineTo(px, horizon - h * 0.04);
      ctx.closePath();
      ctx.fillStyle = i < 6 ? '#167b95' : '#bd5d39';
      ctx.fill();
    }

    // Subtle crisp victory spotlight behind winning team
    if (over) {
      const spotX = winner < 0 ? w * 0.25 : winner > 0 ? w * 0.75 : w * 0.5;
      const spotColor = winner < 0
        ? 'rgba(94, 217, 255, 0.34)'
        : winner > 0
          ? 'rgba(255, 186, 102, 0.34)'
          : 'rgba(255, 229, 148, 0.30)';
      const spot = ctx.createRadialGradient(spotX, h * 0.62, 10, spotX, h * 0.62, Math.max(w * 0.34, h * 0.6));
      spot.addColorStop(0, spotColor);
      spot.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = spot;
      ctx.fillRect(0, 0, w, h);
    }

    const size = Math.min(h * 0.6, w * 0.154);
    const height = (size * 340) / 300;
    const ground = h * 0.805;
    const shift = position * w * 0.04;
    const ropeY = ground - height * 0.415;

    // Ground shadows & 3-streak power floor glow rings
    for (const side of [-1, 1]) {
      const streak = side < 0 ? (stateOpts.blueStreak || 0) : (stateOpts.orangeStreak || 0);
      const hasAura = streak >= 3 && !over;
      for (let i = 0; i < 3; i++) {
        const x = w * 0.5 + side * w * (0.12 + i * 0.122) + shift;
        if (hasAura) {
          const pulse = still ? 1 : 0.92 + 0.12 * Math.sin(t * 7 + i);
          ctx.save();
          ctx.translate(x, ground * 0.82);
          ctx.scale(1, 0.24);
          ctx.beginPath();
          ctx.arc(0, ground / 0.24 * 0.18, size * 0.38 * pulse, 0, Math.PI * 2);
          ctx.strokeStyle = side < 0 ? 'rgba(72, 219, 255, 0.55)' : 'rgba(255, 174, 72, 0.55)';
          ctx.lineWidth = Math.max(2, size * 0.045);
          ctx.stroke();
          ctx.restore();
        }
        const shadow = ctx.createRadialGradient(x, ground, 1, x, ground, size * 0.47);
        shadow.addColorStop(0, '#16171bb0');
        shadow.addColorStop(1, '#15151a00');
        ctx.save();
        ctx.translate(0, ground * 0.82);
        ctx.scale(1, 0.18);
        ctx.fillStyle = shadow;
        ctx.fillRect(x - size * 0.5, ground - size * 0.5, size, size);
        ctx.restore();
      }
    }

    // 3-pass studio braided rope with deck shadow & dynamic sag
    const left = w * 0.07 + shift;
    const right = w * 0.93 + shift;
    const thick = Math.max(3, size * 0.049);
    const ropeSag = thick * Math.max(0.45, 1.7 - impulse * 1.15) + (still ? 0 : Math.sin(t * 16) * impulse * thick * 0.25);

    function ropePath(offsetY = 0) {
      ctx.beginPath();
      ctx.moveTo(left, ropeY + offsetY);
      ctx.quadraticCurveTo(w / 2 + shift, ropeY + ropeSag + offsetY, right, ropeY + offsetY);
    }

    ctx.lineCap = 'round';
    ropePath(thick * 0.35);
    ctx.strokeStyle = 'rgba(12, 16, 22, 0.26)';
    ctx.lineWidth = thick * 1.15;
    ctx.stroke();

    ropePath(0);
    ctx.strokeStyle = '#513924';
    ctx.lineWidth = thick;
    ctx.stroke();

    ropePath(0);
    ctx.strokeStyle = '#eac489';
    ctx.lineWidth = thick * 0.65;
    ctx.setLineDash([thick * 0.57, thick * 0.39]);
    ctx.stroke();
    ctx.setLineDash([]);

    ropePath(-thick * 0.16);
    ctx.strokeStyle = 'rgba(255, 246, 214, 0.35)';
    ctx.lineWidth = Math.max(1, thick * 0.22);
    ctx.stroke();

    // Studio-rendered robots (back-to-front per side)
    for (const side of [-1, 1]) {
      const isWinnerSide = over && (winner === side || winner === 0);
      const isLoserSide = over && winner !== 0 && winner !== side;
      const isPullingSide = pullKick !== 0 && Math.sign(pullKick) === side;
      for (let i = 2; i >= 0; i--) {
        const sprite = art[side < 0 ? 'blue' : 'orange'];
        if (!sprite) continue;
        const x = w * 0.5 + side * w * (0.12 + i * 0.122) + shift;
        const beat = Math.sin(t * 3.6 + i * 0.52);
        const hop = isWinnerSide && !still ? Math.abs(Math.sin(t * 6.5 + i * 0.8)) * size * 0.12 : 0;
        const heave = isPullingSide ? Math.abs(pullKick) * 0.085 : 0;
        const tilt = isLoserSide ? 0.11 : -(beat * 0.017 + impulse * 0.062 + heave);

        ctx.save();
        if (isLoserSide) ctx.globalAlpha = 0.62;
        ctx.translate(x, ground - hop);
        ctx.scale(-side, 1);
        ctx.rotate(still ? (isLoserSide ? 0.08 : 0) : tilt);
        ctx.scale(1, 1 + (still ? 0 : beat * 0.008));
        ctx.drawImage(sprite, -size * 0.5, -height * 0.95, size, height);
        ctx.restore();
      }
    }

    // Subtle CPU bot tier pill above front right-side robot when playing solo vs AI bots
    if (stateOpts.cpuBot) {
      const cpuMeta = {
        bot_easy: { label: '🤖 鐵皮號', bg: 'rgba(51, 65, 85, 0.9)', border: '#38bdf8' },
        bot_mid:  { label: '⚡ 渦輪號', bg: 'rgba(146, 64, 14, 0.92)', border: '#fde047' },
        bot_hard: { label: '👑 霸王號', bg: 'rgba(136, 19, 55, 0.92)', border: '#fda4af' }
      }[stateOpts.cpuBot];
      if (cpuMeta) {
        const frontBotX = w * 0.5 + w * 0.12 + shift;
        const badgeY = ground - height * 0.98 - (still ? 0 : Math.sin(t * 3.2) * 2);
        drawRoundedPill(frontBotX, Math.max(30, badgeY), cpuMeta.label, cpuMeta.bg, cpuMeta.border);
      }
    }

    // Center ribbon knot (gains golden glow on Golden ×2 rounds)
    const knot = w * 0.5 + shift;
    const y = ropeY + ropeSag * 0.5;
    ctx.save();
    ctx.translate(knot, y);
    ctx.rotate(0.09 * Math.sin(t * 3));
    if (stateOpts.golden && !over) {
      const aura = ctx.createRadialGradient(0, thick, 2, 0, thick, thick * 3.8);
      aura.addColorStop(0, 'rgba(253, 224, 71, 0.72)');
      aura.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, thick, thick * 3.8, 0, Math.PI * 2);
      ctx.fill();
    }
    const ribbon = ctx.createLinearGradient(-thick, 0, thick, 0);
    if (stateOpts.golden && !over) {
      ribbon.addColorStop(0, '#b45309');
      ribbon.addColorStop(0.48, '#fef08a');
      ribbon.addColorStop(1, '#f59e0b');
    } else {
      ribbon.addColorStop(0, '#841b32');
      ribbon.addColorStop(0.45, '#ff6b59');
      ribbon.addColorStop(1, '#b72c36');
    }
    ctx.fillStyle = ribbon;
    ctx.beginPath();
    ctx.moveTo(-thick, -thick);
    ctx.lineTo(thick, -thick);
    ctx.lineTo(thick * 1.6, thick * 3.3);
    ctx.lineTo(0, thick * 2.6);
    ctx.lineTo(-thick, thick * 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Update & render subtle boot dust / power spark particles
    for (const pt of particles) {
      if (!pt.active) continue;
      pt.life += dt;
      if (pt.life >= pt.maxLife) {
        pt.active = false;
        continue;
      }
      pt.vy += 120 * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      ctx.save();
      ctx.globalAlpha = 1 - pt.life / pt.maxLife;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Match-end confetti shower at 60fps
    if (over && !still) {
      const palette = winner < 0
        ? ['#ffe7a5', '#58d3ff', '#b5f1ff']
        : winner > 0
          ? ['#ffe7a5', '#ff9f5a', '#ffd29e']
          : ['#ffe7a5', '#58d3ff', '#ffac70'];
      for (let i = 0; i < 55; i++) {
        const px = winner === 0
          ? w * ((i * 0.618) % 1)
          : winner < 0
            ? w * (0.04 + ((i * 0.618) % 1) * 0.56)
            : w * (0.4 + ((i * 0.618) % 1) * 0.56);
        ctx.fillStyle = palette[i % palette.length];
        ctx.save();
        ctx.translate(px + 12 * Math.sin(t * 1.6 + i), h * ((t * 0.3 + i * 0.417) % 1));
        ctx.rotate(t * 2 + i);
        ctx.fillRect(-3, -4, 6, 9);
        ctx.restore();
      }
    }

    ctx.restore();
  }

  requestAnimationFrame(draw);

  return (rawPosition, finished = false, matchWinner = 0, opts = {}) => {
    const nextGoal = mapVisualPos(rawPosition);
    const changed = nextGoal !== goal;
    impulse = changed ? (opts.powerPull ? 1.35 : 1.0) : 0.22;
    if (changed && opts.pullDir) pullKick = opts.pullDir;
    goal = nextGoal;
    over = finished;
    winner = matchWinner;
    stateOpts = { ...stateOpts, ...opts };

    if (changed && !motion.matches && oldWidth && oldHeight) {
      const burstSide = opts.pullDir < 0 ? -1 : opts.pullDir > 0 ? 1 : 0;
      if (burstSide !== 0) {
        const fxX = oldWidth * 0.5 + burstSide * oldWidth * 0.24 + position * oldWidth * 0.04;
        const fxY = oldHeight * 0.79;
        const cols = opts.powerPull
          ? ['#fde047', '#38bdf8', '#fb923c']
          : ['#e8d7bd', '#cbd5e1'];
        spawnParticles(fxX, fxY, cols, opts.powerPull ? 14 : 7, opts.powerPull ? 130 : 75, opts.powerPull ? 95 : 55);
      }
    }
  };
}
