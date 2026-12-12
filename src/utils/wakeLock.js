// Screen Wake Lock API wrapper
// Keeps the display awake continuously while the app is open and visible

let wakeLockSentinel = null;
let isScreenLockRequested = true;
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
  if (!isScreenLockRequested || !isWakeLockSupported()) {
    return false;
  }
  if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
    return false;
  }
  if (isWakeLockActive()) {
    return true;
  }
  if (inFlightRequest) {
    return inFlightRequest;
  }

  const now = Date.now();
  if (!force && now - lastAttemptAt < 600) {
    return false;
  }
  lastAttemptAt = now;

  inFlightRequest = (async () => {
    try {
      const sentinel = await navigator.wakeLock.request('screen');
      if (!isScreenLockRequested) {
        try {
          await sentinel.release();
        } catch {}
        wakeLockSentinel = null;
        return false;
      }
      wakeLockSentinel = sentinel;
      sentinel.addEventListener('release', () => {
        if (wakeLockSentinel === sentinel) {
          wakeLockSentinel = null;
        }
        // If OS/browser dropped the lock while app is still visible, re-acquire promptly
        if (
          isScreenLockRequested &&
          typeof document !== 'undefined' &&
          document.visibilityState === 'visible'
        ) {
          if (reacquireTimeout) clearTimeout(reacquireTimeout);
          reacquireTimeout = window.setTimeout(() => {
            reacquireTimeout = null;
            if (isScreenLockRequested && document.visibilityState === 'visible' && !isWakeLockActive()) {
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
  if (!isScreenLockRequested) return false;
  return requestWakeLock(true);
}

export function initWakeLock(initialEnabled = true) {
  isScreenLockRequested = !!initialEnabled;
  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  if (isScreenLockRequested) {
    requestWakeLock(true);
  }

  if (listenersBound) return;
  listenersBound = true;

  const reacquireOnResume = () => {
    if (document.visibilityState === 'visible' && isScreenLockRequested) {
      requestWakeLock(true);
    }
  };

  // Re-acquire lock when returning to tab/PWA, waking phone, or rotating screen
  document.addEventListener('visibilitychange', reacquireOnResume);
  window.addEventListener('focus', () => {
    if (isScreenLockRequested) requestWakeLock(true);
  });
  window.addEventListener('pageshow', () => {
    if (isScreenLockRequested) requestWakeLock(true);
  });
  window.addEventListener('orientationchange', () => {
    if (isScreenLockRequested && document.visibilityState === 'visible') {
      requestWakeLock(true);
    }
  });

  // Mobile browsers often reject Wake Lock before the first user gesture;
  // acquire transparently on any interaction whenever it is not currently active.
  const reacquireOnGesture = () => {
    if (isScreenLockRequested && !isWakeLockActive()) {
      requestWakeLock(false);
    }
  };

  ['pointerdown', 'touchstart', 'click', 'keydown'].forEach((evt) => {
    window.addEventListener(evt, reacquireOnGesture, { passive: true });
  });

  // Safety heartbeat: periodically ensure lock stays held while app is visible
  if (!heartbeatInterval) {
    heartbeatInterval = window.setInterval(() => {
      if (
        isScreenLockRequested &&
        document.visibilityState === 'visible' &&
        !isWakeLockActive()
      ) {
        requestWakeLock(true);
      }
    }, 15000);
  }
}
