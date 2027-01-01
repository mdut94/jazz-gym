import test from 'node:test'; import assert from 'node:assert/strict';
import { LIBRARY, readNotes, lickBeats, lickNotes, lickSession, swung, compare, barsPlayed, cutLick, learn, gotIt, notYet, isDue, enterLick, isChordTone, formFor } from '../js/licks.js';
import { FORMS } from '../js/gym.js';
const get = (id) => LIBRARY.find((l) => l.id === 's:' + id);
const take = (over = {}) => ({ snap: { form: FORMS[0], tonic: 0, cycle: false, feel: 'marabi', bpm: 120, ...over }, notes: [[0, 64, 0.4, 0.8], [1.95, 69, 0.3, 0.7], [2.5, 72, 0.3, 0.7], [4, 67, 0.5, 0.8]] });

test('37 starters, each filling its bars exactly and landing where it says', () => {
  assert.equal(LIBRARY.length, 37); assert.equal(new Set(LIBRARY.map((l) => l.id)).size, 37);
  for (const l of LIBRARY) {
    assert.ok(l.bars.length === 1 || l.bars.length === 2, l.title); assert.ok(l.notes.length > 2, l.title);
    const last = l.notes.at(-1); assert.ok(last[0] + last[2] <= lickBeats(l), l.title);
    if (!['s:mar-push', 's:arp-maj'].includes(l.id)) assert.ok(isChordTone(l, last), 'landing: ' + l.title); // one arrives early, one stops on the 9th
    for (let k = 0; k < 12; k++) for (const n of lickNotes(l, k)) assert.ok(n[1] >= (l.low ? 29 : 52) && n[1] <= (l.low ? 56 : 84), l.title);
    assert.ok(FORMS.some((f) => f.id === formFor(l)));
  }
});
test('every starter adds up to whole bars', () => {
  assert.equal(readNotes('5 3 4:1 7 r r:1').beats, 4); assert.equal(readNotes('3:.25 4:.25 7 9 7 4 0:1 r').beats, 4);
  assert.equal(readNotes('7 9 11 r 14 r 11 12:1 r:3.5').beats, 8); assert.equal(readNotes('4+12 r 5+14 7+16:1.5 r:1 9+17:1 r 7+16 9+17:1 r:1').beats, 8);
});
test('runs put chord tones on the beat', () => { for (const id of ['bop-dom', 'bop-maj']) for (const n of get(id).notes) if (n[0] % 1 === 0) assert.ok(isChordTone(get(id), n), id + ' beat ' + n[0]); });
test('swing moves only the offbeats', () => { assert.equal(swung(3, 'swing'), 3); assert.equal(swung(2.5, 'swing'), 2.66); assert.equal(swung(2.5, 'ballad'), 2.5); });
test('trading leaves room for you', () => {
  const s = lickSession(get('arp-maj'), 0, 60, { trade: true, times: 2 });
  assert.equal(s.form.bars.length, 2); assert.equal(s.until, 16); assert.deepEqual(s.events.map((e) => e[0] >= 8 ? 1 : 0), [0, 0, 0, 0, 1, 1, 1, 1]); assert.ok(s.events.every((e) => e[0] % 8 < 4));
});
test('checking: any octave, order matters, chords in any order', () => {
  const l = get('arp-maj').notes;
  assert.deepEqual(compare(l, [[0, 52], [0.5, 67], [1, 83], [1.5, 62]]), { hit: 4, of: 4, extra: 0 });
  assert.deepEqual(compare(l, [[0, 64], [0.5, 66], [1, 71]]), { hit: 2, of: 4, extra: 1 });
  assert.equal(compare([[0, 4], [0, 12]], [[0, 72], [0.05, 64]]).hit, 2); assert.equal(compare(l, []).hit, 0);
});
test('cutting a phrase keeps the early note, the chords and the distances', () => {
  const t = take(); assert.deepEqual(barsPlayed(t), [{ bar: 0, notes: 1 }, { bar: 1, notes: 2 }, { bar: 2, notes: 1 }]);
  const l = cutLick(t, 1, 1, 'x', 'a'); assert.deepEqual(l.notes.map((n) => [n[0], n[1]]), [[0, 9], [1, 12]]); assert.equal(l.bars[0][0].r, 5); assert.equal(l.key, 0);
  assert.equal(cutLick(t, 3, 1, 'x', 'a'), null);
  const two = cutLick(t, 0, 2, 'x', 'b'); assert.equal(two.bars.length, 2); assert.equal(two.notes.length, 3);
});
test('a phrase from a take that changes key is stored in the key of its first bar', () => {
  const t = take({ cycle: true }); t.notes = [[15 * 2, 62, 0.3, 0.8], [16 * 2, 65, 0.3, 0.8]];
  const l = cutLick(t, 15, 2, 'x', 'c'); assert.equal(l.key, 0); assert.deepEqual(l.bars.map((b) => b[0].r), [7, 5]);
});
test('coming back: gaps grow, keys move round all 12, a miss returns tomorrow', () => {
  const l = learn(get('enc-3rd')); assert.ok(isDue(l, '2027-01-30'));
  gotIt(l, '2027-01-30'); assert.equal(l.due, '2027-01-31'); assert.equal(l.key, 5);
  gotIt(l, '2027-01-30'); assert.equal(l.due, '2027-01-31'); assert.deepEqual(l.keys, [0, 5]);
  gotIt(l, '2027-01-31'); assert.equal(l.due, '2027-02-02');
  const k = l.key; notYet(l, '2027-02-02'); assert.equal(l.due, '2027-02-03'); assert.equal(l.key, k); assert.equal(l.step, 0);
  for (let i = 0; i < 9; i++) gotIt(l, '2027-02-02'); assert.equal(new Set(l.keys).size, 12);
});
test('learning a starter does not change the library', () => { const l = learn(get('enc-3rd')); l.notes[0][1] = 99; assert.notEqual(get('enc-3rd').notes[0][1], 99); });
test('entering a phrase: notes, rests, chords and mistakes', () => {
  const d = { key: 5, chart: '| Gm7 C7 | Fmaj7 |', feel: 'swing', bpm: 90, title: '', by: 'X', tune: '', steps: [{ n: [67], d: 1 }, { n: [], d: 0.5 }, { n: [76, 72], d: 0.5 }] };
  const r = enterLick(d, 'a'); assert.equal(r.error, ''); assert.equal(r.used, 2); assert.equal(r.total, 8); assert.equal(r.lick.key, 5);
  assert.deepEqual(r.lick.notes.map((n) => [n[0], n[1]]), [[0, 2], [1.5, 7], [1.5, 11]]); assert.deepEqual(lickNotes(r.lick, 5).map((n) => n[1]), [67, 72, 76]);
  assert.ok(enterLick({ ...d, chart: '' }, 'a').error); assert.ok(enterLick({ ...d, chart: '| Hx |' }, 'a').error); assert.ok(enterLick({ ...d, steps: [] }, 'a').error); assert.equal(enterLick({ ...d, chart: '| F |', steps: [{ n: [65], d: 5 }] }, 'a').lick, null);
  const low = enterLick({ ...d, key: 12, chart: '| Cm7 |', steps: [{ n: [36], d: 1 }, { n: [39], d: 1 }] }, 'b').lick; assert.ok(low.low && low.minor); assert.deepEqual(lickNotes(low, 0).map((n) => n[1]), [36, 39]);
});
test('triplets fill a beat and are not swung', () => { assert.equal(swung(1 + 1 / 3, 'swing'), 1 + 1 / 3); const t = { n: [60], d: 1 / 3 }, r = enterLick({ key: 0, chart: '| C |', feel: 'swing', bpm: 90, title: '', by: '', tune: '', steps: Array(12).fill(t) }, 'c'); assert.equal(r.used, 4); assert.ok(r.lick); });
