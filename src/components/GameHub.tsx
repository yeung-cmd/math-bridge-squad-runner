import { lazy, Suspense, useCallback, useEffect, useState, type MouseEvent } from 'react';
import {
  ArrowRight,
  Castle,
  Crown,
  Flame,
  RadioTower,
  Snowflake,
  Sparkles,
  Swords,
  Volume2,
  VolumeX
} from 'lucide-react';
import bridgeFortressUrl from '../assets/bridge-fortress.webp';
import bridgeGuardiansUrl from '../assets/bridge-guardians.webp';
import causewayUrl from '../assets/causeway.webp';
import rescueCaptainUrl from '../assets/rescue-captain.webp';
import {
  getParkSummary,
  setParkMuted,
  type ParkGameId,
  type ParkSummary
} from '../utils/parkProfile';
import { soundFX } from '../utils/sound';

const BridgeGame = lazy(() => import('../App'));
const RescueGame = lazy(() => import('./RescueGame'));

const BADGE_ITEMS: Array<{ id: ParkGameId; icon: string; name: string }> = [
  { id: 'bridge', icon: '🛡️', name: '橋樑衝鋒' },
  { id: 'rescue', icon: '🗼', name: '星光燈塔' },
  { id: 'siege', icon: '🏰', name: '攻城大軍' },
  { id: 'cannon', icon: '❄️', name: '雪地神炮' },
  { id: 'tug', icon: '🪢', name: '數學拔河' },
  { id: 'gem', icon: '💎', name: '寶石國王' }
];

