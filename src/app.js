import { decksRU, decksEN } from "./data/decks.js";
import { translations } from "./utils/i18n.js";
import { soundEffects, unlockAudio } from "./utils/audio.js";
import {
  loadStoredState,
  saveStoredState,
  loadStoredSettings,
  saveStoredSettings,
  loadPastPlayers,
  savePastPlayers,
  loadLastPartyPlayers,
  saveLastPartyPlayers,
  isDefaultPlayerName,
  loadUsedCards,
  saveUsedCards,
  markCardAsUsed,
  resetUsedCards,
} from "./utils/storage.js";
import { initWakeLock, ensureWakeLock } from "./utils/wakeLock.js";

const ROUND_SEQUENCE = ["owl", "lark", "blitz", "owl", "lark", "blitz"];

const AVATAR_PALETTES = [
  "bg-[#f59e0b] text-[#13232d]",
  "bg-[#1d4ed8] text-white",
  "bg-[#0d9464] text-white",
  "bg-[#ea580c] text-white",
  "bg-[#dc2626] text-white",
  "bg-[#0e7490] text-white",
  "bg-[#d97706] text-white",
  "bg-[#0f766e] text-white",
];

// Modern cohesive tabletop game SVG icon set (rounded strokes + subtle duotone depth)
const ICONS = {
  book: `<svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5.5A2.5 2.5 0 0 1 5.5 3H10a3 3 0 0 1 2 1 3 3 0 0 1 2-1h4.5A2.5 2.5 0 0 1 21 5.5v12.2a1.8 1.8 0 0 1-1.8 1.8H14a2.5 2.5 0 0 0-2 1 2.5 2.5 0 0 0-2-1H4.8A1.8 1.8 0 0 1 3 17.7V5.5z" fill="currentColor" fill-opacity="0.16"/><path d="M12 4v16.5"/><path d="M6.5 8h2.5M15 8h2.5M6.5 11.5h2.5M15 11.5h2.5"/></svg>`,
  back: `<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m14.5 18-6-6 6-6"/></svg>`,
  home: `<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10.5 12 4l8 6.5V19a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8.5z" fill="currentColor" fill-opacity="0.16"/><path d="M9.5 21v-6a1.5 1.5 0 0 1 1.5-1.5h2a1.5 1.5 0 0 1 1.5 1.5v6"/></svg>`,
  play: `<svg class="w-5 h-5 fill-current" viewBox="0 0 24 24"><path d="M6.8 4.9c0-1.2 1.3-2 2.4-1.3l10.6 6.7c1 .6 1 2 0 2.6L9.2 19.6c-1.1.7-2.4-.1-2.4-1.3V4.9z"/></svg>`,
  pause: `<svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><rect x="5.5" y="4" width="4.8" height="16" rx="2"/><rect x="13.7" y="4" width="4.8" height="16" rx="2"/></svg>`,
  trash: `<svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6.5h16"/><path d="M18.5 6.5 17.6 19a2.2 2.2 0 0 1-2.2 2H8.6a2.2 2.2 0 0 1-2.2-2L5.5 6.5" fill="currentColor" fill-opacity="0.14"/><path d="M9.5 6.5V4.8A1.3 1.3 0 0 1 10.8 3.5h2.4a1.3 1.3 0 0 1 1.3 1.3v1.7"/><path d="M10 11v5.5M14 11v5.5"/></svg>`,
  refresh: `<svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 12a8.5 8.5 0 1 1-2.4-5.95L20.5 8.5"/><path d="M20.5 3.5v5h-5"/></svg>`,
  shuffle: `<svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M16.5 4H20v3.5"/><path d="M4 19 20 4"/><path d="M20 16.5V20h-3.5"/><path d="m14.5 14.5 5.5 5.5"/><path d="m4 5 5.5 5.5"/></svg>`,
  trophy: `<svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3.5h10v6.2a5 5 0 0 1-10 0V3.5z" fill="currentColor" fill-opacity="0.2"/><path d="M7 5.5H4.8a2.3 2.3 0 0 0 0 4.6H7M17 5.5h2.2a2.3 2.3 0 0 1 0 4.6H17"/><path d="M12 14.7V19"/><path d="M7.5 21h9a1.5 1.5 0 0 0-1.5-2h-6a1.5 1.5 0 0 0-1.5 2z" fill="currentColor" fill-opacity="0.2"/></svg>`,
  crown: `<svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M3.5 18.5h17a1 1 0 0 1 0 2h-17a1 1 0 0 1 0-2zm.4-2.2L2.6 8.2a1 1 0 0 1 1.6-.9l4.1 3.3 2.9-5.2a1 1 0 0 1 1.7 0l2.9 5.2 4.1-3.3a1 1 0 0 1 1.6.9l-1.3 8.1a1.2 1.2 0 0 1-1.2 1H5.1a1.2 1.2 0 0 1-1.2-1z"/></svg>`,
  users: `<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="9.2" cy="7.5" r="3.6" fill="currentColor" fill-opacity="0.2"/><path d="M3 19.5c0-3 2.6-5.2 6.2-5.2s6.2 2.2 6.2 5.2" fill="currentColor" fill-opacity="0.16"/><circle cx="16.8" cy="8.2" r="2.6"/><path d="M17.2 14.5c2.4.4 4.1 2 4.1 4.5"/></svg>`,
  volume: `<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5.5 6.2 9.2H3.5A1.5 1.5 0 0 0 2 10.7v2.6a1.5 1.5 0 0 0 1.5 1.5h2.7L11 18.5V5.5z" fill="currentColor" fill-opacity="0.2"/><path d="M15.4 8.7a4.8 4.8 0 0 1 0 6.6"/><path d="M18.6 5.6a9.2 9.2 0 0 1 0 12.8"/></svg>`,
  check: `<svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7"/></svg>`,
  close: `<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18M6 6l12 12"/></svg>`,
  star: `<svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="m12 2.4 2.7 5.8 6.3.8c.9.1 1.2 1.2.6 1.8l-4.6 4.3 1.2 6.2c.2.9-.7 1.5-1.5 1.1L12 19.3l-5.7 3.1c-.8.4-1.7-.2-1.5-1.1l1.2-6.2-4.6-4.3c-.6-.6-.3-1.7.6-1.8l6.3-.8L12 2.4z"/></svg>`,
  chevronRight: `<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m9.5 18 6-6-6-6"/></svg>`,
  info: `<svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.5" fill="currentColor" fill-opacity="0.16"/><path d="M12 16v-4.2"/><circle cx="12" cy="8.2" r="0.8" fill="currentColor"/></svg>`,
  owl: `<svg class="w-full h-full" viewBox="0 0 32 32" fill="none"><path d="M6.5 6.5 11.2 9.4A9.8 9.8 0 0 1 20.8 9.4L25.5 6.5 24.4 13.5C25.1 15 25.4 16.6 25.4 18.2 25.4 23.6 21.4 27.5 16 27.5 10.6 27.5 6.6 23.6 6.6 18.2 6.6 16.6 6.9 15 7.6 13.5L6.5 6.5Z" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><circle cx="12.2" cy="15.8" r="3.2" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="2"/><circle cx="19.8" cy="15.8" r="3.2" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="2"/><circle cx="12.2" cy="15.8" r="1.4" fill="currentColor"/><circle cx="19.8" cy="15.8" r="1.4" fill="currentColor"/><path d="M16 18.6 14 21.6 16 23.2 18 21.6 16 18.6Z" fill="currentColor"/></svg>`,
  lark: `<svg class="w-full h-full" viewBox="0 0 32 32" fill="none"><circle cx="16" cy="17" r="6.2" fill="currentColor"/><path d="M16 4.2v3.6M25 8l-2.5 2.5M7 8l2.5 2.5M28 17h-3.4M7.4 17H4" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><path d="M5.5 24.5C9.5 21.2 13 21.2 16 23.8c3-2.6 6.5-2.6 10.5.7" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  blitz: `<svg class="w-full h-full" viewBox="0 0 32 32" fill="none"><path d="M18.6 3.2 6.8 17.6c-.5.6-.1 1.5.7 1.5h6.9l-2 9.4c-.2.9.9 1.5 1.6.8l11.6-14.2c.5-.6.1-1.5-.7-1.5h-6.8l2-9.6c.2-.9-.9-1.5-1.5-.8z" fill="currentColor"/><path d="M25.5 6.5l1.2 2.4 2.4 1.2-2.4 1.2-1.2 2.4-1.2-2.4-2.4-1.2 2.4-1.2 1.2-2.4z" fill="currentColor" fill-opacity="0.7"/></svg>`,
  cards: `<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4.5" width="11.5" height="15.5" rx="2.6" fill="currentColor" fill-opacity="0.2"/><path d="M15 7.5h2.7a2.3 2.3 0 0 1 2.3 2.3v8.4a2.3 2.3 0 0 1-2.3 2.3H9.5"/><circle cx="9.25" cy="12.25" r="1.4" fill="currentColor"/></svg>`,
  vibrate: `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect width="8.4" height="14.4" x="7.8" y="4.8" rx="2" fill="currentColor" fill-opacity="0.2"/><path d="M4.5 8.5c-1.1 1-1.1 2.2 0 3.2s1.1 2.2 0 3.2"/><path d="M19.5 8.5c1.1 1 1.1 2.2 0 3.2s-1.1 2.2 0 3.2"/></svg>`,
  sun: `<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4.2" fill="currentColor" fill-opacity="0.22"/><path d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6"/></svg>`,
  moon: `<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M20.2 14.8A8.5 8.5 0 1 1 9.2 3.8a6.8 6.8 0 0 0 11 11z" fill="currentColor" fill-opacity="0.2"/></svg>`,
  install: `<svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5v11.5"/><path d="m7.5 11 4.5 4.5 4.5-4.5"/><path d="M4 16.5v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg>`,
  match: `<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="12" r="5.2" fill="currentColor" fill-opacity="0.22"/><circle cx="15" cy="12" r="5.2" fill="currentColor" fill-opacity="0.22"/></svg>`,
  unique: `<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="m12 2.8 2.6 5.4 5.9.9-4.3 4.2 1 5.9L12 16.4l-5.2 2.8 1-5.9-4.3-4.2 5.9-.9L12 2.8z" fill="currentColor" fill-opacity="0.24"/></svg>`,
};

// App State
let settings = loadStoredSettings();
let state = loadStoredState();
let timerInterval = null;

// Step & Modal UI States
let setupStep = 1; // 1 = Players, 2 = Rules & Timer
let setupStepDir = "next";
let setupDraftPlayers = null;
let setupDraftStrictness = null;
let setupDraftTimer = null;
let setupNewPlayerDraft = "";

let finishTab = "podium"; // "podium" | "details"

let rulesModalOpen = false;
let settingsModalOpen = false;
let decksModalOpen = false;
let standingsModalOpen = false;
let roundInfoModalOpen = false;
let homeConfirmOpen = false;
let topicChoiceOpen = false;
let deferredInstallPrompt = null;
let isAppInstalled = false;
let isIOSDevice = false;
let iosInstallModalOpen = false;
let isOnline = typeof navigator !== "undefined" ? navigator.onLine : true;
let lastAnimatedCardKey = "";
let topicChoiceRevealedRound = null;
let scoringBlitzExpanded = false;
let pendingCardFlipIn = false;
let isFlippingCard = false;
let timeUpOverlayOpen = false;
let timeUpTimeout = null;
let shouldCelebrateFinish = false;

function playFeedback(sound = "click", vibration = 35) {
  if (settings.soundEnabled) {
    if (sound === "click") soundEffects.click(false);
    else if (sound === "gong") soundEffects.gong(false);
    else if (sound === "fanfare") soundEffects.fanfare(false);
    else if (sound === "tick") soundEffects.tick(false);
    else if (sound === "sparkle") soundEffects.sparkle(false);
    else if (sound === "flip") soundEffects.flip(false);
  }
  if (settings.vibrationEnabled && vibration) {
    soundEffects.vibrate(vibration);
  }
}

function syncRoundMood() {
  if (typeof document === "undefined") return;
  const isDark = settings.theme === "dark";
  document.documentElement.classList.toggle("dark", isDark);

  const mood =
    state?.screen === "game" && state?.card?.type ? state.card.type : "neutral";
  document.body.dataset.roundMood = mood;

  const themeColors = isDark
    ? {
        owl: "#0a1829",
        lark: "#241610",
        blitz: "#211017",
        neutral: "#10232e",
      }
    : {
        owl: "#eef4fb",
        lark: "#fdf5ec",
        blitz: "#fcf0f2",
        neutral: "#f4f1ea",
      };

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute(
      "content",
      themeColors[mood] || (isDark ? "#10232e" : "#f4f1ea"),
    );
  }
}

function setTimerTensionActive(active) {
  const edge = document.getElementById("timerTensionEdge");
  if (!edge) return;
  edge.classList.toggle("is-active", !!active);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function formatTime(totalSec) {
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function getCardData(type, cardIndex) {
  const isEn = settings.language === "en";
  const deck = isEn ? decksEN : decksRU;

  if (type === "blitz") {
    const items = deck.blitz[cardIndex] || decksRU.blitz[cardIndex];
    const title = isEn ? "Six quick categories" : "Шесть быстрых категорий";
    return { type, cardIndex, title, items };
  } else {
    const title = deck[type][cardIndex] || decksRU[type][cardIndex];
    return { type, cardIndex, title };
  }
}

function drawCard(type, excludeIndices = []) {
  const total = decksRU[type].length;
  let used = loadUsedCards();
  let usedList = Array.isArray(used[type]) ? used[type] : [];
  let usedSet = new Set(usedList);
  const excludeSet = new Set(excludeIndices);

  let available = [];
  for (let i = 0; i < total; i++) {
    if (!usedSet.has(i) && !excludeSet.has(i)) available.push(i);
  }

  if (available.length === 0) {
    let unplayed = [];
    for (let i = 0; i < total; i++) {
      if (!usedSet.has(i)) unplayed.push(i);
    }
    if (unplayed.length === 0) {
      used[type] = [];
      saveUsedCards(used);
      available = Array.from({ length: total }, (_, i) => i).filter(
        (i) => !excludeSet.has(i),
      );
      if (available.length === 0) {
        available = Array.from({ length: total }, (_, i) => i);
      }
    } else {
      available = unplayed;
    }
  }

  const pickedIndex = available[Math.floor(Math.random() * available.length)];
  return { card: getCardData(type, pickedIndex) };
}

function drawTopicChoices(type, excludeIndices = []) {
  const total = decksRU[type].length;
  let used = loadUsedCards();
  let usedList = Array.isArray(used[type]) ? used[type] : [];
  let usedSet = new Set(usedList);
  const excludeSet = new Set(excludeIndices);

  let available = [];
  for (let i = 0; i < total; i++) {
    if (!usedSet.has(i) && !excludeSet.has(i)) available.push(i);
  }

  if (available.length < 2) {
    used[type] = [];
    saveUsedCards(used);
    available = Array.from({ length: total }, (_, i) => i).filter(
      (i) => !excludeSet.has(i),
    );
    if (available.length < 2) {
      available = Array.from({ length: total }, (_, i) => i);
    }
  }

  const shuffled = shuffle(available);
  return {
    choices: [shuffled[0], shuffled[1]].map((idx) => getCardData(type, idx)),
  };
}

function getRoundTheme(type) {
  if (type === "owl") {
    return {
      icon: ICONS.owl,
      cardClass: "deck-card-owl",
      pipActive: "bg-[#2563eb] text-white border border-[#60a5fa]",
      badgeText: "text-[#1d4ed8]",
      goalBannerBg: "bg-[#1d4ed8] border-[#60a5fa]",
      goalIcon: ICONS.match,
    };
  }
  if (type === "lark") {
    return {
      icon: ICONS.lark,
      cardClass: "deck-card-lark",
      pipActive: "bg-[#ea580c] text-white border border-[#fdba74]",
      badgeText: "text-[#c2410c]",
      goalBannerBg: "bg-[#d9530c] border-[#fdba74]",
      goalIcon: ICONS.unique,
    };
  }
  return {
    icon: ICONS.blitz,
    cardClass: "deck-card-blitz",
    pipActive: "bg-[#dc2626] text-white border border-[#fca5a5]",
    badgeText: "text-[#b91c1c]",
    goalBannerBg: "bg-[#dc2626] border-[#fca5a5]",
    goalIcon: ICONS.match,
  };
}

// Clear, unmistakable writing goal reminder (shown during Timer & Briefing)
function getWritingGoalCopy(type, isRu) {
  if (type === "owl") {
    return {
      headline: isRu ? "Пишите ПОХОЖИЕ слова" : "Write SIMILAR words",
      sub: isRu
        ? "Нужно совпасть с другими игроками"
        : "Try to match other players",
      scoringShort: isRu
        ? "1 очко за каждое совпадение"
        : "1 pt per matching answer",
    };
  }
  if (type === "lark") {
    return {
      headline: isRu
        ? "Пишите МАКСИМАЛЬНО РАЗНЫЕ слова"
        : "Write UNIQUE words",
      sub: isRu ? "Нужно НЕ совпасть ни с кем" : "Avoid matching anyone else",
      scoringShort: isRu
        ? "1 очко за каждый уникальный ответ"
        : "1 pt per unique answer",
    };
  }
  return {
    headline: isRu ? "Пишите ПОХОЖИЕ слова" : "Write SIMILAR words",
    sub: isRu
      ? "По 1 самому очевидному слову на тему"
      : "1 obvious matching word per category",
    scoringShort: isRu
      ? "1 очко за совпадение в каждой теме"
      : "1 pt per matched category",
  };
}

// ============================================================
// LIVE TIMER LOOP (CIRCULAR SVG RING + BLITZ BAR)
// ============================================================
let lastTickedSecond = null;
const RING_CIRCUMFERENCE = 2 * Math.PI * 92;

function getTimerStrokeColor(isCritical, isUrgent, ratio) {
  const isDark = settings.theme === "dark";
  if (isCritical) return isDark ? "#ef4444" : "#b91c1c";
  if (isUrgent) return isDark ? "#f87171" : "#dc2626";
  if (ratio < 0.35) return isDark ? "#fbbf24" : "#ea580c";
  return isDark ? "#ffd84d" : "#e5930a";
}

function updateTimerVisuals(left) {
  const timerEl = document.getElementById("timerDisplay");
  const ringEl = document.getElementById("timerRingProgress");
  const ringWrapEl = document.getElementById("timerRingWrap");
  const barEl = document.getElementById("timerLinearBar");
  const duration = Math.max(1, state?.timerDuration || 60);
  const ratio = Math.max(0, Math.min(1, left / duration));
  const isUrgent = left <= 10 && left > 0;
  const isCritical = left <= 5 && left > 0;
  const strokeColor = getTimerStrokeColor(isCritical, isUrgent, ratio);

  setTimerTensionActive(isCritical);

  if (timerEl) {
    timerEl.textContent = formatTime(left);
    if (isUrgent) {
      timerEl.classList.add(
        "text-[#dc2626]",
        "dark:text-[#fca5a5]",
        "anim-timer-urgent",
      );
      timerEl.classList.remove("text-[#152936]", "dark:text-white");
    } else {
      timerEl.classList.add("text-[#152936]", "dark:text-white");
      timerEl.classList.remove(
        "text-[#dc2626]",
        "dark:text-[#fca5a5]",
        "anim-timer-urgent",
      );
    }
  }

  if (ringWrapEl) {
    ringWrapEl.classList.toggle("anim-ring-urgent", isCritical);
  }

  if (ringEl) {
    const offset = RING_CIRCUMFERENCE * (1 - ratio);
    ringEl.style.strokeDashoffset = String(offset);
    ringEl.style.stroke = strokeColor;
  }

  if (barEl) {
    barEl.style.transform = `scaleX(${ratio})`;
    barEl.style.backgroundColor = strokeColor;
  }
}

function dismissTimeUpOverlay() {
  if (timeUpTimeout) {
    clearTimeout(timeUpTimeout);
    timeUpTimeout = null;
  }
  timeUpOverlayOpen = false;
  const el = document.getElementById("timeUpOverlay");
  if (el) el.innerHTML = "";
}

function renderTimeUpOverlay() {
  const el = document.getElementById("timeUpOverlay");
  if (!el) return;
  if (!timeUpOverlayOpen) {
    el.innerHTML = "";
    return;
  }
  const isRu = settings.language === "ru";
  el.innerHTML = `
    <div id="timeUpBackdrop" class="fixed inset-0 z-[9997] flex items-center justify-center p-5 bg-[#09151c]/88 anim-modal-backdrop cursor-pointer">
      <div class="w-full max-w-sm rounded-[28px] bg-gradient-to-b from-[#dc2626] to-[#991b1b] border-3 border-[#ffd84d] p-7 text-center text-white shadow-2xl anim-timeup-pop space-y-3">
        <div class="w-16 h-16 mx-auto hex-crest bg-[#ffd84d] text-[#13232d] flex items-center justify-center shadow-lg">
          <span class="font-display font-black text-3xl leading-none">!</span>
        </div>
        <h2 class="font-display font-black text-3xl tracking-tight leading-none uppercase">
          ${escapeHtml(isRu ? "Время вышло!" : "Time’s up!")}
        </h2>
        <p class="font-display font-bold text-base text-[#fef08a]">
          ${escapeHtml(isRu ? "Ручки на стол — сверяем листочки" : "Pens down — time to compare!")}
        </p>
        <div class="pt-1 text-xs font-semibold text-white/80">
          ${escapeHtml(isRu ? "Нажмите, чтобы перейти к подсчёту" : "Tap anywhere to score")}
        </div>
      </div>
    </div>
  `;
  document
    .getElementById("timeUpBackdrop")
    ?.addEventListener("click", () => {
      playFeedback("click", 30);
      dismissTimeUpOverlay();
    });
}

function showTimeUpOverlay() {
  dismissTimeUpOverlay();
  timeUpOverlayOpen = true;
  renderTimeUpOverlay();
  timeUpTimeout = window.setTimeout(() => {
    dismissTimeUpOverlay();
  }, 1600);
}

function startTimerLoop() {
  if (timerInterval) clearInterval(timerInterval);
  lastTickedSecond = null;

  timerInterval = window.setInterval(() => {
    if (
      !state ||
      state.screen !== "game" ||
      state.phase !== "timer" ||
      !state.timerEndsAt
    ) {
      setTimerTensionActive(false);
      if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
      }
      return;
    }

    const now = Date.now();
    const left = Math.max(0, Math.ceil((state.timerEndsAt - now) / 1000));

    if (left !== lastTickedSecond) {
      lastTickedSecond = left;
      if (left <= 10 && left > 0) {
        soundEffects.tick(!settings.soundEnabled, left <= 5);
      }
      if (left <= 3 && left > 0 && settings.vibrationEnabled) {
        soundEffects.vibrate(80);
      }
    }

    if (left <= 0) {
      setTimerTensionActive(false);
      if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
      }
      soundEffects.gong(!settings.soundEnabled);
      if (settings.vibrationEnabled) {
        soundEffects.vibrate([300, 100, 450]);
      }
      state.phase = "scoring";
      state.timerEndsAt = null;
      state.remaining = 0;
      scoringBlitzExpanded = false;
      saveStoredState(state);
      render();
      showTimeUpOverlay();
    } else {
      if (state.remaining !== left) {
        state.remaining = left;
        saveStoredState(state);
      }
      updateTimerVisuals(left);
    }
  }, 250);
}

