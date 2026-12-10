(function (root) {
  'use strict';

  var STORAGE_KEY = 'math_park_profile_v1';

  var GAME_LIMITS = {
    bridge: 15,
    rescue: 12,
    siege: 9,
    cannon: 6,
    tug: 9,
    gem: 12
  };

  var RANKS = [
    { minStars: 0, id: 'rookie', icon: '🌱', title: '見習小勇士', nextAt: 3, color: '#38bdf8' },
    { minStars: 3, id: 'spark', icon: '⚡', title: '閃電神射手', nextAt: 9, color: '#facc15' },
    { minStars: 9, id: 'cannon', icon: '💣', title: '黃金炮陣長', nextAt: 18, color: '#fb923c' },
    { minStars: 18, id: 'knight', icon: '🛡️', title: '皇家寶石騎士', nextAt: 30, color: '#c084fc' },
    { minStars: 30, id: 'general', icon: '👑', title: '星光大將軍', nextAt: 45, color: '#f472b6' },
    { minStars: 45, id: 'legend', icon: '🏆', title: '傳奇數學王者', nextAt: null, color: '#fde047' }
  ];

  function createDefaultProfile() {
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

  function safeReadJson(key) {
    try {
      if (typeof localStorage === 'undefined') return null;
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function safeWriteJson(key, val) {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(key, JSON.stringify(val));
    } catch (_) {}
  }

  function clampInt(val, min, max) {
    var n = Number(val);
    if (!Number.isFinite(n)) return min;
    return Math.max(min, Math.min(max, Math.floor(n)));
  }

  function syncLegacySaves(profile) {
    // 1. Game 01: math_bridge_squad_progress_v1
    var bridgeRaw = safeReadJson('math_bridge_squad_progress_v1');
    if (bridgeRaw && typeof bridgeRaw === 'object') {
      var bridgeStars = 0;
      var bridgePlayed = 0;
      Object.keys(bridgeRaw).forEach(function (modeKey) {
        var entry = bridgeRaw[modeKey];
        if (entry && typeof entry === 'object') {
          bridgeStars += clampInt(entry.stars || 0, 0, 3);
          bridgePlayed += clampInt(entry.gamesPlayed || 0, 0, 9999);
        }
      });
      var bg = profile.games.bridge;
      bg.stars = Math.max(bg.stars, Math.min(bg.maxStars, bridgeStars));
      bg.played = Math.max(bg.played, bridgePlayed);
    }

    // 2. Game 06: math_gem_king_progress_v2
    var gemRaw = safeReadJson('math_gem_king_progress_v2');
    if (gemRaw && typeof gemRaw === 'object') {
      var gemStars = 0;
      var sbl = gemRaw.starsByLevel || {};
      [1, 2, 3, 4].forEach(function (lv) {
        gemStars += clampInt(sbl[lv] || 0, 0, 3);
      });
      var gg = profile.games.gem;
      gg.stars = Math.max(gg.stars, Math.min(gg.maxStars, gemStars));
      gg.wins = Math.max(gg.wins, clampInt(gemRaw.totalRescues || 0, 0, 99999));
      gg.bestStreak = Math.max(gg.bestStreak, clampInt(gemRaw.bestCombo || 0, 0, 999));
    }

    // 3. Game 03: armyPrincessRescue1
    var siegeRaw = safeReadJson('armyPrincessRescue1');
    if (siegeRaw && typeof siegeRaw === 'object') {
      var rescues = clampInt(siegeRaw.rescued || 0, 0, 99999);
      if (rescues > 0) {
        var sg = profile.games.siege;
        sg.wins = Math.max(sg.wins, rescues);
        sg.stars = Math.max(sg.stars, Math.min(sg.maxStars, rescues * 3));
      }
    }
  }

  function getProfile() {
    var base = createDefaultProfile();
    var saved = safeReadJson(STORAGE_KEY);
    if (saved && typeof saved === 'object') {
      base.muted = !!saved.muted;
      if (saved.games && typeof saved.games === 'object') {
        Object.keys(GAME_LIMITS).forEach(function (id) {
          var src = saved.games[id];
          if (src && typeof src === 'object') {
            var maxS = GAME_LIMITS[id];
            base.games[id] = {
              stars: clampInt(src.stars || 0, 0, maxS),
              maxStars: maxS,
              wins: clampInt(src.wins || 0, 0, 99999),
              bestStreak: clampInt(src.bestStreak || 0, 0, 9999),
              played: clampInt(src.played || 0, 0, 99999),
              lastPlayedAt: clampInt(src.lastPlayedAt || 0, 0, Number.MAX_SAFE_INTEGER)
            };
          }
        });
      }
    }
    syncLegacySaves(base);
    return base;
  }

  function recordResult(gameId, payload) {
    if (!Object.prototype.hasOwnProperty.call(GAME_LIMITS, gameId)) return getProfile();
    var opts = payload || {};
    var profile = getProfile();
    var entry = profile.games[gameId];
    var addStars = clampInt(opts.addStars || 0, 0, entry.maxStars);
    var absStars = clampInt(opts.stars || 0, 0, entry.maxStars);
    if (addStars > 0) {
      entry.stars = Math.min(entry.maxStars, entry.stars + addStars);
    }
    if (absStars > 0) {
      entry.stars = Math.min(entry.maxStars, Math.max(entry.stars, absStars));
    }
    entry.played += 1;
    if (opts.won) entry.wins += 1;
    if (opts.streak) entry.bestStreak = Math.max(entry.bestStreak, clampInt(opts.streak, 0, 9999));
    entry.lastPlayedAt = Date.now();
    safeWriteJson(STORAGE_KEY, profile);
    return profile;
  }

  function isMuted() {
    return !!getProfile().muted;
  }

  function setMuted(val) {
    var profile = getProfile();
    profile.muted = !!val;
    safeWriteJson(STORAGE_KEY, profile);
    return profile.muted;
  }

  function getSummary() {
    var profile = getProfile();
    var totalStars = 0;
    var totalMaxStars = 0;
    var totalWins = 0;
    var unlockedBadges = [];
    Object.keys(GAME_LIMITS).forEach(function (id) {
      var g = profile.games[id];
      totalStars += g.stars;
      totalMaxStars += g.maxStars;
      totalWins += g.wins;
      if (g.stars > 0 || g.wins > 0) unlockedBadges.push(id);
    });

    var rankIdx = 0;
    for (var i = 0; i < RANKS.length; i++) {
      if (totalStars >= RANKS[i].minStars) rankIdx = i;
    }
    var rank = RANKS[rankIdx];
    var nextRank = rankIdx + 1 < RANKS.length ? RANKS[rankIdx + 1] : null;
    var progressPct = 100;
    if (nextRank) {
      var span = Math.max(1, nextRank.minStars - rank.minStars);
      progressPct = Math.max(0, Math.min(100, Math.round(((totalStars - rank.minStars) / span) * 100)));
    }

    return {
      profile: profile,
      totalStars: totalStars,
      totalMaxStars: totalMaxStars,
      totalWins: totalWins,
      rank: rank,
      nextRank: nextRank,
      progressPct: progressPct,
      unlockedBadges: unlockedBadges
    };
  }

  root.MathParkProfile = {
    STORAGE_KEY: STORAGE_KEY,
    RANKS: RANKS,
    GAME_LIMITS: GAME_LIMITS,
    getProfile: getProfile,
    recordResult: recordResult,
    isMuted: isMuted,
    setMuted: setMuted,
    getSummary: getSummary
  };

  if (
    typeof navigator !== 'undefined' &&
    'serviceWorker' in navigator &&
    typeof location !== 'undefined' &&
    /^https?:$/.test(location.protocol)
  ) {
    try {
      var curSrc = typeof document !== 'undefined' && document.currentScript ? document.currentScript.src : '';
      var swUrl = curSrc ? new URL('../sw.js', curSrc).href : './sw.js';
      navigator.serviceWorker.register(swUrl).then(function (reg) {
        if (reg && typeof reg.update === 'function') reg.update().catch(function () {});
      }).catch(function () {});
    } catch (e) {}
  }
})(typeof window !== 'undefined' ? window : globalThis);
