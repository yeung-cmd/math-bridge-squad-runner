import { createArena } from './scene.js?v=4';

const $ = (id) => document.getElementById(id);
const move = createArena(document.querySelector('canvas'));

const TOTAL_ROUNDS = 20;
const PHASE1_ROUNDS = 10;
const PHASE1_MS = 5000;
const PHASE2_MS = 3000;
const REVEAL_MS = 1400;
const SPEEDUP_BANNER_MS = 2200;

const modes = {
  add: '二十以內加法',
  carry: '五十以內進位加法',
  sub: '二十以內減法',
  mixed: '五十以內加減混合',
  multiply: '個位乘個位',
  missing: '填寫缺數',
};

const CPU_BOTS = {
  bot_easy: { name: '鐵皮機械隊', icon: '🤖', acc: 0.70, minMs: 1850, maxMs: 3400, color: '#94a3b8' },
  bot_mid:  { name: '渦輪機械隊', icon: '⚡', acc: 0.82, minMs: 1300, maxMs: 2550, color: '#f59e0b' },
  bot_hard: { name: '霸王機械隊', icon: '👑', acc: 0.92, minMs: 850,  maxMs: 1850, color: '#e11d48' },
};

let battleMode = 'pvp';
const teams = ['藍隊', '橙隊'];
const selectors = [$('blueMode'), $('orangeMode')];
for (const select of selectors) {
  for (const [key, label] of Object.entries(modes)) {
    select.add(new Option(label, key));
  }
}

const isCpuMode = () => battleMode !== 'pvp';
const getRightTeamName = () => (isCpuMode() ? CPU_BOTS[battleMode].name : '橙隊');

const panels = teams.map((team, i) => {
  const el = document.createElement('article');
  el.className = 'panel';
  el.innerHTML =
    '<div class="team"><b></b><span class="team-score"></span></div>' +
    '<div class="clock"><strong></strong><div><i></i></div></div>' +
    '<div class="question"></div>' +
    '<div class="answers"></div>' +
    '<p class="note" aria-live="polite"></p>';
  el.querySelector('b').textContent = team;
  $('panels').append(el);
  el.querySelector('.answers').addEventListener('click', (event) => {
    if (i === 1 && isCpuMode()) return;
    const button = event.target.closest('button');
    if (button) submit(i, Number(button.textContent));
  });
  return el;
});

function syncBattleModeUI() {
  document.querySelectorAll('[data-battle-mode]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.battleMode === battleMode);
  });
  const rightName = getRightTeamName();
  teams[1] = rightName;
  panels[1].querySelector('.team b').textContent = isCpuMode()
    ? `${CPU_BOTS[battleMode].icon} ${rightName}`
    : rightName;
  panels[1].classList.toggle('is-cpu', isCpuMode());
  $('meterRightTeam').textContent = rightName;
  const orangeWrap = $('orangeModeWrap');
  if (orangeWrap) orangeWrap.hidden = isCpuMode();
  if (phase === 'setup') {
    $('round').textContent = isCpuMode()
      ? `單人對決 ${rightName} · 共 ${TOTAL_ROUNDS} 題`
      : `雙人對戰 · 共 ${TOTAL_ROUNDS} 題`;
    move(0, false, 0, { cpuBot: isCpuMode() ? battleMode : null });
  }
}

document.querySelectorAll('[data-battle-mode]').forEach((btn) => {
  btn.addEventListener('click', () => {
    battleMode = btn.dataset.battleMode;
    syncBattleModeUI();
  });
});

const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