function speakCurrentPrompt() {
  if (
    typeof window === "undefined" ||
    !window.speechSynthesis ||
    !state ||
    !state.card
  )
    return;
  try {
    window.speechSynthesis.cancel();
    let text = state.card.title;
    if (state.card.type === "blitz" && state.card.items) {
      text =
        settings.language === "ru"
          ? `Блиц. Шесть тем: ${state.card.items.join(", ")}`
          : `Blitz. Six categories: ${state.card.items.join(", ")}`;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = settings.language === "ru" ? "ru-RU" : "en-US";
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
  } catch {
    // ignore
  }
}

// ============================================================
// HEADER (CLEAN, SOLID, ZERO DUPLICATION)
// ============================================================
function renderHeader(t) {
  const leftSlot = document.getElementById("headerLeftSlot");
  const centerSlot = document.getElementById("headerCenterSlot");
  const langBtn = document.getElementById("langBtn");
  const settingsBtn = document.getElementById("settingsBtn");
  const isRu = settings.language === "ru";

  if (langBtn) {
    langBtn.textContent = isRu ? "RU" : "EN";
    langBtn.title = isRu ? "Switch to English" : "Переключить на русский";
  }

  if (settingsBtn) {
    settingsBtn.title = isRu ? "Настройки" : "Settings";
    settingsBtn.setAttribute("aria-label", isRu ? "Настройки" : "Settings");
  }

  const screen = state?.screen || "home";

  if (leftSlot) {
    if (screen === "home") {
      leftSlot.innerHTML = `
        <button id="headerRulesBtn" type="button"
          class="tile-btn h-10 px-3 gap-1.5 text-xs sm:text-sm font-display font-bold text-[#152936] dark:text-white cursor-pointer">
          <span class="text-[#b45309] dark:text-[#ffd84d]">${ICONS.book}</span>
          <span class="whitespace-nowrap">${escapeHtml(isRu ? "Правила" : "Rules")}</span>
        </button>
      `;
      document
        .getElementById("headerRulesBtn")
        ?.addEventListener("click", () => {
          playFeedback("click", 35);
          rulesModalOpen = true;
          renderRulesModal(translations[settings.language]);
        });
    } else if (screen === "setup") {
      leftSlot.innerHTML = `
        <button id="headerBackBtn" type="button"
          class="tile-btn w-10 h-10 text-[#152936] dark:text-white cursor-pointer"
          aria-label="${escapeHtml(t.backBtn)}">
          ${ICONS.back}
        </button>
      `;
      document
        .getElementById("headerBackBtn")
        ?.addEventListener("click", () => {
          playFeedback("click", 35);
          if (setupStep > 1) {
            setupStep = 1;
            setupStepDir = "back";
            render();
          } else {
            if (state) state.screen = "home";
            render();
          }
        });
    } else {
      leftSlot.innerHTML = `
        <button id="headerHomeBtn" type="button"
          class="tile-btn w-10 h-10 text-[#152936] dark:text-white cursor-pointer"
          aria-label="${escapeHtml(t.homeBtn)}">
          ${ICONS.home}
        </button>
      `;
      document
        .getElementById("headerHomeBtn")
        ?.addEventListener("click", () => {
          playFeedback("click", 35);
          if (screen === "finish") {
            state.screen = "home";
            saveStoredState(state);
            render();
          } else {
            homeConfirmOpen = true;
            renderHomeConfirm(translations[settings.language]);
          }
        });
    }
  }

  if (centerSlot) {
    if (screen === "home") {
      centerSlot.innerHTML = "";
    } else if (screen === "setup") {
      centerSlot.innerHTML = `
        <div class="leading-tight">
          <div class="font-display font-extrabold text-sm sm:text-base text-[#152936] dark:text-white truncate">
            ${escapeHtml(
              setupStep === 1
                ? isRu
                  ? "Игроки"
                  : "Players"
                : isRu
                  ? "Настройки партии"
                  : "Game rules",
            )}
          </div>
          <div class="mt-1 flex items-center justify-center gap-1.5">
            <span class="h-1.5 w-7 rounded-full ${setupStep === 1 ? "bg-[#d97706] dark:bg-[#ffd84d]" : "bg-[#d8d0be] dark:bg-[#2c5266]"} transition-colors"></span>
            <span class="h-1.5 w-7 rounded-full ${setupStep === 2 ? "bg-[#d97706] dark:bg-[#ffd84d]" : "bg-[#d8d0be] dark:bg-[#2c5266]"} transition-colors"></span>
          </div>
        </div>
      `;
    } else if (screen === "game" && state) {
      const hostPlayer =
        state.players?.[state.round % state.players.length] ||
        state.players?.[0];
      centerSlot.innerHTML = `
        <div class="leading-tight">
          <div class="font-display font-extrabold text-sm sm:text-base text-[#152936] dark:text-white truncate">
            ${escapeHtml(isRu ? `Раунд ${state.round + 1} из 6` : `Round ${state.round + 1} of 6`)}
          </div>
          ${
            hostPlayer
              ? `<div class="text-[11px] font-semibold text-[#526877] dark:text-[#9fc2d4] truncate">${escapeHtml(isRu ? `Ведущий: ${hostPlayer.name}` : `Host: ${hostPlayer.name}`)}</div>`
              : ""
          }
        </div>
      `;
    } else if (screen === "finish") {
      centerSlot.innerHTML = `
        <div class="font-display font-extrabold text-sm sm:text-base text-[#152936] dark:text-white truncate">
          ${escapeHtml(isRu ? "Итоги партии" : "Final Results")}
        </div>
      `;
    }
  }
}

// ============================================================
// MAIN RENDER ORCHESTRATOR
// ============================================================
function render() {
  const t = translations[settings.language];
  document.documentElement.lang = settings.language;
  document.title =
    settings.language === "en"
      ? "SiXeS — Board Game Assistant"
      : "Совпадение — SiXeS Помощник";

  syncRoundMood();

  if (
    !state ||
    state.screen !== "game" ||
    state.phase !== "timer" ||
    state.remaining > 5 ||
    state.remaining <= 0
  ) {
    setTimerTensionActive(false);
  }

  renderHeader(t);

  const app = document.getElementById("app");
  if (!app) return;

  if (!state || state.screen === "home") {
    renderHomeScreen(app, t);
  } else if (state.screen === "setup") {
    renderSetupScreen(app, t);
  } else if (state.screen === "game") {
    renderGameScreen(app, t);
    if (state.phase === "timer" && state.timerEndsAt) {
      startTimerLoop();
    }
  } else if (state.screen === "finish") {
    renderFinishScreen(app, t);
  }

  renderSettingsModal(t);
  renderDecksModal(t);
  renderStandingsModal(t);
  renderRoundInfoModal(t);
  renderRulesModal(t);
  renderHomeConfirm(t);
  topicChoiceOpen = !!(state?.screen === "game" && state.topicChoices?.length);
  renderTopicChoice(t);
  renderIOSInstallModal(t);
  renderTimeUpOverlay();
  renderOfflineToast(t);
}

// ============================================================
// SCREEN 1: HOME (CLEAN, SOLID, ZERO DUPLICATES, ZERO SCROLL)
// ============================================================
function renderHomeScreen(container, t) {
  const isRu = settings.language === "ru";
  const hasActiveGame = !!(
    state &&
    state.players &&
    state.players.length >= 3 &&
    state.card
  );
  const canInstallPWA =
    !isAppInstalled && (!!deferredInstallPrompt || isIOSDevice);

  container.innerHTML = `
    <div class="flex-1 flex flex-col justify-between max-w-lg lg:max-w-2xl w-full mx-auto px-4 sm:px-6 pt-4 pb-7 min-h-[calc(100dvh-61px)] anim-screen">
      <!-- Center Hero Crest -->
      <div class="flex-1 flex flex-col items-center justify-center text-center py-4">
        <div class="anim-crest-float relative mb-6">
          <div class="w-24 h-24 sm:w-28 sm:h-28 hex-crest bg-gradient-to-b from-[#ffe26a] via-[#f5b014] to-[#d97706] p-[3.5px] shadow-[0_14px_28px_rgba(21,41,54,0.22)] dark:shadow-[0_18px_38px_rgba(5,14,20,0.45)] flex items-center justify-center">
            <div class="w-full h-full hex-crest bg-[#16303d] flex items-center justify-center">
              <span class="font-display font-black text-5xl sm:text-6xl text-[#ffd84d] leading-none drop-shadow-[0_3px_0_rgba(0,0,0,0.4)]">
                6
              </span>
            </div>
          </div>
          <!-- 3 Distinct Round Badges (Sapphire Owl, Sunrise Lark, Crimson Blitz) -->
          <span class="absolute -top-1 -left-3.5 w-8 h-8 rounded-xl bg-[#1d4ed8] border-2 border-[#60a5fa] text-white p-1.5 shadow-md -rotate-12">
            ${ICONS.owl}
          </span>
          <span class="absolute -top-1 -right-3.5 w-8 h-8 rounded-xl bg-[#ea580c] border-2 border-[#fdba74] text-[#fef08a] p-1.5 shadow-md rotate-12">
            ${ICONS.lark}
          </span>
          <span class="absolute -bottom-2.5 left-1/2 -translate-x-1/2 w-8 h-8 rounded-xl bg-[#dc2626] border-2 border-[#fca5a5] text-white p-1.5 shadow-md">
            ${ICONS.blitz}
          </span>
        </div>

        <h1 class="font-display font-black text-4xl sm:text-5xl tracking-tight text-[#152936] dark:text-white leading-none text-balance">
          ${isRu ? "СОВпадение" : "SiXeS"}
        </h1>
        <p class="mt-3 text-sm sm:text-base font-medium text-[#526877] dark:text-[#b8d4e3] max-w-sm leading-relaxed text-balance">
          ${escapeHtml(t.heroSub)}
        </p>
      </div>

      <!-- Bottom Thumb-Zone Actions (No duplicated Rules/Decks row!) -->
      <div class="space-y-3 pt-2">
        ${
          hasActiveGame
            ? `
          <div class="surface-dark-card p-3.5 sm:p-4 flex items-center justify-between gap-3">
            <div id="bannerResumeArea" class="min-w-0 flex-1 text-left cursor-pointer">
              <div class="text-[11px] font-display font-bold uppercase tracking-wider text-[#b45309] dark:text-[#ffd84d]">
                ${escapeHtml(isRu ? "Незавершённая партия" : "Saved game")}
              </div>
              <div class="font-display font-extrabold text-sm sm:text-base text-[#152936] dark:text-white truncate">
                ${escapeHtml(isRu ? `Раунд ${state.round + 1} из 6` : `Round ${state.round + 1} of 6`)} · ${escapeHtml(t[`${state.card?.type || "owl"}Name`])}
              </div>
              <div class="text-xs font-medium text-[#5a707e] dark:text-[#9fc2d4] truncate">
                ${escapeHtml(t.playersCount.replace("{count}", String(state.players.length)))}
              </div>
            </div>

            <div class="flex items-center gap-1.5 shrink-0">
              <button id="homeStandingsBtn" type="button"
                class="w-11 h-11 rounded-2xl bg-[#f2ede2] hover:bg-[#e7dfd0] dark:bg-[#24485c] dark:hover:bg-[#2d5870] active:scale-95 text-[#b45309] dark:text-[#ffd84d] flex items-center justify-center transition-all cursor-pointer"
                title="${escapeHtml(t.currentStandings)}" aria-label="${escapeHtml(t.currentStandings)}">
                ${ICONS.trophy}
              </button>
              <button id="bannerResumeBtn" type="button"
                class="w-11 h-11 rounded-2xl bg-[#ffd84d] hover:bg-[#ffe270] active:scale-95 text-[#13232d] flex items-center justify-center shadow-sm transition-all cursor-pointer"
                aria-label="${escapeHtml(t.resumeGame)}">
                ${ICONS.play}
              </button>
              <button id="discardSavedBtn" type="button"
                class="w-11 h-11 rounded-2xl bg-[#f2ede2] hover:bg-[#dc2626] dark:bg-[#24485c] dark:hover:bg-[#dc2626] active:scale-95 text-[#5a707e] dark:text-[#9fc2d4] hover:text-white flex items-center justify-center transition-all cursor-pointer"
                title="${escapeHtml(t.newGame)}" aria-label="${escapeHtml(t.newGame)}">
                ${ICONS.trash}
              </button>
            </div>
          </div>
        `
            : ""
        }

        <button id="startGameBtn" type="button"
          class="btn-gold-3d w-full min-h-[60px] px-6 py-3.5 font-display font-black text-base sm:text-lg uppercase tracking-wide flex items-center justify-center gap-2.5 cursor-pointer">
          ${ICONS.play}
          <span>${escapeHtml(t.startGame)}</span>
        </button>

        ${
          canInstallPWA
            ? `
          <button id="homeInstallBtn" type="button"
            class="tile-btn w-full min-h-[46px] px-4 gap-2 text-xs sm:text-sm font-display font-bold text-[#152936] dark:text-white cursor-pointer">
            <span class="text-[#b45309] dark:text-[#ffd84d]">${ICONS.install}</span>
            <span>${escapeHtml(t.installApp)}</span>
          </button>
        `
            : ""
        }
      </div>
    </div>
  `;

  document.getElementById("startGameBtn")?.addEventListener("click", () => {
    playFeedback("click", 45);
    ensureWakeLock();
    const lastParty = loadLastPartyPlayers();
    const defaultPlayers = isRu
      ? ["Игрок 1", "Игрок 2", "Игрок 3", "Игрок 4"]
      : ["Player 1", "Player 2", "Player 3", "Player 4"];

    setupDraftPlayers =
      state?.players && state.players.length >= 3
        ? state.players.map((p) => p.name)
        : lastParty.length >= 3
          ? [...lastParty]
          : [...defaultPlayers];
    setupDraftStrictness = state?.strictness || settings.defaultStrictness;
    setupDraftTimer = state?.timerDuration || settings.defaultTimerSeconds;
    setupNewPlayerDraft = "";
    setupStep = 1;
    setupStepDir = "next";

    state = {
      screen: "setup",
      phase: "briefing",
      round: 0,
      strictness: setupDraftStrictness,
      timerDuration: setupDraftTimer,
      remaining: setupDraftTimer,
      timerEndsAt: null,
      players: state?.players || [],
      card: state?.card || null,
      topicChoices: null,
      draftScores: state?.draftScores || {},
      history: state?.history || [],
      startedAt: Date.now(),
    };
    render();
  });

  const handleResume = () => {
    playFeedback("click", 45);
    ensureWakeLock();
    if (state) {
      state.screen = "game";
      saveStoredState(state);
      render();
    }
  };

  document
    .getElementById("bannerResumeBtn")
    ?.addEventListener("click", handleResume);
  document
    .getElementById("bannerResumeArea")
    ?.addEventListener("click", handleResume);

  document.getElementById("homeStandingsBtn")?.addEventListener("click", () => {
    playFeedback("click", 35);
    standingsModalOpen = true;
    renderStandingsModal(t);
  });

  document.getElementById("discardSavedBtn")?.addEventListener("click", () => {
    playFeedback("click", 40);
    state = null;
    saveStoredState(null);
    render();
  });

  document.getElementById("homeInstallBtn")?.addEventListener("click", () => {
    playFeedback("click", 40);
    triggerPWAInstall();
  });
}

// ============================================================
// SCREEN 2: 2-STEP SETUP WIZARD (STEP 1: PLAYERS, STEP 2: RULES)
// ============================================================
function renderSetupScreen(container, t) {
  const isRu = settings.language === "ru";
  const pastPlayers = loadPastPlayers();
  const lastPartyPlayers = loadLastPartyPlayers();
  const defaultPlayers = isRu
    ? ["Игрок 1", "Игрок 2", "Игрок 3", "Игрок 4"]
    : ["Player 1", "Player 2", "Player 3", "Player 4"];

  if (!setupDraftPlayers || setupDraftPlayers.length < 3) {
    setupDraftPlayers =
      state?.players && state.players.length >= 3
        ? state.players.map((p) => p.name)
        : lastPartyPlayers.length >= 3
          ? [...lastPartyPlayers]
          : [...defaultPlayers];
  }
  if (!setupDraftStrictness) {
    setupDraftStrictness = state?.strictness || settings.defaultStrictness;
  }
  if (!setupDraftTimer) {
    setupDraftTimer = state?.timerDuration || settings.defaultTimerSeconds;
  }

  const animClass =
    setupStepDir === "back" ? "anim-step-back" : "anim-step-next";

  if (setupStep === 1) {
    renderSetupStep1Players(container, t, pastPlayers, animClass);
  } else {
    renderSetupStep2Settings(container, t, animClass);
  }
}

function renderSetupStep1Players(container, t, pastPlayers, animClass) {
  const isRu = settings.language === "ru";

  function paintStep1(focusIdx = null) {
    container.innerHTML = `
      <div class="flex-1 flex flex-col justify-between max-w-xl w-full mx-auto px-3.5 sm:px-6 pt-3 pb-5 min-h-[calc(100dvh-61px)] gap-3.5 ${animClass}">
        <div class="paper-card flex-1 min-h-0 flex flex-col p-4 sm:p-5 overflow-hidden">
          <!-- Card Header -->
          <div class="flex items-center justify-between gap-2 pb-3 border-b border-[#ebe2ce] shrink-0">
            <div class="flex items-center gap-2 min-w-0">
              <span class="text-[#195f7a]">${ICONS.users}</span>
              <h2 class="font-display font-extrabold text-base sm:text-lg text-[#18262f] tabular-nums">
                ${escapeHtml(t.playersLabel)} (${setupDraftPlayers.length}/8)
              </h2>
            </div>
            <button type="button" id="shuffleBtn"
              class="min-h-[36px] px-3 rounded-xl bg-[#e7f2f6] hover:bg-[#d5e8ef] active:scale-95 text-[#14536b] font-display font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shrink-0">
              ${ICONS.shuffle}
              <span>${escapeHtml(t.shuffleOrderBtn)}</span>
            </button>
          </div>

          <datalist id="pastPlayersDatalist">
            ${pastPlayers.map((name) => `<option value="${escapeHtml(name)}"></option>`).join("")}
          </datalist>

          <!-- Player List -->
          <div id="playerInputsList" class="flex-1 overflow-y-auto py-3 space-y-2 pr-0.5 min-h-0">
            ${setupDraftPlayers
              .map(
                (name, index) => `
              <div class="flex items-center gap-2.5 p-1.5 pl-2.5 rounded-2xl bg-[#f5f1e7] border border-[#e6decb] focus-within:border-[#195f7a] focus-within:bg-white transition-colors">
                <span class="w-8 h-8 rounded-xl font-display font-black text-sm flex items-center justify-center shrink-0 ${AVATAR_PALETTES[index % AVATAR_PALETTES.length]}">
                  ${index + 1}
                </span>
                <input
                  type="text"
                  maxlength="24"
                  value="${escapeHtml(name)}"
                  list="pastPlayersDatalist"
                  data-player-idx="${index}"
                  placeholder="${escapeHtml(t.playerPlaceholder)} ${index + 1}"
                  class="player-input-item flex-1 min-w-0 min-h-[40px] px-1 bg-transparent text-sm sm:text-base font-bold text-[#18262f] focus:outline-none"
                  required
                />
                ${
                  setupDraftPlayers.length > 3
                    ? `
                  <button type="button" data-remove-idx="${index}"
                    class="w-9 h-9 rounded-xl text-[#8b9ba6] hover:text-[#dc2626] hover:bg-[#fef2f2] active:scale-90 flex items-center justify-center transition-all cursor-pointer shrink-0"
                    title="${escapeHtml(t.removePlayer)}" aria-label="${escapeHtml(t.removePlayer)}">
                    ${ICONS.trash}
                  </button>
                `
                    : `<div class="w-2 shrink-0"></div>`
                }
              </div>
            `,
              )
              .join("")}
          </div>

          <!-- Single-Row Recent Players Strip -->
          ${
            pastPlayers.length > 0
              ? `
            <div class="pt-2.5 pb-1 border-t border-[#ebe2ce] shrink-0">
              <div class="flex items-center gap-1.5 overflow-x-auto pb-1">
                <span class="text-[11px] font-bold text-[#6c7f8c] shrink-0 mr-1">${escapeHtml(isRu ? "Недавние:" : "Recent:")}</span>
                ${pastPlayers
                  .map((pastName) => {
                    const isSelected = setupDraftPlayers.some(
                      (n) =>
                        n.trim().toLowerCase() ===
                        pastName.trim().toLowerCase(),
                    );
                    return `
                    <button type="button" data-pick-past="${escapeHtml(pastName)}"
                      class="min-h-[32px] px-2.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all active:scale-95 cursor-pointer flex items-center gap-1 ${
                        isSelected
                          ? "bg-[#e3f7ee] text-[#0b754f] border border-[#9ce2c5]"
                          : "bg-[#ebf3f6] hover:bg-[#d9e9ef] text-[#174d63] border border-[#cde0e8]"
                      }">
                      <span>${isSelected ? "✓" : "+"}</span>
                      <span>${escapeHtml(pastName)}</span>
                    </button>
                  `;
                  })
                  .join("")}
              </div>
            </div>
          `
              : ""
          }

          <!-- Quick Add Bar -->
          ${
            setupDraftPlayers.length < 8
              ? `
            <div class="flex items-center gap-2 pt-2.5 border-t border-[#ebe2ce] shrink-0">
              <input
                id="quickAddPlayerInput"
                type="text"
                maxlength="24"
                value="${escapeHtml(setupNewPlayerDraft)}"
                list="pastPlayersDatalist"
                placeholder="${escapeHtml(isRu ? "Имя нового игрока..." : "New player name...")}"
                class="flex-1 min-w-0 min-h-[44px] px-3.5 rounded-2xl bg-[#f5f1e7] border-2 border-[#e6decb] focus:border-[#195f7a] focus:bg-white text-sm font-semibold text-[#18262f] placeholder:text-[#7f919e] focus:outline-none transition-colors"
              />
              <button type="button" id="addPlayerBtn"
                class="btn-ocean-3d min-h-[44px] px-4 font-display font-extrabold text-sm flex items-center justify-center gap-1 shrink-0 cursor-pointer whitespace-nowrap">
                <span>+</span>
                <span>${escapeHtml(isRu ? "Добавить" : "Add")}</span>
              </button>
            </div>
          `
              : ""
          }

          <div id="setupError" class="hidden mt-2.5 p-2.5 rounded-xl bg-[#fef2f2] border border-[#fecaca] text-[#b91c1c] text-xs font-bold shrink-0"></div>
        </div>

        <!-- Bottom CTA -->
        <button id="setupNextStepBtn" type="button"
          class="btn-gold-3d w-full min-h-[56px] px-6 font-display font-black text-base uppercase tracking-wide flex items-center justify-center gap-2 shrink-0 cursor-pointer">
          <span>${escapeHtml(isRu ? "Далее: настройки" : "Next: rules")}</span>
          <span>→</span>
        </button>
      </div>
    `;

    container.querySelectorAll(".player-input-item").forEach((input) => {
      input.addEventListener("input", (e) => {
        setupDraftPlayers[Number(e.target.dataset.playerIdx)] = e.target.value;
      });
    });

    const quickInput = document.getElementById("quickAddPlayerInput");
    quickInput?.addEventListener("input", (e) => {
      setupNewPlayerDraft = e.target.value;
    });
    quickInput?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        document.getElementById("addPlayerBtn")?.click();
      }
    });

    container.querySelectorAll("[data-remove-idx]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        setupDraftPlayers.splice(Number(e.currentTarget.dataset.removeIdx), 1);
        playFeedback("click", 30);
        paintStep1();
      });
    });

    document.getElementById("addPlayerBtn")?.addEventListener("click", () => {
      if (setupDraftPlayers.length >= 8) return;
      const draft = setupNewPlayerDraft.trim();
      const num = setupDraftPlayers.length + 1;
      setupDraftPlayers.push(
        draft || (isRu ? `Игрок ${num}` : `Player ${num}`),
      );
      setupNewPlayerDraft = "";
      playFeedback("click", 35);
      paintStep1(draft ? null : setupDraftPlayers.length - 1);
    });

    document.getElementById("shuffleBtn")?.addEventListener("click", () => {
      playFeedback("click", 40);
      setupDraftPlayers = shuffle(setupDraftPlayers);
      paintStep1();
    });

    container.querySelectorAll("[data-pick-past]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        const pastName = e.currentTarget.dataset.pickPast;
        if (!pastName) return;
        const isSelected = setupDraftPlayers.some(
          (n) => n.trim().toLowerCase() === pastName.trim().toLowerCase(),
        );
        if (isSelected) {
          const idx = setupDraftPlayers.findIndex(
            (n) => n.trim().toLowerCase() === pastName.trim().toLowerCase(),
          );
          if (idx !== -1) {
            if (setupDraftPlayers.length > 3) setupDraftPlayers.splice(idx, 1);
            else
              setupDraftPlayers[idx] = isRu
                ? `Игрок ${idx + 1}`
                : `Player ${idx + 1}`;
            playFeedback("click", 30);
            paintStep1();
          }
          return;
        }
        playFeedback("click", 35);
        const defIdx = setupDraftPlayers.findIndex(
          (n) => n.trim().length > 0 && isDefaultPlayerName(n.trim()),
        );
        const emptyIdx = setupDraftPlayers.findIndex((n) => !n.trim());
        if (defIdx !== -1) setupDraftPlayers[defIdx] = pastName;
        else if (emptyIdx !== -1) setupDraftPlayers[emptyIdx] = pastName;
        else if (setupDraftPlayers.length < 8) setupDraftPlayers.push(pastName);
        paintStep1();
      });
    });

    document
      .getElementById("setupNextStepBtn")
      ?.addEventListener("click", () => {
        if (setupNewPlayerDraft.trim() && setupDraftPlayers.length < 8) {
          setupDraftPlayers.push(setupNewPlayerDraft.trim());
          setupNewPlayerDraft = "";
        }
        const cleaned = setupDraftPlayers.map((n) => n.trim()).filter(Boolean);
        const errorEl = document.getElementById("setupError");

        if (cleaned.length < 3) {
          if (settings.vibrationEnabled) soundEffects.vibrate([80, 50, 80]);
          if (errorEl) {
            errorEl.textContent = t.validationMinPlayers;
            errorEl.classList.remove("hidden");
          }
          return;
        }
        if (
          new Set(cleaned.map((n) => n.toLowerCase())).size !== cleaned.length
        ) {
          if (settings.vibrationEnabled) soundEffects.vibrate([80, 50, 80]);
          if (errorEl) {
            errorEl.textContent = t.validationUniqueNames;
            errorEl.classList.remove("hidden");
          }
          return;
        }

        setupDraftPlayers = cleaned;
        playFeedback("click", 45);
        setupStep = 2;
        setupStepDir = "next";
        render();
      });

    if (typeof focusIdx === "number") {
      setTimeout(() => {
        const inputs = container.querySelectorAll(".player-input-item");
        const target = inputs[focusIdx];
        if (target) {
          target.scrollIntoView({ behavior: "smooth", block: "nearest" });
          target.focus();
          target.select();
        }
      }, 40);
    }
  }

  paintStep1();
}

