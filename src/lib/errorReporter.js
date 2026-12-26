const SOURCE = "nushopa-admin";
const APP_VERSION = import.meta.env.VITE_APP_VERSION || "1.0.0";
const MAX_PER_MINUTE = 15;
const DEDUPE_WINDOW_MS = 60 * 1000;

let installed = false;
const lastSeen = new Map();
const sentTimes = [];

function getBaseUrl() {
  const base = import.meta.env.VITE_BASE_URL;
  if (!base) return null;
  return base.endsWith("/") ? base : `${base}/`;
}

function getDeviceId() {
  try {
    const key = "nushopa_device_id";
    let id = window.localStorage.getItem(key);
    if (!id) {
      id =
        (window.crypto &&
          window.crypto.randomUUID &&
          window.crypto.randomUUID()) ||
        `web-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      window.localStorage.setItem(key, id);
    }
    return id;
  } catch {
    return null;
  }
}

function shouldSend(fingerprint) {
  const now = Date.now();
  while (sentTimes.length && now - sentTimes[0] > 60 * 1000) sentTimes.shift();
  if (sentTimes.length >= MAX_PER_MINUTE) return false;
  const last = lastSeen.get(fingerprint);
  if (last && now - last < DEDUPE_WINDOW_MS) return false;
  lastSeen.set(fingerprint, now);
  if (lastSeen.size > 100) {
    for (const [key, time] of lastSeen) {
      if (now - time > DEDUPE_WINDOW_MS) lastSeen.delete(key);
    }
  }
  sentTimes.push(now);
  return true;
}

function buildPayload(error, extra = {}) {
  const err = error instanceof Error ? error : null;
  const message =
    err?.message ||
    (typeof error === "string" && error.trim() ? error : extra.message) ||
    "Unknown error";
  const stack = err?.stack || extra.componentStack || null;
  return {
    source: SOURCE,
    platform: "web",
    level: extra.level || "error",
    message: String(message).slice(0, 2000),
    stack: stack ? String(stack).slice(0, 8000) : null,
    route:
      typeof window !== "undefined"
        ? `${window.location.pathname}${window.location.hash}`.slice(0, 300)
        : null,
    appVersion: APP_VERSION,
    deviceId: getDeviceId(),
    occurredAt: new Date().toISOString(),
    metadata: {
      kind: extra.kind || "error",
      filename: extra.filename || null,
      lineno: extra.lineno ?? null,
      colno: extra.colno ?? null,
      online: typeof navigator !== "undefined" ? navigator.onLine : null,
      ...(extra.metadata || {}),
    },
  };
}

export function reportError(error, extra = {}) {
  try {
    if (import.meta.env.MODE === "test") return;
    const base = getBaseUrl();
    if (!base) return;
    const payload = buildPayload(error, extra);
    const fingerprint = `${payload.message}|${(payload.stack || "").split("\n")[0]}`;
    if (!shouldSend(fingerprint)) return;
    void fetch(`${base}support/errors`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      keepalive: true,
      body: JSON.stringify({ errors: [payload] }),
    }).catch(() => {});
  } catch {
    // Error reporting must never break the app.
  }
}

export function reportErrorBoundary(error, info) {
  reportError(error, {
    kind: "react_error_boundary",
    level: "fatal",
    componentStack: info?.componentStack,
  });
}

export function installErrorReporter() {
  if (installed || typeof window === "undefined") return;
  if (import.meta.env.MODE === "test") return;
  installed = true;

  window.addEventListener("error", (event) => {
    if (!event?.error && !event?.message) return;
    reportError(event.error || event.message, {
      kind: "window_error",
      filename: event.filename,
      lineno: event.lineno,
      colno: event.colno,
    });
  });

  window.addEventListener("unhandledrejection", (event) => {
    reportError(event.reason, { kind: "unhandled_rejection" });
  });
}
