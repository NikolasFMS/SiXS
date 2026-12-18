// Unique project-isolated storage keys to prevent conflicts with any other apps on domain (e.g. GitHub Pages)
const STORAGE_PREFIX = 'sovpadenie_sixes_v1_';

const STORAGE_KEYS = {
  STATE: `${STORAGE_PREFIX}gamestate`,
  SETTINGS: `${STORAGE_PREFIX}settings`,
  PAST_PLAYERS: `${STORAGE_PREFIX}past_players`,
  LAST_PARTY: `${STORAGE_PREFIX}last_party`,
  USED_CARDS: `${STORAGE_PREFIX}used_cards`,
};

const DEFAULT_SETTINGS = {
  language: 'ru',
  theme: 'light',
  soundEnabled: true,
  vibrationEnabled: true,
  defaultTimerSeconds: 60,
  defaultStrictness: 'medium',
  cardStyle: 'classic',
};

export function isDefaultPlayerName(name) {
  if (typeof name !== 'string') return true;
  const clean = name.trim();
  if (!clean) return true;
  return /^(Игрок|Player)\s*\d+$/i.test(clean);
}

export function loadStoredState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.STATE);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && Array.isArray(parsed.players) && parsed.players.length >= 2) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveStoredState(state) {
  try {
    if (!state) {
      localStorage.removeItem(STORAGE_KEYS.STATE);
    } else {
      localStorage.setItem(STORAGE_KEYS.STATE, JSON.stringify(state));
    }
  } catch {
    // ignore storage quota/privacy errors
  }
}

export function loadStoredSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      theme: parsed?.theme === 'dark' ? 'dark' : 'light',
      soundEnabled: typeof parsed?.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      vibrationEnabled: typeof parsed?.vibrationEnabled === 'boolean' ? parsed.vibrationEnabled : true,
      cardStyle: parsed?.cardStyle === 'deck' ? 'deck' : 'classic',
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveStoredSettings(settings) {
  try {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function loadPastPlayers() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PAST_PLAYERS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed
        .map((n) => (typeof n === 'string' ? n.trim() : ''))
        .filter((n) => n.length > 0 && !isDefaultPlayerName(n));
    }
    return [];
  } catch {
    return [];
  }
}

export function savePastPlayers(names) {
  try {
    if (!Array.isArray(names)) return;
    const set = new Set();
    const result = [];

    for (const name of [...names, ...loadPastPlayers()]) {
      const clean = typeof name === 'string' ? name.trim() : '';
      if (!clean || isDefaultPlayerName(clean)) continue;
      const key = clean.toLowerCase();
      if (!set.has(key)) {
        set.add(key);
        result.push(clean);
      }
    }

    localStorage.setItem(STORAGE_KEYS.PAST_PLAYERS, JSON.stringify(result.slice(0, 24)));
  } catch {
    // ignore
  }
}

export function loadLastPartyPlayers() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.LAST_PARTY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const cleaned = parsed
        .map((n) => (typeof n === 'string' ? n.trim() : ''))
        .filter((n) => n.length > 0);
      return cleaned.length >= 3 ? cleaned.slice(0, 8) : [];
    }
    return [];
  } catch {
    return [];
  }
}

export function saveLastPartyPlayers(names) {
  try {
    if (!Array.isArray(names)) return;
    const cleaned = names
      .map((n) => (typeof n === 'string' ? n.trim() : ''))
      .filter((n) => n.length > 0)
      .slice(0, 8);
    if (cleaned.length >= 3) {
      localStorage.setItem(STORAGE_KEYS.LAST_PARTY, JSON.stringify(cleaned));
    }
  } catch {
    // ignore
  }
}

export function loadUsedCards() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.USED_CARDS);
    if (!raw) return { owl: [], lark: [], blitz: [] };
    const parsed = JSON.parse(raw);
    return {
      owl: Array.isArray(parsed?.owl) ? parsed.owl.filter((x) => typeof x === 'number') : [],
      lark: Array.isArray(parsed?.lark) ? parsed.lark.filter((x) => typeof x === 'number') : [],
      blitz: Array.isArray(parsed?.blitz) ? parsed.blitz.filter((x) => typeof x === 'number') : [],
    };
  } catch {
    return { owl: [], lark: [], blitz: [] };
  }
}

export function saveUsedCards(used) {
  try {
    localStorage.setItem(STORAGE_KEYS.USED_CARDS, JSON.stringify(used));
  } catch {
    // ignore
  }
}

export function resetUsedCards(type = null) {
  try {
    if (type) {
      const used = loadUsedCards();
      used[type] = [];
      saveUsedCards(used);
    } else {
      saveUsedCards({ owl: [], lark: [], blitz: [] });
    }
  } catch {
    // ignore
  }
}

export function markCardAsUsed(type, cardIndex, totalCards = 108) {
  try {
    if (!type || typeof cardIndex !== 'number' || cardIndex < 0) return;
    const used = loadUsedCards();
    const currentList = Array.isArray(used[type]) ? [...used[type]] : [];
    if (!currentList.includes(cardIndex)) {
      currentList.push(cardIndex);
    }
    used[type] = currentList.length >= totalCards ? [] : currentList;
    saveUsedCards(used);
  } catch {
    // ignore
  }
}