function renderSetupStep2Settings(container, t, animClass) {
  const isRu = settings.language === "ru";
  const usedCards = loadUsedCards();
  const totalAll =
    decksRU.owl.length + decksRU.lark.length + decksRU.blitz.length;
  const remainAll =
    Math.max(0, decksRU.owl.length - (usedCards.owl?.length || 0)) +
    Math.max(0, decksRU.lark.length - (usedCards.lark?.length || 0)) +
    Math.max(0, decksRU.blitz.length - (usedCards.blitz?.length || 0));

  const strictnessOptions = [
    {
      id: "high",
      shortTitle: isRu ? "Высокая" : "Strict",
      shortSub: isRu ? "Точные слова" : "Exact only",
      desc: t.strictnessHighDesc,
    },
    {
      id: "medium",
      shortTitle: isRu ? "Средняя" : "Medium",
      shortSub: isRu ? "Синонимы" : "Synonyms",
      desc: t.strictnessMedDesc,
    },
    {
      id: "low",
      shortTitle: isRu ? "Свободная" : "Relaxed",
      shortSub: isRu ? "Близкие" : "Close terms",
      desc: t.strictnessLowDesc,
    },
  ];

  const hasSavedScores = !!(
    state?.players && state.players.some((p) => p.score > 0)
  );

  function paintStep2() {
    const activeOpt =
      strictnessOptions.find((o) => o.id === setupDraftStrictness) ||
      strictnessOptions[1];

    container.innerHTML = `
      <div class="flex-1 flex flex-col justify-between max-w-xl w-full mx-auto px-3.5 sm:px-6 pt-3 pb-5 min-h-[calc(100dvh-61px)] gap-3.5 ${animClass}">
        <div class="space-y-3.5 flex-1 flex flex-col justify-center">
          <!-- Main Rules & Timer Card -->
          <div class="paper-card p-4 sm:p-5 space-y-4">
            <!-- Strictness -->
            <div class="space-y-2.5">
              <div class="font-display font-extrabold text-sm sm:text-base text-[#18262f]">
                ${escapeHtml(t.strictnessLabel)}
              </div>
              <div class="grid grid-cols-3 gap-2">
                ${strictnessOptions
                  .map((opt) => {
                    const active = setupDraftStrictness === opt.id;
                    return `
                    <button type="button" data-strictness="${opt.id}"
                      class="strictness-option min-h-[68px] p-2.5 rounded-2xl text-left transition-all cursor-pointer active:scale-95 flex flex-col justify-between ${
                        active
                          ? "bg-[#195f7a] text-white border-2 border-[#104054] shadow-[0_3px_0_#104054]"
                          : "bg-[#f5f1e7] text-[#18262f] border-2 border-[#e6decb] hover:border-[#b7cdd6]"
                      }">
                      <span class="font-display font-extrabold text-xs sm:text-sm leading-tight block">
                        ${escapeHtml(opt.shortTitle)}
                      </span>
                      <span class="text-[10px] sm:text-[11px] font-semibold mt-1 block ${
                        active ? "text-[#cbe7f2]" : "text-[#637682]"
                      }">
                        ${escapeHtml(opt.shortSub)}
                      </span>
                    </button>
                  `;
                  })
                  .join("")}
              </div>
              <p class="text-xs font-medium text-[#4a5d69] bg-[#f5f1e7] rounded-xl px-3 py-2.5 leading-relaxed">
                ${escapeHtml(activeOpt.desc)}
              </p>
            </div>

            <!-- Timer Length -->
            <div class="pt-3.5 border-t border-[#ebe2ce] space-y-2.5">
              <div class="flex items-baseline justify-between gap-2">
                <span class="font-display font-extrabold text-sm sm:text-base text-[#18262f]">
                  ${escapeHtml(t.timerLengthLabel)}
                </span>
                <span class="text-[11px] font-semibold text-[#6f828f]">
                  ${escapeHtml(isRu ? "Стандарт: 60 сек" : "Standard: 60 sec")}
                </span>
              </div>
              <div class="grid grid-cols-3 gap-2">
                ${[45, 60, 90]
                  .map((sec) => {
                    const active = setupDraftTimer === sec;
                    return `
                    <button type="button" data-timer-sec="${sec}"
                      class="timer-btn min-h-[46px] rounded-2xl font-display font-extrabold text-sm tabular-nums transition-all cursor-pointer active:scale-95 ${
                        active
                          ? "bg-[#f0a10a] text-[#13232d] shadow-[0_3px_0_#a66800]"
                          : "bg-[#f5f1e7] text-[#2a3c47] border border-[#e6decb] hover:bg-[#ece6d8]"
                      }">
                      ${sec} ${escapeHtml(t.secondsSuffix)}
                    </button>
                  `;
                  })
                  .join("")}
              </div>
            </div>
          </div>

          <!-- Decks & Standings Modal Triggers -->
          <div class="space-y-2.5">
            <button id="openDecksModalBtn" type="button"
              class="paper-card w-full p-3.5 sm:p-4 flex items-center justify-between gap-3 text-left cursor-pointer active:scale-[0.99] transition-all">
              <div class="flex items-center gap-3 min-w-0">
                <span class="w-10 h-10 rounded-2xl bg-[#e7f2f6] text-[#195f7a] flex items-center justify-center shrink-0">
                  ${ICONS.cards}
                </span>
                <div class="min-w-0">
                  <div class="font-display font-extrabold text-sm text-[#18262f]">
                    ${escapeHtml(isRu ? "Колоды заданий" : "Card decks")}
                  </div>
                  <div class="text-xs font-semibold text-[#637682] truncate">
                    ${escapeHtml(isRu ? "Совы · Жаворонки · Блиц" : "Owls · Larks · Blitz")}
                  </div>
                </div>
              </div>
              <div class="flex items-center gap-2 shrink-0">
                <span class="font-mono font-bold text-xs text-[#195f7a] tabular-nums">
                  ${remainAll}/${totalAll}
                </span>
                <span class="text-[#8a9ba6]">${ICONS.chevronRight}</span>
              </div>
            </button>

            ${
              hasSavedScores
                ? `
              <button id="openStandingsFromSetupBtn" type="button"
                class="paper-card w-full p-3.5 sm:p-4 flex items-center justify-between gap-3 text-left cursor-pointer active:scale-[0.99] transition-all">
                <div class="flex items-center gap-3 min-w-0">
                  <span class="w-10 h-10 rounded-2xl bg-[#fef3c7] text-[#b45309] flex items-center justify-center shrink-0">
                    ${ICONS.trophy}
                  </span>
                  <div class="min-w-0">
                    <div class="font-display font-extrabold text-sm text-[#18262f]">
                      ${escapeHtml(t.currentStandings)}
                    </div>
                    <div class="text-xs font-semibold text-[#637682]">
                      ${escapeHtml(isRu ? "Посмотреть прошлый счёт" : "View previous scores")}
                    </div>
                  </div>
                </div>
                <span class="text-[#8a9ba6]">${ICONS.chevronRight}</span>
              </button>
            `
                : ""
            }
          </div>
        </div>

        <!-- Bottom Primary CTA (Header Back arrow returns to Step 1 — no duplicate back button) -->
        <button id="beginGameFinalBtn" type="button"
          class="btn-emerald-3d w-full min-h-[58px] px-5 font-display font-black text-base uppercase tracking-wide flex items-center justify-center gap-2 shrink-0 cursor-pointer">
          ${ICONS.play}
          <span>${escapeHtml(t.beginGameBtn)}</span>
        </button>
      </div>
    `;

    container.querySelectorAll(".strictness-option").forEach((opt) => {
      opt.addEventListener("click", (e) => {
        setupDraftStrictness = e.currentTarget.dataset.strictness;
        playFeedback("click", 30);
        paintStep2();
      });
    });

    container.querySelectorAll(".timer-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        setupDraftTimer = Number(e.currentTarget.dataset.timerSec);
        playFeedback("click", 30);
        paintStep2();
      });
    });

    document
      .getElementById("openDecksModalBtn")
      ?.addEventListener("click", () => {
        playFeedback("click", 35);
        decksModalOpen = true;
        renderDecksModal(t);
      });

    document
      .getElementById("openStandingsFromSetupBtn")
      ?.addEventListener("click", () => {
        playFeedback("click", 35);
        standingsModalOpen = true;
        renderStandingsModal(t);
      });

    document
      .getElementById("beginGameFinalBtn")
      ?.addEventListener("click", () => {
        playFeedback("click", 60);
        saveLastPartyPlayers(setupDraftPlayers);
        savePastPlayers(setupDraftPlayers);
        ensureWakeLock();

        const initialPlayers = setupDraftPlayers.map((name, i) => ({
          id: `p_${Date.now()}_${i}`,
          name,
          score: 0,
          bonus: 0,
        }));

        const firstType = ROUND_SEQUENCE[0];
        const topicDraw = drawTopicChoices(firstType);
        const card = topicDraw.choices[0];

        const draftScores = {};
        initialPlayers.forEach((p) => {
          draftScores[p.id] = { points: 0, bonus: false };
        });

        state = {
          screen: "game",
          phase: "briefing",
          round: 0,
          strictness: setupDraftStrictness,
          timerDuration: setupDraftTimer,
          remaining: setupDraftTimer,
          timerEndsAt: null,
          players: initialPlayers,
          card,
          topicChoices: topicDraw.choices,
          draftScores,
          history: [],
          startedAt: Date.now(),
        };

        lastAnimatedCardKey = "";
        topicChoiceRevealedRound = null;
        scoringBlitzExpanded = false;
        shouldCelebrateFinish = false;
        saveStoredState(state);
        render();
      });
  }

  paintStep2();
}

