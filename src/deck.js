// Shared helpers for card codes and song data.

// The QR code holds this private format instead of a Spotify link, so a normal
// phone camera just shows meaningless text and can't reveal the song.
export const QR_PREFIX = 'HST1:';
export const qrText = (trackId) => QR_PREFIX + trackId;

/** Get a Spotify track ID from a scanned code (our format, or a Spotify link as fallback). */
export function parseCode(text) {
  const s = (text || '').trim();
  const m = s.match(/^HST1:([A-Za-z0-9]{22})$/)
    || s.match(/open\.spotify\.com\/(?:intl-[a-z-]+\/)?track\/([A-Za-z0-9]{22})/)
    || s.match(/^spotify:track:([A-Za-z0-9]{22})$/);
  return m ? m[1] : null;
}

export function parsePlaylistId(text) {
  const s = (text || '').trim();
  const m = s.match(/playlist[/:]([A-Za-z0-9]{22})/) || s.match(/^([A-Za-z0-9]{22})$/);
  return m ? m[1] : null;
}

const VERSION_WORDS = 'remaster|remastered|version|edit|mono|stereo|anniversary|deluxe|re-?recorded|bonus|single|mix';

/** "Bohemian Rhapsody - Remastered 2011" -> "Bohemian Rhapsody" */
export function cleanTitle(title) {
  const cleaned = title
    .replace(new RegExp(`\\s+[-–]\\s+[^-–]*\\b(${VERSION_WORDS})\\b.*$`, 'i'), '')
    .replace(new RegExp(`\\s*[(\\[][^)\\]]*\\b(${VERSION_WORDS})\\b[^)\\]]*[)\\]]`, 'gi'), '')
    .trim();
  return cleaned || title;
}

const SUSPICIOUS = /remaster|deluxe|anniversary|greatest|best of|collection|edition|essential|anthology|hits|gold|live|re-?recorded|expanded|platinum|ultimate|definitive/i;

/** True when Spotify's year is probably not the original release year. */
export function yearLooksSuspicious(rawTitle, album) {
  return album?.album_type === 'compilation' || SUSPICIOUS.test(rawTitle) || SUSPICIOUS.test(album?.name || '');
}

// Deck styles. Each card back mixes a base gradient, a glow spot and a pattern,
// so neighbouring cards never look the same.
export const THEMES = {
  captain: {
    name: 'Captain Hitster',
    label: 'CAPTAIN HITSTER',
    bases: [
      'linear-gradient(135deg, #00e5ff 0%, #0047ff 100%)',
      'linear-gradient(150deg, #0047ff 0%, #000814 100%)',
      'linear-gradient(160deg, #000 0%, #0066ff 60%, #00e5ff 100%)',
      'linear-gradient(135deg, #3d5afe 0%, #00b8d4 100%)',
      'linear-gradient(135deg, #6366f1 0%, #0ea5e9 100%)',
      'linear-gradient(200deg, #00f0ff 0%, #1e40af 55%, #020617 100%)',
      'linear-gradient(135deg, #001233 0%, #0353a4 50%, #00b4d8 100%)',
      'conic-gradient(from 210deg at 30% 30%, #00e5ff, #2563eb, #0b0f2a, #00e5ff)',
      'linear-gradient(135deg, #2dd4bf 0%, #2563eb 100%)',
      'linear-gradient(135deg, #1d4ed8 0%, #7c3aed 100%)',
      'linear-gradient(120deg, #020617 0%, #020617 35%, #38bdf8 100%)',
      'conic-gradient(from 30deg at 70% 70%, #0047ff, #00e5ff, #000814, #0047ff)',
    ],
    glow: '#67e8f9aa',
    front: 'radial-gradient(circle at 50% 35%, #0b2a4a 0%, #030508 70%)',
    accent: '#38bdf8',
    labelColor: '#7dd3fc',
  },
  wgb: {
    name: 'White Girl Bangers',
    label: 'white girl bangers',
    // Sea and sky blues with lots of variety. Each base has its own text colour (ink).
    bases: [
      { bg: 'linear-gradient(180deg, #d4eeff 0%, #7cc8f7 100%)', ink: '#0b2540' },
      { bg: 'linear-gradient(160deg, #0e5a8a 0%, #03223d 100%)', ink: '#ffffff' },
      { bg: 'linear-gradient(135deg, #7ff0dc 0%, #22a6c9 100%)', ink: '#06283a' },
      { bg: 'radial-gradient(circle at 30% 20%, #effdff 0%, #7fd8ec 50%, #1f93bd 100%)', ink: '#06283a' },
      { bg: 'linear-gradient(135deg, #2b7de0 0%, #0a3d7a 100%)', ink: '#ffffff' },
      { bg: 'linear-gradient(135deg, #eef7ff 0%, #a9d4f5 100%)', ink: '#0b2540' },
      { bg: 'linear-gradient(200deg, #9be7f3 0%, #3fa9e0 100%)', ink: '#06283a' },
      { bg: 'linear-gradient(180deg, #8fb4ff 0%, #2c4fa8 100%)', ink: '#ffffff' },
      { bg: 'linear-gradient(135deg, #c9f5ec 0%, #7dd3e8 100%)', ink: '#06283a' },
      { bg: 'linear-gradient(135deg, #1593b0 0%, #0c4a6e 100%)', ink: '#ffffff' },
      { bg: 'linear-gradient(135deg, #c4d3ff 0%, #8aa6f3 100%)', ink: '#0f1f4d' },
      { bg: 'conic-gradient(from 200deg at 35% 30%, #5fd0f5, #1e5fbf, #062a52, #5fd0f5)', ink: '#ffffff' },
    ],
    glows: ['#ffffffd0', '#e0f7ffb0', '#ffffff90', '#bff3ffb0'],
    patterns: ['waves', 'sparkles', 'bubbles', 'glitter', 'none'],
    readability: false,
    textClass: 't-pop',
    front: 'linear-gradient(180deg, #bfe6ff 0%, #7cc8f7 45%, #1f7fc4 55%, #0b3f6e 100%)',
    frontPattern: 'glitter',
    accent: '#ffffff',
    labelColor: '#ffffff',
  },
};
export const DEFAULT_THEME = 'captain';
export const themeOf = (key) => THEMES[key] || THEMES[DEFAULT_THEME];

