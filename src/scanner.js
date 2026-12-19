import QrScanner from 'qr-scanner';
import { api, login, logout, isLoggedIn, store, AuthError, ApiError } from './spotify.js';
import { parseCode, cleanTitle, escapeHtml } from './deck.js';

const $ = (id) => document.getElementById(id);
let scanner = null;
let currentId = null;
let paused = false;

function showError(e) {
  if (!e) { $('err').classList.add('hidden'); return; }
  console.error(e);
  if (e instanceof AuthError) { show('login'); }
  let msg = e.message || String(e);
  if (e instanceof ApiError) {
    if (e.status === 404 || e.reason === 'NO_ACTIVE_DEVICE') msg = 'That device isn’t available right now. Open Spotify on it, then tap ↻ and pick it again.';
    else if (e.reason === 'PREMIUM_REQUIRED') msg = 'Spotify says this account needs Premium to control playback.';
    else if (e.status === 403) msg += ' (Is your account added under “User Management” in the Spotify developer dashboard?)';
  }
  $('err').textContent = msg;
  $('err').classList.remove('hidden');
}

function show(view) {
  $('loginView').classList.toggle('hidden', view !== 'login');
  $('gameView').classList.toggle('hidden', view === 'login');
  if (view === 'login') return;
  for (const s of ['idle', 'camera', 'playing']) $(s).classList.toggle('hidden', s !== view);
}

// ---------- devices ----------
async function loadDevices() {
  showError(null);
  try {
    const { devices = [] } = (await api('/me/player/devices')) || {};
    const saved = store.get('hs_device');
    const sel = $('device');
    sel.innerHTML = devices.map((d) => `<option value="${escapeHtml(d.id)}">${escapeHtml(d.name)} (${escapeHtml(d.type.toLowerCase())})${d.is_active ? ' ●' : ''}</option>`).join('');
    const pick = devices.find((d) => d.id === saved) || devices.find((d) => d.is_active) || devices[0];
    if (pick) { sel.value = pick.id; store.set('hs_device', pick.id); }
    $('noDevices').classList.toggle('hidden', devices.length > 0);
  } catch (e) { showError(e); }
}

// ---------- playback ----------
const deviceId = () => $('device').value || undefined;

async function play(id) {
  await api('/me/player/play', {
    method: 'PUT',
    query: { device_id: deviceId() },
    body: { uris: [`spotify:track:${id}`], position_ms: $('skipIntro').checked ? 30000 : 0 },
  });
  paused = false;
  $('pauseBtn').textContent = '⏸ Pause';
  $('disc').classList.add('spin');
  $('status').textContent = 'Playing… where does it go on your timeline?';
}

async function togglePause() {
  showError(null);
  try {
    if (paused) {
      await api('/me/player/play', { method: 'PUT', query: { device_id: deviceId() } });
      paused = false;
    } else {
      await api('/me/player/pause', { method: 'PUT', query: { device_id: deviceId() } });
      paused = true;
    }
    $('pauseBtn').textContent = paused ? '▶ Resume' : '⏸ Pause';
    $('disc').classList.toggle('spin', !paused);
  } catch (e) { showError(e); }
}

async function reveal() {
  showError(null);
  try {
    const t = await api(`/tracks/${currentId}`);
    const fix = (store.get('hs_overrides') || {})[currentId] || {};
    $('cover').src = t.album?.images?.at(-2)?.url || t.album?.images?.[0]?.url || '';
    $('rTitle').textContent = fix.title || cleanTitle(t.name);
    $('rArtist').textContent = fix.artist || t.artists.map((a) => a.name).join(', ');
    $('rYear').textContent = fix.year || (t.album?.release_date || '').slice(0, 4);
    $('reveal').classList.remove('hidden');
  } catch (e) { showError(e); }
}

// ---------- scanning ----------
async function startScan() {
  showError(null);
  if (!deviceId()) { await loadDevices(); if (!deviceId()) return; }
  show('camera');
  try {
    scanner ??= new QrScanner($('video'), onScan, {
      preferredCamera: 'environment',
      highlightScanRegion: true,
      highlightCodeOutline: true,
      returnDetailedScanResult: true,
    });
    await scanner.start();
  } catch (e) {
    show('idle');
    showError(new Error('Couldn’t open the camera. Allow camera access for this site in your browser settings and try again.'));
  }
}

function stopScan() { scanner?.stop(); }

async function onScan(result) {
  const id = parseCode(result?.data);
  if (!id) return; // not one of our cards; keep scanning
  stopScan();
  navigator.vibrate?.(80);
  currentId = id;
  $('reveal').classList.add('hidden');
  show('playing');
  $('status').textContent = 'Starting…';
  try { await play(id); } catch (e) { $('disc').classList.remove('spin'); $('status').textContent = 'Couldn’t play this card.'; showError(e); }
}

// ---------- events ----------
$('loginBtn').onclick = () => login().catch(showError);
$('logoutBtn').onclick = () => { stopScan(); logout(); show('login'); };
$('refreshDevices').onclick = loadDevices;
$('device').onchange = () => store.set('hs_device', $('device').value);
$('skipIntro').checked = !!store.get('hs_skip_intro');
$('skipIntro').onchange = () => store.set('hs_skip_intro', $('skipIntro').checked);
$('scanBtn').onclick = startScan;
$('nextBtn').onclick = startScan;
$('cancelScan').onclick = () => { stopScan(); show(currentId ? 'playing' : 'idle'); };
$('pauseBtn').onclick = togglePause;
$('replayBtn').onclick = () => { showError(null); play(currentId).catch(showError); };
$('revealBtn').onclick = reveal;

// ---------- start ----------
if (isLoggedIn()) { show('idle'); loadDevices(); } else show('login');
