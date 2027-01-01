// The lick vault: starter exercises, phrases cut out of takes, and when each lick comes back.
// A lick is stored relative to its key: notes are [beat, semitones from the tonic, length in beats, loudness].
import { mod12, parseChart, chordTones } from './theory.js';
import { keyAt } from './band.js';

// ---------- starter exercises ----------
// Written in C. Each item in `play` is a semitone above middle C (r = rest, + = together),
// then :length in beats. No length means half a beat. Add your own by copying a line.
const STARTERS = [
  ['enc-3rd', 'Enclose the 3rd', 'Enclosures', 'swing', 90, '| Cmaj7 |', '5 3 4:1 7 r r:1', 'The note above, the note just below, then the 3rd on beat 2.'],
  ['enc-two', 'Two enclosures in a row', 'Enclosures', 'swing', 90, '| Cmaj7 | % |', '5 3 4 r 9 6 7 r 12 10 11:1 r:2', 'The same shape around the 3rd, the 5th and the 7th.'],
  ['enc-251', '2–5–1, enclose the landing', 'Enclosures', 'swing', 96, '| Dm7 G7 | Cmaj7 |', '5 4 2 0 -1 2 5 3 4:2 r:2', 'Walk down the 2 chord, then circle the 3rd of the 1 chord.'],
  ['arp-maj', 'Up from the 3rd, major', 'Arpeggios from the 3rd', 'swing', 96, '| Cmaj7 |', '4 7 11 14:1.5 r:1', 'Start on the 3rd and the top note is the 9th.'],
  ['arp-min', 'Up from the 3rd, minor', 'Arpeggios from the 3rd', 'swing', 96, '| Dm7 |', '5 9 12 16 14 12 9 r', 'Up to the 9th of the minor chord and back down.'],
  ['arp-b9', '3rd to flat 9', 'Arpeggios from the 3rd', 'swing', 92, '| G7b9 | Cmaj7 |', '-1 2 5 8 7 5 2 3 4:2 r:2', 'Climb from the 3rd of the 5 chord to its flat 9, then slide into the 1.'],
  ['arp-down', 'Down from the 9th', 'Arpeggios from the 3rd', 'swing', 96, '| Dm7 |', '16 12 9 5 2:1 r:1', 'The same minor shape from the top.'],
  ['bop-dom', 'Dominant run', 'Bebop scale runs', 'swing', 100, '| G7 | Cmaj7 |', '19 18 17 16 14 12 11 9 7:2 r:2', 'One extra note puts a chord tone on every beat.'],
  ['bop-maj', 'Major run', 'Bebop scale runs', 'swing', 100, '| C6 | % |', '12 11 9 8 7 5 4 2 0:2 r:2', 'The extra note sits between the 6th and the 5th.'],
  ['bop-251', '2–5–1 in one breath', 'Bebop scale runs', 'swing', 96, '| Dm7 G7 | Cmaj7 |', '2 5 9 12 11 9 7 5 4:2 r:2', 'Up the 2 chord, down the 5 chord, land on the 3rd.'],
  ['bop-min', 'Scale up, chord down', 'Bebop scale runs', 'swing', 100, '| Dm7 |', '2 4 5 7 9 5 2 r', 'Five notes up the scale and the chord on the way home.'],
  ['blu-ans', 'Blues answer', 'Blues phrases', 'swing', 100, '| C7 |', '0 3 5 6 7 r 3 0', 'Good as a reply to something you just played.'],
  ['blu-crush', 'Crushed 3rd', 'Blues phrases', 'swing', 96, '| C7 |', '3:.25 4:.25 7 9 7 4 0:1 r', 'Slip from the minor 3rd into the major 3rd.'],
  ['blu-down', 'Down the blues scale', 'Blues phrases', 'swing', 100, '| C7 |', '12 10 7 6 5 3 0 r', 'Lean on the flat 5 on the way past.'],
  ['blu-riff', 'Riff and repeat', 'Blues phrases', 'swing', 104, '| C7 | % |', '7 9 12:1 r:2 7 9 12 9 7:1 r:1', 'Say it, leave a gap, then say it again with an ending.'],
  ['mar-three', 'Riff over 1 and 4', 'Marabi-style riffs', 'marabi', 112, '| C | F |', '4 7 r 7 9 7 r:1 5 9 r 9 12 9 r:1', 'One rhythm, moved to fit the next chord.'],
  ['mar-ans', 'Answer over 1 and 5', 'Marabi-style riffs', 'marabi', 112, '| C/G | G7 |', '12 r 7 9 7 4 r:1 5 r 5 4 2:1 r:1', 'Completes the riff over 1 and 4. Play them back to back.'],
  ['mar-six', 'Riff in sixths', 'Marabi-style riffs', 'marabi', 108, '| C | F |', '4+12 r 5+14 7+16:1.5 r:1 9+17:1 r 7+16 9+17:1 r:1', 'Two notes at once. On organ, hold both for their full length.'],
  ['mar-push', 'Pushed ending', 'Marabi-style riffs', 'marabi', 112, '| G7 | C |', '7 9 11 r 14 r 11 12:1 r:3.5', 'The last note arrives half a beat early and hangs over.'],
  ['bow-two', 'Two triads', 'Two-chord harmony', 'marabi', 96, '| C | D |', '0 4 7 4 0:1 r:1 2 6 9 6 2:1 r:1', 'Two major chords a whole step apart, the idea behind bow-based harmony.'],
  ['min-over', 'Minor 2–5–1, up and over', 'Minor 2–5–1s', 'swing', 92, '| Dm7b5 G7b9 | Cm7 |', '2 5 8 12 11 8 7 5 3:2 r:2', 'Up the half-diminished chord, down the 5, land on the minor 3rd.', 'minor'],
  ['min-b9', 'Flat 9 into minor', 'Minor 2–5–1s', 'swing', 92, '| G7b9 | Cm7 |', '-1 2 5 8 7 5 2 -1 0:1 3:1 r:2', 'The flat 9 belongs to the minor key, so it sounds at home here.', 'minor'],
  ['min-enc', 'Enclose the minor 3rd', 'Minor 2–5–1s', 'swing', 90, '| Cm7 |', '5 2 3:1 7 r r:1', 'The same idea as the major version, with a wider step from below.', 'minor'],
  ['turn-line', 'One line through a turnaround', 'Turnarounds', 'swing', 96, '| Cmaj7 A7b9 | Dm7 G7 |', '4:2 1:2 0:2 -1:2', 'One note per chord, each a 3rd or a 7th. Learn this before the busy one.'],
  ['turn-arp', 'Turnaround in chord tones', 'Turnarounds', 'swing', 96, '| Cmaj7 A7b9 | Dm7 G7 |', '4 7 11 7 13 10 7 4 5 9 12 9 11 7 5 2', 'Each chord starts on its 3rd.'],
  ['turn-dim', 'Turnaround with a passing chord', 'Turnarounds', 'swing', 92, '| C6 C#dim7 | Dm7 G7 |', '0 4 7 9 10 7 4 1 2 5 9 12 11:1 r:1', 'The diminished chord climbs from the 1 to the 2.'],
  ['gos-pent', 'Pentatonic run down', 'Gospel-style runs', 'swing', 88, '| C |', '16 14 12 9 7 4 2 0', 'Keep it even. Speed comes later.'],
  ['gos-dim', 'Diminished climb', 'Gospel-style runs', 'swing', 84, '| F F#dim7 | C/G |', '5 9 12 9 6 9 12 15 16:2 r:2', 'From the 4, through the passing chord, to the 1 with the 5th in the bass.'],
  ['gos-slip', 'Slipped thirds', 'Gospel-style runs', 'swing', 84, '| C7 |', '3+7:.25 4+7:.25 r 4+7 5+9 4+7 r:1.5', 'Slide the lower note into place while the upper one stays.'],
  ['mba-pick', 'Picked guitar pattern', 'Mbaqanga-style riffs', 'marabi', 116, '| C | F |', '7 12 16 12 7 12 16:1 9 12 17 12 9 12 17:1', 'Think of a clean guitar: short, even notes.'],
  ['mba-down', 'Falling answer', 'Mbaqanga-style riffs', 'marabi', 116, '| C/G | G7 |', '16 r 14 12 r 7 12:1 14 r 11 7 r 5 2:1', 'The same rhythm twice, one step lower the second time.'],
  ['mba-third', 'Thirds over 4 and 1', 'Mbaqanga-style riffs', 'marabi', 112, '| F | C/G |', '9+12:1 r 9+12 5+9:1 r:1 4+7:1 r 4+7 0+4:1 r:1', 'Two voices moving together, like backing singers.'],
  ['mba-stab', 'Offbeat stabs', 'Mbaqanga-style riffs', 'marabi', 112, '| C | F |', 'r 4+7+12 r 4+7+12 r 4+7+12 r:1 r 5+9+12 r 5+9+12 r 5+9+12 r:1', 'Every chord lands between the beats. Keep them very short.'],
  ['lh-loop', 'Bouncing bass', 'Left hand and organ', 'marabi', 108, '| C | F |', '0:1.5 0 7:1 4:1 5:1.5 5 12:1 9:1', 'For the left hand. The band drops its bass so you can hear yours.', 'low'],
  ['lh-walk', 'Walking 2–5', 'Left hand and organ', 'swing', 96, '| Dm7 | G7 |', '2:1 5:1 9:1 8:1 7:1 11:1 14:1 11:1', 'The last note of the first bar leans down into the next chord.', 'low'],
  ['lh-blues', 'Blues walk', 'Left hand and organ', 'swing', 100, '| C7 | % |', '0:1 4:1 7:1 9:1 10:1 9:1 7:1 4:1', 'Up and back down. On organ, join every note to the next.', 'low'],
  ['org-hold', 'Hold one, move one', 'Left hand and organ', 'swing', 80, '| Dm7 | G7 |', '5+12:4 5+11:4', 'Keep the lower note down and move only the top one. This is how organ changes stay smooth.'],
];

