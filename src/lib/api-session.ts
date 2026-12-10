// Browser session for the Sauti Salama API: a short-lived access JWT plus a
// rotating refresh token kept in localStorage and synchronized across tabs.

export type SessionUser = { id: string; email: string };
export type ApiSession = { accessToken: string; refreshToken: string; user: SessionUser };

const STORAGE_KEY = 'sauti_api_session';
const LEGACY_ADMIN_TOKEN_KEY = 'sauti_api_admin_token';

let current: ApiSession | null = null;
let hydrated = false;
const listeners = new Set<() => void>();

function isSession(value: unknown): value is ApiSession {
  const s = value as ApiSession | null;
  return (
    !!s &&
    typeof s.accessToken === 'string' &&
    typeof s.refreshToken === 'string' &&
    typeof s.user?.id === 'string' &&
    typeof s.user?.email === 'string'
  );
}

function readStored(): ApiSession | null {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null');
    return isSession(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function emit() {
  for (const listener of listeners) listener();
}

function hydrate() {
  if (hydrated || typeof window === 'undefined') return;
  hydrated = true;
  current = readStored();
  // The course studio used to keep its own API token; the shared session replaces it.
  window.sessionStorage.removeItem(LEGACY_ADMIN_TOKEN_KEY);
  // Another tab signed in, refreshed or signed out.
  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEY) return;
    current = readStored();
    emit();
  });
}

export function getSession(): ApiSession | null {
  hydrate();
  return current;
}

export function setSession(session: ApiSession): void {
  hydrate();
  current = session;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  emit();
}

export function clearSession(): void {
  hydrate();
  if (!current) return;
  current = null;
  window.localStorage.removeItem(STORAGE_KEY);
  emit();
}

export function subscribeSession(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Reads `sub` and `email` from the access token payload (display only; the API verifies it). */
export function userFromAccessToken(accessToken: string): SessionUser | null {
  try {
    const payload = accessToken.split('.')[1] ?? '';
    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    const claims = JSON.parse(json) as { sub?: unknown; email?: unknown };
    if (typeof claims.sub !== 'string' || typeof claims.email !== 'string') return null;
    return { id: claims.sub, email: claims.email };
  } catch {
    return null;
  }
}

/**
 * Google sign-in finishes on the API, which redirects back with
 * `#access_token=…&refresh_token=…`. Store them and strip the fragment from the URL.
 */
export function consumeOAuthFragment(): boolean {
  if (typeof window === 'undefined' || !window.location.hash.includes('access_token=')) return false;
  const params = new URLSearchParams(window.location.hash.slice(1));
  const accessToken = params.get('access_token');
  const refreshToken = params.get('refresh_token');
  const { pathname, search } = window.location;
  window.history.replaceState(window.history.state, '', pathname + search);
  const user = accessToken ? userFromAccessToken(accessToken) : null;
  if (!accessToken || !refreshToken || !user) return false;
  setSession({ accessToken, refreshToken, user });
  return true;
}
