import test from 'node:test'; import assert from 'node:assert/strict';
import { parseChord, parseChart, chordName, inKey, guideTones, chordScale, voice, mod12, KEYS, noteName } from '../js/theory.js';
import { FORMS, CONSTRAINTS } from '../js/gym.js'; import { chordAt, playBeat, keyAt } from '../js/band.js';
const names = (f, k) => f.bars.flat().map((c) => chordName(inKey(c, k), k));
const pcs = (s) => s.split(' ').map((n) => parseChord(n).r).sort((a, b) => a - b);
test('forms spell correctly', () => {
  assert.deepEqual(names(FORMS[0], 7), ['G', 'C', 'G/D', 'D7']);
  assert.deepEqual(names(FORMS[1], 5), ['F7', 'Bb7', 'F7', 'F7', 'Bb7', 'Bdim7', 'F7', 'D7b9', 'Gm7', 'C7', 'F7', 'D7b9', 'Gm7', 'C7']);
  assert.deepEqual(names(FORMS[2], 3), ['Fm7', 'Bb7', 'Ebmaj7', 'Ebmaj7']);
});
test('chord reading', () => {
  assert.deepEqual(parseChord('Bbmaj7/D'), { r: 10, q: 'maj7', b: 2 }); assert.equal(parseChord('C6/9').q, '6/9'); assert.equal(parseChord('F#ø').q, 'm7b5'); assert.equal(parseChord('Hello'), null);
});
test('charts', () => {
  const { bars, errors } = parseChart('| F | Bb | F/C | C7 |\n| Gm7 C7 | % | Xyz |', 5);
  assert.equal(bars.length, 6); assert.deepEqual(errors, ['Xyz']); assert.deepEqual(bars[4].map((c) => [c.r, c.len]), [[2, 2], [7, 2]]);
  assert.deepEqual(parseChart('| C F G7 |', 0).bars[0].map((c) => c.len), [2, 1, 1]);
});
test('guide tones and scales', () => {
  assert.deepEqual(guideTones(parseChord('G7')).sort((a, b) => a - b), pcs('B F')); assert.deepEqual(guideTones(parseChord('Dm7')).sort((a, b) => a - b), pcs('F C'));
  assert.deepEqual([...chordScale(parseChord('F'), 0)].sort((a, b) => a - b), pcs('C D E F G A B'));
  assert.ok(chordScale(parseChord('C7'), 0).includes(10));
});
test('enclosure of E on C: F above, D# below', () => { const r = CONSTRAINTS[2].at({ chord: parseChord('C'), tonic: 0 }); assert.deepEqual([r.tgt, r.soft], [[4], [5, 3]]); });
test('two chords in a bar', () => { assert.equal(chordAt(FORMS[1], 10, 1).chord.r, 0); assert.equal(chordAt(FORMS[1], 10, 2).chord.r, 9); });
test('key cycle visits all 12', () => { const s = new Set(); for (let b = 0; b < 192; b += 16) s.add(keyAt(FORMS[0], 0, true, b)); assert.equal(s.size, 12); assert.equal(keyAt(FORMS[0], 0, true, 15), 0); });
test('band: bass lands on the chord in every key, feel and form', () => {
  for (const form of FORMS) for (const feel of ['marabi', 'swing', 'ballad']) for (let k = 0; k < 12; k++) { const mem = {};
    for (let bar = 0; bar < form.bars.length * 2; bar++) for (let beat = 0; beat < 4; beat++) {
      const ev = playBeat({ form, tonic: k, cycle: false, feel, bar, beat, mem }), { chord, into } = chordAt(form, bar, beat), c = inKey(chord, k);
      for (const e of ev) { if (e.n) assert.ok(e.n.every((n) => n >= 24 && n <= 76), `${e.kind} ${e.n}`); assert.ok(e.at >= 0 && e.at < 1); }
      if (into === 0) assert.equal(mod12(ev.find((e) => e.kind === 'bass').n[0]), c.b ?? c.r);
    } } });
test('voicings stay near middle C', () => { for (let r = 0; r < 12; r++) for (const q of ['', '7', 'm7', 'maj7', 'dim7']) { const v = voice({ r, q }); assert.ok(v[0] >= 51 && v.at(-1) <= 76); } });