export function readNotes(text) {
  const notes = []; let at = 0;
  for (const word of text.trim().split(/\s+/)) {
    const [what, size] = word.split(':'), dur = size ? +size : 0.5;
    if (what !== 'r') for (const n of what.split('+')) notes.push([at, +n, +(dur * 0.92).toFixed(3), at % 1 ? 0.7 : 0.8]);
    at += dur;
  }
  return { notes, beats: at };
}
export const LIBRARY = STARTERS.map(([id, title, group, feel, bpm, chart, play, tip, kind]) => ({
  id: 's:' + id, title, group, feel, bpm, tip, starter: true, minor: kind === 'minor', low: kind === 'low', beats: 4, bars: parseChart(chart, 0).bars, notes: readNotes(play).notes,
}));

// ---------- keys and timing ----------
/** The note that counts as 0 in a key, kept between F#3 and F4 so licks stay in a comfortable range. */
export const tonicMidi = (key) => (key <= 5 ? 60 + key : 48 + key);
export const lickNotes = (l, key) => l.notes.map(([at, n, dur, vel]) => [at, tonicMidi(key) + n - (l.low ? 24 : 0), dur, vel]);
export const lickBeats = (l) => l.bars.length * l.beats;

const SWING = { marabi: 0.56, swing: 0.66, ballad: 0.5 };
/** Written eighth notes, moved to sit with the band's swing. */
export function swung(beat, feel) {
  const b = Math.floor(beat), f = beat - b, s = SWING[feel] ?? 0.5;
  if (Math.abs(f - 1 / 3) < 0.01 || Math.abs(f - 2 / 3) < 0.01) return beat; // triplets already sit where they should
  return b + (f <= 0.5 ? f * 2 * s : s + (f - 0.5) * 2 * (1 - s));
}
/** What the band needs to play a lick `times` over. With `trade`, each pass is followed by the same bars empty for you. */
export function lickSession(l, key, bpm, { trade = false, times = 1 } = {}) {
  const spb = 60 / bpm, size = lickBeats(l) * (trade ? 2 : 1), events = [];
  // Licks cut from a take already carry your own timing, so they are not swung again.
  const at = (b) => (l.raw ? b : swung(b, l.feel));
  for (let i = 0; i < times; i++) for (const [b, m, dur, vel] of lickNotes(l, key)) events.push([(i * size + at(b)) * spb, m, (at(b + dur) - at(b)) * spb, vel]);
  events.sort((a, b) => a[0] - b[0]);
  return { form: { id: l.id, name: l.title, bars: trade ? [...l.bars, ...l.bars] : l.bars, beats: l.beats, minor: l.minor }, tonic: key, cycle: false, feel: l.feel, bpm, events, until: times * size * spb };
}

