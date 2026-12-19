import QRCode from 'qrcode';
import { api, login, logout, isLoggedIn, store, AuthError, ApiError } from './spotify.js';
import { qrText, parsePlaylistId, cleanTitle, yearLooksSuspicious, cardBackground, escapeHtml, THEMES, DEFAULT_THEME, themeOf, patternCss, cardInk } from './deck.js';

const PER_SHEET = 15; // 3 columns x 5 rows of 55 mm cards on A4
const COLS = 3;

const $ = (id) => document.getElementById(id);
const overrides = store.get('hs_overrides') || {}; // { trackId: { title, artist, year } }
const skipped = new Set(store.get('hs_skipped') || []);
const printed = new Set(store.get('hs_printed') || []);
let songs = []; // [{ id, title, artist, year, flag }]
let playlistId = null;
const deckSettings = store.get('hs_deck_settings') || {}; // { playlistId: { theme, showName } }
const settings = () => deckSettings[playlistId || 'demo'] || { theme: DEFAULT_THEME, showName: false };
function saveSettings(patch) {
  deckSettings[playlistId || 'demo'] = { ...settings(), ...patch };
  store.set('hs_deck_settings', deckSettings);
}
function syncSettingsUi() {
  $('theme').value = settings().theme;
  $('showName').checked = settings().showName;
}

const save = () => {
  store.set('hs_overrides', overrides);
  store.set('hs_skipped', [...skipped]);
  store.set('hs_printed', [...printed]);
};

function showError(e) {
  if (!e) { $('err').classList.add('hidden'); return; }
  console.error(e);
  let msg = e.message || String(e);
  if (e instanceof ApiError && (e.status === 403 || e.status === 404)) {
    msg += ' — Make sure the playlist is one you created yourself (Spotify only allows this app to read your own playlists), and that your account is added under “User Management” in the Spotify dashboard.';
  }
  $('err').textContent = msg;
  $('err').classList.remove('hidden');
}

function refreshAuthUi() {
  const inn = isLoggedIn();
  $('loginBtn').classList.toggle('hidden', inn);
  $('logoutBtn').classList.toggle('hidden', !inn);
  $('who').textContent = inn ? 'Logged in to Spotify' : '';
}

const view = (s) => ({ ...s, ...(overrides[s.id] || {}) });

async function loadPlaylist() {
  showError(null);
  const id = parsePlaylistId($('playlist').value);
  if (!id) return showError(new Error('That doesn’t look like a Spotify playlist link.'));
  store.set('hs_last_playlist', $('playlist').value.trim());
  if (!isLoggedIn()) return login();
  playlistId = id;
  syncSettingsUi();
  $('loadBtn').disabled = true;
  $('loadBtn').textContent = 'Loading…';
  try {
    const meta = await api(`/playlists/${id}`, { query: { fields: 'name' } }).catch(() => null);
    const list = [];
    let next = `/playlists/${id}/items?limit=50`;
    while (next) {
      const page = await api(next);
      for (const it of page?.items || []) {
        const t = it.item || it.track;
        if (!t || t.type !== 'track' || !t.id || it.is_local) continue;
        list.push({
          id: t.id,
          title: cleanTitle(t.name),
          artist: (t.artists || []).map((a) => a.name).join(', '),
          year: (t.album?.release_date || '').slice(0, 4),
          flag: yearLooksSuspicious(t.name, t.album),
        });
      }
      next = page?.next || null;
    }
    songs = list.filter((s, i) => list.findIndex((x) => x.id === s.id) === i);
    if (!songs.length) {
      showError(new Error('Spotify returned no songs for this playlist. Make sure it is a playlist you created yourself (not one you follow or that someone shared), and that it has songs in it.'));
    }
    $('plName').textContent = `${meta?.name || 'Playlist'} · ${songs.length} songs`;
    $('listPanel').classList.remove('hidden');
    renderTable();
    await renderSheets();
  } catch (e) {
    if (e instanceof AuthError) { refreshAuthUi(); return login(); }
    showError(e);
  } finally {
    $('loadBtn').disabled = false;
    $('loadBtn').textContent = 'Load songs';
  }
}

function visibleSongs() {
  return songs.filter((s) => (!$('onlyNew').checked || !printed.has(s.id))
    && (!$('onlyFlagged').checked || (s.flag && !overrides[s.id]?.year)));
}

