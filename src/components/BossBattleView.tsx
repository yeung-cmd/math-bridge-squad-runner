import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { BossWeakpointQuestion, QuestionModeConfig, QuestionModeId, WeaponInfo } from '../types/game';
import { generateBossWeakpointQuestions } from '../utils/questionGenerator';
import { soundFX } from '../utils/sound';
import { Crosshair, Flame } from 'lucide-react';

interface Props {
  modeId: QuestionModeId;
  modeConfig: QuestionModeConfig;
  troops: number;
  weapon: WeaponInfo;
  hp: number;
  armed: boolean;
  paused: boolean;
  onHp: (value: number) => void;
  onBossHit: (isCrit: boolean) => void;
  onFinishBattle: (victory: boolean, bonus: number) => void;
}

const QUESTION_SECONDS = 8;

export function BossBattleView({
  modeId,
  modeConfig,
  troops,
  weapon,
  hp,
  armed,
  paused,
  onHp,
  onBossHit,
  onFinishBattle
}: Props) {
  const questions = useMemo<BossWeakpointQuestion[]>(
    () => generateBossWeakpointQuestions(modeId, 3),
    [modeId]
  );

  const [qIndex, setQIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(QUESTION_SECONDS);
  const [phase, setPhase] = useState<'AIM' | 'RESOLVE' | 'SETTLING'>('AIM');
  const [banner, setBanner] = useState<string>('鎖定發光弱點核，親手開炮轟爆巨獸！');
  const [pickedOption, setPickedOption] = useState<number | null>(null);
  const [critHits, setCritHits] = useState(0);

  const hpRef = useRef(hp);
  hpRef.current = hp;
  const critRef = useRef(0);
  const settledRef = useRef(false);

  const currentQ = questions[qIndex] ?? questions[0];
  const firepower = Math.round(troops * 32 * weapon.multiplier);

  const triggerFinish = useCallback(
    (remainingHp: number, totalCrits: number) => {
      if (settledRef.current) return;
      settledRef.current = true;
      setPhase('SETTLING');
      const victory = remainingHp === 0 || (armed && totalCrits >= 1) || firepower >= modeConfig.bossMaxHp * 0.75;
      if (victory) soundFX.playVictoryFanfare();
      else soundFX.playOops();
      const bonus = Math.round(firepower * (remainingHp === 0 ? 0.55 : 0.35) + totalCrits * 160);
      setBanner(victory ? '💥 轟爆成功！巨獸瓦解！' : '🔥 最後一輪齊射！');
      window.setTimeout(() => {
        onFinishBattle(victory, bonus);
      }, 900);
    },
    [armed, firepower, modeConfig.bossMaxHp, onFinishBattle]
  );

  const resolvePick = useCallback(
    (chosen: number | null) => {
      if (phase !== 'AIM' || paused || settledRef.current) return;
      setPhase('RESOLVE');
      setPickedOption(chosen);
      const isCrit = chosen !== null && chosen === currentQ.correctAnswer;

      let damage = 0;
      if (isCrit) {
        const nextCrits = critRef.current + 1;
        critRef.current = nextCrits;
        setCritHits(nextCrits);
        damage = Math.max(Math.ceil(modeConfig.bossMaxHp / 3), Math.round(firepower * 0.45));
        soundFX.playComboFever();
        soundFX.playShotgunBurst();
        setBanner(`💥 弱點暴擊！重創巨獸 −${damage} 耐力！`);
      } else {
        damage = armed ? Math.max(40, Math.round(modeConfig.bossMaxHp * 0.12)) : 20;
        soundFX.playOops();
        setBanner(`${chosen === null ? '⏱ 逾時' : '偏差'}！正解 ${currentQ.correctAnswer} · 軍團掩護 −${damage}`);
      }

      const nextHp = Math.max(0, hpRef.current - damage);
      hpRef.current = nextHp;
      onHp(nextHp);
      onBossHit(isCrit);

      window.setTimeout(() => {
        if (nextHp === 0 || qIndex + 1 >= questions.length) {
          triggerFinish(nextHp, critRef.current);
        } else {
          setQIndex((idx) => idx + 1);
          setPickedOption(null);
          setSecondsLeft(QUESTION_SECONDS);
          setBanner('鎖定下一個發光弱點核！');
          setPhase('AIM');
        }
      }, 850);
    },
    [armed, currentQ, firepower, modeConfig.bossMaxHp, onBossHit, onHp, paused, phase, qIndex, questions.length, triggerFinish]
  );

  // Countdown respects paused state
  useEffect(() => {
    if (paused || phase !== 'AIM') return;
    let last = performance.now();
    let handle = 0;
    const tick = (now: number) => {
      const dt = document.hidden ? 0 : Math.min(0.1, (now - last) / 1000);
      last = now;
      setSecondsLeft((prev) => {
        const next = Math.max(0, prev - dt);
        if (next === 0) {
          resolvePick(null);
        }
        return next;
      });
      handle = requestAnimationFrame(tick);
    };
    handle = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(handle);
  }, [paused, phase, resolvePick]);

  // Keyboard 1 / 2 / 3 quick fire
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (paused || phase !== 'AIM' || e.repeat) return;
      if (e.key === '1' || e.key === '2' || e.key === '3') {
        const opt = currentQ.options[Number(e.key) - 1];
        if (opt !== undefined) resolvePick(opt);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [currentQ, paused, phase, resolvePick]);

  return (
    <div className="legion-question boss-panel">
      <div className="legion-meta">
        <span className="inline-flex items-center gap-1 text-amber-300">
          <Crosshair size={14} aria-hidden="true" /> 弱點核 {Math.min(qIndex + 1, 3)}／3 · 暴擊 {critHits}
        </span>
        <span>
          {modeConfig.bossName} · {hp}／{modeConfig.bossMaxHp}
        </span>
      </div>

      <progress className="boss-hp-bar" aria-label="首領耐力" max={modeConfig.bossMaxHp} value={hp} />

      <div className="boss-prompt-row">
        <h2 aria-live="polite">{currentQ.prompt}</h2>
        <span className="boss-timer-pill">{secondsLeft.toFixed(1)}s</span>
      </div>

      <div className="boss-cores" role="group" aria-label="弱點核心選項">
        {currentQ.options.map((opt, idx) => {
          const isPicked = pickedOption === opt;
          const isRight = phase !== 'AIM' && opt === currentQ.correctAnswer;
          const isWrong = phase !== 'AIM' && isPicked && opt !== currentQ.correctAnswer;
          return (
            <button
              key={`${currentQ.id}-${idx}`}
              type="button"
              disabled={paused || phase !== 'AIM'}
              onClick={() => resolvePick(opt)}
              className={`boss-core-btn ${isRight ? 'core-hit' : isWrong ? 'core-miss' : ''}`}
              aria-label={`弱點核 ${idx + 1}：${opt}`}
            >
              <small>弱點 {idx + 1}</small>
              <strong>{opt}</strong>
            </button>
          );
        })}
      </div>

      <p className="boss-banner" role="status">
        <Flame size={13} className="inline mr-1 text-amber-300" aria-hidden="true" />
        {banner}
      </p>
    </div>
  );
}