// ---------- checking what you played ----------
/** Notes struck together count as one group, lowest first, so a chord can't be marked wrong for its order. */
function ordered(notes, gap) {
  const out = []; let group = [], start = 0;
  const flush = () => { out.push(...group.sort((a, b) => a[1] - b[1])); group = []; };
  for (const n of [...notes].sort((a, b) => a[0] - b[0])) { if (group.length && n[0] - start > gap) flush(); if (!group.length) start = n[0]; group.push(n); }
  flush(); return out.map((n) => mod12(n[1]));
}
/** How many of the lick's notes you played in the right order, in any octave. Both lists are in beats. */
export function compare(want, played) {
  const a = ordered(want, 0.01), b = ordered(played, 0.1);
  let row = new Array(b.length + 1).fill(0);
  for (const x of a) { const next = [0]; for (let j = 0; j < b.length; j++) next.push(x === b[j] ? row[j] + 1 : Math.max(row[j + 1], next[j])); row = next; }
  return { hit: row[b.length], of: a.length, extra: b.length - row[b.length] };
}

// ---------- cutting a phrase out of a take ----------
const beatOf = (t, n) => n[0] * t.snap.bpm / 60;
const EARLY = 0.2; // a note this many beats before the bar line belongs to the bar it leads into
export function phraseNotes(t, bar, count) {
  const B = t.snap.form.beats, from = bar * B;
  return (t.notes || []).filter((n) => { const b = beatOf(t, n); return b >= from - EARLY && b < from + count * B - EARLY; });
}
/** Bars of a take that have notes in them. */
export function barsPlayed(t) {
  const B = t.snap.form.beats, m = new Map();
  for (const n of t.notes || []) { const b = Math.max(0, Math.floor((beatOf(t, n) + EARLY) / B)); m.set(b, (m.get(b) || 0) + 1); }
  return [...m].sort((a, b) => a[0] - b[0]).map(([bar, notes]) => ({ bar, notes }));
}
export const takeKey = (t, bar) => keyAt(t.snap.form, t.snap.tonic, t.snap.cycle, bar);
export function cutLick(t, bar, count, title, id) {
  const { form, feel, bpm } = t.snap, B = form.beats, key = takeKey(t, bar), found = phraseNotes(t, bar, count);
  if (!found.length) return null;
  const bars = Array.from({ length: count }, (_, i) => {
    const shift = takeKey(t, bar + i) - key; // the key can move between the two bars
    return form.bars[(bar + i) % form.bars.length].map((c) => ({ ...c, r: mod12(c.r + shift), b: c.b == null ? null : mod12(c.b + shift) }));
  });
  const base = tonicMidi(key), mean = found.reduce((s, n) => s + n[1] - base, 0) / found.length, drop = Math.round((mean - 7) / 12) * 12;
  const notes = found.map((n) => [+Math.max(0, beatOf(t, n) - bar * B).toFixed(3), n[1] - base - drop, +(n[2] * bpm / 60).toFixed(3), n[3]]).sort((a, b) => a[0] - b[0]);
  return learn({ id, title, by: 'Me', tune: '', tip: '', feel, bpm, beats: B, minor: !!form.minor, bars, notes, raw: true, form: form.id }, key);
}

