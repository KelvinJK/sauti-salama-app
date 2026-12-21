/* Sauti Salama service worker: offline access to urgent help, guides and the on-device tools.
 *
 * PRIVACY RULES (do not relax without a privacy review):
 *  - Only GET requests to this origin (plus Google Fonts) are ever cached.
 *  - Nothing from Supabase or any other origin is cached: auth, database and storage responses
 *    always go to the network.
 *  - Server functions (/_serverFn), API routes and anything with a query string other than
 *    asset versioning are never cached.
 *  - Pages are cached only from an allowlist of public screens, fetched by the worker itself
 *    with credentials: "omit", so a saved page can never contain a signed-in person's data.
 *  - Private records live only in the encrypted IndexedDB vault or the authenticated session.
 */
const VERSION = "v1";
const SHELL_CACHE = `ss-shell-${VERSION}`;
const ASSET_CACHE = `ss-assets-${VERSION}`;
const FONT_CACHE = `ss-fonts-${VERSION}`;
const MAX_ASSETS = 400;

// Public screens that must open without a connection. Their HTML carries no personal data:
// records are read from the encrypted on-device vault after the page loads.
const SHELL_PAGES = [
  "/app",
  "/app/home",
  "/app/urgent",
  "/app/care",
  "/app/menu",
  "/app/learn",
  "/app/assistant",
  "/app/nutrition",
  "/app/cycle",
  "/app/journal",
  "/app/pregnancy",
  "/app/antenatal",
  "/app/postnatal",
  "/app/children",
];
const STATIC_FILES = ["/manifest.webmanifest", "/icon-192.png", "/icon-512.png", "/favicon.png"];
const OFFLINE_FALLBACK = "/app/urgent";

const FONT_HOSTS = new Set(["fonts.googleapis.com", "fonts.gstatic.com"]);

function isAsset(url) {
  return url.origin === self.location.origin && url.pathname.startsWith("/assets/");
}
function isShellPage(url) {
  return url.origin === self.location.origin && !url.search && SHELL_PAGES.includes(url.pathname.replace(/\/$/, "") || "/");
}
function isNeverCached(url) {
  return (
    url.origin !== self.location.origin ||
    url.pathname.startsWith("/_serverFn") ||
    url.pathname.startsWith("/_server") ||
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/auth") ||
    url.pathname.startsWith("/reset-password")
  );
}

// Same-origin script and style files a page references, so the page can start offline.
function assetUrlsIn(html) {
  const out = new Set();
  const re = /(?:src|href)="(\/assets\/[^"?#]+)"/g;
  let m;
  while ((m = re.exec(html))) out.add(m[1]);
  return [...out];
}

async function cacheShellPage(path) {
  const res = await fetch(path, { credentials: "omit", cache: "no-store", redirect: "follow" });
  if (!res.ok || res.redirected || !(res.headers.get("content-type") || "").includes("text/html")) return [];
  const html = await res.clone().text();
  const shell = await caches.open(SHELL_CACHE);
  await shell.put(path, res);
  return assetUrlsIn(html);
}

// Script files import further files ("./icon-abc.js"); follow them so a saved page has every file
// it needs. Small SVG icons referenced from code are saved too; larger pictures are saved the first
// time they are shown.
const IMPORT_RE = /(?:from|import)\s*\(?\s*"\.\/([A-Za-z0-9._-]+\.js)"/g;
const ICON_RE = /"\/assets\/([A-Za-z0-9._-]+\.svg)"/g;
function referencedAssets(js) {
  const out = new Set();
  for (const re of [IMPORT_RE, ICON_RE]) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(js))) out.add(`/assets/${m[1]}`);
  }
  return out;
}

async function cacheAssets(urls) {
  const assets = await caches.open(ASSET_CACHE);
  const seen = new Set();
  let queue = [...new Set(urls)];
  while (queue.length && seen.size < MAX_ASSETS) {
    const next = new Set();
    await Promise.all(
      queue.map(async (u) => {
        if (seen.has(u)) return;
        seen.add(u);
        try {
          let res = await assets.match(u);
          if (!res) {
            const r = await fetch(u, { credentials: "omit" });
            if (!r.ok) return;
            await assets.put(u, r.clone());
            res = r;
          }
          if (u.endsWith(".js")) for (const dep of referencedAssets(await res.text())) if (!seen.has(dep)) next.add(dep);
        } catch {
          /* skipped: fetched again on next visit */
        }
      }),
    );
    queue = [...next];
  }
}

async function trimAssets() {
  const assets = await caches.open(ASSET_CACHE);
  const keys = await assets.keys();
  for (let i = 0; i < keys.length - MAX_ASSETS; i++) await assets.delete(keys[i]);
}

async function refreshShell() {
  const results = await Promise.allSettled(SHELL_PAGES.map(cacheShellPage));
  const urls = results.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  await cacheAssets(urls);
  const files = await caches.open(SHELL_CACHE);
  await Promise.allSettled(STATIC_FILES.map(async (f) => {
    const r = await fetch(f, { credentials: "omit" });
    if (r.ok) await files.put(f, r);
  }));
  await trimAssets();
}

self.addEventListener("install", (event) => {
  event.waitUntil(refreshShell().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([SHELL_CACHE, ASSET_CACHE, FONT_CACHE]);
      for (const k of await caches.keys()) if (k.startsWith("ss-") && !keep.has(k)) await caches.delete(k);
      await self.clients.claim();
    })(),
  );
});

// The page asks for a refresh after a deploy-time update or when it comes back online.
self.addEventListener("message", (event) => {
  if (event.data === "refresh-shell") event.waitUntil(refreshShell());
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Google Fonts: public, cache-first.
  if (FONT_HOSTS.has(url.hostname)) {
    event.respondWith(
      caches.open(FONT_CACHE).then(async (c) => {
        const hit = await c.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok || res.type === "opaque") await c.put(req, res.clone());
        return res;
      }),
    );
    return;
  }

  if (isNeverCached(url)) return; // network only, never stored

  // Hashed build files: immutable, cache-first.
  if (isAsset(url)) {
    event.respondWith(
      caches.open(ASSET_CACHE).then(async (c) => {
        const hit = await c.match(url.pathname);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) await c.put(url.pathname, res.clone());
        return res;
      }),
    );
    return;
  }

  // Page loads: always try the network first. The live response goes to the person as-is and
  // is never stored. Offline, a saved public copy is shown, or urgent help as the fallback.
  if (req.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          return await fetch(req);
        } catch {
          const shell = await caches.open(SHELL_CACHE);
          const path = url.pathname.replace(/\/$/, "") || "/";
          const saved = isShellPage(url) && (await shell.match(path));
          if (saved) return saved;
          // Unsaved screen: go to urgent help at its own address, so the app starts cleanly there.
          if (path !== OFFLINE_FALLBACK && (await shell.match(OFFLINE_FALLBACK))) return Response.redirect(OFFLINE_FALLBACK, 302);
          return (
            new Response(
              "<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width'><title>Offline</title>" +
                "<body style='font:16px system-ui;padding:24px;line-height:1.5'><h1>You are offline</h1>" +
                "<p>In an emergency call <a href='tel:112'>112</a>.</p><p>Uko nje ya mtandao. Katika dharura piga <a href='tel:112'>112</a>.</p>",
              { headers: { "content-type": "text/html; charset=utf-8" } },
            )
          );
        }
      })(),
    );
    return;
  }

  // Icons and the manifest saved at install time.
  if (STATIC_FILES.includes(url.pathname)) {
    event.respondWith(caches.match(url.pathname).then((hit) => hit || fetch(req)));
  }
});