function question(mode, avoidPrompt = '') {
  for (let attempt = 0; attempt < 8; attempt++) {
    let prompt = '';
    let solution = '';
    let answer = 0;

    if (mode === 'sub') {
      const a = rand(6, 20);
      const b = rand(2, a - 1);
      answer = a - b;
      prompt = `${a} − ${b} = ?`;
      solution = `${a} − ${b} = ${answer}`;
    } else if (mode === 'mixed') {
      if (Math.random() < 0.5) {
        const a = rand(6, 30);
        const b = rand(3, 20);
        answer = a + b;
        prompt = `${a} + ${b} = ?`;
        solution = `${a} + ${b} = ${answer}`;
      } else {
        const a = rand(14, 50);
        const b = rand(4, a - 2);
        answer = a - b;
        prompt = `${a} − ${b} = ?`;
        solution = `${a} − ${b} = ${answer}`;
      }
    } else {
      let a = rand(2, 9);
      let b = rand(2, 9);
      if (mode === 'carry') {
        a = 10 * rand(1, 3) + a;
        b = rand(10 - (a % 10), 9);
      }
      const product = mode === 'multiply';
      const missing = mode === 'missing';
      const op = product ? '×' : '+';
      const total = product ? a * b : a + b;
      answer = missing ? b : total;
      prompt = missing ? `${a} + □ = ${total}` : `${a} ${op} ${b} = ?`;
      solution = `${a} ${op} ${b} = ${total}`;
    }

    if (prompt === avoidPrompt && attempt < 7) continue;

    const options = new Set([answer]);
    let guard = 0;
    while (options.size < 3 && guard++ < 30) {
      const cand = Math.max(0, answer + rand(-5, 5));
      if (cand !== answer) options.add(cand);
    }
    let fallback = 1;
    while (options.size < 3) {
      options.add(answer + fallback++);
    }
    const choices = [...options];
    for (let i = 2; i > 0; i--) {
      const j = rand(0, i);
      [choices[i], choices[j]] = [choices[j], choices[i]];
    }
    return { prompt, solution, answer, choices };
  }
  return question(mode, '');
}

let round = 0;
let position = 0;
let correct = [0, 0];
let picks = [null, null];
let pickTimes = [null, null];
let questions = [];
let prevPrompts = ['', ''];
let stats = [];
let history = [];
let pullWins = [0, 0, 0];
let done = false;
let audio;

let phase = 'setup'; // 'setup' | 'answer' | 'reveal' | 'speedup' | 'summary'
let currentRoundMs = PHASE1_MS;
let roundStartedAt = 0;
let deadline = 0;
let pausedRemainingMs = 0;
let timer = 0;
let revealTimer = 0;
let phaseTimer = 0;
let cpuTimer = 0;
const TIMEOUT = Symbol('timeout');

function createTeamStats() {
  return {
    correct: 0,
    wrong: 0,
    timeout: 0,
    phase1Correct: 0,
    phase2Correct: 0,
    totalTimeMs: 0,
    answeredCount: 0,
    streak: 0,
    bestStreak: 0,
  };
}

function roundLimitMs(roundNum) {
  return roundNum <= PHASE1_ROUNDS ? PHASE1_MS : PHASE2_MS;
}

function isFastPhase(roundNum) {
  return roundNum > PHASE1_ROUNDS;
}

function isGoldenRound(roundNum) {
  return roundNum === 15 || roundNum === 20;
}