function renderTable() {
  const tbody = $('songs').querySelector('tbody');
  tbody.innerHTML = visibleSongs().map((s) => {
    const v = view(s);
    const cls = [s.flag && !overrides[s.id]?.year ? 'flag' : '', overrides[s.id]?.year ? 'edited' : '', skipped.has(s.id) ? 'off' : ''].join(' ');
    return `<tr data-id="${s.id}" class="${cls}">
      <td><input type="checkbox" ${skipped.has(s.id) ? '' : 'checked'} /></td>
      <td contenteditable data-f="title">${escapeHtml(v.title)}</td>
      <td contenteditable data-f="artist">${escapeHtml(v.artist)}</td>
      <td contenteditable data-f="year" class="year" inputmode="numeric">${escapeHtml(v.year)}</td>
      <td>${printed.has(s.id) ? '<span class="printed">printed</span>' : ''}</td>
    </tr>`;
  }).join('');
}

let renderTimer;
const renderSheetsSoon = () => { clearTimeout(renderTimer); renderTimer = setTimeout(renderSheets, 250); };

function textClass(str, long, vlong) {
  return str.length > vlong ? 'vlong' : str.length > long ? 'long' : '';
}

async function renderSheets() {
  const cards = visibleSongs().filter((s) => !skipped.has(s.id)).map(view);
  const theme = themeOf(settings().theme);
  const label = settings().showName ? `<div class="mark" style="color:${theme.labelColor}">${escapeHtml(theme.label)}</div>` : '';
  $('printPanel').classList.toggle('hidden', !songs.length);
  $('previewTitle').classList.toggle('hidden', !cards.length);
  const sheets = Math.ceil(cards.length / PER_SHEET);
  $('count').textContent = `${cards.length} cards · ${sheets} sheet${sheets === 1 ? '' : 's'} (${sheets * 2} pages)`;

  const qrs = await Promise.all(cards.map((c) => QRCode.toString(qrText(c.id), { type: 'svg', margin: 0, errorCorrectionLevel: 'M' })));
  let html = '';
  for (let p = 0; p < sheets; p++) {
    const chunk = cards.slice(p * PER_SHEET, (p + 1) * PER_SHEET);
    const fronts = Array(PER_SHEET).fill('<div class="card blank"></div>');
    const backs = Array(PER_SHEET).fill('<div class="card blank"></div>');
    chunk.forEach((c, i) => {
      const row = Math.floor(i / COLS);
      const col = i % COLS;
      fronts[i] = `<div class="card front ${theme.textClass || ''}" style="background:${theme.frontPattern ? patternCss(theme.frontPattern) + ', ' : ''}${theme.front}"><div class="qr" style="border-color:${theme.accent}">${qrs[p * PER_SHEET + i]}</div>${label}</div>`;
      // Mirror columns so each back lands behind its front when printed double-sided (long-edge flip).
      backs[row * COLS + (COLS - 1 - col)] = `<div class="card back ${theme.textClass || ''}" style="background:${cardBackground(c.id, p * PER_SHEET + i, theme)};${cardInk(p * PER_SHEET + i, theme) ? `color:${cardInk(p * PER_SHEET + i, theme)}` : ''}">
        <div class="artist ${textClass(c.artist, 28, 45)}">${escapeHtml(c.artist)}</div>
        <div class="year">${escapeHtml(c.year || '????')}</div>
        <div class="title ${textClass(c.title, 32, 55)}">${escapeHtml(c.title)}</div>
      </div>`;
    });
    html += `<div class="sheet"><div class="label">Sheet ${p + 1} · fronts</div>${fronts.join('')}</div>`;
    html += `<div class="sheet"><div class="label">Sheet ${p + 1} · backs</div>${backs.join('')}</div>`;
  }
  $('sheets').innerHTML = html;
}

