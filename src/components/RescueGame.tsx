import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, BatteryCharging, PawPrint, CheckCircle2, CircleX, Pause, RadioTower, Shield, Zap, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { SettingsScreen } from './SettingsScreen';
import { PauseModal } from './PauseModal';
import { QuestionItem, QuestionModeId } from '../types/game';
import { generateQuestionSet, QUESTION_MODES } from '../utils/questionGenerator';
import { soundFX } from '../utils/sound';
import { createRescuePainter, prepareArena, REWARD_TILES, SCENE_HEIGHT, SCENE_WIDTH, STARTING_ROBOTS } from '../utils/rescueScene';
import { addReinforcements, createDefense, Defense, launchVolley, MAX_SHIELD, updateDefense } from '../utils/rescueDefense';
import './rescue.css';

const QUESTION_COUNT = 10;
const READY_MS = 3000;
const ANSWER_LOCK_MS = 360;
const FEEDBACK_MS = 1350;
const TOWER_MS = 1700;

type Lane = -1 | 0 | 1;
type Result = 'correct' | 'wrong' | 'timeout';
type Phase = 'ready' | 'question' | 'finish' | 'tower' | 'summary';

interface Answer {
  question: QuestionItem;
  chosen: number | null;
  result: Result;
}

interface RunState {
  phase: Phase;
  phaseMs: number;
  elapsed: number;
  feedbackMs: number;
  targetLane: Lane;
  index: number;
  lane: number;
  selected: Lane;

  energy: number;
  correct: number;

  records: Answer[];
  defense: Defense;
  reinforcements: number;
}

function makeRun(seconds: number): RunState {
  return { phase: 'ready', phaseMs: 0, elapsed: 0, feedbackMs: 0, targetLane: 0, index: 0, lane: 0, selected: 0, energy: 0, correct: 0, records: [], defense: createDefense(seconds), reinforcements: 0 };
}

export default function RescueGame({ onChooseGame }: { onChooseGame: () => void }) {
  const [mode, setMode] = useState<QuestionModeId>('ADD_20');
  const [seconds, setSeconds] = useState(8);
  const [muted, setMuted] = useState(false);
  const [autoAdvance, setAutoAdvance] = useState(false);
  const [mission, setMission] = useState<{ id: number; questions: QuestionItem[] } | null>(null);

  const toggleMute = () => {
    soundFX.setMuted(!muted);
    setMuted(!muted);
  };

  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const start = async () => {
    if (loading) return;
    setLoading(true);
    setLoadError(false);
    try {
      await prepareArena();
    } catch {
      setLoading(false);
      setLoadError(true);
      return;
    }
    setLoading(false);
    soundFX.setMuted(muted);
    soundFX.playLaneSelect();
    setMission({ id: (mission?.id ?? 0) + 1, questions: generateQuestionSet(mode, QUESTION_COUNT) });
  };

  if (!mission) {
    return (
      <><SettingsScreen game="rescue" starting={loading} onChooseGame={onChooseGame} selectedMode={mode} onSelectMode={setMode}
        questionDuration={seconds} onDurationChange={setSeconds} muted={muted} onToggleMute={toggleMute}
        autoAdvance={autoAdvance} onToggleAutoAdvance={() => setAutoAdvance(value => !value)} onStart={start} />{loadError && <p role="alert" className="text-center text-amber-200">場景載入失敗，請再按「開始遊戲」。</p>}</>
    );
  }

  return (
    <RescueRun key={mission.id} questions={mission.questions} seconds={seconds} mode={mode} autoAdvance={autoAdvance}
      muted={muted} onToggleMute={toggleMute} onSettings={() => setMission(null)} onRestart={start} />
  );
}

interface RunProps {
  questions: QuestionItem[];
  seconds: number;
  mode: QuestionModeId;
  autoAdvance: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onSettings: () => void;
  onRestart: () => void;
}