function tone(freq, delay = 0, dur = 0.28) {
  if (!audio || $('sound').getAttribute('aria-pressed') !== 'true') return;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  const at = audio.currentTime + delay;
  osc.type = 'triangle';
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(0.09, at + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(gain).connect(audio.destination);
  osc.start(at);
  osc.stop(at + dur + 0.02);
}

if (window.MathParkProfile?.isMuted()) {
  $('sound').setAttribute('aria-pressed', 'false');
  $('sound').textContent = '開啟聲音';
}

$('sound').onclick = async () => {
  const enabled = $('sound').getAttribute('aria-pressed') !== 'true';
  if (enabled) {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    audio ??= new Audio();
    await audio.resume();
  }
  window.MathParkProfile?.setMuted(!enabled);
  $('sound').setAttribute('aria-pressed', String(enabled));
  $('sound').textContent = enabled ? '關閉聲音' : '開啟聲音';
  if (enabled) tone(440);
};

function updateMeter(pos) {
  const clampedNorm = Math.tanh(pos / 4.5);
  $('track').querySelector('i').style.left = (50 + clampedNorm * 44) + '%';
  $('meterBlue').textContent = String(correct[0]);
  $('meterOrange').textContent = String(correct[1]);
  const location =
    pos === 0 ? '繩結位於中央' : `${teams[Number(pos > 0)]}領先 ${Math.abs(pos)} 格`;
  $('meter').setAttribute('aria-label', `${location}，藍隊 ${correct[0]} 題，${teams[1]} ${correct[1]} 題`);
  return location;
}

function updateProgressUI(roundNum) {
  const fast = isFastPhase(roundNum);
  const golden = isGoldenRound(roundNum);
  const secs = roundLimitMs(roundNum) / 1000;

  $('round').textContent = golden
    ? `🌟 黃金雙倍第 ${roundNum}／${TOTAL_ROUNDS} 題 · ×2 拉力！`
    : fast
      ? `⚡ 第 ${roundNum} ／ ${TOTAL_ROUNDS} 題 · 3 秒加速`
      : `第 ${roundNum} ／ ${TOTAL_ROUNDS} 題 · 5 秒限時`;
  $('round').classList.toggle('fast-mode', fast && !golden);
  $('round').classList.toggle('golden-mode', golden);

  $('progressLabel').textContent = `第 ${roundNum} ／ ${TOTAL_ROUNDS} 題`;
  $('progressFill').style.width = `${(roundNum / TOTAL_ROUNDS) * 100}%`;
  $('progressFill').classList.toggle('fast-mode', fast);
  $('speedBadge').textContent = golden
    ? `🌟 黃金 ×2 · ${secs} 秒`
    : fast
      ? `⚡ 加速：${secs} 秒限時`
      : `⏱️ 正常：${secs} 秒限時`;
  $('speedBadge').classList.toggle('fast-mode', fast && !golden);
  $('speedBadge').classList.toggle('golden-mode', golden);

  panels.forEach((p) => {
    p.classList.toggle('fast-mode', fast && !golden);
    p.classList.toggle('golden-mode', golden);
  });
}

function clearTimers() {
  clearInterval(timer);
  clearTimeout(revealTimer);
  clearTimeout(phaseTimer);
  clearTimeout(cpuTimer);
}

function triggerSpeedupTransition() {
  clearTimers();
  phase = 'speedup';

  const banner = $('phaseBanner');
  banner.innerHTML =
    '<strong>⚡ 進入加速階段！</strong><span>第 11–20 題：答題時間由 5 秒縮短為 3 秒</span>';
  banner.hidden = false;

  $('round').textContent = '⚡ 即將加速：第 11–20 題改為 3 秒限時！';
  $('round').classList.add('fast-mode');
  $('result').textContent = '已完成前 10 題！接下來 10 題限時縮短至 3 秒，準備好！';
  panels.forEach((p) => {
    p.classList.add('fast-mode');
    p.querySelector('.note').textContent = '⚡ 準備加速！每題 3 秒…';
  });
  [523, 659, 784].forEach((f, idx) => tone(f, idx * 0.1));

  phaseTimer = setTimeout(() => {
    banner.hidden = true;
    nextRound();
  }, SPEEDUP_BANNER_MS);
}

function scheduleCpuAnswer(limitMs) {
  clearTimeout(cpuTimer);
  if (!isCpuMode() || phase !== 'answer' || picks[1] !== null) return;
  const bot = CPU_BOTS[battleMode];
  const scale = limitMs / PHASE1_MS;
  const minD = Math.max(480, Math.round(bot.minMs * scale));
  const maxD = Math.max(minD + 120, Math.min(limitMs - 260, Math.round(bot.maxMs * scale)));
  const delay = rand(minD, maxD);

  cpuTimer = setTimeout(() => {
    if (phase !== 'answer' || picks[1] !== null) return;
    const q = questions[1];
    const hit = Math.random() < bot.acc;
    let choice = q.answer;
    if (!hit) {
      const wrongs = q.choices.filter((c) => c !== q.answer);
      choice = wrongs[rand(0, wrongs.length - 1)] ?? q.answer;
    }
    submit(1, choice);
  }, delay);
}

function nextRound() {
  clearTimers();
  $('phaseBanner').hidden = true;

  phase = 'answer';
  round++;
  currentRoundMs = roundLimitMs(round);
  picks = [null, null];
  pickTimes = [null, null];

  const modeForTeam1 = isCpuMode() ? selectors[0].value : selectors[1].value;
  questions = [
    question(selectors[0].value, prevPrompts[0]),
    question(modeForTeam1, prevPrompts[1]),
  ];
  let guard = 0;
  while (questions[0].prompt === questions[1].prompt && guard++ < 8) {
    questions[1] = question(modeForTeam1, prevPrompts[1]);
  }
  prevPrompts = questions.map((q) => q.prompt);

  updateProgressUI(round);
  $('result').textContent = isGoldenRound(round)
    ? `🌟 黃金雙倍題（×2 拉力）！${isFastPhase(round) ? '3 秒快答！' : ''}`
    : isFastPhase(round)
      ? '⚡ 加速階段（3 秒限時）！請快速選答案'
      : isCpuMode()
        ? `請快速選答案對戰 ${teams[1]}（5 秒限時）`
        : '兩隊請各自選答案（5 秒限時）';
  $('replay').hidden = true;
  $('backSetup').hidden = true;

  panels.forEach((p, i) => {
    const streakText = stats[i].streak >= 2 ? ` · 🔥${stats[i].streak}連對` : '';
    p.querySelector('.team-score').textContent = `答對 ${correct[i]} 題${streakText}`;
    if (i === 1 && isCpuMode()) {
      p.querySelector('.note').textContent = `${CPU_BOTS[battleMode].icon} ${teams[1]} 思考中…`;
    } else {
      p.querySelector('.note').textContent = isFastPhase(round) ? '⚡ 3 秒內選答案' : '請選答案';
    }
    p.querySelector('.question').textContent = questions[i].prompt;
    p.querySelector('.clock').classList.remove('urgent');
    p.querySelector('.answers').replaceChildren(
      ...questions[i].choices.map((n) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = String(n);
        if (i === 1 && isCpuMode()) b.disabled = true;
        b.setAttribute('aria-label', `${teams[i]}選 ${n}`);
        return b;
      })
    );
  });

  roundStartedAt = performance.now();
  deadline = roundStartedAt + currentRoundMs;
  tick();
  timer = setInterval(tick, 50);
  if (isCpuMode()) scheduleCpuAnswer(currentRoundMs);
}