// ============================================================
// SCREEN 3: STEP-BY-STEP GAME FLOW (BRIEFING -> TIMER -> SCORING)
// ============================================================
function renderGameScreen(container, t) {
  if (!state || !state.card) return;

  const isRu = settings.language === "ru";
  const r = state.round;
  const card = state.card;
  const roundType = card.type;
  const hostPlayer =
    state.players[r % state.players.length] || state.players[0];
  const isBriefing = state.phase === "briefing";
  const isTimer = state.phase === "timer";
  const isScoring = state.phase === "scoring";
  const isLastRound = r === 5;
  const theme = getRoundTheme(roundType);
  const goalCopy = getWritingGoalCopy(roundType, isRu);

  const currentCardKey = `${r}_${roundType}_${card.cardIndex}`;
  const isBoardDeck = settings.cardStyle === "deck";
  let cardAnimClass = "";
  if (pendingCardFlipIn) {
    cardAnimClass = "anim-card-flip-in";
    pendingCardFlipIn = false;
  } else if (currentCardKey !== lastAnimatedCardKey) {
    cardAnimClass = "anim-card-deal";
  }
  lastAnimatedCardKey = currentCardKey;

  const duration = Math.max(1, state.timerDuration || 60);
  const ratio = Math.max(0, Math.min(1, state.remaining / duration));
  const isUrgent = state.remaining <= 10 && isTimer;
  const isCritical = state.remaining <= 5 && state.remaining > 0 && isTimer;
  const ringOffset = RING_CIRCUMFERENCE * (1 - ratio);
  const ringStroke = getTimerStrokeColor(isCritical, isUrgent, ratio);

  setTimerTensionActive(isCritical);

  // Top Compact Round Progress & Modal Peek Bar (Solid, Zero Duplicates)
  const topRoundBar = `
    <div class="flex items-center justify-between gap-2 shrink-0">
      <div class="flex items-center gap-1 sm:gap-1.5">
        ${[0, 1, 2, 3, 4, 5]
          .map((idx) => {
            const isDone = idx < r;
            const isCurrent = idx === r;
            const stTheme = getRoundTheme(ROUND_SEQUENCE[idx]);
            return `
            <div class="h-8 ${isCurrent ? "px-2.5" : "w-8"} rounded-xl font-display font-extrabold text-xs flex items-center justify-center gap-1 transition-all ${
              isCurrent
                ? stTheme.pipActive
                : isDone
                  ? "bg-[#d6f5e8] text-[#0a754e] border border-[#9be3c6] dark:bg-[#13423b] dark:text-[#5eead4] dark:border-[#1d6b5e]"
                  : "bg-[#e5dfd2] text-[#6d7f8c] border border-[#d6cebc] dark:bg-[#000000]/22 dark:text-white/50 dark:border-white/10"
            }" title="${escapeHtml(t.roundBadgeMini.replace("{num}", String(idx + 1)))}">
              <span class="w-3.5 h-3.5 shrink-0">${stTheme.icon}</span>
              ${isCurrent ? `<span class="tabular-nums">${idx + 1}</span>` : ""}
            </div>
          `;
          })
          .join("")}
      </div>

      <div class="flex items-center gap-1.5 shrink-0">
        <button id="gameStandingsBtn" type="button"
          class="tile-btn h-8 px-2.5 gap-1.5 text-xs font-display font-bold text-[#b45309] dark:text-[#ffd84d] cursor-pointer">
          ${ICONS.trophy}
          <span class="hidden min-[380px]:inline">${escapeHtml(isRu ? "Счёт" : "Scores")}</span>
        </button>
        <button id="gameRoundInfoBtn" type="button"
          class="tile-btn w-8 h-8 text-[#152936] dark:text-white cursor-pointer"
          title="${escapeHtml(t.referenceHelp)}" aria-label="${escapeHtml(t.referenceHelp)}">
          ${ICONS.info}
        </button>
      </div>
    </div>
  `;

  // STAGE A: BRIEFING (SINGLE CLEAN PROMPT CARD + OPTIONAL BOARD DECK LAYOUT)
  if (isBriefing) {
    const boardDeckChrome = isBoardDeck
      ? `
        <div class="deck-card-inner-frame" aria-hidden="true"></div>
        <div class="deck-corner-index absolute top-3.5 left-4 pointer-events-none" aria-hidden="true">
          <span class="font-display font-black text-base leading-none text-[#ffd84d]">6</span>
          <span class="w-3.5 h-3.5 mt-0.5 text-[#fff8e7]">${theme.icon}</span>
        </div>
        <div class="deck-corner-index absolute bottom-3.5 right-4 rotate-180 pointer-events-none" aria-hidden="true">
          <span class="font-display font-black text-base leading-none text-[#ffd84d]">6</span>
          <span class="w-3.5 h-3.5 mt-0.5 text-[#fff8e7]">${theme.icon}</span>
        </div>
      `
      : "";

    container.innerHTML = `
      <div class="flex-1 flex flex-col justify-between max-w-xl w-full mx-auto px-3.5 sm:px-6 pt-2 pb-5 min-h-[calc(100dvh-61px)] gap-3.5 anim-screen">
        ${topRoundBar}

        <!-- Centerpiece Prompt Card -->
        <div class="flex-1 flex flex-col justify-center min-h-0">
          <div id="activePromptCard" class="deck-card-frame ${theme.cardClass} ${isBoardDeck ? "deck-card-board relative px-6 py-5 sm:px-8 sm:py-6" : "p-5 sm:p-6"} ${cardAnimClass} text-white flex flex-col justify-between min-h-[340px] sm:min-h-[385px]">
            ${boardDeckChrome}

            <!-- Card Header -->
            <div class="relative z-10 flex items-center justify-between gap-2 ${isBoardDeck ? "pl-6" : ""}">
              <div class="inline-flex items-center gap-2 text-xs sm:text-sm font-display font-extrabold uppercase tracking-wider text-white">
                ${isBoardDeck ? "" : `<span class="w-5 h-5 shrink-0 text-[#ffd84d]">${theme.icon}</span>`}
                <span>${escapeHtml(t[`${roundType}Name`])}</span>
              </div>

              <div class="flex items-center gap-1.5">
                <button id="speakPromptBtn" type="button"
                  class="w-10 h-10 rounded-xl bg-[#000000]/25 hover:bg-[#000000]/35 active:scale-95 text-white flex items-center justify-center transition-all cursor-pointer"
                  title="${escapeHtml(t.readPromptAloud)}" aria-label="${escapeHtml(t.readPromptAloud)}">
                  ${ICONS.volume}
                </button>
                <button id="changeCardBtn" type="button"
                  class="h-10 px-3 rounded-xl bg-[#000000]/25 hover:bg-[#000000]/35 active:scale-95 text-white font-display font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                  title="${escapeHtml(t.changePrompt)}">
                  ${ICONS.refresh}
                  <span class="hidden sm:inline">${escapeHtml(isRu ? "Сменить" : "Swap")}</span>
                </button>
              </div>
            </div>

            <!-- Card Topic Body -->
            <div class="relative z-10 my-5 ${roundType === "blitz" ? "" : "text-center flex flex-col items-center"}">
              ${
                roundType === "blitz" && card.items
                  ? `
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  ${card.items
                    .map(
                      (item, idx) => `
                    <div class="bg-[#fffdf7] text-[#18262f] rounded-2xl px-3 py-2 flex items-center gap-2.5 shadow-sm anim-stagger" style="animation-delay: ${idx * 40}ms;">
                      <span class="w-6 h-6 rounded-lg bg-[#dc2626] text-white font-display font-black text-xs flex items-center justify-center shrink-0">
                        ${idx + 1}
                      </span>
                      <span class="font-display font-bold text-xs sm:text-sm leading-tight">
                        ${escapeHtml(item)}
                      </span>
                    </div>
                  `,
                    )
                    .join("")}
                </div>
              `
                  : `
                <h1 class="font-display font-black text-2xl sm:text-4xl tracking-tight leading-tight text-white text-balance max-w-md">
                  ${escapeHtml(card.title)}
                </h1>
              `
              }
            </div>

            <!-- Clear Single-Line Goal Strip inside Card -->
            <div class="relative z-10 rounded-2xl bg-[#0a161f]/45 border border-white/15 px-3.5 py-2.5 flex items-center gap-2.5 ${isBoardDeck ? "mr-6" : ""}">
              <span class="text-[#ffd84d] shrink-0">${theme.goalIcon}</span>
              <div class="min-w-0 leading-snug">
                <div class="font-display font-extrabold text-xs sm:text-sm text-[#ffd84d]">
                  ${escapeHtml(goalCopy.headline)}
                </div>
                <div class="text-[11px] font-semibold text-white/90">
                  ${escapeHtml(goalCopy.sub)}
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Bottom Thumb-Zone Actions -->
        <div class="space-y-1.5 shrink-0">
          <button id="startTimerBtn" type="button"
            class="btn-coral-3d w-full min-h-[58px] px-6 font-display font-black text-base uppercase tracking-wide flex items-center justify-center gap-2.5 cursor-pointer">
            ${ICONS.play}
            <span>${escapeHtml(isRu ? `Запустить таймер (${formatTime(state.remaining)})` : `Start Timer (${formatTime(state.remaining)})`)}</span>
          </button>

          <div class="flex justify-center">
            <button id="skipToScoringBtn" type="button"
              class="min-h-[36px] px-3 text-xs font-display font-bold text-[#526877] hover:text-[#152936] dark:text-white/75 dark:hover:text-[#ffd84d] transition-colors cursor-pointer">
              ${escapeHtml(isRu ? "Сразу к подсчёту →" : "Skip to scoring →")}
            </button>
          </div>
        </div>
      </div>
    `;
  }

  // STAGE B: ACTIVE TIMER (WITH PROMINENT GOAL HINT + ESCALATING TENSION)
  else if (isTimer) {
    const isBlitz = roundType === "blitz" && card.items;
    container.innerHTML = `
      <div class="flex-1 flex flex-col justify-between max-w-xl w-full mx-auto px-3.5 sm:px-6 pt-2 pb-5 min-h-[calc(100dvh-61px)] gap-3 anim-step-next">
        ${topRoundBar}

        ${
          isBlitz
            ? `
          <!-- Blitz Writing Layout: Solid Timer Bar + Unmistakable Goal Hint + 6 Categories -->
          <div class="surface-dark-card p-3.5 space-y-2.5 shrink-0">
            <div class="flex items-center justify-between gap-2.5">
              <div class="flex items-center gap-2 shrink-0 whitespace-nowrap">
                <span class="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#dc2626] text-white p-1.5 sm:p-2 shrink-0">${ICONS.blitz}</span>
                <span id="timerDisplay" class="font-mono font-black text-2xl sm:text-3xl tabular-nums leading-none whitespace-nowrap break-normal shrink-0 ${isUrgent ? "text-[#dc2626] dark:text-[#fca5a5] anim-timer-urgent" : "text-[#152936] dark:text-white"}">
                  ${formatTime(state.remaining)}
                </span>
              </div>
              <div class="min-w-0 flex-1 text-right leading-tight">
                <div class="font-display font-black text-[11px] sm:text-xs text-[#b45309] dark:text-[#ffd84d] uppercase">
                  ${escapeHtml(goalCopy.headline)}
                </div>
                <div class="text-[10px] sm:text-[11px] font-semibold text-[#526877] dark:text-white/80">
                  ${escapeHtml(goalCopy.sub)}
                </div>
              </div>
            </div>
            <div class="h-2.5 w-full rounded-full bg-[#e6dfd0] dark:bg-[#000000]/35 overflow-hidden">
              <div id="timerLinearBar" class="h-full w-full rounded-full origin-left transition-transform duration-200"
                style="transform: scaleX(${ratio}); background-color: ${ringStroke};"></div>
            </div>
          </div>

          <div class="flex-1 flex flex-col justify-center min-h-0">
            <div class="deck-card-frame deck-card-blitz ${isBoardDeck ? "deck-card-board relative p-5 sm:p-6" : "p-4 sm:p-5"} grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              ${isBoardDeck ? '<div class="deck-card-inner-frame" aria-hidden="true"></div>' : ""}
              ${card.items
                .map(
                  (item, idx) => `
                <div class="relative z-10 bg-[#fffdf7] text-[#18262f] rounded-2xl px-3.5 py-2.5 flex items-center gap-2.5 shadow-sm">
                  <span class="w-7 h-7 rounded-xl bg-[#dc2626] text-white font-display font-black text-xs flex items-center justify-center shrink-0">
                    ${idx + 1}
                  </span>
                  <span class="font-display font-bold text-sm leading-tight">${escapeHtml(item)}</span>
                </div>
              `,
                )
                .join("")}
            </div>
          </div>
        `
            : `
          <!-- Owls / Larks Writing Layout: Topic + Prominent Goal Reminder + Solid Ring Timer -->
          <div class="space-y-2.5 shrink-0">
            <div class="surface-dark-card px-4 py-3 text-center">
              <div class="font-display font-black text-lg sm:text-xl text-[#152936] dark:text-white leading-snug text-balance">
                ${escapeHtml(card.title)}
              </div>
            </div>

            <!-- Unmistakable Goal Hint Banner: Similar vs Completely Different Words -->
            <div class="${theme.goalBannerBg} border-2 rounded-2xl px-4 py-2.5 text-white flex items-center justify-center gap-3 shadow-md">
              <span class="w-8 h-8 rounded-xl bg-[#000000]/20 text-[#ffd84d] flex items-center justify-center shrink-0">
                ${theme.goalIcon}
              </span>
              <div class="text-left leading-tight">
                <div class="font-display font-black text-xs sm:text-sm uppercase tracking-wide text-[#fff7d6]">
                  ${escapeHtml(goalCopy.headline)}
                </div>
                <div class="text-xs font-semibold text-white/95">
                  ${escapeHtml(goalCopy.sub)}
                </div>
              </div>
            </div>
          </div>

          <div class="flex-1 flex flex-col items-center justify-center py-1">
            <div id="timerRingWrap" class="relative w-52 h-52 sm:w-60 sm:h-60 flex items-center justify-center ${isCritical ? "anim-ring-urgent" : ""}">
              <svg class="w-full h-full -rotate-90" viewBox="0 0 216 216">
                <circle cx="108" cy="108" r="92" class="timer-ring-bg" stroke-width="12" />
                <circle id="timerRingProgress" class="timer-ring-progress"
                  cx="108" cy="108" r="92" fill="none"
                  stroke="${ringStroke}" stroke-width="12" stroke-linecap="round"
                  stroke-dasharray="${RING_CIRCUMFERENCE}"
                  stroke-dashoffset="${ringOffset}" />
              </svg>
              <div class="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span id="timerDisplay" class="font-mono font-black text-5xl sm:text-6xl tracking-tight tabular-nums leading-none whitespace-nowrap break-normal ${isUrgent ? "text-[#dc2626] dark:text-[#fca5a5] anim-timer-urgent" : "text-[#152936] dark:text-white"}">
                  ${formatTime(state.remaining)}
                </span>
                <span class="mt-2 text-xs font-display font-bold text-[#526877] dark:text-white/75">
                  ${escapeHtml(isRu ? "6 ответов на листок" : "Write 6 answers")}
                </span>
              </div>
            </div>
          </div>
        `
        }

        <!-- Bottom Thumb-Zone Timer Controls -->
        <div class="space-y-2.5 shrink-0">
          <div class="grid grid-cols-2 gap-2.5">
            <button id="pauseTimerBtn" type="button"
              class="tile-btn min-h-[48px] text-[#152936] dark:text-white font-display font-bold text-sm gap-2 cursor-pointer">
              ${ICONS.pause}
              <span>${escapeHtml(t.pauseBtn)}</span>
            </button>
            <button id="addTimeBtn" type="button"
              class="tile-btn min-h-[48px] text-[#b45309] dark:text-[#ffd84d] font-display font-extrabold text-sm tabular-nums cursor-pointer">
              +15 ${escapeHtml(t.secondsSuffix)}
            </button>
          </div>

          <button id="finishTimerEarlyBtn" type="button"
            class="btn-gold-3d w-full min-h-[56px] px-6 font-display font-black text-base uppercase tracking-wide flex items-center justify-center gap-2 cursor-pointer">
            ${ICONS.check}
            <span>${escapeHtml(t.finishTimerEarly)}</span>
          </button>
        </div>
      </div>
    `;
  }

  // STAGE C: SCORING (WITH INLINE EXPANDABLE BLITZ TOPICS & SUPERBONUS FEEDBACK)
  else if (isScoring) {
    const isBlitz = roundType === "blitz" && card.items;
    container.innerHTML = `
      <div class="flex-1 flex flex-col justify-between max-w-2xl w-full mx-auto px-3.5 sm:px-6 pt-2 pb-5 min-h-[calc(100dvh-61px)] gap-3 anim-step-next">
        ${topRoundBar}

        ${
          isBlitz
            ? `
          <!-- Collapsible Inline Blitz 6-Topics Drawer -->
          <div class="surface-dark-card overflow-hidden shrink-0">
            <button id="toggleBlitzTopicsBtn" type="button"
              class="w-full px-4 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
              aria-expanded="${scoringBlitzExpanded ? "true" : "false"}">
              <div class="min-w-0">
                <div class="font-display font-extrabold text-sm text-[#152936] dark:text-white truncate">
                  ${escapeHtml(card.title)}
                </div>
                <div class="text-[11px] font-bold text-[#b45309] dark:text-[#ffd84d] truncate">
                  ${escapeHtml(goalCopy.scoringShort)}
                </div>
              </div>
              <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#dc2626] text-white font-display font-extrabold text-xs shrink-0">
                <span>${escapeHtml(scoringBlitzExpanded ? (isRu ? "Скрыть" : "Hide") : isRu ? "6 тем" : "6 topics")}</span>
                <svg class="w-3.5 h-3.5 transition-transform duration-200 ${scoringBlitzExpanded ? "rotate-180" : ""}" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
              </span>
            </button>
            ${
              scoringBlitzExpanded
                ? `
              <div class="px-3.5 pb-3 pt-1 border-t border-[#e5decb] dark:border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-1.5 anim-drawer">
                ${card.items
                  .map(
                    (item, idx) => `
                  <div class="bg-[#f5f1e7] dark:bg-[#fffdf7] text-[#18262f] rounded-xl px-2.5 py-1.5 flex items-center gap-2 border border-[#e6decb] dark:border-transparent">
                    <span class="w-5 h-5 rounded-md bg-[#dc2626] text-white font-display font-black text-[11px] flex items-center justify-center shrink-0">
                      ${idx + 1}
                    </span>
                    <span class="font-display font-bold text-xs leading-tight">${escapeHtml(item)}</span>
                  </div>
                `,
                  )
                  .join("")}
              </div>
            `
                : ""
            }
          </div>
        `
            : `
          <!-- Compact Solid Topic & Scoring Summary -->
          <button id="scoringTopicPeekBtn" type="button"
            class="surface-dark-card px-4 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer hover:brightness-98 dark:hover:brightness-110 transition-all shrink-0">
            <div class="min-w-0">
              <div class="font-display font-extrabold text-sm text-[#152936] dark:text-white truncate">
                ${escapeHtml(card.title)}
              </div>
              <div class="text-[11px] font-bold text-[#b45309] dark:text-[#ffd84d] truncate">
                ${escapeHtml(goalCopy.scoringShort)}
              </div>
            </div>
            <span class="text-[#687e8d] dark:text-white/70 shrink-0">${ICONS.chevronRight}</span>
          </button>
        `
        }

        <!-- Clean Fitted Player Scoring Card -->
        <section id="scoringSection" class="paper-card flex-1 min-h-0 flex flex-col p-3.5 sm:p-4 overflow-hidden">
          <div class="flex-1 overflow-y-auto space-y-2 pr-0.5 min-h-0">
            ${state.players
              .map((p, idx) => {
                const draft = state.draftScores[p.id] || {
                  points: 0,
                  bonus: false,
                };
                const roundScore = draft.points + (draft.bonus ? 1 : 0);
                const isHost = p.id === hostPlayer.id;

                return `
                <div id="scoringRow_${p.id}" class="p-2.5 sm:p-3 rounded-2xl border-2 transition-colors flex items-center justify-between gap-2 ${
                  draft.bonus
                    ? "bg-[#fffbeb] border-[#f0b429]"
                    : "bg-[#f5f1e7] border-[#e6decb]"
                }">
                  <!-- Left: Player Name -->
                  <div class="flex items-center gap-2 min-w-0 flex-1">
                    <span class="w-8 h-8 rounded-xl font-display font-black text-xs flex items-center justify-center shrink-0 ${AVATAR_PALETTES[idx % AVATAR_PALETTES.length]}">
                      ${idx + 1}
                    </span>
                    <div class="min-w-0">
                      <div class="flex items-center gap-1 font-display font-extrabold text-sm text-[#18262f]">
                        <span class="truncate">${escapeHtml(p.name)}</span>
                        ${isHost ? `<span class="text-[#d97706] shrink-0">${ICONS.crown}</span>` : ""}
                      </div>
                      <div id="roundTotalBadge_${p.id}" class="text-[11px] font-semibold text-[#667a87] tabular-nums">
                        ${p.score} → <span class="text-[#0d9464] font-bold">${p.score + roundScore}</span>
                      </div>
                    </div>
                  </div>

                  <!-- Right: Stepper + Bonus -->
                  <div class="flex items-center gap-1.5 shrink-0">
                    <div class="inline-flex items-center gap-1 bg-white p-1 rounded-xl border border-[#e0d8c5]">
                      <button type="button" data-score-action="dec" data-score-pid="${p.id}"
                        class="w-9 h-9 rounded-lg bg-[#f3efe4] hover:bg-[#e8e1d1] active:scale-90 text-[#18262f] font-display font-black text-lg flex items-center justify-center transition-all disabled:opacity-30 cursor-pointer"
                        ${draft.points <= 0 ? "disabled" : ""} aria-label="${escapeHtml(t.decPoint)}">
                        −
                      </button>
                      <span id="scoreVal_${p.id}" class="w-7 text-center font-mono font-extrabold text-lg text-[#18262f] tabular-nums">
                        ${draft.points}
                      </span>
                      <button type="button" data-score-action="inc" data-score-pid="${p.id}"
                        class="w-9 h-9 rounded-lg bg-[#195f7a] hover:bg-[#134a60] active:scale-90 text-white font-display font-black text-lg flex items-center justify-center transition-all disabled:opacity-30 cursor-pointer"
                        ${draft.points >= 6 ? "disabled" : ""} aria-label="${escapeHtml(t.incPoint)}">
                        +
                      </button>
                    </div>

                    <label id="bonusPill_${p.id}" class="h-11 px-2.5 rounded-xl border-2 font-display font-extrabold text-xs inline-flex items-center gap-1 cursor-pointer select-none transition-all active:scale-95 ${
                      draft.bonus
                        ? "bg-[#ffd84d] border-[#c48300] text-[#13232d]"
                        : "bg-white border-[#e0d8c5] text-[#7a8c99]"
                    }" title="${escapeHtml(t.bonusCol)}">
                      <input type="checkbox" data-bonus-pid="${p.id}" ${draft.bonus ? "checked" : ""} class="sr-only" />
                      <span class="${draft.bonus ? "text-[#9a5c00]" : "text-[#b6c3cc]"}">${ICONS.star}</span>
                      <span>+1</span>
                    </label>
                  </div>
                </div>
              `;
              })
              .join("")}
          </div>

          <div class="pt-2 mt-2 border-t border-[#ebe2ce] text-[11px] font-semibold text-[#637682] text-center shrink-0">
            ${escapeHtml(isRu ? "6 очков → ★ +1 автоматически" : "6 points → ★ +1 auto-enabled")}
          </div>
        </section>

        <!-- Bottom Thumb-Zone Actions -->
        <div class="flex items-center gap-2.5 shrink-0">
          <button id="restartTimerBtn" type="button"
            class="tile-btn w-14 min-h-[56px] text-[#152936] dark:text-white cursor-pointer shrink-0"
            title="${escapeHtml(t.restartTimerBtn)}" aria-label="${escapeHtml(t.restartTimerBtn)}">
            ${ICONS.refresh}
          </button>

          <button id="saveRoundBtn" type="button"
            class="btn-emerald-3d flex-1 min-h-[56px] px-5 font-display font-black text-sm sm:text-base uppercase tracking-wide flex items-center justify-center gap-2 cursor-pointer">
            <span>${escapeHtml(isLastRound ? t.finishGameBtn : isRu ? "Следующий раунд" : "Next round")}</span>
            <span>${isLastRound ? "" : "→"}</span>
          </button>
        </div>
      </div>
    `;
  }

  // Bind shared header/peek triggers
  document.getElementById("gameStandingsBtn")?.addEventListener("click", () => {
    playFeedback("click", 35);
    standingsModalOpen = true;
    renderStandingsModal(t);
  });

  const openRoundInfo = () => {
    playFeedback("click", 35);
    roundInfoModalOpen = true;
    renderRoundInfoModal(t);
  };
  document
    .getElementById("gameRoundInfoBtn")
    ?.addEventListener("click", openRoundInfo);
  document
    .getElementById("scoringTopicPeekBtn")
    ?.addEventListener("click", openRoundInfo);

  document
    .getElementById("toggleBlitzTopicsBtn")
    ?.addEventListener("click", () => {
      playFeedback("click", 28);
      scoringBlitzExpanded = !scoringBlitzExpanded;
      render();
    });

  // Bind Briefing Actions
  document.getElementById("speakPromptBtn")?.addEventListener("click", () => {
    playFeedback("click", 30);
    speakCurrentPrompt();
  });

  document.getElementById("changeCardBtn")?.addEventListener("click", () => {
    if (isFlippingCard) return;
    isFlippingCard = true;
    playFeedback("flip", 35);

    const cardEl = document.getElementById("activePromptCard");
    const completeSwap = () => {
      const currentIdx =
        typeof state.card?.cardIndex === "number" ? [state.card.cardIndex] : [];
      const { card: nextCard } = drawCard(roundType, currentIdx);
      state.card = nextCard;
      state.remaining = state.timerDuration;
      state.timerEndsAt = null;
      state.phase = "briefing";
      pendingCardFlipIn = true;
      isFlippingCard = false;
      saveStoredState(state);
      render();
    };

    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    if (cardEl && !reduceMotion) {
      cardEl.classList.remove("anim-card-deal", "anim-card-flip-in");
      void cardEl.offsetWidth;
      cardEl.classList.add("anim-card-flip-out");
      window.setTimeout(completeSwap, 165);
    } else {
      completeSwap();
    }
  });

  document.getElementById("startTimerBtn")?.addEventListener("click", () => {
    playFeedback("click", 55);
    ensureWakeLock();
    state.phase = "timer";
    state.timerEndsAt = Date.now() + state.remaining * 1000;
    saveStoredState(state);
    render();
  });

  document.getElementById("skipToScoringBtn")?.addEventListener("click", () => {
    playFeedback("click", 40);
    setTimerTensionActive(false);
    scoringBlitzExpanded = false;
    state.phase = "scoring";
    state.timerEndsAt = null;
    state.remaining = 0;
    saveStoredState(state);
    render();
  });

  // Bind Timer Actions
  document.getElementById("pauseTimerBtn")?.addEventListener("click", () => {
    playFeedback("click", 35);
    setTimerTensionActive(false);
    state.remaining = Math.max(
      0,
      Math.ceil((state.timerEndsAt - Date.now()) / 1000),
    );
    state.timerEndsAt = null;
    state.phase = "briefing";
    saveStoredState(state);
    render();
  });

  document.getElementById("addTimeBtn")?.addEventListener("click", () => {
    playFeedback("click", 35);
    const currentRem = state.timerEndsAt
      ? Math.max(0, Math.ceil((state.timerEndsAt - Date.now()) / 1000))
      : state.remaining;
    const newRem = currentRem + 15;
    state.remaining = newRem;
    if (newRem > state.timerDuration) state.timerDuration = newRem;
    state.timerEndsAt = state.timerEndsAt ? Date.now() + newRem * 1000 : null;
    saveStoredState(state);
    render();
  });

  document
    .getElementById("finishTimerEarlyBtn")
    ?.addEventListener("click", () => {
      setTimerTensionActive(false);
      playFeedback("gong", [250, 100, 350]);
      scoringBlitzExpanded = false;
      state.phase = "scoring";
      state.timerEndsAt = null;
      state.remaining = 0;
      saveStoredState(state);
      render();
    });

  // Bind Scoring Actions
  document.getElementById("restartTimerBtn")?.addEventListener("click", () => {
    playFeedback("click", 40);
    scoringBlitzExpanded = false;
    state.phase = "briefing";
    state.remaining = state.timerDuration;
    state.timerEndsAt = null;
    saveStoredState(state);
    render();
  });

  function updateScoringRow(pid, celebrateBonus = false) {
    const p = state.players.find((x) => x.id === pid);
    if (!p) return;
    const draft = state.draftScores[pid] || { points: 0, bonus: false };
    const roundScore = draft.points + (draft.bonus ? 1 : 0);

    const rowEl = document.getElementById(`scoringRow_${pid}`);
    if (rowEl) {
      rowEl.className = `p-2.5 sm:p-3 rounded-2xl border-2 transition-colors flex items-center justify-between gap-2 ${
        draft.bonus
          ? "bg-[#fffbeb] border-[#f0b429]"
          : "bg-[#f5f1e7] border-[#e6decb]"
      }`;
      if (celebrateBonus && draft.bonus) {
        rowEl.classList.remove("anim-bonus-row");
        void rowEl.offsetWidth;
        rowEl.classList.add("anim-bonus-row");
      }
    }

    const scoreVal = document.getElementById(`scoreVal_${pid}`);
    if (scoreVal) {
      scoreVal.textContent = String(draft.points);
      scoreVal.classList.remove("anim-score-pop");
      void scoreVal.offsetWidth;
      scoreVal.classList.add("anim-score-pop");
    }

    const decBtn = container.querySelector(
      `[data-score-action="dec"][data-score-pid="${pid}"]`,
    );
    if (decBtn) decBtn.disabled = draft.points <= 0;

    const incBtn = container.querySelector(
      `[data-score-action="inc"][data-score-pid="${pid}"]`,
    );
    if (incBtn) incBtn.disabled = draft.points >= 6;

    const chk = container.querySelector(`[data-bonus-pid="${pid}"]`);
    if (chk) chk.checked = !!draft.bonus;

    const pill = document.getElementById(`bonusPill_${pid}`);
    if (pill) {
      pill.className = `h-11 px-2.5 rounded-xl border-2 font-display font-extrabold text-xs inline-flex items-center gap-1 cursor-pointer select-none transition-all active:scale-95 ${
        draft.bonus
          ? "bg-[#ffd84d] border-[#c48300] text-[#13232d]"
          : "bg-white border-[#e0d8c5] text-[#7a8c99]"
      }`;
      const starSpan = pill.querySelector("span");
      if (starSpan) {
        starSpan.className = draft.bonus ? "text-[#9a5c00]" : "text-[#b6c3cc]";
      }
      if (celebrateBonus && draft.bonus) {
        pill.classList.remove("anim-bonus-burst");
        void pill.offsetWidth;
        pill.classList.add("anim-bonus-burst");
      }
    }

    const totalEl = document.getElementById(`roundTotalBadge_${pid}`);
    if (totalEl) {
      totalEl.innerHTML = `${p.score} → <span class="text-[#0d9464] font-bold">${p.score + roundScore}</span>`;
    }
  }

  container.querySelectorAll("[data-score-action]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const pid = e.currentTarget.dataset.scorePid;
      const action = e.currentTarget.dataset.scoreAction;
      const cur = state.draftScores[pid] || { points: 0, bonus: false };
      let newPts = cur.points;
      if (action === "inc" && newPts < 6) newPts += 1;
      else if (action === "dec" && newPts > 0) newPts -= 1;
      else return;

      const autoBonus =
        newPts === 6
          ? true
          : newPts < 6 && cur.points === 6
            ? false
            : cur.bonus;
      const justEarnedBonus = !cur.bonus && autoBonus;

      if (justEarnedBonus) {
        playFeedback("sparkle", [40, 45, 70]);
      } else {
        playFeedback("click", 30);
      }

      state.draftScores[pid] = { points: newPts, bonus: autoBonus };
      saveStoredState(state);
      updateScoringRow(pid, justEarnedBonus);
    });
  });

  container.querySelectorAll("[data-bonus-pid]").forEach((chk) => {
    chk.addEventListener("change", (e) => {
      const pid = e.currentTarget.dataset.bonusPid;
      const cur = state.draftScores[pid] || { points: 0, bonus: false };
      const nextBonus = e.currentTarget.checked;
      const justEarnedBonus = !cur.bonus && nextBonus;

      if (justEarnedBonus) {
        playFeedback("sparkle", [40, 45, 70]);
      } else {
        playFeedback("click", 35);
      }

      state.draftScores[pid] = {
        points: cur.points,
        bonus: nextBonus,
      };
      saveStoredState(state);
      updateScoringRow(pid, justEarnedBonus);
    });
  });

  document.getElementById("saveRoundBtn")?.addEventListener("click", () => {
    dismissTimeUpOverlay();
    if (r >= 5) {
      playFeedback("fanfare", [150, 100, 250, 100, 400]);
    } else {
      playFeedback("click", 60);
    }

    state.players = state.players.map((p) => {
      const draft = state.draftScores[p.id] || { points: 0, bonus: false };
      const roundTotal = draft.points + (draft.bonus ? 1 : 0);
      return {
        ...p,
        score: p.score + roundTotal,
        bonus: p.bonus + (draft.bonus ? 1 : 0),
      };
    });

    markCardAsUsed(
      roundType,
      card.cardIndex,
      decksRU[roundType]?.length || 108,
    );

    state.history.push({
      type: roundType,
      cardIndex: card.cardIndex,
      scores: { ...state.draftScores },
    });

    scoringBlitzExpanded = false;

    if (r >= 5) {
      state.screen = "finish";
      state.phase = "scoring";
      finishTab = "podium";
      shouldCelebrateFinish = true;
      saveStoredState(state);
      render();
      return;
    }

    const nextRound = r + 1;
    const nextType = ROUND_SEQUENCE[nextRound];
    let nextCard;
    if (nextType === "owl" || nextType === "lark") {
      const topicDraw = drawTopicChoices(nextType);
      state.topicChoices = topicDraw.choices;
      nextCard = topicDraw.choices[0];
    } else {
      const cardDraw = drawCard(nextType);
      nextCard = cardDraw.card;
      state.topicChoices = null;
    }

    const nextDraft = {};
    state.players.forEach((p) => {
      nextDraft[p.id] = { points: 0, bonus: false };
    });

    state.round = nextRound;
    state.card = nextCard;
    state.draftScores = nextDraft;
    state.phase = "briefing";
    state.remaining = state.timerDuration;
    state.timerEndsAt = null;
    topicChoiceRevealedRound = null;

    saveStoredState(state);
    render();
  });
}

