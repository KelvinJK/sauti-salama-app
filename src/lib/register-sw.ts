import { useSyncExternalStore } from "react";

const REFRESH_KEY = "ss-sw-refreshed-at";
const REFRESH_EVERY_MS = 6 * 60 * 60 * 1000;

/** Production only, and only for the app (not the marketing pages on the main domain). */
export function shouldRegisterSw(hostname: string, pathname: string, prod: boolean) {
  if (!prod) return false;
  return (
    hostname.startsWith("app.") ||
    pathname === "/app" ||
    pathname.startsWith("/app/") ||
    pathname === "/auth"
  );
}

let started = false;
export function registerServiceWorker() {
  if (started || typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  if (!shouldRegisterSw(location.hostname, location.pathname, import.meta.env.PROD)) return;
  started = true;
  const refresh = () => {
    const last = Number(localStorage.getItem(REFRESH_KEY) || 0);
    if (!navigator.onLine || Date.now() - last < REFRESH_EVERY_MS) return;
    localStorage.setItem(REFRESH_KEY, String(Date.now()));
    navigator.serviceWorker.controller?.postMessage("refresh-shell");
  };
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .then(() => refresh())
      .catch(() => undefined);
  });
  window.addEventListener("online", refresh);
}

function subscribe(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}
/** True while the browser reports no connection. Always false during server rendering. */
export function useOffline() {
  return useSyncExternalStore(
    subscribe,
    () => !navigator.onLine,
    () => false,
  );
}