function clock(i, label, fraction, urgent = false) {
  const clockEl = panels[i].querySelector('.clock');
  clockEl.classList.toggle('urgent', urgent);
  clockEl.querySelector('strong').textContent = label;
  clockEl.querySelector('i').style.transform = `scaleX(${Math.max(0, Math.min(1, fraction))})`;
}

function tick() {
  if (phase !== 'answer') return;
  const left = Math.max(0, deadline - performance.now());
  const urgent = left > 0 && left <= 1500;
  panels.forEach((p, i) => {
    if (picks[i] !== null) return;
    if (left > 0) {
      const displaySec = left <= 1000 ? (left / 1000).toFixed(1) + ' 秒' : Math.ceil(left / 1000) + ' 秒';
      clock(i, displaySec, left / currentRoundMs, urgent);
      return;
    }
    picks[i] = TIMEOUT;
    pickTimes[i] = currentRoundMs;
    clock(i, '時間到', 0, true);
    for (const button of p.querySelectorAll('button')) button.disabled = true;
  });
  if (left === 0) resolveRound();
}

function submit(i, n) {
  if (phase !== 'answer' || picks[i] !== null) return;
  const now = performance.now();
  if (now >= deadline) {
    tick();
    return;
  }
  const elapsed = Math.min(currentRoundMs, Math.max(0, now - roundStartedAt));
  pickTimes[i] = elapsed;
  clock(i, '已作答', (deadline - now) / currentRoundMs, false);
  picks[i] = n;
  tone(i ? 392 : 330);
  for (const b of panels[i].querySelectorAll('button')) {
    b.disabled = true;
    b.classList.toggle('picked', Number(b.textContent) === n);
  }
  panels[i].querySelector('.note').textContent = '已作答，等候結果';
  if (!picks.includes(null)) resolveRound();
}