// ---------- events ----------
$('loginBtn').onclick = () => login().catch(showError);
$('logoutBtn').onclick = () => { logout(); refreshAuthUi(); };
$('loadBtn').onclick = loadPlaylist;
$('playlist').addEventListener('keydown', (e) => { if (e.key === 'Enter') loadPlaylist(); });
$('onlyNew').onchange = $('onlyFlagged').onchange = () => { renderTable(); renderSheets(); };
$('printBtn').onclick = () => window.print();
$('theme').innerHTML = Object.entries(THEMES).map(([k, t]) => `<option value="${k}">${escapeHtml(t.name)}</option>`).join('');
$('theme').onchange = () => {
  const theme = $('theme').value;
  // Turning on a named deck style shows its name on the fronts by default.
  saveSettings({ theme, showName: theme !== DEFAULT_THEME });
  syncSettingsUi(); renderSheets();
};
$('showName').onchange = () => { saveSettings({ showName: $('showName').checked }); renderSheets(); };
$('markPrinted').onclick = () => {
  const ids = visibleSongs().filter((s) => !skipped.has(s.id)).map((s) => s.id);
  if (!ids.length) return;
  if (!confirm(`Mark ${ids.length} cards as printed? Next time, tick “Only songs not printed yet” to print just the new ones.`)) return;
  ids.forEach((id) => printed.add(id));
  save(); renderTable(); renderSheets();
};

const tbody = $('songs').querySelector('tbody');
tbody.addEventListener('change', (e) => {
  const id = e.target.closest('tr')?.dataset.id;
  if (!id || e.target.type !== 'checkbox') return;
  if (e.target.checked) skipped.delete(id); else skipped.add(id);
  e.target.closest('tr').classList.toggle('off', !e.target.checked);
  save(); renderSheetsSoon();
});
tbody.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.isContentEditable) { e.preventDefault(); e.target.blur(); }
});
tbody.addEventListener('focusout', (e) => {
  const td = e.target;
  if (!td.isContentEditable) return;
  const tr = td.closest('tr');
  const song = songs.find((s) => s.id === tr.dataset.id);
  const f = td.dataset.f;
  let value = td.textContent.trim();
  if (f === 'year') value = value.replace(/\D/g, '').slice(0, 4);
  const o = overrides[song.id] || {};
  if (!value || value === song[f]) delete o[f]; else o[f] = value;
  if (Object.keys(o).length) overrides[song.id] = o; else delete overrides[song.id];
  td.textContent = view(song)[f];
  tr.classList.toggle('edited', !!overrides[song.id]?.year);
  tr.classList.toggle('flag', song.flag && !overrides[song.id]?.year);
  save(); renderSheetsSoon();
});

// ---------- start ----------
refreshAuthUi();
$('playlist').value = store.get('hs_last_playlist') || '';
syncSettingsUi();

if (isLoggedIn() && store.get('hs_last_playlist') && !new URLSearchParams(location.search).has('demo')) {
  // Coming back from the Spotify login (or reopening the page): load the playlist straight away.
  loadPlaylist();
}

if (new URLSearchParams(location.search).has('demo')) {
  // Layout preview without Spotify: /cards.html?demo
  const demo = [
    ['Bohemian Rhapsody - Remastered 2011', 'Queen', '2011', true], ['Billie Jean', 'Michael Jackson', '1982'],
    ['Smells Like Teen Spirit', 'Nirvana', '1991'], ['Dancing Queen', 'ABBA', '1976'], ['Rolling in the Deep', 'Adele', '2010'],
    ['Wonderwall - Remastered', 'Oasis', '2014', true], ['Blinding Lights', 'The Weeknd', '2019'], ['Hey Jude', 'The Beatles', '1968'],
    ['Despacito', 'Luis Fonsi, Daddy Yankee', '2017'], ['Take On Me', 'a-ha', '1985'], ['Halo', 'Beyoncé', '2008'],
    ['I Wanna Dance with Somebody (Who Loves Me)', 'Whitney Houston', '1987'], ['Toxic', 'Britney Spears', '2003'],
    ['Sweet Child O\' Mine', 'Guns N\' Roses', '1987'], ['Uptown Funk (feat. Bruno Mars)', 'Mark Ronson, Bruno Mars', '2014'],
    ['Hips Don\'t Lie', 'Shakira, Wyclef Jean', '2005'], ['Shape of You', 'Ed Sheeran', '2017'],
  ];
  songs = demo.map(([t, a, y, f], i) => ({ id: ('demo' + i).padEnd(22, 'x'), title: cleanTitle(t), artist: a, year: y, flag: !!f }));
  $('plName').textContent = `Demo playlist · ${songs.length} songs`;
  $('listPanel').classList.remove('hidden');
  renderTable();
  renderSheets();
}
