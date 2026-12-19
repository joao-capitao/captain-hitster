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

// Black + cool blue gradients for the card backs; each song gets one of these.
const GRADIENTS = [
  'linear-gradient(150deg, #03060c 0%, #1d4ed8 100%)',
  'linear-gradient(150deg, #0ea5e9 0%, #1e3a8a 100%)',
  'linear-gradient(160deg, #22d3ee 0%, #0b1220 85%)',
  'linear-gradient(140deg, #3b82f6 0%, #020617 100%)',
  'linear-gradient(150deg, #38bdf8 0%, #3730a3 100%)',
  'linear-gradient(160deg, #000000 0%, #0284c7 100%)',
  'linear-gradient(150deg, #60a5fa 0%, #1e40af 60%, #0a0f1c 100%)',
  'radial-gradient(circle at 30% 20%, #06b6d4 0%, #0c1a33 55%, #000 100%)',
  'linear-gradient(135deg, #0f172a 0%, #2563eb 55%, #67e8f9 100%)',
  'radial-gradient(circle at 70% 80%, #2563eb 0%, #0b1220 60%, #000 100%)',
];
export function gradientFor(id) {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return GRADIENTS[h % GRADIENTS.length];
}

export const escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