function resolveRound() {
  if (phase !== 'answer') return;
  phase = 'reveal';
  clearTimers();

  const won = questions.map((q, k) => q.answer === picks[k]);
  const dir = Number(won[1]) - Number(won[0]);
  done = round >= TOTAL_ROUNDS;

  const roundEntry = {
    round,
    fast: isFastPhase(round),
    golden: isGoldenRound(round),
    results: [null, null],
    times: [pickTimes[0], pickTimes[1]],
    delta: 0,
  };

  panels.forEach((p, k) => {
    const isCorrect = won[k];
    const isTimeout = picks[k] === TIMEOUT;
    roundEntry.results[k] = isCorrect ? 'correct' : isTimeout ? 'timeout' : 'wrong';

    if (isCorrect) {
      correct[k]++;
      stats[k].correct++;
      if (round <= PHASE1_ROUNDS) stats[k].phase1Correct++;
      else stats[k].phase2Correct++;
      stats[k].streak++;
      if (stats[k].streak > stats[k].bestStreak) stats[k].bestStreak = stats[k].streak;
    } else {
      stats[k].streak = 0;
      if (isTimeout) stats[k].timeout++;
      else stats[k].wrong++;
    }

    if (!isTimeout && pickTimes[k] !== null) {
      stats[k].totalTimeMs += pickTimes[k];
      stats[k].answeredCount++;
    }

    const streakText = stats[k].streak >= 2 ? ` · 🔥${stats[k].streak}連對` : '';
    p.querySelector('.team-score').textContent = `答對 ${correct[k]} 題${streakText}`;
    p.querySelector('.note').textContent =
      (isCorrect ? '✓ 答對！' : isTimeout ? '⏱ 逾時，正解：' : '✕ 答錯，正解：') +
      questions[k].solution;

    for (const b of p.querySelectorAll('button')) {
      const val = Number(b.textContent);
      b.classList.toggle('correct', val === questions[k].answer);
      if (!isCorrect && !isTimeout && val === picks[k]) b.classList.add('wrong');
    }
  });

  // Compute Rope Pull with 3-Streak Power Pull + Golden Round Double
  let pullMag = 0;
  let powerPull = false;
  const golden = isGoldenRound(round);
  if (dir !== 0) {
    const winIdx = dir < 0 ? 0 : 1;
    pullMag = 1;
    if (stats[winIdx].streak >= 3) {
      pullMag += 1;
      powerPull = true;
    }
    if (golden) pullMag *= 2;
    if (dir < 0) pullWins[0]++;
    else pullWins[1]++;
  } else {
    pullWins[2]++;
  }

  const delta = dir * pullMag;
  roundEntry.delta = delta;
  position += delta;
  history.push(roundEntry);

  const winner = position < 0 ? -1 : position > 0 ? 1 : 0;
  move(position, done, winner, {
    fast: isFastPhase(round),
    golden,
    blueStreak: stats[0].streak,
    orangeStreak: stats[1].streak,
    cpuBot: isCpuMode() ? battleMode : null,
    pullDir: dir,
    powerPull,
  });
  const location = updateMeter(position);

  if (powerPull || (golden && dir !== 0)) {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => tone(f, idx * 0.05, 0.22));
  }

  let pullNote = '本題打和，繩結不動';
  if (dir !== 0) {
    const winTeam = teams[Number(dir > 0)];
    const tag = golden && powerPull
      ? '🌟 黃金雙倍 ＋ 🔥 連勝爆氣！'
      : golden
        ? '🌟 黃金雙倍！'
        : powerPull
          ? '🔥 3 連對爆氣！'
          : '';
    pullNote = `${tag}${winTeam}拉近 ${pullMag} 格`;
  }

  $('result').textContent = done
    ? (winner === 0 ? '20 題完賽・雙方平手！' : `20 題完賽・${teams[Number(winner > 0)]}勝出！`) +
      ' 正在整理勝負對比…'
    : `${pullNote} · ${location}`;

  if (done) {
    $('round').textContent = `完場 · 共 ${TOTAL_ROUNDS} 題`;
    $('round').classList.remove('fast-mode', 'golden-mode');
    [440, 554, 659, 880].forEach((f, k) => tone(f, k * 0.11));
    revealTimer = setTimeout(() => showSummary(winner), 1150);
  } else if (round === PHASE1_ROUNDS) {
    revealTimer = setTimeout(triggerSpeedupTransition, REVEAL_MS);
  } else {
    revealTimer = setTimeout(nextRound, REVEAL_MS);
  }
}

function formatAvgSec(teamStat) {
  if (!teamStat.answeredCount) return '—';
  return `${(teamStat.totalTimeMs / teamStat.answeredCount / 1000).toFixed(1)} 秒`;
}

