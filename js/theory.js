// Chords, keys and scales. Everything is worked out in semitones, then spelled to suit the key.
export const mod12 = (n) => ((n % 12) + 12) % 12;
const SHARPS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLATS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const NEUTRAL = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const SHARP_TONICS = new Set([2, 4, 7, 9, 11]); // D E G A B
export const KEYS = NEUTRAL; // index = tonic
const LETTER = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Note names that suit a key. A minor key is spelled like its relative major. */
export function namesFor(tonic, minor = false) {
  const t = minor ? mod12(tonic + 3) : mod12(tonic);
  return t === 0 ? NEUTRAL : t === 6 || SHARP_TONICS.has(t) ? SHARPS : FLATS;
}
export const noteName = (n, tonic = 0, minor = false) => namesFor(tonic, minor)[mod12(n)];
export const keyName = (tonic, minor) => (minor ? ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'][tonic] + 'm' : KEYS[tonic]);

const DEG = ['1', 'b2', '2', 'b3', '3', '4', '#4', '5', 'b6', '6', 'b7', '7'];
export const degree = (i) => DEG[mod12(i)].replace('b', '♭').replace('#', '♯');
export const pretty = (s) => s.replace(/b(?=\d|$|[^a-z])/g, '♭').replace(/#/g, '♯');

const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10], MIX = [0, 2, 4, 5, 7, 9, 10];
const DOR = [0, 2, 3, 5, 7, 9, 10], LYD = [0, 2, 4, 6, 7, 9, 11], LOC = [0, 1, 3, 5, 6, 8, 10];
const PHD = [0, 1, 4, 5, 7, 8, 10], ALT = [0, 1, 3, 4, 6, 8, 10], DIM = [0, 2, 3, 5, 6, 8, 9, 11];
const LYD7 = [0, 2, 4, 6, 7, 9, 10], MMAJ = [0, 2, 3, 5, 7, 9, 11], WT = [0, 2, 4, 6, 8, 10];
// quality: [chord tones, guide tones, fallback scale, what the band plays]
const Q = {
  '': [[0, 4, 7], [4, 7], MAJ, [0, 4, 7]], m: [[0, 3, 7], [3, 7], DOR, [0, 3, 7]],
  6: [[0, 4, 7, 9], [4, 9], MAJ, [0, 4, 7, 9]], m6: [[0, 3, 7, 9], [3, 9], DOR, [0, 3, 7, 9]],
  '6/9': [[0, 4, 7, 9], [4, 9], MAJ, [2, 4, 7, 9]], add9: [[0, 4, 7], [4, 7], MAJ, [0, 2, 4, 7]],
  7: [[0, 4, 7, 10], [4, 10], MIX, [2, 4, 9, 10]], 9: [[0, 4, 7, 10], [4, 10], MIX, [2, 4, 7, 10]],
  13: [[0, 4, 7, 10], [4, 10], MIX, [2, 4, 9, 10]], '7b9': [[0, 4, 7, 10], [4, 10], PHD, [1, 4, 7, 10]],
  '7#9': [[0, 4, 7, 10], [4, 10], ALT, [3, 4, 8, 10]], '7b13': [[0, 4, 7, 10], [4, 10], PHD, [0, 4, 8, 10]],
  '7alt': [[0, 4, 10], [4, 10], ALT, [3, 4, 8, 10]], '7#11': [[0, 4, 7, 10], [4, 10], LYD7, [4, 6, 9, 10]],
  maj7: [[0, 4, 7, 11], [4, 11], MAJ, [2, 4, 7, 11]], maj9: [[0, 4, 7, 11], [4, 11], MAJ, [2, 4, 7, 11]],
  'maj7#11': [[0, 4, 7, 11], [4, 11], LYD, [4, 6, 7, 11]],
  m7: [[0, 3, 7, 10], [3, 10], DOR, [2, 3, 7, 10]], m9: [[0, 3, 7, 10], [3, 10], DOR, [2, 3, 7, 10]],
  m11: [[0, 3, 7, 10], [3, 10], DOR, [3, 5, 7, 10]], mMaj7: [[0, 3, 7, 11], [3, 11], MMAJ, [2, 3, 7, 11]],
  m7b5: [[0, 3, 6, 10], [3, 10], LOC, [0, 3, 6, 10]], dim: [[0, 3, 6], [3, 6], DIM, [0, 3, 6]],
  dim7: [[0, 3, 6, 9], [3, 9], DIM, [0, 3, 6, 9]], aug: [[0, 4, 8], [4, 8], WT, [0, 4, 8]],
  '7#5': [[0, 4, 8, 10], [4, 10], WT, [2, 4, 8, 10]],
  sus4: [[0, 5, 7], [5, 7], MIX, [0, 5, 7]], sus2: [[0, 2, 7], [2, 7], MAJ, [0, 2, 7]],
  '7sus4': [[0, 5, 7, 10], [5, 10], MIX, [0, 5, 7, 10]], '9sus4': [[0, 5, 7, 10], [5, 10], MIX, [2, 5, 7, 10]],
};
const ALIAS = { '-': 'm', min: 'm', mi: 'm', '-7': 'm7', min7: 'm7', M7: 'maj7', '^': 'maj7', '^7': 'maj7', 'Δ': 'maj7', 'Δ7': 'maj7', maj: '', M: '', ma7: 'maj7', M9: 'maj9', '-9': 'm9', 'ø': 'm7b5', 'ø7': 'm7b5', '-7b5': 'm7b5', '°': 'dim', o: 'dim', '°7': 'dim7', o7: 'dim7', '+': 'aug', '+7': '7#5', sus: 'sus4', '7sus': '7sus4', '9sus': '9sus4', 11: '9sus4', 69: '6/9', alt: '7alt', '-6': 'm6', maj13: 'maj9', m13: 'm9', '13b9': '7b9', mmaj7: 'mMaj7', '9#11': '7#11', 2: 'add9' };

/** "Bbmaj7/D" -> { r, q, b } with r and b as pitch classes, or null if it can't be read. */
export function parseChord(text) {
  const s = text.trim().replace(/♭/g, 'b').replace(/♯/g, '#').replace(/[()]/g, '');
  const m = /^([A-G])([b#]?)(.*?)(?:\/([A-G])([b#]?))?$/.exec(s);
  if (!m) return null;
  const pc = (l, a) => mod12(LETTER[l] + (a === 'b' ? -1 : a === '#' ? 1 : 0));
  const q = m[3] in Q ? m[3] : ALIAS[m[3]];
  if (q === undefined) return null;
  return { r: pc(m[1], m[2]), q, b: m[4] ? pc(m[4], m[5]) : null };
}

/** Chart text -> bars of key-relative chords. Returns { bars, errors }. Bars split on |, % repeats a bar. */
export function parseChart(text, tonic, beats = 4) {
  const bars = [], errors = [];
  for (const line of text.split('\n')) {
    const cells = line.split('|').map((c) => c.trim()).filter((c) => c && !/^[:\]\[]+$/.test(c));
    if (!line.includes('|') && !cells.every((c) => c.split(/\s+/).every((t) => t === '%' || parseChord(t)))) {
      if (line.trim()) errors.push(line.trim());
      continue;
    }
    for (const cell of cells) {
      if (cell === '%') { if (bars.length) bars.push(bars[bars.length - 1]); else errors.push('%'); continue; }
      const out = [];
      for (const t of cell.replace(/[:\[\]]/g, '').split(/\s+/).filter(Boolean)) {
        const c = parseChord(t);
        if (c) out.push({ r: mod12(c.r - tonic), q: c.q, b: c.b === null ? null : mod12(c.b - tonic) });
        else errors.push(t);
      }
      if (out.length > beats) { errors.push(cell); continue; }
      if (out.length) {
        const base = Math.floor(beats / out.length); let extra = beats - base * out.length;
        bars.push(out.map((c) => ({ ...c, len: base + (extra-- > 0 ? 1 : 0) })));
      }
    }
  }
  return { bars, errors };
}

/** Put a key-relative chord in a key. */
export const inKey = (c, tonic) => ({ r: mod12(c.r + tonic), q: c.q, b: c.b == null ? null : mod12(c.b + tonic) });
export const chordName = (c, tonic, minor) => noteName(c.r, tonic, minor) + c.q + (c.b == null ? '' : '/' + noteName(c.b, tonic, minor));

const abs = (c, list) => list.map((i) => mod12(c.r + i));
export const chordTones = (c) => abs(c, Q[c.q][0]);
export const guideTones = (c) => abs(c, Q[c.q][1]);
export const voicingPcs = (c) => abs(c, Q[c.q][3]);

/** Scale to use on a chord: the key's own scale if the chord belongs to it, otherwise the chord's scale. */
export function chordScale(c, tonic, minor) {
  const key = (minor ? MIN : MAJ).map((i) => mod12(i + tonic));
  return chordTones(c).every((n) => key.includes(n)) ? key : abs(c, Q[c.q][2]);
}

/** Close voicing nearest to the previous one, kept around middle C. */
export function voice(c, prev) {
  const pcs = [...new Set(voicingPcs(c))].sort((a, b) => a - b);
  let best = null, score = Infinity;
  for (let start = 51; start <= 62; start++) {
    if (!pcs.includes(mod12(start))) continue;
    const v = [];
    for (let n = start; v.length < pcs.length; n++) if (pcs.includes(mod12(n))) v.push(n);
    const mid = v.reduce((a, b) => a + b, 0) / v.length;
    const s = prev ? Math.abs(mid - prev.reduce((a, b) => a + b, 0) / prev.length) + Math.abs(mid - 60) * 0.3 : Math.abs(mid - 60);
    if (s < score) { score = s; best = v; }
  }
  return best;
}
