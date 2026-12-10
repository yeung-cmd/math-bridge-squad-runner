export type ParkGameId = 'bridge' | 'rescue' | 'siege' | 'cannon' | 'tug' | 'gem';

export interface ParkGameRecord {
  stars: number;
  maxStars: number;
  wins: number;
  bestStreak: number;
  played: number;
  lastPlayedAt: number;
}

export interface ParkProfile {
  version: 1;
  muted: boolean;
  games: Record<ParkGameId, ParkGameRecord>;
}

export interface WarriorRank {
  minStars: number;
  id: string;
  icon: string;
  title: string;
  nextAt: number | null;
  color: string;
}

export interface ParkSummary {
  profile: ParkProfile;
  totalStars: number;
  totalMaxStars: number;
  totalWins: number;
  rank: WarriorRank;
  nextRank: WarriorRank | null;
  progressPct: number;
  unlockedBadges: ParkGameId[];
}

export const PARK_STORAGE_KEY = 'math_park_profile_v1';

export const GAME_LIMITS: Record<ParkGameId, number> = {
  bridge: 15,
  rescue: 12,
  siege: 9,
  cannon: 6,
  tug: 9,
  gem: 12
};

export const WARRIOR_RANKS: WarriorRank[] = [
  { minStars: 0, id: 'rookie', icon: '🌱', title: '見習小勇士', nextAt: 3, color: '#38bdf8' },
  { minStars: 3, id: 'spark', icon: '⚡', title: '閃電神射手', nextAt: 9, color: '#facc15' },
  { minStars: 9, id: 'cannon', icon: '💣', title: '黃金炮陣長', nextAt: 18, color: '#fb923c' },
  { minStars: 18, id: 'knight', icon: '🛡️', title: '皇家寶石騎士', nextAt: 30, color: '#c084fc' },
  { minStars: 30, id: 'general', icon: '👑', title: '星光大將軍', nextAt: 45, color: '#f472b6' },
  { minStars: 45, id: 'legend', icon: '🏆', title: '傳奇數學王者', nextAt: null, color: '#fde047' }
];

function createDefaultProfile(): ParkProfile {
  return {
    version: 1,
    muted: false,
    games: {
      bridge: { stars: 0, maxStars: 15, wins: 0, bestStreak: 0, played: 0, lastPlayedAt: 0 },
      rescue: { stars: 0, maxStars: 12, wins: 0, bestStreak: 0, played: 0, lastPlayedAt: 0 },
      siege: { stars: 0, maxStars: 9, wins: 0, bestStreak: 0, played: 0, lastPlayedAt: 0 },
      cannon: { stars: 0, maxStars: 6, wins: 0, bestStreak: 0, played: 0, lastPlayedAt: 0 },
      tug: { stars: 0, maxStars: 9, wins: 0, bestStreak: 0, played: 0, lastPlayedAt: 0 },
      gem: { stars: 0, maxStars: 12, wins: 0, bestStreak: 0, played: 0, lastPlayedAt: 0 }
    }
  };
}

function safeReadJson(key: string): Record<string, unknown> | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function safeWriteJson(key: string, val: unknown) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // ignore storage errors
  }
}

function clampInt(val: unknown, min: number, max: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, Math.floor(n)));
}

function syncLegacySaves(profile: ParkProfile) {
  const bridgeRaw = safeReadJson('math_bridge_squad_progress_v1');
  if (bridgeRaw) {
    let bridgeStars = 0;
    let bridgePlayed = 0;
    for (const entry of Object.values(bridgeRaw)) {
      if (entry && typeof entry === 'object') {
        const rec = entry as Record<string, unknown>;
        bridgeStars += clampInt(rec.stars ?? 0, 0, 3);
        bridgePlayed += clampInt(rec.gamesPlayed ?? 0, 0, 9999);
      }
    }
    const bg = profile.games.bridge;
    bg.stars = Math.max(bg.stars, Math.min(bg.maxStars, bridgeStars));
    bg.played = Math.max(bg.played, bridgePlayed);
  }

  const gemRaw = safeReadJson('math_gem_king_progress_v2');
  if (gemRaw) {
    let gemStars = 0;
    const sbl = (gemRaw.starsByLevel as Record<string, unknown>) || {};
    for (const lv of ['1', '2', '3', '4']) {
      gemStars += clampInt(sbl[lv] ?? 0, 0, 3);
    }
    const gg = profile.games.gem;
    gg.stars = Math.max(gg.stars, Math.min(gg.maxStars, gemStars));
    gg.wins = Math.max(gg.wins, clampInt(gemRaw.totalRescues ?? 0, 0, 99999));
    gg.bestStreak = Math.max(gg.bestStreak, clampInt(gemRaw.bestCombo ?? 0, 0, 999));
  }

  const siegeRaw = safeReadJson('armyPrincessRescue1');
  if (siegeRaw) {
    const rescues = clampInt(siegeRaw.rescued ?? 0, 0, 99999);
    if (rescues > 0) {
      const sg = profile.games.siege;
      sg.wins = Math.max(sg.wins, rescues);
      sg.stars = Math.max(sg.stars, Math.min(sg.maxStars, rescues * 3));
    }
  }
}