// ---------- entering a phrase by hand ----------
/** Draft from the entry screen: key is 0-11 major or 12-23 minor, steps are { n: [midi notes], d: beats }, an empty n is a rest. */
export function enterLick(d, id) {
  const key = d.key % 12, beats = 4, { bars, errors } = parseChart(d.chart, key, beats), total = bars.length * beats;
  const sum = d.steps.reduce((s, x) => s + x.d, 0), used = +sum.toFixed(2), out = { lick: null, used, total, error: '' };
  const fail = (error) => ({ ...out, error });
  if (errors.length) return fail('Can’t read: ' + errors.slice(0, 3).join(', '));
  if (!bars.length) return fail('Type the chords first, with a | between bars');
  if (bars.length > 4) return fail('Keep it to 4 bars or fewer');
  if (sum > total + 0.01) return fail(`Too long: ${used} beats in ${total}. Undo the last note or add a bar`);
  const all = d.steps.flatMap((x) => x.n); if (!all.length) return fail('Chords are in. Now play the notes');
  const base = tonicMidi(key), drop = Math.round((all.reduce((s, m) => s + m - base, 0) / all.length - 7) / 12) * 12, low = drop <= -24, shift = low ? -24 : drop;
  const notes = []; let at = 0;
  for (const x of d.steps) { for (const m of [...x.n].sort((a, b) => a - b)) notes.push([+at.toFixed(3), m - base - shift, +(x.d * 0.92).toFixed(3), 0.8]); at += x.d; }
  return { ...out, lick: learn({ id, title: d.title.trim() || 'My phrase', by: d.by.trim(), tune: d.tune.trim(), tip: '', feel: d.feel, bpm: d.bpm, beats, minor: d.key > 11, low, bars, notes }, key) };
}