// ============================================================
// SCREEN 4: FINISH (2 CLEAN ZERO-SCROLL TABS: PODIUM | DETAILS)
// ============================================================
function animateFinishCounters(container) {
  const reduceMotion =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  const els = container.querySelectorAll("[data-countup-target]");
  els.forEach((el) => {
    const target = Number(el.dataset.countupTarget || 0);
    const delay = Number(el.dataset.countupDelay || 0);
    if (reduceMotion || target <= 0) {
      el.textContent = String(target);
      return;
    }
    el.textContent = "0";
    window.setTimeout(() => {
      const startTime = performance.now();
      const duration = 680;
      const step = (now) => {
        const progress = Math.min(1, (now - startTime) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = String(Math.round(target * eased));
        if (progress < 1) {
          requestAnimationFrame(step);
        } else {
          el.textContent = String(target);
        }
      };
      requestAnimationFrame(step);
    }, delay);
  });
}

function renderFinishScreen(container, t) {
  if (!state) return;

  const isRu = settings.language === "ru";
  const ranked = [...state.players].sort(
    (a, b) => b.score - a.score || b.bonus - a.bonus,
  );
  const topPlayer = ranked[0];
  const winners = ranked.filter(
    (p) => p.score === topPlayer.score && p.bonus === topPlayer.bonus,
  );
  const isTie = winners.length > 1;
  const runCeremony = finishTab === "podium" && shouldCelebrateFinish;
  if (runCeremony) {
    shouldCelebrateFinish = false;
  }

  const getPromptTitle = (type, cardIndex) => {
    const deck = settings.language === "en" ? decksEN : decksRU;
    if (type === "blitz") {
      return settings.language === "en"
        ? "Six quick categories"
        : "Шесть быстрых категорий";
    }
    return deck[type][cardIndex] || decksRU[type][cardIndex] || "";
  };

  const confettiColors = [
    "#ffd84d",
    "#f56352",
    "#1fc287",
    "#38bdf8",
    "#fb923c",
    "#1d4ed8",
  ];
  const confettiOffset = runCeremony ? 0.62 : 0;
  const confettiHtml = Array.from({ length: 28 }, (_, i) => {
    const left = Math.round((i / 28) * 100);
    const color = confettiColors[i % confettiColors.length];
    const width = 7 + (i % 4);
    const height = 11 + (i % 5);
    const delay = (confettiOffset + ((i * 71) % 850) / 1000).toFixed(2);
    const dur = (2.0 + ((i * 43) % 1100) / 1000).toFixed(2);
    const drift = (i % 2 === 0 ? 1 : -1) * (16 + (i % 5) * 10);
    const spin = (i % 2 === 0 ? 1 : -1) * (320 + (i % 4) * 90);
    return `<span class="confetti-piece" style="left:${left}%;width:${width}px;height:${height}px;background:${color};--delay:${delay}s;--dur:${dur}s;--drift-x:${drift}px;--spin:${spin}deg;"></span>`;
  }).join("");

  container.innerHTML = `
    <div class="flex-1 flex flex-col justify-between max-w-2xl w-full mx-auto px-3.5 sm:px-6 pt-2 pb-5 min-h-[calc(100dvh-61px)] gap-3.5 anim-screen">
      <!-- Solid Segmented Tab Switcher -->
      <div class="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#e5dfd1] border border-[#d6cebc] dark:bg-[#183342] dark:border-[#2b5064] shrink-0">
        <button id="finishTabPodium" type="button"
          class="min-h-[40px] rounded-xl font-display font-extrabold text-xs sm:text-sm transition-all cursor-pointer ${
            finishTab === "podium"
              ? "bg-[#ffd84d] text-[#13232d] shadow-xs"
              : "text-[#526877] hover:text-[#152936] dark:text-[#a4c5d6] dark:hover:text-white"
          }">
          ${escapeHtml(isRu ? "Победитель" : "Podium")}
        </button>
        <button id="finishTabDetails" type="button"
          class="min-h-[40px] rounded-xl font-display font-extrabold text-xs sm:text-sm transition-all cursor-pointer ${
            finishTab === "details"
              ? "bg-[#ffd84d] text-[#13232d] shadow-xs"
              : "text-[#526877] hover:text-[#152936] dark:text-[#a4c5d6] dark:hover:text-white"
          }">
          ${escapeHtml(isRu ? "Таблица и раунды" : "Scores & rounds")}
        </button>
      </div>

      ${
        finishTab === "podium"
          ? `
        <!-- VIEW 1: CEREMONIAL PODIUM -->
        <div class="flex-1 flex flex-col justify-center space-y-4">
          <div class="deck-card-frame bg-gradient-to-br from-[#ffffff] via-[#fffaf0] to-[#f7ecd2] border-2 border-[#e8ca7a] text-[#152936] dark:from-[#174b63] dark:via-[#12384c] dark:to-[#0e2a39] dark:border-[#357391] dark:text-white p-5 sm:p-7 text-center relative overflow-hidden ${runCeremony ? "anim-podium-hero" : ""}" ${runCeremony ? 'style="animation-delay: 580ms;"' : ""}>
            <div class="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
              ${confettiHtml}
            </div>
            <div class="relative z-10 flex flex-col items-center space-y-2.5">
              <div class="w-16 h-16 hex-crest bg-gradient-to-b from-[#ffe26a] to-[#f0a10a] text-[#13232d] flex items-center justify-center shadow-lg anim-crest-float">
                <div class="w-7 h-7">${ICONS.trophy}</div>
              </div>
              <div class="text-[11px] font-display font-extrabold uppercase tracking-widest text-[#b45309] dark:text-[#ffd84d]">
                ${escapeHtml(t.gameComplete)}
              </div>
              <h1 class="font-display font-black text-2xl sm:text-3xl leading-tight text-balance">
                ${
                  isTie
                    ? escapeHtml(
                        t.winnersTie.replace(
                          "{names}",
                          winners.map((w) => w.name).join(" & "),
                        ),
                      )
                    : escapeHtml(t.winnerTitle.replace("{name}", topPlayer.name))
                }
              </h1>
              <div class="font-mono font-extrabold text-sm text-[#526877] dark:text-[#cfe6f2] tabular-nums">
                <span ${runCeremony ? `data-countup-target="${topPlayer.score}" data-countup-delay="680"` : ""}>${topPlayer.score}</span> ${escapeHtml(t.pointsWord)} · ${topPlayer.bonus} ${escapeHtml(t.bonusesWord)}
              </div>
            </div>
          </div>

          ${
            ranked.length >= 3
              ? `
            <div class="grid grid-cols-3 gap-2.5 items-end pt-1">
              <!-- 2nd (reveals 2nd in ceremony) -->
              <div class="paper-card p-3 text-center space-y-1 ${runCeremony ? "anim-podium-rise" : "anim-stagger"}" style="animation-delay: ${runCeremony ? "380ms" : "80ms"};">
                <div class="w-8 h-8 mx-auto rounded-xl bg-[#dce6ec] text-[#334854] font-display font-black text-xs flex items-center justify-center">2</div>
                <div class="font-display font-extrabold text-xs sm:text-sm text-[#18262f] truncate">${escapeHtml(ranked[1].name)}</div>
                <div class="font-mono font-black text-xl text-[#334854] tabular-nums leading-none" ${runCeremony ? `data-countup-target="${ranked[1].score}" data-countup-delay="420"` : ""}>${ranked[1].score}</div>
              </div>
              <!-- 1st (reveals last with fanfare!) -->
              <div class="paper-card p-3.5 text-center space-y-1.5 border-2 border-[#f0a10a] -translate-y-1.5 ${runCeremony ? "anim-podium-rise" : "anim-stagger"}" style="animation-delay: ${runCeremony ? "660ms" : "40ms"};">
                <div class="w-9 h-9 mx-auto rounded-xl bg-[#ffd84d] text-[#13232d] flex items-center justify-center">${ICONS.crown}</div>
                <div class="font-display font-black text-sm sm:text-base text-[#18262f] truncate">${escapeHtml(ranked[0].name)}</div>
                <div class="font-mono font-black text-2xl text-[#0d9464] tabular-nums leading-none" ${runCeremony ? `data-countup-target="${ranked[0].score}" data-countup-delay="700"` : ""}>${ranked[0].score}</div>
              </div>
              <!-- 3rd (reveals 1st in ceremony) -->
              <div class="paper-card p-3 text-center space-y-1 ${runCeremony ? "anim-podium-rise" : "anim-stagger"}" style="animation-delay: ${runCeremony ? "120ms" : "120ms"};">
                <div class="w-8 h-8 mx-auto rounded-xl bg-[#fed7aa] text-[#9a3412] font-display font-black text-xs flex items-center justify-center">3</div>
                <div class="font-display font-extrabold text-xs sm:text-sm text-[#18262f] truncate">${escapeHtml(ranked[2].name)}</div>
                <div class="font-mono font-black text-xl text-[#9a3412] tabular-nums leading-none" ${runCeremony ? `data-countup-target="${ranked[2].score}" data-countup-delay="180"` : ""}>${ranked[2].score}</div>
              </div>
            </div>
          `
              : ""
          }

          ${
            ranked.length > 3
              ? `
            <div class="surface-dark-card px-3.5 py-2.5 flex items-center gap-2 overflow-x-auto text-xs font-bold text-[#3c5261] dark:text-[#d5e8f2] ${runCeremony ? "anim-stagger" : ""}" ${runCeremony ? 'style="animation-delay: 860ms;"' : ""}>
              ${ranked
                .slice(3)
                .map(
                  (p, i) => `
                <span class="shrink-0 whitespace-nowrap">${i + 4}. ${escapeHtml(p.name)} <span class="text-[#b45309] dark:text-[#ffd84d] font-mono">${p.score}</span></span>
              `,
                )
                .join('<span class="text-[#b6afa0] dark:text-[#4a748a]">·</span>')}
            </div>
          `
              : ""
          }
        </div>
      `
          : `
        <!-- VIEW 2: FULL SCOREBOARD & ROUND BREAKDOWN -->
        <div class="paper-card flex-1 min-h-0 flex flex-col p-4 overflow-hidden anim-step-next">
          <div class="flex-1 overflow-y-auto space-y-4 pr-0.5 min-h-0">
            <div class="space-y-1.5">
              ${ranked
                .map(
                  (p, idx) => `
                <div class="flex items-center justify-between px-3 py-2 rounded-2xl ${idx === 0 ? "bg-[#fff6d6] border border-[#facc15]" : "bg-[#f5f1e7]"}">
                  <div class="flex items-center gap-2.5 min-w-0">
                    <span class="w-7 h-7 rounded-xl font-display font-black text-xs flex items-center justify-center shrink-0 ${AVATAR_PALETTES[idx % AVATAR_PALETTES.length]}">
                      ${idx + 1}
                    </span>
                    <span class="font-display font-extrabold text-sm text-[#18262f] truncate">${escapeHtml(p.name)}</span>
                  </div>
                  <div class="flex items-baseline gap-2.5 tabular-nums shrink-0">
                    <span class="text-xs font-semibold text-[#667a87]">${p.bonus} ${escapeHtml(t.bonusShort)}</span>
                    <span class="font-mono font-black text-base text-[#18262f]">${p.score}</span>
                  </div>
                </div>
              `,
                )
                .join("")}
            </div>

            <div class="overflow-x-auto rounded-2xl border border-[#e6decb]">
              <table class="w-full text-left text-xs border-collapse min-w-[330px]">
                <thead>
                  <tr class="border-b border-[#e6decb] text-[#5e727f] font-display font-bold uppercase text-[10px] bg-[#f5f1e7]">
                    <th class="py-2 px-2.5 sticky left-0 bg-[#f5f1e7] z-10">${escapeHtml(t.roundCol)}</th>
                    <th class="py-2 px-2">${escapeHtml(t.themeCol)}</th>
                    ${ranked
                      .map(
                        (p) =>
                          `<th class="py-2 px-1.5 text-right truncate max-w-[64px]">${escapeHtml(p.name)}</th>`,
                      )
                      .join("")}
                  </tr>
                </thead>
                <tbody class="divide-y divide-[#efe8d8] bg-white">
                  ${state.history
                    .map((h, rIdx) => {
                      const stTheme = getRoundTheme(h.type);
                      const title = getPromptTitle(h.type, h.cardIndex);
                      return `
                      <tr>
                        <td class="py-2 px-2.5 font-display font-bold whitespace-nowrap sticky left-0 bg-white z-10">
                          <span class="inline-flex items-center gap-1 ${stTheme.badgeText}">
                            <span class="w-3.5 h-3.5">${stTheme.icon}</span>
                            <span>${rIdx + 1}</span>
                          </span>
                        </td>
                        <td class="py-2 px-2 text-[#4c606c] max-w-[125px] truncate" title="${escapeHtml(title)}">${escapeHtml(title)}</td>
                        ${ranked
                          .map((p) => {
                            const sc = h.scores[p.id];
                            if (!sc)
                              return '<td class="py-2 px-1.5 text-right text-[#b5c2ca]">–</td>';
                            const tot = sc.points + (sc.bonus ? 1 : 0);
                            return `<td class="py-2 px-1.5 text-right font-mono font-bold tabular-nums text-[#18262f]">${tot}${sc.bonus ? '<span class="text-[#d97706]">*</span>' : ""}</td>`;
                          })
                          .join("")}
                      </tr>
                    `;
                    })
                    .join("")}
                </tbody>
              </table>
            </div>
            <p class="text-[11px] font-medium text-[#667a87]">
              ${escapeHtml(t.bonusAsteriskNote)}
            </p>
          </div>
        </div>
      `
      }

      <!-- Bottom Thumb-Zone Actions -->
      <div class="flex items-center gap-2.5 shrink-0">
        <button id="finishHomeBtn" type="button"
          class="tile-btn min-h-[54px] px-4 text-[#152936] dark:text-white font-display font-bold text-sm gap-1.5 cursor-pointer shrink-0">
          ${ICONS.home}
          <span>${escapeHtml(isRu ? "В меню" : "Home")}</span>
        </button>

        <button id="rematchBtn" type="button"
          class="btn-gold-3d flex-1 min-h-[54px] px-5 font-display font-black text-sm sm:text-base uppercase tracking-wide flex items-center justify-center gap-2 cursor-pointer">
          ${ICONS.refresh}
          <span>${escapeHtml(t.playAgainSamePlayers)}</span>
        </button>
      </div>
    </div>
  `;

  if (runCeremony) {
    animateFinishCounters(container);
  }

  document.getElementById("finishTabPodium")?.addEventListener("click", () => {
    if (finishTab === "podium") return;
    playFeedback("click", 30);
    finishTab = "podium";
    render();
  });

  document.getElementById("finishTabDetails")?.addEventListener("click", () => {
    if (finishTab === "details") return;
    playFeedback("click", 30);
    finishTab = "details";
    render();
  });

  document.getElementById("finishHomeBtn")?.addEventListener("click", () => {
    playFeedback("click", 40);
    state.screen = "home";
    saveStoredState(state);
    render();
  });

  document.getElementById("rematchBtn")?.addEventListener("click", () => {
    playFeedback("click", 55);
    const playerNames = state.players.map((p) => p.name);
    saveLastPartyPlayers(playerNames);
    savePastPlayers(playerNames);
    ensureWakeLock();
    const initialPlayers = playerNames.map((name, i) => ({
      id: `p_${Date.now()}_${i}`,
      name,
      score: 0,
      bonus: 0,
    }));

    const firstType = ROUND_SEQUENCE[0];
    const topicDraw = drawTopicChoices(firstType);
    const card = topicDraw.choices[0];

    const draftScores = {};
    initialPlayers.forEach((p) => {
      draftScores[p.id] = { points: 0, bonus: false };
    });

    state = {
      screen: "game",
      phase: "briefing",
      round: 0,
      strictness: state.strictness,
      timerDuration: state.timerDuration,
      remaining: state.timerDuration,
      timerEndsAt: null,
      players: initialPlayers,
      card,
      topicChoices: topicDraw.choices,
      draftScores,
      history: [],
      startedAt: Date.now(),
    };

    lastAnimatedCardKey = "";
    topicChoiceRevealedRound = null;
    scoringBlitzExpanded = false;
    shouldCelebrateFinish = false;
    saveStoredState(state);
    render();
  });
}

// ============================================================
// MODAL: DECKS SHOWCASE
// ============================================================
function renderDecksModal(t) {
  const modal = document.getElementById("decksModal");
  if (!modal) return;
  if (!decksModalOpen) {
    modal.innerHTML = "";
    return;
  }

  const isRu = settings.language === "ru";
  const usedCards = loadUsedCards();
  const owlTotal = decksRU.owl.length;
  const larkTotal = decksRU.lark.length;
  const blitzTotal = decksRU.blitz.length;
  const owlRemain = Math.max(0, owlTotal - (usedCards.owl?.length || 0));
  const larkRemain = Math.max(0, larkTotal - (usedCards.lark?.length || 0));
  const blitzRemain = Math.max(0, blitzTotal - (usedCards.blitz?.length || 0));
  const hasUsedAny =
    owlRemain < owlTotal || larkRemain < larkTotal || blitzRemain < blitzTotal;

  modal.innerHTML = `
    <div class="fixed inset-0 z-50 flex items-center justify-center p-3.5 bg-[#10232e]/55 dark:bg-[#09151c]/80 anim-modal-backdrop" data-decks-dismiss>
      <section class="w-full max-w-md overflow-hidden rounded-[26px] border-2 border-[#d6cebc] dark:border-[#2d5366] bg-[#fffdf7] text-[#18262f] shadow-2xl anim-modal-pop" role="dialog" aria-modal="true">
        <div class="flex items-center justify-between px-5 py-4 bg-[#f5f0e4] text-[#152936] border-b border-[#e5decb] dark:bg-[#173240] dark:text-white dark:border-transparent">
          <div class="flex items-center gap-2.5 min-w-0">
            <span class="w-9 h-9 rounded-xl bg-[#ebe4d3] dark:bg-[#24485c] flex items-center justify-center text-[#b45309] dark:text-[#ffd84d] shrink-0">${ICONS.cards}</span>
            <div class="min-w-0">
              <h2 class="font-display font-black text-base truncate">
                ${escapeHtml(t.decksTitle.replace("{count}", String(owlTotal)))}
              </h2>
              <p class="text-[11px] font-medium text-[#5a707e] dark:text-[#9fc2d4] truncate">
                ${escapeHtml(isRu ? "Случайные задания без повторов" : "Random non-repeating prompts")}
              </p>
            </div>
          </div>
          <button id="closeDecksBtn" type="button" class="w-9 h-9 rounded-xl bg-[#ebe4d3] hover:bg-[#dfd6c2] dark:bg-[#24485c] dark:hover:bg-[#2f5d75] flex items-center justify-center cursor-pointer shrink-0">
            ${ICONS.close}
          </button>
        </div>

        <div class="p-4 space-y-2.5">
          <div class="flex items-center gap-3 p-3 rounded-2xl bg-[#eff6ff] border border-[#bfdbfe]">
            <div class="w-11 h-11 rounded-2xl bg-[#1d4ed8] text-white p-2 shrink-0">${ICONS.owl}</div>
            <div class="flex-1 min-w-0">
              <div class="flex items-baseline justify-between gap-2">
                <h3 class="font-display font-extrabold text-sm text-[#1e3a8a]">${escapeHtml(t.owlName)}</h3>
                <span class="font-mono font-bold text-xs text-[#1d4ed8] tabular-nums">${owlRemain}/${owlTotal}</span>
              </div>
              <p class="text-xs font-medium text-[#3b5278] leading-snug mt-0.5">${escapeHtml(t.owlDesc)}</p>
            </div>
          </div>

          <div class="flex items-center gap-3 p-3 rounded-2xl bg-[#fff7ed] border border-[#fed7aa]">
            <div class="w-11 h-11 rounded-2xl bg-[#ea580c] text-[#fef08a] p-2 shrink-0">${ICONS.lark}</div>
            <div class="flex-1 min-w-0">
              <div class="flex items-baseline justify-between gap-2">
                <h3 class="font-display font-extrabold text-sm text-[#9a3412]">${escapeHtml(t.larkName)}</h3>
                <span class="font-mono font-bold text-xs text-[#c2410c] tabular-nums">${larkRemain}/${larkTotal}</span>
              </div>
              <p class="text-xs font-medium text-[#7a4f34] leading-snug mt-0.5">${escapeHtml(t.larkDesc)}</p>
            </div>
          </div>

          <div class="flex items-center gap-3 p-3 rounded-2xl bg-[#fef2f2] border border-[#fecaca]">
            <div class="w-11 h-11 rounded-2xl bg-[#dc2626] text-white p-2 shrink-0">${ICONS.blitz}</div>
            <div class="flex-1 min-w-0">
              <div class="flex items-baseline justify-between gap-2">
                <h3 class="font-display font-extrabold text-sm text-[#991b1b]">${escapeHtml(t.blitzName)}</h3>
                <span class="font-mono font-bold text-xs text-[#dc2626] tabular-nums">${blitzRemain}/${blitzTotal}</span>
              </div>
              <p class="text-xs font-medium text-[#7a4444] leading-snug mt-0.5">${escapeHtml(t.blitzDesc)}</p>
            </div>
          </div>

          <p class="text-[11px] font-medium text-[#637682] px-1 pt-1 leading-relaxed">
            ${escapeHtml(t.deckCycleNotice.replace("{count}", String(owlTotal)))}
          </p>

          ${
            hasUsedAny
              ? `
            <button id="resetDecksCycleBtn" type="button"
              class="w-full min-h-[42px] rounded-xl bg-[#e7f2f6] hover:bg-[#d5e8ef] text-[#14536b] font-display font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer">
              ${ICONS.refresh}
              <span>${escapeHtml(isRu ? "Сбросить историю сыгранных карт" : "Reset played cards history")}</span>
            </button>
          `
              : ""
          }
        </div>
      </section>
    </div>
  `;

  const close = () => {
    playFeedback("click", 30);
    decksModalOpen = false;
    modal.innerHTML = "";
  };

  modal
    .querySelector("[data-decks-dismiss]")
    ?.addEventListener("click", (e) => {
      if (e.target === e.currentTarget) close();
    });
  document.getElementById("closeDecksBtn")?.addEventListener("click", close);
  document
    .getElementById("resetDecksCycleBtn")
    ?.addEventListener("click", () => {
      playFeedback("click", 40);
      resetUsedCards();
      renderDecksModal(t);
      if (state?.screen === "setup" && setupStep === 2) render();
    });
}

// ============================================================
// MODAL: LIVE STANDINGS
// ============================================================
function renderStandingsModal(t) {
  const modal = document.getElementById("standingsModal");
  if (!modal) return;
  if (!standingsModalOpen) {
    modal.innerHTML = "";
    return;
  }

  const players = state?.players || [];
  const sorted = [...players].sort(
    (a, b) => b.score - a.score || b.bonus - a.bonus,
  );
  const hostPlayer =
    state?.players?.[state.round % state.players.length] || null;

  modal.innerHTML = `
    <div class="fixed inset-0 z-50 flex items-center justify-center p-3.5 bg-[#10232e]/55 dark:bg-[#09151c]/80 anim-modal-backdrop" data-standings-dismiss>
      <section class="w-full max-w-md overflow-hidden rounded-[26px] border-2 border-[#d6cebc] dark:border-[#2d5366] bg-[#fffdf7] text-[#18262f] shadow-2xl anim-modal-pop" role="dialog" aria-modal="true">
        <div class="flex items-center justify-between px-5 py-4 bg-[#f5f0e4] text-[#152936] border-b border-[#e5decb] dark:bg-[#173240] dark:text-white dark:border-transparent">
          <div class="flex items-center gap-2.5 min-w-0">
            <span class="w-9 h-9 rounded-xl bg-[#ebe4d3] dark:bg-[#24485c] flex items-center justify-center text-[#b45309] dark:text-[#ffd84d] shrink-0">${ICONS.trophy}</span>
            <h2 class="font-display font-black text-base truncate">${escapeHtml(t.currentStandings)}</h2>
          </div>
          <button id="closeStandingsBtn" type="button" class="w-9 h-9 rounded-xl bg-[#ebe4d3] hover:bg-[#dfd6c2] dark:bg-[#24485c] dark:hover:bg-[#2f5d75] flex items-center justify-center cursor-pointer shrink-0">
            ${ICONS.close}
          </button>
        </div>

        <div class="p-4 space-y-2 max-h-[65vh] overflow-y-auto">
          ${sorted
            .map(
              (p, idx) => `
            <div class="flex items-center justify-between px-3.5 py-2.5 rounded-2xl ${idx === 0 && p.score > 0 ? "bg-[#fff6d6] border border-[#facc15]" : "bg-[#f5f1e7]"}">
              <div class="flex items-center gap-2.5 min-w-0">
                <span class="w-7 h-7 rounded-xl font-display font-black text-xs flex items-center justify-center shrink-0 ${AVATAR_PALETTES[idx % AVATAR_PALETTES.length]}">
                  ${idx + 1}
                </span>
                <span class="font-display font-extrabold text-sm text-[#18262f] truncate">${escapeHtml(p.name)}</span>
                ${hostPlayer && p.id === hostPlayer.id ? `<span class="text-[#d97706] shrink-0">${ICONS.crown}</span>` : ""}
              </div>
              <div class="flex items-baseline gap-2.5 tabular-nums shrink-0">
                <span class="text-xs font-semibold text-[#667a87]">${p.bonus} ${escapeHtml(t.bonusShort)}</span>
                <span class="font-mono font-black text-base text-[#18262f]">${p.score}</span>
              </div>
            </div>
          `,
            )
            .join("")}
        </div>
      </section>
    </div>
  `;

  const close = () => {
    playFeedback("click", 30);
    standingsModalOpen = false;
    modal.innerHTML = "";
  };

  modal
    .querySelector("[data-standings-dismiss]")
    ?.addEventListener("click", (e) => {
      if (e.target === e.currentTarget) close();
    });
  document
    .getElementById("closeStandingsBtn")
    ?.addEventListener("click", close);
}

// ============================================================
// MODAL: ROUND INFO & STRICTNESS GUIDE
// ============================================================
function renderRoundInfoModal(t) {
  const modal = document.getElementById("roundInfoModal");
  if (!modal) return;
  if (!roundInfoModalOpen || !state?.card) {
    modal.innerHTML = "";
    return;
  }

  const card = state.card;
  const roundType = card.type;
  const theme = getRoundTheme(roundType);
  const strictness = state.strictness;

  modal.innerHTML = `
    <div class="fixed inset-0 z-50 flex items-center justify-center p-3.5 bg-[#10232e]/55 dark:bg-[#09151c]/80 anim-modal-backdrop" data-roundinfo-dismiss>
      <section class="w-full max-w-md overflow-hidden rounded-[26px] border-2 border-[#d6cebc] dark:border-[#2d5366] bg-[#fffdf7] text-[#18262f] shadow-2xl anim-modal-pop" role="dialog" aria-modal="true">
        <div class="${theme.cardClass} px-5 py-4 text-white flex items-center justify-between gap-2 border-0 rounded-none">
          <div class="flex items-center gap-2.5 min-w-0">
            <span class="w-6 h-6 shrink-0 text-[#ffd84d]">${theme.icon}</span>
            <h2 class="font-display font-black text-base truncate">${escapeHtml(t[`${roundType}Name`])} · ${state.round + 1}/6</h2>
          </div>
          <button id="closeRoundInfoBtn" type="button" class="w-9 h-9 rounded-xl bg-[#000000]/25 hover:bg-[#000000]/35 flex items-center justify-center cursor-pointer shrink-0">
            ${ICONS.close}
          </button>
        </div>

        <div class="p-4 space-y-3 max-h-[72vh] overflow-y-auto text-xs sm:text-sm">
          <div class="p-3.5 rounded-2xl bg-[#f5f1e7] border border-[#e6decb]">
            <div class="font-display font-extrabold text-sm text-[#18262f]">${escapeHtml(card.title)}</div>
            ${
              roundType === "blitz" && card.items
                ? `<ol class="mt-2 grid grid-cols-1 gap-1 text-xs font-bold text-[#b91c1c]">${card.items.map((it, i) => `<li>${i + 1}. ${escapeHtml(it)}</li>`).join("")}</ol>`
                : ""
            }
          </div>

          <div class="p-3.5 rounded-2xl bg-[#e7f2f6] border border-[#c7dfe8] space-y-1">
            <div class="font-display font-extrabold text-xs text-[#14536b]">${escapeHtml(t.scoringRuleTitle)}</div>
            <p class="text-xs font-medium text-[#2c4a57] leading-relaxed">${escapeHtml(t[`${roundType}ScoringInstruction`])}</p>
          </div>

          <div class="p-3.5 rounded-2xl bg-[#fff8e1] border border-[#f8df94] text-[#6b4806] text-xs leading-relaxed">
            <span class="font-display font-extrabold">${escapeHtml(t.strictnessPrefix)}: ${escapeHtml(strictness === "high" ? t.strictnessHighTag : strictness === "medium" ? t.strictnessMedTag : t.strictnessLowTag)}.</span>
            <span> ${escapeHtml(strictness === "high" ? t.strictnessHighRule : strictness === "medium" ? t.strictnessMedRule : t.strictnessLowRule)}</span>
          </div>

          <p class="text-xs font-medium text-[#637682] px-1 leading-relaxed">${escapeHtml(t.disputeNote)}</p>
        </div>
      </section>
    </div>
  `;

  const close = () => {
    playFeedback("click", 30);
    roundInfoModalOpen = false;
    modal.innerHTML = "";
  };

  modal
    .querySelector("[data-roundinfo-dismiss]")
    ?.addEventListener("click", (e) => {
      if (e.target === e.currentTarget) close();
    });
  document
    .getElementById("closeRoundInfoBtn")
    ?.addEventListener("click", close);
}

// ============================================================
// MODAL: TOPIC CHOICE (HOST PICKS 1 OF 2)
// ============================================================
function renderTopicChoice(t) {
  const modal = document.getElementById("topicChoiceModal");
  if (!modal) return;
  if (!state?.topicChoices?.length) {
    modal.innerHTML = "";
    modal.style.display = "none";
    modal.style.zIndex = "";
    return;
  }

  const isRu = settings.language === "ru";
  const type = state.card.type;
  const theme = getRoundTheme(type);
  const host =
    state.players?.[state.round % state.players.length] || state.players?.[0];
  const handoffKey = `${state.round}_${state.startedAt || 0}`;
  const isRevealed = topicChoiceRevealedRound === handoffKey;

  if (modal.parentElement !== document.body) document.body.appendChild(modal);
  modal.style.display = "block";
  modal.style.position = "fixed";
  modal.style.inset = "0";
  modal.style.zIndex = "9999";

  if (!isRevealed) {
    // STEP 1: HOST HANDOFF PRIVACY SCREEN (SO OTHERS DON'T PEEK AT THE 2 TOPICS)
    modal.innerHTML = `
      <div class="fixed inset-0 flex items-center justify-center overflow-y-auto p-4 bg-[#10232e]/65 dark:bg-[#09151c]/88 anim-modal-backdrop">
        <section class="my-auto w-full max-w-sm overflow-hidden rounded-[28px] border-2 border-[#d6cebc] dark:border-[#2d5366] bg-[#fffdf7] text-[#18262f] shadow-2xl anim-modal-pop" role="dialog" aria-modal="true" aria-labelledby="hostHandoffTitle">
          <div class="${theme.cardClass} px-5 py-4 text-white border-0 rounded-none flex items-center justify-between gap-2">
            <div class="inline-flex items-center gap-1.5 text-xs font-display font-extrabold uppercase tracking-wider text-white/95">
              <span class="w-4 h-4 text-[#ffd84d]">${theme.icon}</span>
              <span>${escapeHtml(t[`${type}Name`])} · ${state.round + 1}/6</span>
            </div>
            <button id="topicLanguageBtn" type="button"
              class="min-w-[40px] h-8 px-2.5 rounded-xl bg-[#000000]/25 hover:bg-[#000000]/35 text-xs font-display font-extrabold text-[#ffd84d] transition-colors cursor-pointer shrink-0">
              ${isRu ? "RU" : "EN"}
            </button>
          </div>

          <div class="p-6 text-center space-y-4">
            <div class="w-16 h-16 mx-auto hex-crest bg-gradient-to-b from-[#ffe26a] to-[#f0a10a] text-[#13232d] flex items-center justify-center shadow-md anim-crest-float">
              <div class="w-7 h-7">${ICONS.crown}</div>
            </div>

            <div class="space-y-1.5">
              <div class="text-xs font-display font-bold uppercase tracking-wider text-[#637682]">
                ${escapeHtml(isRu ? "Передайте телефон ведущему" : "Pass phone to the host")}
              </div>
              <h2 id="hostHandoffTitle" class="font-display font-black text-2xl text-[#18262f] leading-tight">
                ${escapeHtml(host ? host.name : isRu ? "Ведущий" : "Host")}
              </h2>
              <p class="text-xs font-semibold text-[#637682]">
                ${escapeHtml(isRu ? "Остальные игроки не подсматривают!" : "Other players — no peeking!")}
              </p>
            </div>

            <button id="revealTopicChoicesBtn" type="button"
              class="btn-gold-3d w-full min-h-[56px] px-5 font-display font-black text-sm sm:text-base uppercase tracking-wide flex items-center justify-center gap-2 cursor-pointer">
              <span>${escapeHtml(isRu ? "Показать 2 темы" : "Show 2 topics")}</span>
              <span>→</span>
            </button>
          </div>
        </section>
      </div>
    `;

    document
      .getElementById("topicLanguageBtn")
      ?.addEventListener("click", () => {
        settings.language = settings.language === "ru" ? "en" : "ru";
        saveStoredSettings(settings);
        if (state?.card)
          state.card = getCardData(state.card.type, state.card.cardIndex);
        if (state?.topicChoices) {
          state.topicChoices = state.topicChoices.map((choice) =>
            getCardData(choice.type, choice.cardIndex),
          );
        }
        saveStoredState(state);
        playFeedback("click", 35);
        render();
      });

    document
      .getElementById("revealTopicChoicesBtn")
      ?.addEventListener("click", () => {
        playFeedback("flip", 40);
        topicChoiceRevealedRound = handoffKey;
        renderTopicChoice(translations[settings.language]);
      });
    return;
  }

  // STEP 2: HOST PICKS 1 OF 2 TOPICS
  modal.innerHTML = `
    <div class="fixed inset-0 flex items-center justify-center overflow-y-auto p-3.5 sm:p-5 bg-[#10232e]/60 dark:bg-[#09151c]/82">
      <section class="my-auto w-full max-w-md overflow-hidden rounded-[26px] border-2 border-[#d6cebc] dark:border-[#2d5366] bg-[#fffdf7] text-[#18262f] shadow-2xl anim-card-flip-in" role="dialog" aria-modal="true" aria-labelledby="topicChoiceTitle">
        <div class="${theme.cardClass} px-5 py-5 text-white border-0 rounded-none">
          <div class="flex items-start justify-between gap-3">
            <div>
              <div class="inline-flex items-center gap-1.5 text-xs font-display font-extrabold uppercase tracking-wider text-white/90">
                <span class="w-4 h-4 text-[#ffd84d]">${theme.icon}</span>
                <span>${escapeHtml(t[`${type}Name`])} · ${state.round + 1}/6</span>
              </div>
              <h2 id="topicChoiceTitle" class="mt-1 font-display font-black text-xl leading-tight">
                ${isRu ? "Выберите тему раунда" : "Choose this round’s topic"}
              </h2>
            </div>
            <button id="topicLanguageBtn" type="button"
              class="min-w-[40px] h-9 px-3 rounded-xl bg-[#000000]/25 hover:bg-[#000000]/35 text-xs font-display font-extrabold text-[#ffd84d] transition-colors cursor-pointer shrink-0">
              ${isRu ? "RU" : "EN"}
            </button>
          </div>

          ${
            host
              ? `
            <div class="mt-3 inline-flex items-center gap-2 rounded-xl bg-[#ffd84d] text-[#13232d] px-3 py-1.5 font-display font-extrabold text-xs shadow-xs">
              <span>${ICONS.crown}</span>
              <span>${isRu ? "Ведущий:" : "Host:"} ${escapeHtml(host.name)}</span>
            </div>
          `
              : ""
          }
        </div>

        <div class="p-4 space-y-2.5">
          ${state.topicChoices
            .map(
              (choice, index) => `
            <button type="button" data-topic-index="${index}"
              class="group w-full min-h-[72px] p-3.5 rounded-2xl border-2 border-[#e6decb] bg-[#f5f1e7] hover:border-[#195f7a] hover:bg-[#edf5f8] active:scale-[0.98] flex items-center gap-3 text-left transition-all cursor-pointer">
              <span class="w-10 h-10 rounded-xl bg-[#173240] text-[#ffd84d] font-display font-black text-base flex items-center justify-center shrink-0">
                ${index + 1}
              </span>
              <span class="font-display font-extrabold text-base text-[#18262f] leading-snug flex-1">
                ${escapeHtml(choice.title)}
              </span>
              <span class="text-[#8a9ba6] group-hover:text-[#195f7a] transition-colors shrink-0">
                ${ICONS.chevronRight}
              </span>
            </button>
          `,
            )
            .join("")}

          <div class="pt-1.5">
            <button type="button" id="replaceTopicChoicesBtn"
              class="w-full min-h-[44px] rounded-xl bg-[#e7f2f6] hover:bg-[#d5e8ef] active:scale-[0.99] font-display font-bold text-xs sm:text-sm text-[#14536b] flex items-center justify-center gap-2 transition-all cursor-pointer">
              ${ICONS.refresh}
              <span>${escapeHtml(isRu ? "Заменить карточки" : "Draw other topics")}</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  `;

  document.getElementById("topicLanguageBtn")?.addEventListener("click", () => {
    settings.language = settings.language === "ru" ? "en" : "ru";
    saveStoredSettings(settings);
    if (state?.card)
      state.card = getCardData(state.card.type, state.card.cardIndex);
    if (state?.topicChoices) {
      state.topicChoices = state.topicChoices.map((choice) =>
        getCardData(choice.type, choice.cardIndex),
      );
    }
    saveStoredState(state);
    playFeedback("click", 35);
    render();
  });

  document
    .getElementById("replaceTopicChoicesBtn")
    ?.addEventListener("click", () => {
      playFeedback("flip", 45);
      const currentIndices = state.topicChoices.map((c) => c.cardIndex);
      const newDraw = drawTopicChoices(type, currentIndices);
      state.topicChoices = newDraw.choices;
      state.card = newDraw.choices[0];
      saveStoredState(state);
      renderTopicChoice(translations[settings.language]);
    });

  modal.querySelectorAll("[data-topic-index]").forEach((button) => {
    button.addEventListener("click", () => {
      state.card = state.topicChoices[Number(button.dataset.topicIndex)];
      state.topicChoices = null;
      topicChoiceOpen = false;
      lastAnimatedCardKey = "";
      modal.style.display = "none";
      modal.innerHTML = "";
      saveStoredState(state);
      playFeedback("click", 45);
      render();
    });
  });
}

// ============================================================
// MODAL: SETTINGS (CLEAN — WITH REINSTALL APP MOVED HERE!)
// ============================================================
function renderSettingsModal(t) {
  const modal = document.getElementById("settingsModal");
  if (!modal) return;
  if (!settingsModalOpen) {
    modal.innerHTML = "";
    return;
  }

  const isRu = settings.language === "ru";
  const isSound = settings.soundEnabled;
  const isVibrate = settings.vibrationEnabled;
  const activeTheme = settings.theme === "dark" ? "dark" : "light";
  const cardStyle = settings.cardStyle === "deck" ? "deck" : "classic";
  const canInstallPWA =
    !isAppInstalled && (!!deferredInstallPrompt || isIOSDevice);

  const toggleSwitch = (active) => `
    <span class="w-12 h-7 rounded-full p-1 transition-colors flex items-center shrink-0 ${
      active ? "bg-[#0d9464]" : "bg-[#cbd5db]"
    }">
      <span class="w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
        active ? "translate-x-5" : "translate-x-0"
      }"></span>
    </span>
  `;

  modal.innerHTML = `
    <div class="fixed inset-0 z-50 flex items-center justify-center p-3.5 bg-[#10232e]/55 dark:bg-[#09151c]/80 anim-modal-backdrop" data-settings-dismiss>
      <section class="w-full max-w-md overflow-hidden rounded-[26px] border-2 border-[#d6cebc] dark:border-[#2d5366] bg-[#fffdf7] text-[#18262f] shadow-2xl anim-modal-pop" role="dialog" aria-modal="true">
        <div class="flex items-center justify-between px-5 py-4 bg-[#f5f0e4] text-[#152936] border-b border-[#e5decb] dark:bg-[#173240] dark:text-white dark:border-transparent">
          <h2 class="font-display font-black text-base sm:text-lg">
            ${escapeHtml(isRu ? "Настройки" : "Settings")}
          </h2>
          <button id="closeSettingsBtn" type="button" class="w-9 h-9 rounded-xl bg-[#ebe4d3] hover:bg-[#dfd6c2] dark:bg-[#24485c] dark:hover:bg-[#2f5d75] flex items-center justify-center cursor-pointer">
            ${ICONS.close}
          </button>
        </div>

        <div class="p-4 space-y-2.5 max-h-[80vh] overflow-y-auto">
          <!-- Theme Selector (Light / Dark) -->
          <div class="w-full p-3 rounded-2xl bg-[#f5f1e7] space-y-2.5">
            <div class="flex items-center gap-3">
              <span class="w-10 h-10 rounded-xl bg-[#fef3c7] text-[#b45309] flex items-center justify-center shrink-0">
                ${activeTheme === "dark" ? ICONS.moon : ICONS.sun}
              </span>
              <div class="min-w-0">
                <div class="font-display font-bold text-sm text-[#18262f]">
                  ${escapeHtml(isRu ? "Тема оформления" : "Appearance")}
                </div>
                <div class="text-xs font-medium text-[#637682] leading-snug">
                  ${escapeHtml(isRu ? "Светлая дневная или тёмная вечерняя палитра" : "Bright daylight or cozy evening palette")}
                </div>
              </div>
            </div>
            <div class="grid grid-cols-2 gap-2">
              <button type="button" data-theme-choice="light"
                class="min-h-[42px] px-3 rounded-xl font-display font-extrabold text-xs transition-all cursor-pointer active:scale-95 flex items-center justify-center gap-1.5 ${
                  activeTheme === "light"
                    ? "bg-[#f0a10a] text-[#13232d] shadow-[0_3px_0_#a66800]"
                    : "bg-white text-[#2a3c47] border border-[#e0d8c5] hover:bg-[#faf7ef]"
                }">
                <span class="w-4 h-4">${ICONS.sun}</span>
                <span>${escapeHtml(isRu ? "Светлая" : "Light")}</span>
              </button>
              <button type="button" data-theme-choice="dark"
                class="min-h-[42px] px-3 rounded-xl font-display font-extrabold text-xs transition-all cursor-pointer active:scale-95 flex items-center justify-center gap-1.5 ${
                  activeTheme === "dark"
                    ? "bg-[#195f7a] text-white shadow-[0_3px_0_#104054]"
                    : "bg-white text-[#2a3c47] border border-[#e0d8c5] hover:bg-[#faf7ef]"
                }">
                <span class="w-4 h-4">${ICONS.moon}</span>
                <span>${escapeHtml(isRu ? "Тёмная" : "Dark")}</span>
              </button>
            </div>
          </div>

          <button id="modalSoundToggle" type="button"
            class="w-full p-3 rounded-2xl bg-[#f5f1e7] hover:bg-[#ece6d7] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer">
            <div class="flex items-center gap-3 min-w-0">
              <span class="w-10 h-10 rounded-xl ${isSound ? "bg-[#dff5ec] text-[#0d9464]" : "bg-[#e5ebee] text-[#7a8c99]"} flex items-center justify-center shrink-0">
                ${ICONS.volume}
              </span>
              <div class="min-w-0">
                <div class="font-display font-bold text-sm text-[#18262f]">${escapeHtml(t.soundSettingLabel)}</div>
                <div class="text-xs font-medium text-[#637682] leading-snug">${escapeHtml(t.soundSettingDesc)}</div>
              </div>
            </div>
            ${toggleSwitch(isSound)}
          </button>

          <button id="modalVibrateToggle" type="button"
            class="w-full p-3 rounded-2xl bg-[#f5f1e7] hover:bg-[#ece6d7] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer">
            <div class="flex items-center gap-3 min-w-0">
              <span class="w-10 h-10 rounded-xl ${isVibrate ? "bg-[#dff5ec] text-[#0d9464]" : "bg-[#e5ebee] text-[#7a8c99]"} flex items-center justify-center shrink-0">
                ${ICONS.vibrate}
              </span>
              <div class="min-w-0">
                <div class="font-display font-bold text-sm text-[#18262f]">${escapeHtml(t.vibrationSettingLabel)}</div>
                <div class="text-xs font-medium text-[#637682] leading-snug">${escapeHtml(t.vibrationSettingDesc)}</div>
              </div>
            </div>
            ${toggleSwitch(isVibrate)}
          </button>

          <!-- Card Layout Style Selector (Modern vs Board-Game Deck) -->
          <div class="w-full p-3 rounded-2xl bg-[#f5f1e7] space-y-2.5">
            <div class="flex items-center gap-3">
              <span class="w-10 h-10 rounded-xl bg-[#e7f2f6] text-[#195f7a] flex items-center justify-center shrink-0">
                ${ICONS.cards}
              </span>
              <div class="min-w-0">
                <div class="font-display font-bold text-sm text-[#18262f]">
                  ${escapeHtml(isRu ? "Дизайн карточек заданий" : "Prompt card design")}
                </div>
                <div class="text-xs font-medium text-[#637682] leading-snug">
                  ${escapeHtml(isRu ? "Обычный или с рамкой и индексами настольной колоды" : "Modern card or boxed tabletop deck with corner 6-indices")}
                </div>
              </div>
            </div>
            <div class="grid grid-cols-2 gap-2">
              <button type="button" data-card-style="classic"
                class="min-h-[42px] px-3 rounded-xl font-display font-extrabold text-xs transition-all cursor-pointer active:scale-95 ${
                  cardStyle === "classic"
                    ? "bg-[#195f7a] text-white shadow-[0_3px_0_#104054]"
                    : "bg-white text-[#2a3c47] border border-[#e0d8c5] hover:bg-[#faf7ef]"
                }">
                ${escapeHtml(isRu ? "Современный" : "Modern")}
              </button>
              <button type="button" data-card-style="deck"
                class="min-h-[42px] px-3 rounded-xl font-display font-extrabold text-xs transition-all cursor-pointer active:scale-95 flex items-center justify-center gap-1.5 ${
                  cardStyle === "deck"
                    ? "bg-[#195f7a] text-white shadow-[0_3px_0_#104054]"
                    : "bg-white text-[#2a3c47] border border-[#e0d8c5] hover:bg-[#faf7ef]"
                }">
                <span class="inline-flex items-center justify-center w-4 h-4 rounded-sm border border-current text-[10px] leading-none font-black">6</span>
                <span>${escapeHtml(isRu ? "Настольная колода" : "Board deck")}</span>
              </button>
            </div>
          </div>

          <!-- Always-On Screen Wake Info -->
          <div class="w-full p-3 rounded-2xl bg-[#f5f1e7] flex items-center justify-between gap-3">
            <div class="flex items-center gap-3 min-w-0">
              <span class="w-10 h-10 rounded-xl bg-[#dff5ec] text-[#0d9464] flex items-center justify-center shrink-0">
                ${ICONS.sun}
              </span>
              <div class="min-w-0">
                <div class="font-display font-bold text-sm text-[#18262f]">
                  ${escapeHtml(t.screenWakeSettingLabel)}
                </div>
                <div class="text-xs font-medium text-[#637682] leading-snug">
                  ${escapeHtml(isRu ? "Экран не гаснет во время работы программы" : "Display stays awake while app is open")}
                </div>
              </div>
            </div>
            <span class="px-2.5 py-1 rounded-lg bg-[#dff5ec] text-[#0a754e] font-display font-extrabold text-[11px] shrink-0">
              ${escapeHtml(isRu ? "Всегда вкл." : "Always on")}
            </span>
          </div>

          ${
            canInstallPWA
              ? `
            <button id="settingsInstallBtn" type="button"
              class="w-full min-h-[44px] px-4 rounded-xl bg-[#dff5ec] hover:bg-[#cbeddf] text-[#0a754e] font-display font-bold text-xs flex items-center justify-center gap-2 cursor-pointer">
              ${ICONS.install}
              <span>${escapeHtml(t.installApp)}</span>
            </button>
          `
              : ""
          }

          <!-- Relocated Reinstall / Update App Item -->
          <div class="pt-2.5 mt-1 border-t border-[#ebe2ce] space-y-2">
            <div class="px-0.5">
              <div class="font-display font-extrabold text-xs text-[#18262f]">
                ${escapeHtml(t.reinstallAppTitle)}
              </div>
              <p class="text-[11px] font-medium text-[#637682] leading-snug mt-0.5">
                ${escapeHtml(t.reinstallAppDesc)}
              </p>
            </div>
            <div id="reinstallAppStatus" class="hidden"></div>
            <button id="reinstallAppBtn" type="button"
              class="w-full min-h-[42px] px-3 rounded-xl border border-[#c7dfe8] bg-[#e7f2f6] hover:bg-[#d5e8ef] text-[#14536b] font-display font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60">
              ${ICONS.refresh}
              <span>${escapeHtml(t.reinstallAppBtn)}</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  `;

  const close = () => {
    playFeedback("click", 30);
    settingsModalOpen = false;
    modal.innerHTML = "";
  };

  modal
    .querySelector("[data-settings-dismiss]")
    ?.addEventListener("click", (e) => {
      if (e.target === e.currentTarget) close();
    });
  document.getElementById("closeSettingsBtn")?.addEventListener("click", close);

  document.getElementById("modalSoundToggle")?.addEventListener("click", () => {
    unlockAudio();
    settings.soundEnabled = !settings.soundEnabled;
    saveStoredSettings(settings);
    if (settings.soundEnabled) soundEffects.click(false);
    if (settings.vibrationEnabled) soundEffects.vibrate(35);
    renderSettingsModal(t);
  });

  document
    .getElementById("modalVibrateToggle")
    ?.addEventListener("click", () => {
      settings.vibrationEnabled = !settings.vibrationEnabled;
      saveStoredSettings(settings);
      if (settings.soundEnabled) soundEffects.click(false);
      if (settings.vibrationEnabled) soundEffects.vibrate(55);
      renderSettingsModal(t);
    });

  modal.querySelectorAll("[data-theme-choice]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const nextTheme =
        e.currentTarget.dataset.themeChoice === "dark" ? "dark" : "light";
      if (settings.theme === nextTheme) return;
      settings.theme = nextTheme;
      saveStoredSettings(settings);
      playFeedback("click", 35);
      render();
    });
  });

  modal.querySelectorAll("[data-card-style]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const nextStyle = e.currentTarget.dataset.cardStyle === "deck" ? "deck" : "classic";
      if (settings.cardStyle === nextStyle) return;
      settings.cardStyle = nextStyle;
      saveStoredSettings(settings);
      playFeedback("flip", 35);
      render();
    });
  });

  document
    .getElementById("settingsInstallBtn")
    ?.addEventListener("click", () => {
      playFeedback("click", 40);
      settingsModalOpen = false;
      modal.innerHTML = "";
      triggerPWAInstall();
    });

  document
    .getElementById("reinstallAppBtn")
    ?.addEventListener("click", () => {
      playFeedback("click", 45);
      reinstallAppCache(
        document.getElementById("reinstallAppBtn"),
        document.getElementById("reinstallAppStatus"),
        t,
      );
    });
}