export default function GameHub() {
  const [game, setGame] = useState<'bridge' | 'rescue' | null>(null);
  const [summary, setSummary] = useState<ParkSummary>(() => getParkSummary());
  const [warpingTo, setWarpingTo] = useState<string | null>(null);

  const refreshSummary = useCallback(() => {
    const next = getParkSummary();
    setSummary(next);
    soundFX.setMuted(next.profile.muted);
  }, []);

  useEffect(() => {
    refreshSummary();
    const onFocus = () => refreshSummary();
    const onPageShow = () => {
      setWarpingTo(null);
      refreshSummary();
    };
    window.addEventListener('focus', onFocus);
    window.addEventListener('pageshow', onPageShow);
    return () => {
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('pageshow', onPageShow);
    };
  }, [refreshSummary]);

  const chooseGame = () => {
    setGame(null);
    refreshSummary();
  };

  const handleToggleMute = () => {
    const nextMuted = !summary.profile.muted;
    setParkMuted(nextMuted);
    soundFX.setMuted(nextMuted);
    if (!nextMuted) soundFX.playLaneSelect();
    refreshSummary();
  };

  const handleExternalLaunch = (e: MouseEvent<HTMLAnchorElement>, href: string, title: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    setWarpingTo(title);
    window.setTimeout(() => {
      window.location.href = href;
    }, 120);
  };

  const gameStarsText = (id: ParkGameId) => {
    const rec = summary.profile.games[id];
    return rec.stars > 0 ? `★ ${rec.stars}／${rec.maxStars}` : '✨ 等你征服';
  };

  if (game) {
    return (
      <Suspense fallback={<p className="p-8 text-center text-slate-200 font-bold" role="status">正在傳送至戰場…</p>}>
        {game === 'bridge' ? <BridgeGame onChooseGame={chooseGame} /> : <RescueGame onChooseGame={chooseGame} />}
      </Suspense>
    );
  }

  return (
    <main className="game-hub min-h-svh flex items-center justify-center px-4 py-6 sm:px-6 sm:py-8">
      {warpingTo && (
        <div className="warp-curtain" role="status" aria-live="polite">
          <Sparkles className="h-10 w-10 text-amber-300 animate-pulse" aria-hidden="true" />
          <p className="text-lg font-black text-amber-200">正在傳送至《{warpingTo}》…</p>
        </div>
      )}

      <div className="page-enter w-full max-w-5xl">
        <header className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-300/40 bg-amber-400/15 px-3.5 py-1 text-xs font-black tracking-wide text-amber-200">
              <Sparkles size={14} aria-hidden="true" />
              六大戰場隨時開波 · 即點即玩
            </div>
            <h1 className="mt-2 text-3xl sm:text-5xl font-black tracking-tight text-white">
              數學冒險遊樂場
            </h1>
            <p className="mt-1 text-sm sm:text-base text-slate-300">
              收集六大關卡星章，解鎖神射手、炮陣長到「傳奇數學王者」皇冠稱號！
            </p>
          </div>

          <button
            type="button"
            onClick={handleToggleMute}
            aria-pressed={!summary.profile.muted}
            className="inline-flex items-center justify-center gap-2 self-start sm:self-auto rounded-2xl border border-white/20 bg-slate-900/75 px-4 py-2.5 text-sm font-black text-white shadow-md hover:border-cyan-300/60 hover:bg-slate-800 cursor-pointer"
          >
            {summary.profile.muted ? (
              <>
                <VolumeX size={18} className="text-rose-300" aria-hidden="true" />
                <span>全站靜音中</span>
              </>
            ) : (
              <>
                <Volume2 size={18} className="text-emerald-300" aria-hidden="true" />
                <span>音效開啟</span>
              </>
            )}
          </button>
        </header>

        {/* 勇士榮譽櫃 */}
        <section aria-label="勇士榮譽護照" className="hero-honour-bar mb-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-3">
              <div className="rank-chip">
                <span className="text-xl" aria-hidden="true">{summary.rank.icon}</span>
                <div>
                  <div className="text-[11px] font-bold text-slate-300 leading-none">現時稱號</div>
                  <div className="text-base font-black leading-tight" style={{ color: summary.rank.color }}>
                    {summary.rank.title}
                  </div>
                </div>
              </div>
              <div className="text-sm font-black text-amber-200">
                ★ {summary.totalStars} <span className="text-xs text-slate-400">／ {summary.totalMaxStars} 星章</span>
                <span className="ml-3 text-xs font-bold text-cyan-200">🏆 勝場 {summary.totalWins} 次</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5" aria-label="六款遊戲征服勳章">
              {BADGE_ITEMS.map((b) => {
                const earned = summary.unlockedBadges.includes(b.id);
                return (
                  <span
                    key={b.id}
                    className={`medal-dot ${earned ? 'earned' : ''}`}
                    title={`${b.name}：${earned ? '已取得戰績' : '未挑戰'}`}
                    aria-label={`${b.name}${earned ? '已點亮' : '未點亮'}`}
                  >
                    {b.icon}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="mt-3">
            <div className="mb-1 flex items-center justify-between text-xs font-bold text-slate-300">
              <span>
                {summary.nextRank
                  ? `再儲 ${summary.nextRank.minStars - summary.totalStars} 粒星即升階：${summary.nextRank.icon} ${summary.nextRank.title}`
                  : '🎉 已登上最高殿堂！你是全樂園的傳奇數學王者！'}
              </span>
              <span className="tabular-nums text-amber-300">{summary.progressPct}%</span>
            </div>
            <div className="xp-bar-track" role="progressbar" aria-valuenow={summary.progressPct} aria-valuemin={0} aria-valuemax={100}>
              <div className="xp-bar-fill" style={{ width: `${summary.progressPct}%` }} />
            </div>
          </div>
        </section>

        {/* 焦點主打推薦 */}
        <a
          href="./gem-king/"
          onClick={(e) => handleExternalLaunch(e, './gem-king/', '數學寶石救國王 3D')}
          className="mb-6 flex min-h-16 items-center justify-between gap-3 rounded-2xl border-2 border-amber-300/80 bg-gradient-to-r from-amber-300 via-yellow-300 to-amber-400 px-4 py-3 font-black text-slate-950 shadow-[0_8px_24px_rgba(245,158,11,0.35)] transition hover:-translate-y-0.5 hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-300 sm:px-6"
        >
          <span className="flex items-center gap-2.5">
            <Flame size={22} className="shrink-0 text-rose-700" aria-hidden="true" />
            <span>
              <span className="mr-2 rounded-full bg-rose-700 px-2.5 py-0.5 text-xs text-white">熱門 3D 大作</span>
              數學寶石救國王 3D · Q 彈寶石爆裂 × 水晶炸彈連消！
            </span>
          </span>
          <ArrowRight size={22} className="shrink-0" aria-hidden="true" />
        </a>

        {/* 分類一：陽光衝鋒守塔大作戰 */}
        <section aria-labelledby="cat-calc" className="mb-7">
          <div className="hub-cat-head">
            <h2 id="cat-calc" className="text-base sm:text-lg font-black text-sky-200">一、陽光衝鋒守塔大作戰</h2>
            <span className="text-xs font-bold text-slate-300">秒速計對搶增援・集氣開大絕擊退魔王</span>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            {/* 遊戲 01：橋樑算術衝鋒 */}
            <button type="button" className="game-card game-card-bridge" onClick={() => setGame('bridge')}>
              <div className="game-card-banner" style={{ backgroundImage: `url(${bridgeFortressUrl})` }}>
                <div className="game-banner-scrim game-scrim-bridge" />
                <div className="game-banner-top">
                  <span className="game-badge game-badge-bridge">
                    <Castle size={13} aria-hidden="true" /> 01 · 軍團跑道戰
                  </span>
                  <span className="card-star-pill">{gameStarsText('bridge')}</span>
                </div>
                <div className="game-banner-visual">
                  <span
                    aria-hidden="true"
                    className="game-sprite-boss"
                    style={{ backgroundImage: `url(${bridgeGuardiansUrl})` }}
                  />
                </div>
              </div>

              <div className="game-card-body">
                <div>
                  <p className="game-subtitle text-sky-300">衝過算術閘門 · 武器一路爆升</p>
                  <h3 className="mt-1 text-2xl font-black tracking-tight text-white">橋樑算術衝鋒</h3>
                </div>
                <p className="text-sm leading-relaxed text-slate-300">
                  帶住騎士兵團飛奔過海！撞破正解閘門狂招增援兼升級光束，齊齊轟爆五大巨獸首領！
                </p>
                <div className="game-tags" aria-label="玩法亮點">
                  <span className="game-tag">跨海騎士兵團</span>
                  <span className="game-tag">三核交互魔王戰</span>
                  <span className="game-tag">七種算術全涵蓋</span>
                  <span className="game-tag">武器爆升進化</span>
                </div>
                <span className="game-card-action">
                  立即衝鋒！ <ArrowRight size={18} aria-hidden="true" />
                </span>
              </div>
            </button>

            {/* 遊戲 02：星光燈塔保衛戰 */}
            <button type="button" className="game-card game-card-rescue" onClick={() => setGame('rescue')}>
              <div className="game-card-banner" style={{ backgroundImage: `url(${causewayUrl})` }}>
                <div className="game-banner-scrim game-scrim-rescue" />
                <div className="game-banner-top">
                  <span className="game-badge game-badge-rescue">
                    <RadioTower size={13} aria-hidden="true" /> 02 · 星光守塔戰
                  </span>
                  <span className="card-star-pill">{gameStarsText('rescue')}</span>
                </div>
                <div className="game-banner-visual">
                  <img src={rescueCaptainUrl} alt="" className="game-banner-char" />
                </div>
              </div>

              <div className="game-card-body">
                <div>
                  <p className="game-subtitle text-teal-300">雙管光束掃射 · 點亮五層能量塔</p>
                  <h3 className="mt-1 text-2xl font-black tracking-tight text-white">星光燈塔保衛戰</h3>
                </div>
                <p className="text-sm leading-relaxed text-slate-300">
                  左右閃避怪物來襲！秒答算式為機械人隊長充能，發射強光炮掃清大橋怪獸軍團！
                </p>
                <div className="game-tags" aria-label="玩法亮點">
                  <span className="game-tag">五層星光能量塔</span>
                  <span className="game-tag">星光大絕清場</span>
                  <span className="game-tag">七種算術全涵蓋</span>
                  <span className="game-tag">魔王壓軸波次</span>
                </div>
                <span className="game-card-action">
                  守護燈塔！ <ArrowRight size={18} aria-hidden="true" />
                </span>
              </div>
            </button>
          </div>
        </section>

        {/* 分類二：3D 千軍萬馬攻防 */}
        <section aria-labelledby="cat-compare">
          <div className="hub-cat-head">
            <h2 id="cat-compare" className="text-base sm:text-lg font-black text-amber-200">二、3D 千軍萬馬攻防</h2>
            <span className="text-xs font-bold text-slate-300">揀出最多兵力路線・親手改寫戰局</span>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            {/* 遊戲 03：數學大軍：攻城救公主 */}
            <a
              href="./army-gates/"
              onClick={(e) => handleExternalLaunch(e, './army-gates/', '數學大軍：攻城救公主')}
              className="game-card game-card-siege"
            >
              <div className="game-card-banner game-banner-siege" style={{ background: "url(./army-gates/trial/castle.webp) center 25% / cover" }}>
                <div className="game-banner-scrim game-scrim-siege" />
                <div className="game-banner-top">
                  <span className="game-badge game-badge-siege">
                    <Swords size={13} aria-hidden="true" /> 03 · 3D 攻城戰
                  </span>
                  <span className="card-star-pill">{gameStarsText('siege')}</span>
                </div>
                <div className="game-banner-visual game-banner-pair">
                  <img src="./army-gates/trial/king.webp" alt="" className="game-banner-char-sm" />
                  <img src="./army-gates/royal/rose.webp" alt="" className="game-banner-char-sm" />
                </div>
              </div>

              <div className="game-card-body">
                <div>
                  <p className="game-subtitle text-amber-300">高空俯視戰場 · 帶領騎士攻城</p>
                  <h3 className="mt-1 text-2xl font-black tracking-tight text-white">數學大軍：攻城救公主</h3>
                </div>
                <p className="text-sm leading-relaxed text-slate-300">
                  點選兵力較多的數學門，拖動軍隊避開巨人攻擊。攻破三座城堡，再護送公主平安返城！
                </p>
                <div className="game-tags" aria-label="玩法亮點">
                  <span className="game-tag">巨人迎戰</span>
                  <span className="game-tag">立體藍甲騎士</span>
                  <span className="game-tag">三道城牆激戰</span>
                  <span className="game-tag">月夜護送任務</span>
                </div>
                <span className="game-card-action">
                  攻城救公主！ <ArrowRight size={18} aria-hidden="true" />
                </span>
              </div>
            </a>

            {/* 遊戲 04：數學神炮：雪地三路 */}
            <a
              href="./cannon-battle/"
              onClick={(e) => handleExternalLaunch(e, './cannon-battle/', '數學神炮：雪地三路')}
              className="game-card game-card-cannon"
            >
              <div className="game-card-banner game-banner-cannon">
                <div className="game-banner-scrim game-scrim-cannon" />
                <div className="game-banner-top">
                  <span className="game-badge game-badge-cannon">
                    <Snowflake size={13} aria-hidden="true" /> 04 · 3D 雪地砲陣
                  </span>
                  <span className="card-star-pill">{gameStarsText('cannon')}</span>
                </div>
                <div className="game-banner-visual" aria-hidden="true">
                  <svg viewBox="0 0 118 88" className="h-[88px] w-[118px] drop-shadow-[0_6px_12px_rgba(0,0,0,0.45)]">
                    <path d="M12 80 L26 20 L40 20 L34 80 Z" fill="#1e4d68" stroke="#7dd3fc" strokeWidth="1.5" />
                    <path d="M47 80 L51 16 L67 16 L71 80 Z" fill="#245c7d" stroke="#bae6fd" strokeWidth="1.5" />
                    <path d="M78 80 L84 20 L98 20 L106 80 Z" fill="#1e4d68" stroke="#7dd3fc" strokeWidth="1.5" />
                    <rect x="20" y="34" width="18" height="12" rx="3" fill="#f9bd43" />
                    <rect x="50" y="28" width="18" height="12" rx="3" fill="#38bdf8" />
                    <rect x="80" y="34" width="18" height="12" rx="3" fill="#f9bd43" />
                    <circle cx="59" cy="68" r="11" fill="#0f293a" stroke="#f6c665" strokeWidth="3" />
                    <rect x="55" y="50" width="8" height="16" rx="3" fill="#f6c665" />
                  </svg>
                </div>
              </div>

              <div className="game-card-body">
                <div>
                  <p className="game-subtitle text-cyan-300">三路神炮連射 · 睇穿誘餌門橫掃紅軍</p>
                  <h3 className="mt-1 text-2xl font-black tracking-tight text-white">數學神炮：雪地三路</h3>
                </div>
                <p className="text-sm leading-relaxed text-slate-300">
                  高空拋物線神炮連發，睇穿誘餌門指揮千名騎士混戰！挑戰 12 關冰雪王國，擊破王冠巨騎士！
                </p>
                <div className="game-tags" aria-label="玩法亮點">
                  <span className="game-tag">冰雪 12 關戰役</span>
                  <span className="game-tag">拋物線神炮</span>
                  <span className="game-tag">王冠巨騎士 Boss</span>
                  <span className="game-tag">千人同屏混戰</span>
                </div>
                <span className="game-card-action">
                  開炮推線！ <ArrowRight size={18} aria-hidden="true" />
                </span>
              </div>
            </a>
          </div>
        </section>

        {/* 分類三 & 四：雙人拔河 ＆ 3D 寶石王 */}
        <div className="mt-7 grid gap-5 md:grid-cols-2">
          <section aria-labelledby="cat-duel">
            <div className="hub-cat-head">
              <h2 id="cat-duel" className="text-base sm:text-lg font-black text-cyan-200">三、山巔拔河競技場</h2>
              <span className="text-xs font-bold text-slate-300">10 題後秒變 3 秒神速拉鋸</span>
            </div>
            <a
              className="game-card game-card-cannon"
              href="./tug-arena/"
              onClick={(e) => handleExternalLaunch(e, './tug-arena/', '數學拔河')}
            >
              <div
                className="game-card-banner"
                style={{ backgroundImage: "url('./tug-arena/arena.webp')", backgroundSize: 'cover', backgroundPosition: 'center' }}
              >
                <div className="game-banner-top">
                  <span className="game-badge game-badge-cannon">05 · 山巔拔河競技</span>
                  <span className="card-star-pill">{gameStarsText('tug')}</span>
                </div>
              </div>
              <div className="game-card-body">
                <div>
                  <p className="game-subtitle text-cyan-300">單人打機械隊 ＆ 雙人激戰 · 爆氣大力拉</p>
                  <h3 className="mt-1 text-2xl font-black tracking-tight text-white">數學拔河</h3>
                </div>
                <p className="text-sm leading-relaxed text-slate-300">
                  精緻山巔競技場拔河對決！可單挑鐵皮／渦輪／霸王機械隊或雙人同機激鬥，連對 3 題爆氣猛拉、尾段黃金 ×2 大逆轉！
                </p>
                <div className="game-tags" aria-label="玩法亮點">
                  <span className="game-tag">山巔拔河激戰</span>
                  <span className="game-tag">單人打機械隊</span>
                  <span className="game-tag">3 連對爆氣拉</span>
                  <span className="game-tag">黃金雙倍逆轉</span>
                </div>
                <span className="game-card-action">
                  開始拔河對決！ <ArrowRight size={18} aria-hidden="true" />
                </span>
              </div>
            </a>
          </section>

          <section aria-labelledby="cat-gems">
            <div className="hub-cat-head">
              <h2 id="cat-gems" className="text-base sm:text-lg font-black text-amber-200">四、3D 地宮寶石消消樂</h2>
              <span className="text-xs font-bold text-slate-300">皇家神技冰封藤蔓・旋轉立體圖形</span>
            </div>
            <a
              className="game-card game-card-siege"
              href="./gem-king/"
              onClick={(e) => handleExternalLaunch(e, './gem-king/', '數學寶石救國王 3D')}
            >
              <div
                className="game-card-banner"
                style={{ backgroundImage: "url('./gem-king/cover.webp')", backgroundSize: 'cover', backgroundPosition: 'center' }}
              >
                <div className="game-banner-top">
                  <span className="game-badge game-badge-siege">
                    <Crown size={13} aria-hidden="true" /> 06 · 3D 寶石救國王
                  </span>
                  <span className="card-star-pill">{gameStarsText('gem')}</span>
                </div>
              </div>
              <div className="game-card-body">
                <div>
                  <p className="game-subtitle text-amber-300">四大 3D 神秘地宮 · Q 彈水晶爆破連消</p>
                  <h3 className="mt-1 text-2xl font-black tracking-tight text-white">數學寶石救國王 3D</h3>
                </div>
                <p className="text-sm leading-relaxed text-slate-300">
                  配對同答案算式或旋轉 3D 立體圖形！炸出雙環水晶炸彈開通隧道，搶先排走碎石救出國王！
                </p>
                <div className="game-tags" aria-label="玩法亮點">
                  <span className="game-tag">4 大 3D 關卡章節</span>
                  <span className="game-tag">立體圖形即場轉</span>
                  <span className="game-tag">水晶炸彈連環爆</span>
                  <span className="game-tag">皇家冰封破石神技</span>
                </div>
                <span className="game-card-action">
                  衝入地宮救國王！ <ArrowRight size={18} aria-hidden="true" />
                </span>
              </div>
            </a>
          </section>
        </div>
      </div>
    </main>
  );
}