export function getParkProfile(): ParkProfile {
  const base = createDefaultProfile();
  const saved = safeReadJson(PARK_STORAGE_KEY);
  if (saved) {
    base.muted = !!saved.muted;
    const savedGames = saved.games as Record<string, Record<string, unknown>> | undefined;
    if (savedGames && typeof savedGames === 'object') {
      (Object.keys(GAME_LIMITS) as ParkGameId[]).forEach((id) => {
        const src = savedGames[id];
        if (src && typeof src === 'object') {
          const maxS = GAME_LIMITS[id];
          base.games[id] = {
            stars: clampInt(src.stars ?? 0, 0, maxS),
            maxStars: maxS,
            wins: clampInt(src.wins ?? 0, 0, 99999),
            bestStreak: clampInt(src.bestStreak ?? 0, 0, 9999),
            played: clampInt(src.played ?? 0, 0, 99999),
            lastPlayedAt: clampInt(src.lastPlayedAt ?? 0, 0, Number.MAX_SAFE_INTEGER)
          };
        }
      });
    }
  }
  syncLegacySaves(base);
  return base;
}

export function recordParkResult(
  gameId: ParkGameId,
  payload: { stars?: number; addStars?: number; won?: boolean; streak?: number } = {}
): ParkProfile {
  const profile = getParkProfile();
  const entry = profile.games[gameId];
  const addStars = clampInt(payload.addStars ?? 0, 0, entry.maxStars);
  const absStars = clampInt(payload.stars ?? 0, 0, entry.maxStars);
  if (addStars > 0) {
    entry.stars = Math.min(entry.maxStars, entry.stars + addStars);
  }
  if (absStars > 0) {
    entry.stars = Math.min(entry.maxStars, Math.max(entry.stars, absStars));
  }
  entry.played += 1;
  if (payload.won) entry.wins += 1;
  if (payload.streak) entry.bestStreak = Math.max(entry.bestStreak, clampInt(payload.streak, 0, 9999));
  entry.lastPlayedAt = Date.now();
  safeWriteJson(PARK_STORAGE_KEY, profile);
  return profile;
}

export function isParkMuted(): boolean {
  return !!getParkProfile().muted;
}

export function setParkMuted(val: boolean): boolean {
  const profile = getParkProfile();
  profile.muted = !!val;
  safeWriteJson(PARK_STORAGE_KEY, profile);
  return profile.muted;
}

export function getParkSummary(): ParkSummary {
  const profile = getParkProfile();
  let totalStars = 0;
  let totalMaxStars = 0;
  let totalWins = 0;
  const unlockedBadges: ParkGameId[] = [];

  (Object.keys(GAME_LIMITS) as ParkGameId[]).forEach((id) => {
    const g = profile.games[id];
    totalStars += g.stars;
    totalMaxStars += g.maxStars;
    totalWins += g.wins;
    if (g.stars > 0 || g.wins > 0) unlockedBadges.push(id);
  });

  let rankIdx = 0;
  for (let i = 0; i < WARRIOR_RANKS.length; i++) {
    if (totalStars >= WARRIOR_RANKS[i].minStars) rankIdx = i;
  }
  const rank = WARRIOR_RANKS[rankIdx];
  const nextRank = rankIdx + 1 < WARRIOR_RANKS.length ? WARRIOR_RANKS[rankIdx + 1] : null;
  let progressPct = 100;
  if (nextRank) {
    const span = Math.max(1, nextRank.minStars - rank.minStars);
    progressPct = Math.max(0, Math.min(100, Math.round(((totalStars - rank.minStars) / span) * 100)));
  }

  return {
    profile,
    totalStars,
    totalMaxStars,
    totalWins,
    rank,
    nextRank,
    progressPct,
    unlockedBadges
  };
}