// ============================================================
// MODAL: HOME CONFIRM
// ============================================================
function renderHomeConfirm(t) {
  const modal = document.getElementById("homeConfirmModal");
  if (!modal) return;
  if (!homeConfirmOpen) {
    modal.innerHTML = "";
    modal.style.display = "none";
    modal.style.zIndex = "";
    return;
  }

  if (modal.parentElement !== document.body) document.body.appendChild(modal);
  modal.style.display = "block";
  modal.style.position = "fixed";
  modal.style.inset = "0";
  modal.style.zIndex = "9998";

  const isRu = settings.language === "ru";
  modal.innerHTML = `
    <div class="fixed inset-0 flex items-center justify-center p-4 bg-[#10232e]/55 dark:bg-[#09151c]/80 anim-modal-backdrop" data-home-dismiss>
      <section class="w-full max-w-sm overflow-hidden rounded-[26px] border-2 border-[#d6cebc] dark:border-[#2d5366] bg-[#fffdf7] text-[#18262f] shadow-2xl anim-modal-pop" role="alertdialog" aria-modal="true">
        <div class="flex items-center gap-3 bg-[#f5f0e4] text-[#152936] border-b border-[#e5decb] dark:bg-[#173240] dark:text-white dark:border-transparent px-5 py-4">
          <span class="w-10 h-10 rounded-xl bg-[#ebe4d3] dark:bg-[#24485c] flex items-center justify-center text-[#b45309] dark:text-[#ffd84d] shrink-0">${ICONS.home}</span>
          <div>
            <div class="text-[11px] font-display font-bold uppercase tracking-wider text-[#5a707e] dark:text-[#9fc2d4]">${escapeHtml(t.appName)}</div>
            <h2 class="font-display font-black text-base">${isRu ? "Выйти в главное меню?" : "Return to main menu?"}</h2>
          </div>
        </div>
        <p class="px-5 py-4 text-sm font-medium leading-relaxed text-[#4f626e]">
          ${isRu ? "Партия сохранится автоматически — вы сможете продолжить с главного экрана." : "Your game is saved automatically — resume it anytime from the home screen."}
        </p>
        <div class="flex gap-2.5 p-4 pt-0">
          <button id="cancelHomeBtn" type="button"
            class="flex-1 min-h-[46px] rounded-2xl bg-[#f3efe4] hover:bg-[#e8e1d1] font-display font-bold text-sm text-[#18262f] cursor-pointer">
            ${isRu ? "Остаться" : "Stay"}
          </button>
          <button id="confirmHomeBtn" type="button"
            class="flex-1 btn-ocean-3d min-h-[46px] font-display font-extrabold text-sm cursor-pointer">
            ${isRu ? "В меню" : "Go home"}
          </button>
        </div>
      </section>
    </div>
  `;

  const close = () => {
    playFeedback("click", 30);
    homeConfirmOpen = false;
    modal.style.display = "none";
    modal.style.zIndex = "";
    modal.innerHTML = "";
  };

  modal
    .querySelector("[data-home-dismiss]")
    ?.addEventListener("click", (event) => {
      if (event.target === event.currentTarget) close();
    });
  document.getElementById("cancelHomeBtn")?.addEventListener("click", close);
  document.getElementById("confirmHomeBtn")?.addEventListener("click", () => {
    playFeedback("click", 45);
    homeConfirmOpen = false;
    modal.style.display = "none";
    modal.style.zIndex = "";
    modal.innerHTML = "";
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
    if (state) {
      state.screen = "home";
      state.phase = "briefing";
      state.timerEndsAt = null;
      saveStoredState(state);
    }
    render();
  });
}

