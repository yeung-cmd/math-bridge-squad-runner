import { useEffect, useLayoutEffect, useRef } from 'react';
import type { MotionValue } from 'motion/react';
import type { Lane, QuestionItem, QuestionModeId, WeaponInfo } from '../types/game';
import { updateDefense, type Defense } from '../utils/rescueDefense';
import { drawBridge } from '../utils/bridgeField';

interface Props {
  question: QuestionItem;
  mode: QuestionModeId;
  troops: number;
  selectedLane: Lane | null;
  paused: boolean;
  gateProgress: MotionValue<number>;
  isAdvancing: boolean;
  impactResult: 'CORRECT' | 'WRONG' | null;
  weapon: WeaponInfo;
  defense: Defense;
  boss: boolean;
  bossHp: number;
  bossMaxHp: number;
  bossHitSignal?: { seq: number; isCrit: boolean } | null;
  armed: boolean;
  onSelectLane: (lane: Lane) => void;
}

export function BridgeScene(props: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef(props);
  useLayoutEffect(() => {
    latest.current = props;
  });

  const bossFlashRef = useRef(0);
  const gateBurstRef = useRef<{ lane: Lane; positive: boolean; age: number } | null>(null);

  useEffect(() => {
    if (!props.impactResult) return;
    gateBurstRef.current = {
      lane: props.selectedLane ?? 'LEFT',
      positive: props.impactResult === 'CORRECT',
      age: 0
    };
  }, [props.impactResult, props.selectedLane]);

  useEffect(() => {
    if (!props.bossHitSignal) return;
    bossFlashRef.current = props.bossHitSignal.isCrit ? 1 : 0.78;
  }, [props.bossHitSignal]);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const ctx = el.getContext('2d', { alpha: false });
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let time = 0;
    let travel = 0;
    let lane = 0;
    let destination = 0;
    let bossTime = -1;
    let last = 0;
    let handle = 0;
    let previousCount = latest.current.troops;
    let firstRecruit = previousCount;
    let joinedAt = -10;

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      el.width = Math.max(1, Math.round((el.clientWidth || 400) * dpr));
      el.height = Math.max(1, Math.round((el.clientHeight || 420) * dpr));
      ctx.setTransform(el.width / 400, 0, 0, el.height / 420, 0, 0);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(el);

    const paint = (now: number) => {
      const p = latest.current;
      const dt = p.paused || !last || document.hidden ? 0 : Math.min(80, now - last);
      last = now;
      const dtSec = dt / 1000;
      time += dtSec;
      travel += dt * (p.isAdvancing ? 0.004 : 0.0013);
      if (p.selectedLane) destination = p.selectedLane === 'LEFT' ? -1 : 1;
      if (p.boss) {
        destination = 0;
        bossTime = Math.max(0, bossTime) + dtSec;
      }
      lane += (destination - lane) * (reduced.matches ? 1 : 1 - Math.exp(-dt / 80));
      if (dt && (!p.boss || bossTime < 1)) updateDefense(p.defense, dt, !p.boss);
      if (p.troops > previousCount) {
        firstRecruit = previousCount;
        joinedAt = time;
      }
      previousCount = p.troops;

      if (bossFlashRef.current > 0) {
        bossFlashRef.current = Math.max(0, bossFlashRef.current - dtSec * 2.8);
      }
      if (gateBurstRef.current) {
        gateBurstRef.current.age += dtSec;
        if (gateBurstRef.current.age >= 0.45) gateBurstRef.current = null;
      }

      drawBridge(ctx, {
        time,
        travel,
        lane,
        selected: p.selectedLane,
        firstRecruit,
        recruitAge: time - joinedAt,
        troops: p.troops,
        weapon: p.weapon,
        question: p.question,
        gate: p.gateProgress.get(),
        impact: p.impactResult !== null,
        mode: p.mode,
        bossTime,
        bossHp: p.bossHp,
        bossMaxHp: p.bossMaxHp,
        bossHitFlash: bossFlashRef.current,
        gateBurst: gateBurstRef.current,
        armed: p.armed,
        defense: p.defense,
        reduced: reduced.matches
      });
      handle = requestAnimationFrame(paint);
    };
    handle = requestAnimationFrame(paint);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(handle);
    };
  }, [props.defense]);

  return (
    <canvas
      ref={canvas}
      className="legion-field"
      aria-hidden="true"
      onClick={(e) => {
        const bounds = e.currentTarget.getBoundingClientRect();
        props.onSelectLane(e.clientX < bounds.left + bounds.width / 2 ? 'LEFT' : 'RIGHT');
      }}
    />
  );
}
