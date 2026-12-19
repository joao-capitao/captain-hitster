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
    label: 'WHITE GIRL BANGERS',
    bases: [
      'linear-gradient(135deg, #a3e635 0%, #166534 100%)',
      'linear-gradient(150deg, #3f6212 0%, #0a1405 100%)',
      'linear-gradient(160deg, #050a03 0%, #2f5a14 55%, #84cc16 100%)',
      'linear-gradient(135deg, #4d7c0f 0%, #10b981 100%)',
      'linear-gradient(135deg, #14532d 0%, #65a30d 100%)',
      'linear-gradient(200deg, #bef264 0%, #3a6b17 50%, #071006 100%)',
      'linear-gradient(135deg, #1a2e0c 0%, #365314 50%, #86efac 100%)',
      'conic-gradient(from 210deg at 30% 30%, #a3e635, #2f5a14, #0a1405, #a3e635)',
      'linear-gradient(135deg, #34d399 0%, #3f6212 100%)',
      'linear-gradient(135deg, #22c55e 0%, #052e16 100%)',
      'linear-gradient(120deg, #071006 0%, #071006 35%, #a3e635 100%)',
      'conic-gradient(from 30deg at 70% 70%, #3a6b17, #d9f99d, #050a03, #3a6b17)',
    ],
    glow: '#d9f99daa',
    front: 'radial-gradient(circle at 50% 35%, #2f5a14 0%, #0a1405 72%)',
    accent: '#a3e635',
    labelColor: '#d9f99d',
  },
};
export const DEFAULT_THEME = 'captain';
export const themeOf = (key) => THEMES[key] || THEMES[DEFAULT_THEME];

const GLOWS = ['20% 15%', '85% 20%', '80% 85%', '15% 80%', '50% 50%'];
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
/** CSS background for a card back. `i` is the card's position, so neighbours differ. */
export function cardBackground(id, i, theme = themeOf()) {
  const h = hash(id);
  const base = theme.bases[(i * 5) % theme.bases.length];
  const glow = `radial-gradient(circle at ${GLOWS[h % GLOWS.length]}, ${theme.glow} 0%, transparent 45%)`;
  const pattern = PATTERNS[(h >>> 4) % PATTERNS.length];
  // Soft dark bands behind the artist, year and title keep white text readable.
  // (Done as gradients, not text-shadow: PDF export turns text shadows into boxes.)
  const readability = 'linear-gradient(to bottom, #000a 0%, #0000 30%, #0000 70%, #000a 100%), '
    + 'radial-gradient(ellipse 55% 26% at 50% 50%, #0007 0%, #0000 100%)';
  return [readability, pattern, glow, base].join(', ');
}

export const escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