// ============================================================
// MODAL: RULES (PURE, CONCISE GAME RULES — NO REINSTALL CLUTTER)
// ============================================================
function renderRulesModal(t) {
  let modal = document.getElementById("rulesModal");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "rulesModal";
    document.body.appendChild(modal);
  }
  if (!rulesModalOpen) {
    modal.innerHTML = "";
    return;
  }

  const currentStrictness = state?.strictness || settings.defaultStrictness;

  modal.innerHTML = `
    <div class="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#10232e]/55 dark:bg-[#09151c]/80 anim-modal-backdrop" data-rules-dismiss>
      <div class="relative w-full max-w-lg max-h-[88vh] flex flex-col bg-[#fffdf7] text-[#18262f] rounded-[26px] border-2 border-[#d6cebc] dark:border-[#2d5366] shadow-2xl overflow-hidden anim-modal-pop" role="dialog" aria-modal="true">
        <div class="flex items-center justify-between px-5 py-4 bg-[#f5f0e4] text-[#152936] border-b border-[#e5decb] dark:bg-[#173240] dark:text-white dark:border-transparent shrink-0">
          <div class="flex items-center gap-2.5 min-w-0">
            <span class="w-9 h-9 rounded-xl bg-[#ebe4d3] dark:bg-[#24485c] flex items-center justify-center text-[#b45309] dark:text-[#ffd84d] shrink-0">${ICONS.book}</span>
            <h2 class="font-display font-black text-base sm:text-lg truncate">${escapeHtml(t.rulesModalTitle)}</h2>
          </div>
          <button id="closeRulesBtn" type="button" class="w-9 h-9 rounded-xl bg-[#ebe4d3] hover:bg-[#dfd6c2] dark:bg-[#24485c] dark:hover:bg-[#2f5d75] flex items-center justify-center cursor-pointer shrink-0">
            ${ICONS.close}
          </button>
        </div>

        <div class="flex-1 overflow-y-auto p-4 space-y-3 text-xs leading-relaxed overscroll-contain">
          <section class="bg-[#f5f1e7] border border-[#e6decb] rounded-2xl p-3.5 space-y-1">
            <h3 class="font-display font-extrabold text-sm text-[#18262f]">${escapeHtml(t.rulesGoal)}</h3>
            <p class="text-[#4a5d69] font-medium">${escapeHtml(t.rulesGoalText)}</p>
          </section>

          <section class="space-y-2">
            <div class="border border-[#bfdbfe] bg-[#eff6ff] rounded-2xl p-3 space-y-1">
              <div class="flex items-center gap-2 font-display font-extrabold text-[#1d4ed8]">
                <span class="w-4 h-4 shrink-0">${ICONS.owl}</span>
                <span>${escapeHtml(t.rulesOwlHeader)}</span>
              </div>
              <p class="text-[#354c6e]"><b>${escapeHtml(t.rulesOwlTask)}</b><br/>${escapeHtml(t.rulesOwlScore)}</p>
            </div>

            <div class="border border-[#fed7aa] bg-[#fff7ed] rounded-2xl p-3 space-y-1">
              <div class="flex items-center gap-2 font-display font-extrabold text-[#c2410c]">
                <span class="w-4 h-4 shrink-0">${ICONS.lark}</span>
                <span>${escapeHtml(t.rulesLarkHeader)}</span>
              </div>
              <p class="text-[#70492e]"><b>${escapeHtml(t.rulesLarkTask)}</b><br/>${escapeHtml(t.rulesLarkScore)}</p>
            </div>

            <div class="border border-[#fecaca] bg-[#fef2f2] rounded-2xl p-3 space-y-1">
              <div class="flex items-center gap-2 font-display font-extrabold text-[#b91c1c]">
                <span class="w-4 h-4 shrink-0">${ICONS.blitz}</span>
                <span>${escapeHtml(t.rulesBlitzHeader)}</span>
              </div>
              <p class="text-[#753e3e]"><b>${escapeHtml(t.rulesBlitzTask)}</b><br/>${escapeHtml(t.rulesBlitzScore)}</p>
            </div>
          </section>

          <section class="space-y-1.5">
            <h3 class="font-display font-extrabold text-sm text-[#18262f]">${escapeHtml(t.rulesStrictnessTitle)}</h3>
            ${[
              { id: "high", title: t.strictnessHigh, desc: t.strictnessHighDesc },
              { id: "medium", title: t.strictnessMed, desc: t.strictnessMedDesc },
              { id: "low", title: t.strictnessLow, desc: t.strictnessLowDesc },
            ]
              .map(
                (item) => `
              <div class="p-2.5 rounded-xl border ${currentStrictness === item.id ? "bg-[#e7f2f6] border-[#195f7a]" : "bg-[#f5f1e7] border-[#e6decb]"}">
                <div class="font-display font-bold text-[#18262f]">${escapeHtml(item.title)}</div>
                <div class="text-[#526470] mt-0.5">${escapeHtml(item.desc)}</div>
              </div>
            `,
              )
              .join("")}
          </section>

          <section class="bg-[#fff8e1] border border-[#f8df94] rounded-2xl p-3 text-[#6b4806]">
            <h4 class="font-display font-extrabold mb-0.5">${escapeHtml(t.rulesDisputesTitle)}</h4>
            <p class="font-medium">${escapeHtml(t.rulesDisputesText)}</p>
          </section>
        </div>

        <div class="px-4 py-3 bg-[#f5f1e7] border-t border-[#e6decb] shrink-0">
          <button id="closeRulesBottomBtn" type="button"
            class="btn-gold-3d w-full min-h-[48px] font-display font-black text-sm uppercase tracking-wide cursor-pointer">
            ${escapeHtml(t.rulesClose)}
          </button>
        </div>
      </div>
    </div>
  `;

  const closeModal = () => {
    playFeedback("click", 30);
    rulesModalOpen = false;
    modal.innerHTML = "";
  };

  modal
    .querySelector("[data-rules-dismiss]")
    ?.addEventListener("click", (e) => {
      if (e.target === e.currentTarget) closeModal();
    });
  document
    .getElementById("closeRulesBtn")
    ?.addEventListener("click", closeModal);
  document
    .getElementById("closeRulesBottomBtn")
    ?.addEventListener("click", closeModal);
}