function RescueRun({ questions, seconds, mode, autoAdvance, muted, onToggleMute, onSettings, onRestart }: RunProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const painter = useRef<ReturnType<typeof createRescuePainter> | null>(null);
  const [initialRun] = useState(() => makeRun(seconds));
  const run = useRef(initialRun);
  const pausedRef = useRef(false);
  const swipe = useRef<{ pointer: number; start: number } | null>(null);
  const [paused, setPaused] = useState(false);
  const readView = () => {
    const { defense, ...state } = run.current;
    return { ...state, shield: defense.shield, incoming: defense.drones.length, disabled: defense.disabled };
  };
  const [view, setView] = useState(readView);
  const updateView = () => setView(readView());
  const limit = seconds * 1000;
  const question = questions[view.index];
  const latest = view.feedbackMs > 0 ? view.records.at(-1) : undefined;
  const layers = Math.ceil(view.correct / 2);

  function pause(next: boolean) {
    if (run.current.phase === 'summary') return;
    pausedRef.current = next;
    setPaused(next);
  }

  function finishQuestion(timeout: boolean) {
    const state = run.current;
    if (state.phase !== 'question') return;
    const item = questions[state.index];
    const chosen = timeout ? null : state.selected === -1 ? item.leftOption : state.selected === 1 ? item.rightOption : null;
    const result: Result = timeout ? 'timeout' : chosen === item.correctAnswer ? 'correct' : 'wrong';
    state.records = [...state.records, { question: item, chosen, result }];
    if (result === 'correct') {
      launchVolley(state.defense, state.lane, STARTING_ROBOTS + state.correct);
      state.correct++;
      state.energy += REWARD_TILES;
      soundFX.playCorrectGate();
    } else {
      state.reinforcements = addReinforcements(state.defense);
      soundFX.playWrongGate();
    }
    state.feedbackMs = FEEDBACK_MS;
    state.selected = 0;
    state.phaseMs = 0;
    if (state.index + 1 === questions.length) state.phase = 'finish';
    else state.index++;
    updateView();
  }

  function advance() {
    const state = run.current;
    if (pausedRef.current || state.phase !== 'question' || state.selected === 0) return;
    finishQuestion(false);
  }

  function select(lane: Lane) {
    const state = run.current;
    if (pausedRef.current || state.phase !== 'question' || state.feedbackMs > FEEDBACK_MS - ANSWER_LOCK_MS) return;
    state.targetLane = lane;
    if (state.selected !== lane) soundFX.playLaneSelect();
    state.selected = lane;
    if (autoAdvance) advance();
    else updateView();
  }

  useEffect(() => heading.current?.focus(), []);

  useEffect(() => {
    const onVisibility = () => { if (document.hidden) pause(true); };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === 'Escape' && run.current.phase !== 'summary') {
        event.preventDefault();
        pause(!pausedRef.current);
        return;
      }
      if (pausedRef.current || run.current.phase !== 'question') return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        select(event.key === 'ArrowLeft' ? -1 : 1);
      } else if ((event.key === ' ' || event.key === 'Enter') && (!(event.target instanceof HTMLButtonElement) || event.target.hasAttribute('data-rescue-lane'))) {
        event.preventDefault();
        advance();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [autoAdvance, questions]);

  useEffect(() => {
    if (!canvas.current) return;
    const target = canvas.current;
    const ctx = target.getContext('2d', { alpha: false });
    if (!ctx) return;
    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const width = Math.max(1, Math.round(target.clientWidth * dpr));
      const height = Math.max(1, Math.round(target.clientHeight * dpr));
      if (target.width === width && target.height === height && painter.current) return;
      target.width = width;
      target.height = height;
      ctx.scale(width / SCENE_WIDTH, height / SCENE_HEIGHT);
    };
    painter.current = createRescuePainter(ctx);
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (paused) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const state = run.current;
    let lastTime: number | null = null;
    let lastUpdate = 0;
    let handle: number;

    const enter = (phase: Phase) => {
      state.phase = phase;
      state.phaseMs = 0;
    };

    const tick = (time: number) => {
      if (pausedRef.current || document.hidden) return;
      const dt = lastTime === null ? 0 : time - lastTime;
      lastTime = time;
      const previousPhase = state.phase;
      const visualDt = Math.min(dt, 100);
      state.phaseMs += dt;
      state.feedbackMs = Math.max(0, state.feedbackMs - dt);
      state.elapsed += visualDt / 1000;
      state.lane += (state.targetLane - state.lane) * (reducedMotion.matches ? 1 : 1 - Math.exp(-visualDt / 65));

      if (state.phase === 'ready' && state.phaseMs >= READY_MS) enter('question');
      if (state.phase === 'question' || state.phase === 'finish') {
        updateDefense(state.defense, visualDt);
        if (state.defense.shield === 0) enter('summary');
        else if (state.phase === 'question' && state.phaseMs >= limit) finishQuestion(true);
        else if (state.phase === 'finish' && state.phaseMs >= FEEDBACK_MS) {
          if (state.correct > 0) soundFX.playVictoryFanfare();
          enter('tower');
        }
      } else if (state.phase === 'tower' && state.phaseMs >= TOWER_MS) {
        enter('summary');
      }
      painter.current?.({
        elapsed: state.elapsed, lane: state.lane, team: STARTING_ROBOTS + state.correct,
        charge: state.phase === 'tower' ? state.phaseMs / TOWER_MS : null,
        layers: Math.ceil(state.correct / 2), defense: state.defense
      }, reducedMotion.matches);

      if (previousPhase !== state.phase || time - lastUpdate >= 100) {
        lastUpdate = time;
        updateView();
      }
      if (state.phase !== 'summary') handle = requestAnimationFrame(tick);
    };
    handle = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(handle);
  }, [paused, limit, questions]);

  const canAnswer = view.phase === 'question' && !paused && view.feedbackMs <= FEEDBACK_MS - ANSWER_LOCK_MS;
  const inQuestion = view.phase !== 'tower' && view.phase !== 'summary';
  const remaining = view.phase === 'ready' ? seconds : view.phase === 'question' ? Math.max(0, (limit - view.phaseMs) / 1000) : 0;

  return (
    <div className="rescue-shell min-h-svh text-white flex flex-col items-center justify-center px-2 py-2 sm:px-5 sm:py-4">
      <nav aria-label="遊戲操作" className="rescue-nav">
        <button type="button" onClick={onSettings}><ArrowLeft size={18} /> 返回設定</button>
        <div className="text-center leading-tight">
          <h1 ref={heading} tabIndex={-1} className="font-black text-sm outline-none">星光燈塔保衛戰</h1>
          <span className="text-[11px] text-teal-200/90 font-bold">{QUESTION_MODES[mode].shortTitle} · {seconds} 秒／題</span>
        </div>
        <button type="button" onClick={onToggleMute} aria-label={muted ? '開啟音效' : '關閉音效'}>{muted ? <VolumeX size={19} /> : <Volume2 size={19} />}</button>
      </nav>

      {view.phase === 'summary' ? (
        <RescueSummary view={view} onSettings={onSettings} onRestart={onRestart} />
      ) : (
        <main className="rescue-board">
          <div className="rescue-hud">
            <span><BatteryCharging size={20} aria-hidden="true" /> 能量 <strong>{view.energy}</strong></span>
            <span><PawPrint size={20} aria-hidden="true" /> 怪物 <strong>{view.incoming}</strong></span>
            <span className={view.shield <= 32 ? 'rescue-danger' : ''}><Shield size={18} aria-hidden="true" /> 護盾 <strong>{view.shield}%</strong></span>
            <button type="button" onClick={() => pause(true)} aria-label="暫停遊戲" className="rescue-icon"><Pause size={19} /></button>
          </div>

          <progress className="rescue-shield" aria-label="基地護盾" value={view.shield} max={MAX_SHIELD} />
          {inQuestion ? (
            <section className="rescue-question" aria-label="數學題目">
              <div className="rescue-question-meta">
                <span>第 {view.index + 1}／{questions.length} 題 · {QUESTION_MODES[mode].shortTitle}</span>
                <span className={remaining <= 2 && canAnswer ? 'text-amber-300' : 'text-teal-200'}>{remaining.toFixed(1)} 秒</span>
              </div>
              <p className="rescue-prompt" aria-live="polite">{question.prompt}</p>
              <div className="rescue-timer" aria-hidden="true"><div style={{ transform: `scaleX(${remaining / seconds})` }} /></div>
            </section>
          ) : (
            <section className="rescue-question text-center" aria-live="polite">
              <h2 className="font-black text-xl">為燈塔充能</h2>
              <p className="mt-1 text-sm text-teal-200">{layers > 0 ? `準備點亮 ${layers} 層燈塔` : '本關沒有收集到能量'}</p>
            </section>
          )}

          <div className="rescue-scene"
            onPointerDown={event => {
              if (!canAnswer || event.pointerType === 'mouse') return;
              swipe.current = { pointer: event.pointerId, start: event.clientX };
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerMove={event => {
              if (swipe.current?.pointer !== event.pointerId) return;
              const change = event.clientX - swipe.current.start;
              if (Math.abs(change) < 30) return;
              swipe.current = null;
              select(change < 0 ? -1 : 1);
            }}
            onPointerUp={() => { swipe.current = null; }}
            onPointerCancel={() => { swipe.current = null; }}
          >
            <canvas ref={canvas} aria-hidden="true" />
            {view.phase === 'ready' && (
              <div className="rescue-ready" role="status">
                <span>守住燈塔</span><strong>{Math.max(1, Math.ceil((READY_MS - view.phaseMs) / 1000))}</strong>
              </div>
            )}
            {latest && (
              <div key={latest.question.id} className={`rescue-feedback ${latest.result === 'correct' ? 'rescue-feedback-good' : 'rescue-feedback-review'}`} role="status">
                {latest.result === 'correct' ? (
                  <><CheckCircle2 size={22} /> <span>答對！能量連射 · ＋{REWARD_TILES} 能量</span></>
                ) : (
                  <><CircleX size={22} /> <span>{latest.result === 'timeout' ? '時間到' : '再接再厲'} · 正確答案 {latest.question.correctAnswer} · {view.reinforcements ? `怪物增援 ＋${view.reinforcements}` : '怪物仍在逼近'}</span></>
                )}
              </div>
            )}
          </div>

          {inQuestion && (
            <div className="rescue-controls">
              <div className="grid grid-cols-2 gap-2.5">
                <button type="button" data-rescue-lane aria-label={`左邊跑道 ${question.leftOption}`} aria-pressed={view.selected === -1} disabled={!canAnswer} onClick={() => select(-1)}><small>← 左</small> {question.leftOption}</button>
                <button type="button" data-rescue-lane aria-label={`右邊跑道 ${question.rightOption}`} aria-pressed={view.selected === 1} disabled={!canAnswer} onClick={() => select(1)}>{question.rightOption} <small>右 →</small></button>
              </div>
              <button type="button" className="rescue-advance" onClick={advance} disabled={!canAnswer || view.selected === 0}>確認並發射 <Zap size={18} aria-hidden="true" /></button>
            </div>
          )}

          {paused && <PauseModal onResume={() => pause(false)} onRestart={onRestart} onSettings={onSettings} />}
        </main>
      )}
    </div>
  );
}

function RescueSummary({ view, onSettings, onRestart }: { view: Omit<RunState, 'defense'> & { shield: number; disabled: number }; onSettings: () => void; onRestart: () => void }) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => title.current?.focus(), []);
  return (
    <main className="rescue-summary page-enter">
      <header>
        <RadioTower className="mx-auto text-teal-200" size={36} aria-hidden="true" />
        <h2 ref={title} tabIndex={-1} className="font-black text-2xl mt-2 outline-none">{view.shield > 0 ? '成功守住燈塔' : '防線被突破'}</h2>
        <p className="mt-2 text-sm text-slate-200">{view.shield > 0 ? `點亮 ${Math.ceil(view.correct / 2)}／5 層燈塔 · 護盾 ${view.shield}%` : '護盾耗盡。重看答案，再挑戰一次。'}</p>
      </header>
      <dl className="grid grid-cols-3 gap-2 text-center">
        <div><dt>答對</dt><dd>{view.correct}／{view.records.length}</dd></div>
        <div><dt>能量</dt><dd>{view.energy}</dd></div>
        <div><dt>擊退怪物</dt><dd>{view.disabled}</dd></div>
      </dl>

      <section aria-labelledby="rescue-review">
        <h3 id="rescue-review" className="font-black mb-2">答案回顧</h3>
        <ol className="rescue-review">
          {view.records.map(({ question, result, chosen }) => (
            <li key={question.id}>
              <strong className="text-sm">{question.index}. {question.prompt}</strong>
              <span className={result === 'correct' ? 'text-teal-200' : 'text-amber-200'}>
                {result === 'correct' ? '答對' : chosen === null ? '未作答' : `選了 ${chosen}`} · {question.solution ?? `答案 ${question.correctAnswer}`}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <div className="grid grid-cols-2 gap-2.5">
        <button type="button" onClick={onSettings}><ArrowLeft size={18} /> 返回設定</button>
        <button type="button" onClick={onRestart} className="rescue-restart"><RotateCcw size={18} /> 再玩一次</button>
      </div>
    </main>
  );
}
