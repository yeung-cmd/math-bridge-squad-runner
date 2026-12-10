import { useEffect, useLayoutEffect, useRef } from 'react';
import type { MotionValue } from 'motion/react';
import type { Lane, QuestionItem, QuestionModeId, WeaponInfo } from '../types/game';
import { loadThree } from '../utils/loadThree';
import { createBridgeScene3D, type BridgeSceneController } from '../utils/bridgeScene3D';
import { updateDefense, type Defense } from '../utils/rescueDefense';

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
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<BridgeSceneController | null>(null);
  const latest = useRef(props);
  useLayoutEffect(() => {
    latest.current = props;
  });

  useEffect(() => {
    if (!props.impactResult || !sceneRef.current) return;
    sceneRef.current.triggerGateBurst(props.selectedLane ?? 'LEFT', props.impactResult === 'CORRECT');
  }, [props.impactResult, props.selectedLane]);

  useEffect(() => {
    if (!props.bossHitSignal || !sceneRef.current) return;
    sceneRef.current.triggerBossHit(props.bossHitSignal.isCrit);
  }, [props.bossHitSignal]);

  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    let alive = true;
    let handle = 0;
    let observer: ResizeObserver | null = null;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

    loadThree()
      .then((THREE) => {
        if (!alive || !canvasRef.current) return;
        const ctrl = createBridgeScene3D(THREE, canvasRef.current);
        sceneRef.current = ctrl;

        const resize = () => {
          if (!canvasRef.current) return;
          ctrl.resize(canvasRef.current.clientWidth || 400, canvasRef.current.clientHeight || 420);
        };
        resize();
        observer = new ResizeObserver(resize);
        observer.observe(el);

        let last = 0;
        let bossElapsed = 0;
        const paint = (now: number) => {
          if (!alive) return;
          const p = latest.current;
          const dtMs = p.paused || !last || document.hidden ? 0 : Math.min(80, now - last);
          last = now;
          const dtSec = dtMs / 1000;
          if (p.boss) bossElapsed += dtSec;
          if (dtMs > 0 && (!p.boss || bossElapsed < 1)) {
            updateDefense(p.defense, dtMs, !p.boss);
          }

          ctrl.render(
            {
              question: p.question,
              mode: p.mode,
              troops: p.troops,
              selectedLane: p.selectedLane,
              gate: p.gateProgress.get(),
              isAdvancing: p.isAdvancing,
              weapon: p.weapon,
              defense: p.defense,
              boss: p.boss,
              bossHp: p.bossHp,
              bossMaxHp: p.bossMaxHp,
              armed: p.armed,
              reduced: reduced.matches
            },
            dtSec
          );
          handle = requestAnimationFrame(paint);
        };
        handle = requestAnimationFrame(paint);
      })
      .catch(() => {
        // fallback handled cleanly if WebGL/script unavailable
      });

    return () => {
      alive = false;
      cancelAnimationFrame(handle);
      observer?.disconnect();
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [props.defense]);

  return (
    <canvas
      ref={canvasRef}
      className="legion-field"
      aria-hidden="true"
      onClick={(e) => {
        const bounds = e.currentTarget.getBoundingClientRect();
        props.onSelectLane(e.clientX < bounds.left + bounds.width / 2 ? 'LEFT' : 'RIGHT');
      }}
    />
  );
}
