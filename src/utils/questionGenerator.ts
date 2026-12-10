import { BossWeakpointQuestion, QuestionItem, QuestionModeConfig, QuestionModeId, WeaponInfo } from '../types/game';

export const WEAPON_TIERS: WeaponInfo[] = [
  {
    tier: 1,
    name: '新手長矛',
    multiplier: 1.0,
    minCorrect: 0,
    color: '#38BDF8',
    projectileColor: '#7DD3FC',
    description: '基礎近戰長矛，穩定推進戰線'
  },
  {
    tier: 2,
    name: '輕型步槍',
    multiplier: 1.5,
    minCorrect: 4,
    color: '#4ADE80',
    projectileColor: '#86EFAC',
    description: '精準點射步槍，火力提升 1.5 倍'
  },
  {
    tier: 3,
    name: '重裝散彈槍',
    multiplier: 2.5,
    minCorrect: 8,
    color: '#FB923C',
    projectileColor: '#FDBA74',
    description: '扇形高爆散彈，火力提升 2.5 倍'
  },
  {
    tier: 4,
    name: '雙管機關槍',
    multiplier: 4.0,
    minCorrect: 13,
    color: '#F43F5E',
    projectileColor: '#FDA4AF',
    description: '高速連射壓制，火力提升 4.0 倍'
  },
  {
    tier: 5,
    name: '雷霆激光砲',
    multiplier: 6.0,
    minCorrect: 18,
    color: '#A855F7',
    projectileColor: '#E9D5FF',
    description: '終極貫穿激光，火力提升 6.0 倍'
  }
];

export const QUESTION_MODES: Record<QuestionModeId, QuestionModeConfig> = {
  ADD_20: {
    id: 'ADD_20',
    title: '20 以內加法',
    shortTitle: '20 以內加法',
    subtitle: '不進位、湊十、進位及找出缺少的加數',
    rangeLabel: '和數 ≤ 20',
    badgeColor: '#10B981',
    initialTroops: 14,
    baseRewardTroops: 3,
    penaltyTroops: 3,
    timeLimitSeconds: 60,
    bossName: '巨型鐵甲守衛',
    bossMaxHp: 600
  },
  SUB_20: {
    id: 'SUB_20',
    title: '20 以內減法',
    shortTitle: '20 以內減法',
    subtitle: '不退位、退位減法及找出缺少的數',
    rangeLabel: '被減數 ≤ 20',
    badgeColor: '#06B6D4',
    initialTroops: 14,
    baseRewardTroops: 3,
    penaltyTroops: 3,
    timeLimitSeconds: 60,
    bossName: '深淵寒冰巨蠍',
    bossMaxHp: 700
  },
  ADD_50: {
    id: 'ADD_50',
    title: '50 以內加法',
    shortTitle: '50 以內加法',
    subtitle: '和數 21 至 50，練習加法和找出缺少的加數',
    rangeLabel: '和數 ≤ 50',
    badgeColor: '#3B82F6',
    initialTroops: 16,
    baseRewardTroops: 4,
    penaltyTroops: 4,
    timeLimitSeconds: 60,
    bossName: '深海重砲巨蟹',
    bossMaxHp: 850
  },
  MIXED_50: {
    id: 'MIXED_50',
    title: '50 以內加減混合',
    shortTitle: '50 以內加減',
    subtitle: '加法與減法交替出題，訓練靈活轉腦與進退位',
    rangeLabel: '50 以內加減',
    badgeColor: '#14B8A6',
    initialTroops: 16,
    baseRewardTroops: 4,
    penaltyTroops: 4,
    timeLimitSeconds: 65,
    bossName: '雷霆暴龍機甲',
    bossMaxHp: 950
  },
  ADD_100: {
    id: 'ADD_100',
    title: '100 以內加法',
    shortTitle: '100 以內加法',
    subtitle: '和數 51 至 100，練習兩位數加法和找出缺少的加數',
    rangeLabel: '和數 ≤ 100',
    badgeColor: '#F59E0B',
    initialTroops: 18,
    baseRewardTroops: 5,
    penaltyTroops: 4,
    timeLimitSeconds: 75,
    bossName: '烈焰鋼鐵巨龍',
    bossMaxHp: 1100
  },
  NUMBER_SENSE: {
    id: 'NUMBER_SENSE',
    title: '基礎數感訓練',
    shortTitle: '前後數與數感',
    subtitle: '找前後數和缺數，練習跨十及每次加 2',
    rangeLabel: '30 以內',
    badgeColor: '#EC4899',
    initialTroops: 14,
    baseRewardTroops: 2,
    penaltyTroops: 2,
    timeLimitSeconds: 60,
    bossName: '迷宮岩石領主',
    bossMaxHp: 550
  },
  MULTIPLY_DIGITS: {
    id: 'MULTIPLY_DIGITS',
    title: '乘法表挑戰（2–9）',
    shortTitle: '2–9 乘法',
    subtitle: '練習求積和找出缺少的因數',
    rangeLabel: '2–9 × 2–9',
    badgeColor: '#8B5CF6',
    initialTroops: 16,
    baseRewardTroops: 4,
    penaltyTroops: 3,
    timeLimitSeconds: 60,
    bossName: '乘法魔王',
    bossMaxHp: 900
  }
};