async function reinstallAppCache(btnEl, statusEl, t) {
  if (btnEl) btnEl.disabled = true;
  if (statusEl) {
    statusEl.className = "text-xs font-semibold text-[#4a5d69] px-1";
    statusEl.textContent = t.reinstallChecking;
    statusEl.classList.remove("hidden");
  }

  try {
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      throw new Error("OFFLINE");
    }

    const probeUrl = `./index.html?cache_bust=${Date.now()}`;
    const res = await fetch(probeUrl, { cache: "no-store" });
    if (!res.ok) throw new Error("FETCH_FAILED");

    if (typeof caches !== "undefined") {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith("sovpadenie-sixes"))
          .map((key) => caches.delete(key)),
      );
    }

    if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
      const targetScope = new URL("./", window.location.href).href;
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(
        regs
          .filter((reg) => reg.scope === targetScope)
          .map((reg) => reg.unregister()),
      );
    }

    if (statusEl) {
      statusEl.className = "text-xs font-bold text-[#0d9464] px-1";
      statusEl.textContent = t.reinstallReloading;
    }

    setTimeout(() => {
      const url = new URL(window.location.href);
      url.searchParams.set("updated", String(Date.now()));
      window.location.replace(url.toString());
    }, 250);
  } catch {
    if (btnEl) btnEl.disabled = false;
    if (statusEl) {
      statusEl.className =
        "text-xs font-bold text-[#b91c1c] bg-[#fef2f2] border border-[#fecaca] rounded-xl px-3 py-2";
      statusEl.textContent = t.reinstallOfflineError;
      statusEl.classList.remove("hidden");
    }
  }
}

async function triggerPWAInstall() {
  if (deferredInstallPrompt) {
    try {
      await deferredInstallPrompt.prompt();
      const { outcome } = await deferredInstallPrompt.userChoice;
      if (outcome === "accepted") {
        isAppInstalled = true;
        deferredInstallPrompt = null;
        render();
      }
    } catch {
      // ignore
    }
    return;
  }
  if (isIOSDevice && !isAppInstalled) {
    iosInstallModalOpen = true;
    renderIOSInstallModal(translations[settings.language]);
  }
}

function renderIOSInstallModal(t) {
  const modal = document.getElementById("pwaInstallModal");
  if (!modal) return;
  if (!iosInstallModalOpen) {
    modal.innerHTML = "";
    return;
  }

  modal.innerHTML = `
    <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#10232e]/55 dark:bg-[#09151c]/80 anim-modal-backdrop" data-ios-install-dismiss>
      <section class="w-full max-w-sm overflow-hidden rounded-[26px] border-2 border-[#d6cebc] dark:border-[#2d5366] bg-[#fffdf7] text-[#18262f] shadow-2xl anim-modal-pop" role="dialog" aria-modal="true">
        <div class="flex items-center justify-between bg-[#f5f0e4] text-[#152936] border-b border-[#e5decb] dark:bg-[#173240] dark:text-white dark:border-transparent px-5 py-4">
          <div class="flex items-center gap-2.5 min-w-0">
            <span class="w-9 h-9 rounded-xl bg-[#ebe4d3] dark:bg-[#24485c] flex items-center justify-center text-[#b45309] dark:text-[#ffd84d] shrink-0">${ICONS.install}</span>
            <h2 class="font-display font-black text-base truncate">${escapeHtml(t.iosInstallTitle)}</h2>
          </div>
          <button id="closeIOSInstallTopBtn" type="button" class="w-9 h-9 rounded-xl bg-[#ebe4d3] hover:bg-[#dfd6c2] dark:bg-[#24485c] dark:hover:bg-[#2f5d75] flex items-center justify-center cursor-pointer">${ICONS.close}</button>
        </div>
        <div class="p-4 space-y-2.5 text-xs sm:text-sm font-medium text-[#4a5d69] leading-relaxed">
          <div class="flex items-start gap-2.5 p-3 rounded-2xl bg-[#f5f1e7] border border-[#e6decb]">
            <span class="w-6 h-6 rounded-lg bg-[#195f7a] text-white font-display font-black text-xs flex items-center justify-center shrink-0">1</span>
            <p>${escapeHtml(t.iosInstallStep1)}</p>
          </div>
          <div class="flex items-start gap-2.5 p-3 rounded-2xl bg-[#f5f1e7] border border-[#e6decb]">
            <span class="w-6 h-6 rounded-lg bg-[#0d9464] text-white font-display font-black text-xs flex items-center justify-center shrink-0">2</span>
            <p>${escapeHtml(t.iosInstallStep2)}</p>
          </div>
        </div>
        <div class="px-4 pb-4">
          <button id="closeIOSInstallBtn" type="button" class="btn-gold-3d w-full min-h-[46px] font-display font-black text-sm uppercase cursor-pointer">
            ${escapeHtml(t.iosInstallClose)}
          </button>
        </div>
      </section>
    </div>
  `;

  const close = () => {
    playFeedback("click", 30);
    iosInstallModalOpen = false;
    modal.innerHTML = "";
  };
  modal
    .querySelector("[data-ios-install-dismiss]")
    ?.addEventListener("click", (e) => {
      if (e.target === e.currentTarget) close();
    });
  document
    .getElementById("closeIOSInstallTopBtn")
    ?.addEventListener("click", close);
  document
    .getElementById("closeIOSInstallBtn")
    ?.addEventListener("click", close);
}

function renderOfflineToast(t) {
  const toast = document.getElementById("offlineToast");
  if (!toast) return;
  if (isOnline) {
    toast.innerHTML = "";
    return;
  }
  toast.innerHTML = `
    <div class="fixed bottom-3 left-3 z-40 rounded-2xl bg-[#fffdf7] border border-[#e0b84c] text-[#92400e] dark:bg-[#173240] dark:border-[#ffd84d] dark:text-[#ffd84d] px-3.5 py-2 text-xs font-display font-bold shadow-xl">
      ${escapeHtml(t.offlineModeToast)}
    </div>
  `;
}

// ============================================================
// GLOBAL INIT & KEYBOARD SHORTCUTS
// ============================================================
export function initApp() {
  if (typeof window !== "undefined") {
    try {
      const currentUrl = new URL(window.location.href);
      if (currentUrl.searchParams.has("updated")) {
        currentUrl.searchParams.delete("updated");
        window.history.replaceState(
          null,
          "",
          currentUrl.pathname + currentUrl.search + currentUrl.hash,
        );
      }
    } catch {
      // ignore
    }

    isAppInstalled =
      window.matchMedia?.("(display-mode: standalone)")?.matches ||
      window.navigator?.standalone === true;
    isIOSDevice = /iphone|ipad|ipod/i.test(window.navigator?.userAgent || "");

    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      render();
    });

    window.addEventListener("appinstalled", () => {
      isAppInstalled = true;
      deferredInstallPrompt = null;
      iosInstallModalOpen = false;
      render();
    });

    window.addEventListener("online", () => {
      isOnline = true;
      renderOfflineToast(translations[settings.language]);
    });

    window.addEventListener("offline", () => {
      isOnline = false;
      renderOfflineToast(translations[settings.language]);
    });
  }

  // Always keep display awake while the app is open
  initWakeLock();

  document.getElementById("settingsBtn")?.addEventListener("click", () => {
    playFeedback("click", 35);
    settingsModalOpen = true;
    renderSettingsModal(translations[settings.language]);
  });

  document.getElementById("langBtn")?.addEventListener("click", () => {
    settings.language = settings.language === "ru" ? "en" : "ru";
    saveStoredSettings(settings);
    playFeedback("click", 35);

    if (state && state.card) {
      state.card = getCardData(state.card.type, state.card.cardIndex);
    }

    if (state && state.topicChoices) {
      state.topicChoices = state.topicChoices.map((choice) =>
        getCardData(choice.type, choice.cardIndex),
      );
    }

    if (setupDraftPlayers) {
      setupDraftPlayers = setupDraftPlayers.map((name, idx) => {
        if (/^(Игрок|Player)\s+(\d+)$/i.test(name)) {
          return settings.language === "ru"
            ? `Игрок ${idx + 1}`
            : `Player ${idx + 1}`;
        }
        return name;
      });
    }

    if (state) {
      state.players = state.players.map((p, idx) => {
        if (/^(Игрок|Player)\s+(\d+)$/i.test(p.name)) {
          return {
            ...p,
            name:
              settings.language === "ru"
                ? `Игрок ${idx + 1}`
                : `Player ${idx + 1}`,
          };
        }
        return p;
      });
      saveStoredState(state);
    }

    render();
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (timeUpOverlayOpen) {
        dismissTimeUpOverlay();
        return;
      }
      const t = translations[settings.language];
      if (settingsModalOpen) {
        settingsModalOpen = false;
        renderSettingsModal(t);
        return;
      }
      if (decksModalOpen) {
        decksModalOpen = false;
        renderDecksModal(t);
        return;
      }
      if (standingsModalOpen) {
        standingsModalOpen = false;
        renderStandingsModal(t);
        return;
      }
      if (roundInfoModalOpen) {
        roundInfoModalOpen = false;
        renderRoundInfoModal(t);
        return;
      }
      if (rulesModalOpen) {
        rulesModalOpen = false;
        renderRulesModal(t);
        return;
      }
      if (homeConfirmOpen) {
        homeConfirmOpen = false;
        renderHomeConfirm(t);
        return;
      }
      if (iosInstallModalOpen) {
        iosInstallModalOpen = false;
        renderIOSInstallModal(t);
        return;
      }
    }

    if (e.target instanceof HTMLInputElement) return;
    if (e.code === "Space") {
      if (
        state &&
        state.screen === "game" &&
        !topicChoiceOpen &&
        !rulesModalOpen &&
        !settingsModalOpen &&
        !decksModalOpen &&
        !standingsModalOpen &&
        !roundInfoModalOpen &&
        !homeConfirmOpen
      ) {
        e.preventDefault();
        if (state.phase === "briefing") {
          playFeedback("click", 45);
          ensureWakeLock();
          state.phase = "timer";
          state.timerEndsAt = Date.now() + state.remaining * 1000;
          saveStoredState(state);
          render();
        } else if (state.phase === "timer") {
          playFeedback("click", 45);
          state.remaining = Math.max(
            0,
            Math.ceil((state.timerEndsAt - Date.now()) / 1000),
          );
          state.timerEndsAt = null;
          state.phase = "briefing";
          saveStoredState(state);
          render();
        }
      }
    }
  });

  render();
}