const GLOWS = ['20% 15%', '85% 20%', '80% 85%', '15% 80%', '50% 50%'];
// Single-quoted and fully encoded, so it is safe inside an HTML style="" attribute.
const svg = (w, body) => `url('data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${w}' viewBox='0 0 ${w} ${w}'>${body}</svg>`).replace(/'/g, '%27')}')`;
const STAR = (x, y, r, c, o) => `<path d='M${x} ${y - r}L${x + r * .22} ${y - r * .22}L${x + r} ${y}L${x + r * .22} ${y + r * .22}L${x} ${y + r}L${x - r * .22} ${y + r * .22}L${x - r} ${y}L${x - r * .22} ${y - r * .22}Z' fill='${c}' fill-opacity='${o}'/>`;
const HEART = (x, y, s, c, o) => `<path transform='translate(${x} ${y}) scale(${s})' d='M0 3C0-1 5-2 6 2C7-2 12-1 12 3C12 7 6 10 6 11C6 10 0 7 0 3Z' fill='${c}' fill-opacity='${o}'/>`;
const NAMED_PATTERNS = {
  sparkles: svg(60, STAR(14, 14, 7, '#fff', .8) + STAR(44, 40, 4, '#fff', .7) + STAR(40, 10, 2.5, '#fff', .6) + STAR(12, 46, 3, '#fff', .6)) + ' 0 0 / 14mm 14mm',
  hearts: svg(60, HEART(8, 8, 1.2, '#f472b6', .45) + HEART(36, 34, .9, '#fff', .6) + HEART(40, 6, .6, '#f472b6', .35)) + ' 0 0 / 13mm 13mm',
  glitter: svg(50, [[5,7],[18,3],[31,12],[44,5],[9,22],[24,27],[39,24],[3,38],[17,44],[30,37],[46,41]].map(([x, y], k) => `<circle cx='${x}' cy='${y}' r='${k % 3 ? .9 : 1.5}' fill='#fff' fill-opacity='${k % 2 ? .75 : .5}'/>`).join('')) + ' 0 0 / 9mm 9mm',
  waves: svg(80, [10, 30, 50, 70].map((y) => `<path d='M0 ${y} Q10 ${y - 6} 20 ${y} T40 ${y} T60 ${y} T80 ${y}' fill='none' stroke='#fff' stroke-opacity='.35' stroke-width='1.6'/>`).join('')) + ' 0 0 / 16mm 16mm',
  bubbles: svg(60, [[12, 14, 5], [42, 10, 3], [30, 34, 7], [8, 46, 3], [50, 48, 4]].map(([x, y, r]) => `<circle cx='${x}' cy='${y}' r='${r}' fill='#fff' fill-opacity='.12' stroke='#fff' stroke-opacity='.55' stroke-width='1'/>`).join('')) + ' 0 0 / 15mm 15mm',
  none: 'linear-gradient(transparent 0 0)',
};
export const patternCss = (name) => NAMED_PATTERNS[name] || NAMED_PATTERNS.none;
const PATTERNS = [
  'repeating-linear-gradient(135deg, #ffffff14 0 1.6mm, transparent 1.6mm 4.5mm)',
  'repeating-radial-gradient(circle at 85% 90%, #ffffff16 0 .5mm, transparent .5mm 3mm)',
  'linear-gradient(115deg, transparent 38%, #ffffff30 48%, transparent 58%)',
  'radial-gradient(#ffffff22 .35mm, transparent .45mm) 0 0 / 3mm 3mm',
  'linear-gradient(transparent 0 0)',
];
function hash(id) {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}
const baseOf = (i, theme) => {
  const b = theme.bases[(i * 5) % theme.bases.length];
  return typeof b === 'string' ? { bg: b, ink: theme.text } : b;
};
/** Text colour for a card back (undefined = default white). */
export const cardInk = (i, theme = themeOf()) => baseOf(i, theme).ink;
/** CSS background for a card back. `i` is the card's position, so neighbours differ. */
export function cardBackground(id, i, theme = themeOf()) {
  const h = hash(id);
  const base = baseOf(i, theme).bg;
  const glowColor = theme.glows ? theme.glows[(h >>> 7) % theme.glows.length] : theme.glow;
  const glow = `radial-gradient(circle at ${GLOWS[h % GLOWS.length]}, ${glowColor} 0%, transparent 45%)`;
  const pattern = theme.patterns
    ? patternCss(theme.patterns[(h >>> 4) % theme.patterns.length])
    : PATTERNS[(h >>> 4) % PATTERNS.length];
  if (theme.readability === false) return [pattern, glow, base].join(', ');
  // Soft dark bands behind the artist, year and title keep white text readable.
  // (Done as gradients, not text-shadow: PDF export turns text shadows into boxes.)
  const readability = 'linear-gradient(to bottom, #000a 0%, #0000 30%, #0000 70%, #000a 100%), '
    + 'radial-gradient(ellipse 55% 26% at 50% 50%, #0007 0%, #0000 100%)';
  return [readability, pattern, glow, base].join(', ');
}

export const escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