function pct(val, total) {
  return Math.round((val / total) * 100);
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function renderCompareRow(label, leftText, rightText, leftVal, rightVal, lowerIsBetter = false) {
  const hasNums = typeof leftVal === 'number' && typeof rightVal === 'number' && !Number.isNaN(leftVal) && !Number.isNaN(rightVal);
  let leftLead = false;
  let rightLead = false;
  if (hasNums && leftVal !== rightVal) {
    leftLead = lowerIsBetter ? leftVal < rightVal : leftVal > rightVal;
    rightLead = !leftLead;
  }
  const sum = hasNums && !lowerIsBetter ? leftVal + rightVal : 0;
  const leftBar = sum > 0 ? Math.round((leftVal / sum) * 100) : 50;
  const rightBar = sum > 0 ? 100 - leftBar : 50;

  return `
    <div class="cmp-row">
      <div class="cmp-val cmp-blue ${leftLead ? 'is-better' : ''}">${escapeHtml(leftText)}</div>
      <div class="cmp-mid">
        <span class="cmp-label">${escapeHtml(label)}</span>
        <div class="cmp-mini-bar" aria-hidden="true">
          <span class="cmp-bar-blue" style="width:${leftBar}%"></span>
          <span class="cmp-bar-orange" style="width:${rightBar}%"></span>
        </div>
      </div>
      <div class="cmp-val cmp-orange ${rightLead ? 'is-better' : ''}">${escapeHtml(rightText)}</div>
    </div>
  `;
}

function renderRoundDots(teamIndex) {
  const makeDots = (entries) =>
    entries
      .map((entry) => {
        const st = entry.results[teamIndex];
        const sym = st === 'correct' ? '✓' : st === 'timeout' ? '⏱' : '✕';
        const timeStr =
          st === 'timeout'
            ? '逾時'
            : `${(entry.times[teamIndex] / 1000).toFixed(1)} 秒`;
        const title = `第 ${entry.round} 題（${entry.golden ? '黃金×2・' : ''}${entry.fast ? '3秒' : '5秒'}）：${
          st === 'correct' ? '答對' : st === 'timeout' ? '逾時' : '答錯'
        }（${timeStr}）`;
        return `<span class="dot dot-${st} ${entry.golden ? 'dot-golden' : ''}" title="${escapeHtml(title)}">${sym}</span>`;
      })
      .join('');

  return `
    <div class="dots-row">
      <div class="dots-group">${makeDots(history.slice(0, PHASE1_ROUNDS))}</div>
      <span class="dots-divider" aria-hidden="true"></span>
      <div class="dots-group">${makeDots(history.slice(PHASE1_ROUNDS))}</div>
    </div>
  `;
}

function showSummary(winner) {
  phase = 'summary';
  clearTimers();

  $('panels').hidden = true;
  $('progressBar').hidden = true;
  $('replay').hidden = false;
  $('backSetup').hidden = false;

  const b = stats[0];
  const o = stats[1];
  const rightName = teams[1];
  const earnedStars = isCpuMode()
    ? (winner < 0 && b.correct >= 14 ? 3 : winner < 0 || b.correct >= 12 ? 2 : 1)
    : (Math.max(b.correct, o.correct) >= 16 ? 3 : Math.max(b.correct, o.correct) >= 12 ? 2 : 1);
  const topStreak = Math.max(b.bestStreak, o.bestStreak);
  window.MathParkProfile?.recordResult('tug', {
    addStars: earnedStars,
    won: isCpuMode() ? winner <= 0 : true,
    streak: topStreak
  });

  const margin = Math.abs(position);
  const blueModeLabel = modes[selectors[0].value] || '';
  const orangeModeLabel = modes[isCpuMode() ? selectors[0].value : selectors[1].value] || '';

  const themeClass = winner < 0 ? 'win-blue' : winner > 0 ? 'win-orange' : 'win-draw';
  const headline =
    winner < 0 ? '🏆 藍隊勝出！' : winner > 0 ? `🏆 ${rightName}勝出！` : '🤝 勢均力敵・雙方平手！';
  const subtitle =
    winner === 0
      ? `20 題完賽 · 藍隊 ${b.correct} 題 vs ${rightName} ${o.correct} 題，繩結正好停在中央`
      : `20 題完賽 · 藍隊 ${b.correct} 題 vs ${rightName} ${o.correct} 題（${teams[Number(winner > 0)]}淨勝 ${margin} 格）`;

  const verdict = $('stageVerdict');
  verdict.className = `stage-verdict ${themeClass}`;
  verdict.innerHTML = `<strong>${headline}</strong><span>藍隊 ${b.correct} : ${o.correct} ${escapeHtml(rightName)}${
    margin > 0 ? ` · ${escapeHtml(teams[Number(winner > 0)])}拉近 ${margin} 格` : ' · 繩結在中央'
  }</span>`;
  verdict.hidden = false;

  const totalCorrectSum = b.correct + o.correct;
  const blueShare = totalCorrectSum > 0 ? Math.round((b.correct / totalCorrectSum) * 100) : 50;
  const orangeShare = 100 - blueShare;
  const knotLeftPct = 50 + Math.tanh(position / 4.5) * 42;
  const ropeNote =
    position === 0
      ? '繩結最終停在中線（0 格）'
      : position < 0
        ? `← 繩結向藍隊方向拉近 ${margin} 格`
        : `繩結向${rightName}方向拉近 ${margin} 格 →`;

  const blueAvgMs = b.answeredCount ? b.totalTimeMs / b.answeredCount : NaN;
  const orangeAvgMs = o.answeredCount ? o.totalTimeMs / o.answeredCount : NaN;

  const blueBadge = winner < 0 ? '🏆 勝利隊伍' : winner > 0 ? '💪 再接再厲' : '🤝 平手';
  const orangeBadge = winner > 0 ? '🏆 勝利隊伍' : winner < 0 ? '💪 再接再厲' : '🤝 平手';

  const summary = $('summary');
  summary.className = `summary ${themeClass}`;
  summary.innerHTML = `
    <div class="summary-hero ${themeClass}">
      <div class="hero-kicker">20 題山巔拔河決戰 · 本場獲得 ${'★'.repeat(earnedStars)}</div>
      <h2>${escapeHtml(headline)}</h2>
      <p>${escapeHtml(subtitle)}</p>
    </div>

    <div class="summary-cards">
      <article class="team-card team-card-blue ${winner < 0 ? 'is-winner' : winner > 0 ? 'is-loser' : 'is-draw'}">
        <div class="team-card-top">
          <span class="status-pill">${blueBadge}</span>
          <span class="mode-pill">${escapeHtml(blueModeLabel)}</span>
        </div>
        <div class="team-card-main">
          <img src="blue.webp" alt="藍隊角色" class="team-avatar">
          <div>
            <h3>藍隊</h3>
            <div class="big-score">${b.correct}<small> / ${TOTAL_ROUNDS}</small></div>
            <div class="acc-line">正確率 ${pct(b.correct, TOTAL_ROUNDS)}%</div>
          </div>
        </div>
      </article>

      <div class="vs-badge" aria-hidden="true">VS</div>

      <article class="team-card team-card-orange ${winner > 0 ? 'is-winner' : winner < 0 ? 'is-loser' : 'is-draw'}">
        <div class="team-card-top">
          <span class="status-pill">${orangeBadge}</span>
          <span class="mode-pill">${escapeHtml(orangeModeLabel)}</span>
        </div>
        <div class="team-card-main">
          <img src="orange.webp" alt="${escapeHtml(rightName)}角色" class="team-avatar">
          <div>
            <h3>${escapeHtml(rightName)}</h3>
            <div class="big-score">${o.correct}<small> / ${TOTAL_ROUNDS}</small></div>
            <div class="acc-line">正確率 ${pct(o.correct, TOTAL_ROUNDS)}%</div>
          </div>
        </div>
      </article>
    </div>

    <div class="rope-summary-box">
      <div class="rope-summary-head">
        <strong class="txt-blue">藍隊佔比 ${blueShare}%</strong>
        <span>${escapeHtml(ropeNote)}</span>
        <strong class="txt-orange">${escapeHtml(rightName)}佔比 ${orangeShare}%</strong>
      </div>
      <div class="rope-summary-bar" aria-label="${escapeHtml(ropeNote)}">
        <div class="rope-fill-blue" style="width:${blueShare}%"></div>
        <div class="rope-fill-orange" style="width:${orangeShare}%"></div>
        <span class="rope-midline" title="中線"></span>
        <span class="rope-knot-pin" style="left:${knotLeftPct}%" title="最終繩結位置">🎀</span>
      </div>
    </div>

    <div class="compare-table" aria-label="兩隊詳細數據對比">
      <div class="cmp-header">
        <span class="txt-blue">藍隊數據</span>
        <span>雙隊勝負對比項目</span>
        <span class="txt-orange">${escapeHtml(rightName)}數據</span>
      </div>
      ${renderCompareRow('總答對題數', `${b.correct} / ${TOTAL_ROUNDS} 題`, `${o.correct} / ${TOTAL_ROUNDS} 題`, b.correct, o.correct)}
      ${renderCompareRow('前 10 題（5 秒限時）', `${b.phase1Correct} / ${PHASE1_ROUNDS} 題`, `${o.phase1Correct} / ${PHASE1_ROUNDS} 題`, b.phase1Correct, o.phase1Correct)}
      ${renderCompareRow('後 10 題（⚡ 3 秒加速）', `${b.phase2Correct} / ${TOTAL_ROUNDS - PHASE1_ROUNDS} 題`, `${o.phase2Correct} / ${TOTAL_ROUNDS - PHASE1_ROUNDS} 題`, b.phase2Correct, o.phase2Correct)}
      ${renderCompareRow('答錯 ／ 逾時', `錯 ${b.wrong} · 逾時 ${b.timeout}`, `錯 ${o.wrong} · 逾時 ${o.timeout}`, b.wrong + b.timeout, o.wrong + o.timeout, true)}
      ${renderCompareRow('平均答題速度', formatAvgSec(b), formatAvgSec(o), blueAvgMs, orangeAvgMs, true)}
      ${renderCompareRow('最長連對紀錄', `${b.bestStreak} 連對`, `${o.bestStreak} 連對`, b.bestStreak, o.bestStreak)}
      ${renderCompareRow(`贏出回合數（打和 ${pullWins[2]} 題）`, `${pullWins[0]} 次`, `${pullWins[1]} 次`, pullWins[0], pullWins[1])}
    </div>

    <div class="round-history" aria-label="20 題逐題走勢對比">
      <div class="history-head">
        <strong>20 題逐題對比走勢</strong>
        <div class="history-zones">
          <span>第 1–10 題（5 秒）</span>
          <span class="zone-fast">⚡ 第 11–20 題（3 秒）</span>
        </div>
      </div>
      <div class="history-grid">
        <span class="history-team txt-blue">藍隊</span>
        ${renderRoundDots(0)}
        <span class="history-team txt-orange">${escapeHtml(rightName)}</span>
        ${renderRoundDots(1)}
      </div>
      <div class="history-legend">
        <span><i class="dot dot-correct">✓</i> 答對</span>
        <span><i class="dot dot-wrong">✕</i> 答錯</span>
        <span><i class="dot dot-timeout">⏱</i> 逾時</span>
      </div>
    </div>
  `;

  summary.hidden = false;
  $('result').textContent = subtitle;
  $('replay').focus();
}

function startMatch() {
  clearTimers();
  round = 0;
  position = 0;
  correct = [0, 0];
  prevPrompts = ['', ''];
  stats = [createTeamStats(), createTeamStats()];
  history = [];
  pullWins = [0, 0, 0];
  done = false;

  syncBattleModeUI();
  move(0, false, 0, {
    fast: false,
    golden: false,
    blueStreak: 0,
    orangeStreak: 0,
    cpuBot: isCpuMode() ? battleMode : null
  });
  updateMeter(0);

  $('phaseBanner').hidden = true;
  $('stageVerdict').hidden = true;
  $('summary').hidden = true;
  $('panels').hidden = false;
  $('progressBar').hidden = false;
  $('setup').hidden = true;
  $('match').hidden = false;
  nextRound();
}

function returnToSetup() {
  clearTimers();
  phase = 'setup';
  done = false;
  correct = [0, 0];
  position = 0;

  move(0, false, 0, {
    fast: false,
    golden: false,
    blueStreak: 0,
    orangeStreak: 0,
    cpuBot: isCpuMode() ? battleMode : null
  });
  updateMeter(0);
  syncBattleModeUI();
  $('round').classList.remove('fast-mode', 'golden-mode');
  $('phaseBanner').hidden = true;
  $('stageVerdict').hidden = true;
  $('summary').hidden = true;
  $('match').hidden = true;
  $('setup').hidden = false;
  $('start').focus();
}

$('start').onclick = startMatch;
$('replay').onclick = startMatch;
$('backSetup').onclick = returnToSetup;
syncBattleModeUI();

// Keyboard 1 / 2 / 3 quick answer for Blue team
document.addEventListener('keydown', (e) => {
  if (phase !== 'answer' || picks[0] !== null || e.repeat) return;
  if (e.key === '1' || e.key === '2' || e.key === '3') {
    const val = questions[0]?.choices?.[Number(e.key) - 1];
    if (val !== undefined) submit(0, val);
  }
});

// Background tabs must not silently play or expire rounds while the class is away.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (phase === 'answer') pausedRemainingMs = Math.max(200, deadline - performance.now());
    clearTimers();
    return;
  }
  if (phase === 'answer') {
    const now = performance.now();
    const rem = pausedRemainingMs || currentRoundMs;
    deadline = now + rem;
    roundStartedAt = deadline - currentRoundMs;
    pausedRemainingMs = 0;
    tick();
    if (phase === 'answer') {
      timer = setInterval(tick, 50);
      if (isCpuMode() && picks[1] === null) scheduleCpuAnswer(rem);
    }
  } else if (phase === 'reveal') {
    if (done) {
      const winner = position < 0 ? -1 : position > 0 ? 1 : 0;
      revealTimer = setTimeout(() => showSummary(winner), 600);
    } else if (round === PHASE1_ROUNDS) {
      revealTimer = setTimeout(triggerSpeedupTransition, 600);
    } else {
      revealTimer = setTimeout(nextRound, REVEAL_MS);
    }
  } else if (phase === 'speedup') {
    phaseTimer = setTimeout(() => {
      $('phaseBanner').hidden = true;
      nextRound();
    }, 1000);
  }
});
