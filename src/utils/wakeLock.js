// Screen Wake Lock API wrapper
// Keeps the display awake continuously while the app is open and visible

let wakeLockSentinel = null;
let inFlightRequest = null;
let lastAttemptAt = 0;
let listenersBound = false;
let heartbeatInterval = null;
let reacquireTimeout = null;

function isWakeLockSupported() {
  return typeof navigator !== 'undefined' && 'wakeLock' in navigator;
}

function isWakeLockActive() {
  return !!(wakeLockSentinel && !wakeLockSentinel.released);
}

async function requestWakeLock(force = false) {
  if (!isWakeLockSupported()) return false;
  if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
    return false;
  }
  if (isWakeLockActive()) return true;
  if (inFlightRequest) return inFlightRequest;

  const now = Date.now();
  if (!force && now - lastAttemptAt < 600) return false;
  lastAttemptAt = now;

  inFlightRequest = (async () => {
    try {
      const sentinel = await navigator.wakeLock.request('screen');
      wakeLockSentinel = sentinel;
      sentinel.addEventListener('release', () => {
        if (wakeLockSentinel === sentinel) {
          wakeLockSentinel = null;
        }
        if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
          if (reacquireTimeout) clearTimeout(reacquireTimeout);
          reacquireTimeout = window.setTimeout(() => {
            reacquireTimeout = null;
            if (document.visibilityState === 'visible' && !isWakeLockActive()) {
              requestWakeLock(true);
            }
          }, 350);
        }
      });
      return true;
    } catch {
      wakeLockSentinel = null;
      return false;
    } finally {
      inFlightRequest = null;
    }
  })();

  return inFlightRequest;
}

export async function ensureWakeLock() {
  return requestWakeLock(true);
}

export function initWakeLock() {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  requestWakeLock(true);

  if (listenersBound) return;
  listenersBound = true;

  const reacquireOnResume = () => {
    if (document.visibilityState === 'visible') {
      requestWakeLock(true);
    }
  };

  document.addEventListener('visibilitychange', reacquireOnResume);
  window.addEventListener('focus', () => requestWakeLock(true));
  window.addEventListener('pageshow', () => requestWakeLock(true));
  window.addEventListener('orientationchange', reacquireOnResume);

  const reacquireOnGesture = () => {
    if (!isWakeLockActive()) {
      requestWakeLock(false);
    }
  };

  ['pointerdown', 'touchstart', 'click', 'keydown'].forEach((evt) => {
    window.addEventListener(evt, reacquireOnGesture, { passive: true });
  });

  if (!heartbeatInterval) {
    heartbeatInterval = window.setInterval(() => {
      if (document.visibilityState === 'visible' && !isWakeLockActive()) {
        requestWakeLock(true);
      }
    }, 15000);
  }
}