// ---------- when a lick comes back ----------
const GAPS = [1, 2, 4, 7, 14]; // days until the next visit, growing each time it goes well
const plus = (day, n) => { const [y, m, d] = day.split('-').map(Number), x = new Date(y, m - 1, d + n); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
/** Start working on a lick. It is due straight away. */
export const learn = (l, key = 0) => ({ by: '', tune: '', change: '', ...structuredClone(l), key, step: 0, due: '', keys: [] });
export const isDue = (l, day) => !l.due || l.due <= day;
/** You played it in this key: tick the key off and move up a 4th to the next one you haven't done. */
export function gotIt(l, day) {
  if (!l.keys.includes(l.key)) l.keys.push(l.key);
  if (isDue(l, day)) { l.due = plus(day, GAPS[Math.min(l.step, GAPS.length - 1)]); l.step++; } // extra keys on the same day don't push it further away
  let k = mod12(l.key + 5); for (let i = 0; i < 11 && l.keys.length < 12 && l.keys.includes(k); i++) k = mod12(k + 5);
  l.key = k;
}
/** Not there yet: same key, back tomorrow. */
export function notYet(l, day) { l.step = 0; l.due = plus(day, 1); }

/** Which gym form suits a lick. */
export const formFor = (l) => l.form || (l.group === 'Blues phrases' ? 'blues' : l.feel === 'marabi' ? 'marabi' : l.minor ? '251m' : '251');
/** Chord sounding at a beat of the lick, still relative to its key. */
export function chordIn(l, beat) {
  let at = 0; for (const c of l.bars.flat()) { if (beat < at + c.len) return c; at += c.len; } return l.bars.flat().at(-1);
}
export const isChordTone = (l, n) => chordTones(chordIn(l, n[0])).includes(mod12(n[1]));
