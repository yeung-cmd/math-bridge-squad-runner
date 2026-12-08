// Baked studio lighting keeps the enamel, chrome and glass legible on tablet GPUs.
export function createArena(canvas) {
  const ctx = canvas.getContext('2d');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const art = {};
  for (const name of ['blue', 'orange', 'summit']) {
    const img = new Image();
    img.onload = () => {
      art[name] = img;
      dirty = true;
    };
    img.src = new URL(name + '.webp', import.meta.url);
  }

  let goal = 0;
  let position = 0;
  let impulse = 0;
  let over = false;
  let winner = 0; // -1 = blue, 1 = orange, 0 = draw
  let last = 0;
  let dirty = true;

  const backdrop = document.createElement('canvas');
  let oldWidth = 0;
  let oldHeight = 0;

  // Smoothly maps any net lead (-20..20) into [-3.2, 3.2] so characters stay well-framed.
  function mapVisualPos(raw) {
    return 3.2 * Math.tanh(raw / 4.5);
  }

  function landscape(w, h) {
    backdrop.width = canvas.width;
    backdrop.height = canvas.height;
    const g = backdrop.getContext('2d');
    g.scale(canvas.width / w, canvas.height / h);

    if (art.summit) g.drawImage(art.summit, 0, 0, w, h * 0.93);

    const horizon = h * 0.63;
    const floor = g.createLinearGradient(0, horizon, 0, h);
    floor.addColorStop(0, '#717778');
    floor.addColorStop(0.25, '#b3a18a');
    floor.addColorStop(1, '#584e46');
    g.fillStyle = floor;
    g.fillRect(0, horizon, w, h - horizon);

    // Subtle team territory tints on the arena floor for clear side orientation.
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

    // Brass safety rail and team pennants above the rear edge.
    for (let i = 0; i < 13; i++) {
      const x = (i + 0.25) * w / 12;
      g.fillStyle = '#524a42';
      g.fillRect(x, horizon - h * 0.09, 3, h * 0.09);
      if (i % 2 === 0) {
        g.beginPath();
        g.moveTo(x, horizon - h * 0.09);
        g.lineTo(x + w * 0.022, horizon - h * 0.075);
        g.lineTo(x, horizon - h * 0.04);
        g.fillStyle = i < 6 ? '#167b95' : '#bd5d39';
        g.fill();
      }
    }
    g.fillStyle = '#e2c38a';
    g.fillRect(0, horizon - h * 0.031, w, 2);

    // Ground markers with prominent center line.
    for (let i = -3; i <= 3; i++) {
      const isCenter = i === 0;
      g.fillStyle = isCenter ? '#fff6d6' : i < 0 ? '#7ad8f5bb' : '#ffb87cbb';
      const mw = isCenter ? 6 : 3.5;
      g.fillRect(w * (0.5 + i * 0.045) - mw / 2, h * 0.76, mw, h * (isCenter ? 0.12 : 0.08));
    }
  }

  function draw(now) {
    requestAnimationFrame(draw);
    if (document.hidden || now - last < 32) return;
    const dt = Math.min(0.08, (now - last) / 1000);
    last = now;

    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;

    const ratio = Math.min(devicePixelRatio, 2);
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
    impulse *= Math.exp(-dt * 2.8);
    position = still ? goal : position + (goal - position) * (1 - Math.exp(-dt * 5));

    ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.save();

    const zoom = 1 + (still ? 0 : impulse * 0.022);
    ctx.translate(w / 2, h * 0.68);
    ctx.scale(zoom, zoom);
    ctx.translate(-w / 2, -h * 0.68);
    ctx.drawImage(backdrop, 0, 0, w, h);

    // Victory spotlight behind the winning side (or center on draw).
    if (over) {
      const spotX = winner < 0 ? w * 0.25 : winner > 0 ? w * 0.75 : w * 0.5;
      const spotColor = winner < 0 ? 'rgba(94, 217, 255, 0.34)' : winner > 0 ? 'rgba(255, 186, 102, 0.34)' : 'rgba(255, 229, 148, 0.30)';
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

    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const x = w * 0.5 + side * w * (0.12 + i * 0.122) + shift;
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

    const left = w * 0.07 + shift;
    const right = w * 0.93 + shift;
    const thick = Math.max(3, size * 0.049);
    function ropePath() {
      ctx.beginPath();
      ctx.moveTo(left, ropeY);
      ctx.quadraticCurveTo(w / 2 + shift, ropeY + thick * 1.7, right, ropeY);
    }
    ctx.lineCap = 'round';
    ropePath();
    ctx.strokeStyle = '#513924';
    ctx.lineWidth = thick;
    ctx.stroke();
    ropePath();
    ctx.strokeStyle = '#eac489';
    ctx.lineWidth = thick * 0.65;
    ctx.setLineDash([thick * 0.57, thick * 0.39]);
    ctx.stroke();
    ctx.setLineDash([]);

    for (const side of [-1, 1]) {
      const isWinnerSide = over && (winner === side || winner === 0);
      const isLoserSide = over && winner !== 0 && winner !== side;
      for (let i = 2; i >= 0; i--) {
        const sprite = art[side < 0 ? 'blue' : 'orange'];
        if (!sprite) continue;
        const x = w * 0.5 + side * w * (0.12 + i * 0.122) + shift;
        const beat = Math.sin(t * 3.3 + i * 0.47);
        const hop = isWinnerSide && !still ? Math.abs(Math.sin(t * 6.5 + i * 0.8)) * size * 0.12 : 0;
        const tilt = isLoserSide ? 0.11 : -(beat * 0.017 + impulse * 0.067);

        ctx.save();
        if (isLoserSide) ctx.globalAlpha = 0.58;
        ctx.translate(x, ground - hop);
        ctx.scale(-side, 1);
        ctx.rotate(still ? (isLoserSide ? 0.08 : 0) : tilt);
        ctx.scale(1, 1 + (still ? 0 : beat * 0.008));
        ctx.drawImage(sprite, -size * 0.5, -height * 0.95, size, height);
        ctx.restore();
      }
    }

    // Center ribbon knot on the rope.
    const knot = w * 0.5 + shift;
    const y = ropeY + thick * 0.85;
    ctx.save();
    ctx.translate(knot, y);
    ctx.rotate(0.09 * Math.sin(t * 3));
    const ribbon = ctx.createLinearGradient(-thick, 0, thick, 0);
    ribbon.addColorStop(0, '#841b32');
    ribbon.addColorStop(0.45, '#ff6b59');
    ribbon.addColorStop(1, '#b72c36');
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

    // Confetti shower upon match completion.
    if (over && !still) {
      const palette =
        winner < 0
          ? ['#ffe7a5', '#58d3ff', '#b5f1ff']
          : winner > 0
            ? ['#ffe7a5', '#ff9f5a', '#ffd29e']
            : ['#ffe7a5', '#58d3ff', '#ffac70'];
      for (let i = 0; i < 55; i++) {
        const px = winner === 0 ? w * ((i * 0.618) % 1) : winner < 0 ? w * (0.04 + ((i * 0.618) % 1) * 0.56) : w * (0.4 + ((i * 0.618) % 1) * 0.56);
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

  return (rawPosition, finished = false, matchWinner = 0) => {
    const nextGoal = mapVisualPos(rawPosition);
    impulse = nextGoal !== goal ? 1 : 0.22;
    goal = nextGoal;
    over = finished;
    winner = matchWinner;
  };
}
