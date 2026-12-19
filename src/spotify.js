// Spotify login (Authorization Code + PKCE, no client secret needed) and a small API helper.

const CLIENT_ID = (import.meta.env.VITE_SPOTIFY_CLIENT_ID || '').trim();
const SCOPES = [
  'user-read-playback-state',
  'user-modify-playback-state',
  'playlist-read-private',
  'playlist-read-collaborative',
].join(' ');

const TOKEN_KEY = 'hs_token';
const VERIFIER_KEY = 'hs_pkce_verifier';
const STATE_KEY = 'hs_pkce_state';
const RETURN_KEY = 'hs_return_to';

export const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* storage unavailable */ } },
};

export class AuthError extends Error {
  constructor(msg = 'Please log in to Spotify again.') { super(msg); this.name = 'AuthError'; }
}
export class ApiError extends Error {
  constructor(status, msg, reason) { super(msg); this.name = 'ApiError'; this.status = status; this.reason = reason; }
}

export const hasClientId = () => CLIENT_ID.length > 0 && CLIENT_ID !== 'your_client_id_here';
export const redirectUri = () => new URL(import.meta.env.BASE_URL + 'callback', location.origin).href;
export const isLoggedIn = () => !!store.get(TOKEN_KEY)?.refresh_token;
export const logout = () => store.del(TOKEN_KEY);

function randomString(len) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  return Array.from(crypto.getRandomValues(new Uint8Array(len)), (x) => chars[x % chars.length]).join('');
}

async function pkceChallenge(verifier) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function login() {
  if (!hasClientId()) throw new Error('No Spotify Client ID found. Put VITE_SPOTIFY_CLIENT_ID in your .env file and restart "npm run dev".');
  const verifier = randomString(64);
  const state = randomString(16);
  store.set(VERIFIER_KEY, verifier);
  store.set(STATE_KEY, state);
  store.set(RETURN_KEY, location.pathname + location.search);
  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    response_type: 'code',
    redirect_uri: redirectUri(),
    scope: SCOPES,
    code_challenge_method: 'S256',
    code_challenge: await pkceChallenge(verifier),
    state,
  });
  location.assign('https://accounts.spotify.com/authorize?' + params);
}

async function tokenRequest(body) {
  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error_description || json.error || `Token request failed (${res.status})`);
  const old = store.get(TOKEN_KEY) || {};
  const token = {
    access_token: json.access_token,
    refresh_token: json.refresh_token || old.refresh_token,
    expires_at: Date.now() + (json.expires_in - 60) * 1000,
  };
  store.set(TOKEN_KEY, token);
  return token;
}

/** Called on callback.html. Returns the page to go back to. */
export async function handleCallback() {
  const q = new URLSearchParams(location.search);
  const back = store.get(RETURN_KEY) || import.meta.env.BASE_URL;
  if (q.get('error')) throw new Error(`Spotify login was cancelled or failed (${q.get('error')}).`);
  if (!q.get('code') || q.get('state') !== store.get(STATE_KEY)) throw new Error('Login check failed. Please go back and try again.');
  await tokenRequest(new URLSearchParams({
    client_id: CLIENT_ID,
    grant_type: 'authorization_code',
    code: q.get('code'),
    redirect_uri: redirectUri(),
    code_verifier: store.get(VERIFIER_KEY),
  }));
  store.del(VERIFIER_KEY); store.del(STATE_KEY); store.del(RETURN_KEY);
  return back;
}

let refreshing = null;
async function accessToken(forceRefresh = false) {
  const t = store.get(TOKEN_KEY);
  if (!t?.refresh_token) throw new AuthError('Not logged in to Spotify.');
  if (!forceRefresh && Date.now() < t.expires_at) return t.access_token;
  refreshing ??= tokenRequest(new URLSearchParams({
    client_id: CLIENT_ID,
    grant_type: 'refresh_token',
    refresh_token: t.refresh_token,
  })).finally(() => { refreshing = null; });
  try {
    return (await refreshing).access_token;
  } catch {
    logout();
    throw new AuthError();
  }
}

/** Call the Web API. `path` is like "/me/player/devices" or a full "next" URL. */
export async function api(path, { method = 'GET', body, query } = {}, retried = false) {
  const url = new URL(path.startsWith('http') ? path : 'https://api.spotify.com/v1' + path);
  for (const [k, v] of Object.entries(query || {})) if (v != null) url.searchParams.set(k, v);
  const res = await fetch(url, {
    method,
    headers: {
      Authorization: 'Bearer ' + (await accessToken(retried)),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 401 && !retried) return api(path, { method, body, query }, true);
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { /* not JSON */ }
  if (!res.ok) throw new ApiError(res.status, json?.error?.message || text || `Spotify error ${res.status}`, json?.error?.reason);
  return json;
}