type MathQuestion = Pick<QuestionItem, 'prompt' | 'numA' | 'numB' | 'operator' | 'correctAnswer' | 'wrongAnswer' | 'solution'>;
type AdditionMode = 'ADD_20' | 'ADD_50' | 'ADD_100';
type AdditionSkill = 'no-carry' | 'make-ten' | 'carry';

function shuffle<T>(items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

function pickDistractor(answer: number, max: number, candidates: number[]): number {
  const useful = [...new Set(candidates)].filter(value => value >= 0 && value <= max && value !== answer);
  return shuffle(useful)[0] ?? (answer < max ? answer + 1 : answer - 1);
}

const ADDITION_RANGES: Record<AdditionMode, [number, number]> = {
  ADD_20: [4, 20],
  ADD_50: [21, 50],
  ADD_100: [51, 100]
};

function additionDeck(mode: AdditionMode, skill: AdditionSkill): MathQuestion[] {
  const [min, max] = ADDITION_RANGES[mode];
  const cards: MathQuestion[] = [];
  for (let a = 1; a < max; a++) {
    for (let b = a; a + b <= max; b++) {
      const sum = a + b;
      const units = a % 10 + b % 10;
      const kind = units < 10 ? 'no-carry' : units === 10 ? 'make-ten' : 'carry';
      if (sum < min || kind !== skill) continue;
      if (mode === 'ADD_100' && (a < 10 || b < 10)) continue;
      const [numA, numB] = Math.random() < .5 ? [a, b] : [b, a];
      const distractors = units >= 10 ? [sum - 10, sum - 1, sum + 1] : [sum + 10, sum - 1, sum + 1];
      cards.push({
        prompt: `${numA} ＋ ${numB} ＝ ？`,
        numA, numB, operator: '+', correctAnswer: sum,
        solution: `${numA} ＋ ${numB} ＝ ${sum}`,
        wrongAnswer: pickDistractor(sum, max, distractors)
      });
    }
  }
  return shuffle(cards);
}

function additionQuestions(mode: AdditionMode, count: number): MathQuestion[] {
  const skills: AdditionSkill[] = ['no-carry', 'make-ten', 'carry'];
  const decks = skills.map(skill => additionDeck(mode, skill));
  const questions: MathQuestion[] = [];

  for (let i = 0; i < count; i++) {
    const progress = i / count;
    // 先練免進位，再湊成整十，最後練個位相加超過十。
    const skill = progress < .30 ? 0 : progress < .55 ? 1 : 2;
    if (!decks[skill].length) decks[skill] = additionDeck(mode, skills[skill]);
    const deck = decks[skill];
    const warmup = mode === 'ADD_20' && progress < .15
      ? deck.findIndex(card => card.correctAnswer <= 10)
      : -1;
    const card = warmup >= 0 ? deck.splice(warmup, 1)[0] : deck.pop()!;
    if (i >= 3 && i % 3 === 0) {
      const a = card.numA!, b = card.numB!, sum = a + b;
      const blankFirst = Math.random() < .5;
      const known = blankFirst ? b : a;
      const missing = blankFirst ? a : b;
      questions.push({
        ...card,
        prompt: blankFirst ? `□ ＋ ${known} ＝ ${sum}` : `${known} ＋ □ ＝ ${sum}`,
        correctAnswer: missing,
        wrongAnswer: pickDistractor(missing, ADDITION_RANGES[mode][1], [missing - 1, missing + 1, known]),
        solution: `${sum} − ${known} ＝ ${missing}`
      });
    } else {
      questions.push(card);
    }
  }
  return questions;
}

function numberSenseQuestions(count: number): MathQuestion[] {
  const patterns = [
    (n: number) => ({ prompt: `${n} 前面一個數是？`, answer: n - 1, errors: [n, n + 1], solution: `${n} − 1 ＝ ${n - 1}` }),
    (n: number) => ({ prompt: `${n} 後面一個數是？`, answer: n + 1, errors: [n, n - 1], solution: `${n} ＋ 1 ＝ ${n + 1}` }),
    (n: number) => ({ prompt: `${n - 1}、□、${n + 1}`, answer: n, errors: [n - 1, n + 1], solution: `${n - 1}、${n}、${n + 1}` }),
    (n: number) => ({ prompt: `${n - 2}、${n}、□、${n + 4}`, answer: n + 2, errors: [n + 1, n + 3], solution: `每次加 2，${n} ＋ 2 ＝ ${n + 2}` }),
    (n: number) => ({ prompt: `比 ${n} 小 2 的數是？`, answer: n - 2, errors: [n - 1, n + 2], solution: `${n} − 2 ＝ ${n - 2}` })
  ];
  const early = patterns.map(() => shuffle([3, 4, 5, 6, 7, 8]));
  // 把整十附近的數排在每款題型的第二輪，檢查跨十及數序。
  const acrossTen = [[10, 20], [9, 19], [10, 20], [9, 19], [11, 21]];
  const later = acrossTen.map(values => shuffle([12, 15, 23, 24, 26]).concat(shuffle(values)));
  const questions: MathQuestion[] = [];

  while (questions.length < count) {
    for (const type of shuffle([0, 1, 2, 3, 4])) {
      if (questions.length >= count) break;
      const primary = questions.length < 5 ? early[type] : later[type];
      const secondary = primary === early[type] ? later[type] : early[type];
      const n = primary.pop() ?? secondary.pop() ?? 3 + Math.floor(Math.random() * 26);
      const { prompt, answer, errors, solution } = patterns[type](n);
      questions.push({ prompt, solution, correctAnswer: answer, wrongAnswer: pickDistractor(answer, 30, errors) });
    }
  }
  return questions;
}

function multiplicationQuestions(count: number): MathQuestion[] {
  const factors = [2, 3, 4, 5, 6, 7, 8, 9];
  const decks = factors.map(a => shuffle(factors.filter(b => b >= a)));
  const questions: MathQuestion[] = [];
  while (questions.length < count) {
    // 每輪覆蓋八個乘數，再抽取其他配對。交換因數也視為同一道題。
    for (const i of shuffle(factors.map((_, index) => index))) {
      if (questions.length >= count) break;
      const a = factors[i];
      const b = decks[i].pop();
      if (b === undefined) continue;
      const [numA, numB] = Math.random() < .5 ? [a, b] : [b, a];
      const answer = a * b;
      const missingFactor = questions.length >= 3 && questions.length % 3 === 0;
      const adjacent = [
        ...(a > 2 ? [(a - 1) * b] : []),
        ...(b > 2 ? [a * (b - 1)] : []),
        ...(a < 9 ? [(a + 1) * b] : []),
        ...(b < 9 ? [a * (b + 1)] : [])
      ];
      questions.push({
        prompt: missingFactor ? `${numA} × □ ＝ ${answer}` : `${numA} × ${numB} ＝ ？`,
        solution: `${numA} × ${numB} ＝ ${answer}`,
        numA, numB, operator: '×', correctAnswer: missingFactor ? numB : answer,
        wrongAnswer: missingFactor
          ? pickDistractor(numB, 9, [numB > 2 ? numB - 1 : 3, numB < 9 ? numB + 1 : 8])
          : pickDistractor(answer, 81, adjacent)
      });
    }
    if (decks.every(deck => deck.length === 0)) {
      factors.forEach((a, i) => decks[i] = shuffle(factors.filter(b => b >= a)));
    }
  }
  return questions;
}

function subtractionDeck(maxNum: number, borrow: boolean): MathQuestion[] {
  const cards: MathQuestion[] = [];
  const minA = maxNum <= 20 ? 4 : 15;
  for (let a = minA; a <= maxNum; a++) {
    for (let b = 1; b < a; b++) {
      const diff = a - b;
      const isBorrow = (a % 10) < (b % 10);
      if (isBorrow !== borrow) continue;
      if (maxNum > 20 && diff < 3) continue;
      const distractors = isBorrow
        ? [diff + 10, diff - 1, diff + 1, diff + 2]
        : [diff + 1, diff - 1, diff + 2, Math.max(0, diff - 2)];
      cards.push({
        prompt: `${a} − ${b} ＝ ？`,
        numA: a,
        numB: b,
        operator: '-',
        correctAnswer: diff,
        solution: `${a} − ${b} ＝ ${diff}`,
        wrongAnswer: pickDistractor(diff, maxNum, distractors)
      });
    }
  }
  return shuffle(cards);
}

function subtractionQuestions(maxNum: number, count: number): MathQuestion[] {
  let noBorrow = subtractionDeck(maxNum, false);
  let withBorrow = subtractionDeck(maxNum, true);
  const questions: MathQuestion[] = [];

  for (let i = 0; i < count; i++) {
    const progress = i / count;
    const useBorrow = progress >= 0.35;
    if (useBorrow && !withBorrow.length) withBorrow = subtractionDeck(maxNum, true);
    if (!useBorrow && !noBorrow.length) noBorrow = subtractionDeck(maxNum, false);
    const card = (useBorrow ? withBorrow.pop() : noBorrow.pop()) ?? subtractionDeck(maxNum, false)[0];

    if (i >= 4 && i % 4 === 0 && card.numA && card.numB) {
      const a = card.numA;
      const b = card.numB;
      const diff = a - b;
      questions.push({
        ...card,
        prompt: `${a} − □ ＝ ${diff}`,
        correctAnswer: b,
        wrongAnswer: pickDistractor(b, maxNum, [b - 1, b + 1, b + 2, diff]),
        solution: `${a} − ${diff} ＝ ${b}`
      });
    } else {
      questions.push(card);
    }
  }
  return questions;
}

function mixedQuestions(maxNum: number, count: number): MathQuestion[] {
  const addCount = Math.ceil(count / 2);
  const subCount = Math.floor(count / 2);
  const adds = additionQuestions('ADD_50', addCount);
  const subs = subtractionQuestions(maxNum, subCount);
  const mixed: MathQuestion[] = [];
  for (let i = 0; i < count; i++) {
    const item = i % 2 === 0 ? adds.shift() : subs.shift();
    if (item) mixed.push(item);
    else if (adds.length) mixed.push(adds.shift()!);
    else if (subs.length) mixed.push(subs.shift()!);
  }
  return mixed;
}

export const QUESTIONS_PER_LEVEL = 20;

export function generateQuestionSet(modeId: QuestionModeId, totalQuestions = QUESTIONS_PER_LEVEL): QuestionItem[] {
  const config = QUESTION_MODES[modeId];
  const cards = modeId === 'NUMBER_SENSE' ? numberSenseQuestions(totalQuestions)
    : modeId === 'MULTIPLY_DIGITS' ? multiplicationQuestions(totalQuestions)
    : modeId === 'SUB_20' ? subtractionQuestions(20, totalQuestions)
    : modeId === 'MIXED_50' ? mixedQuestions(50, totalQuestions)
    : additionQuestions(modeId, totalQuestions);
  return cards.map((card, index) => {
    const correctLane = Math.random() < .5 ? 'LEFT' : 'RIGHT';
    return {
      ...card,
      id: index + 1,
      index: index + 1,
      leftOption: correctLane === 'LEFT' ? card.correctAnswer : card.wrongAnswer,
      rightOption: correctLane === 'RIGHT' ? card.correctAnswer : card.wrongAnswer,
      correctLane,
      rewardTroops: config.baseRewardTroops,
      penaltyTroops: config.penaltyTroops
    };
  });
}

export function generateBossWeakpointQuestions(modeId: QuestionModeId, count = 3): BossWeakpointQuestion[] {
  const set = generateQuestionSet(modeId, Math.max(count, 6)).slice(0, count);
  const maxBound = modeId === 'ADD_100' ? 100 : modeId === 'MULTIPLY_DIGITS' ? 81 : modeId === 'ADD_50' || modeId === 'MIXED_50' ? 50 : 30;
  return set.map((q, idx) => {
    const opts = new Set<number>([q.correctAnswer]);
    if (q.wrongAnswer !== q.correctAnswer && q.wrongAnswer >= 0) {
      opts.add(q.wrongAnswer);
    }
    const offsets = shuffle([1, -1, 2, -2, 3, -3, 10, -10, 4, -4, 5]);
    for (const off of offsets) {
      if (opts.size >= 3) break;
      const cand = q.correctAnswer + off;
      if (cand >= 0 && cand <= maxBound + 10) opts.add(cand);
    }
    let fallback = 1;
    while (opts.size < 3) {
      if (!opts.has(fallback)) opts.add(fallback);
      fallback += 1;
    }
    const shuffledOpts = shuffle(Array.from(opts).slice(0, 3)) as [number, number, number];
    return {
      id: idx + 1,
      prompt: q.prompt,
      options: shuffledOpts,
      correctAnswer: q.correctAnswer,
      solution: q.solution ?? `${q.prompt} 答案：${q.correctAnswer}`
    };
  });
}


export function getWeaponForCorrectCount(correctCount: number): WeaponInfo {
  let active = WEAPON_TIERS[0];
  for (const tier of WEAPON_TIERS) {
    if (correctCount >= tier.minCorrect) {
      active = tier;
    }
  }
  return active;
}
