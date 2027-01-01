// The forms you can practise on and the five constraints.
import { mod12, guideTones, chordTones, chordScale } from './theory.js';

const c = (r, q = '', b = null, len = 4) => ({ r, q, b, len });
export const FORMS = [
  { id: 'marabi', name: 'Marabi loop', about: 'Four bars, round and round: 1, 4, 1 over 5, 5.', feel: 'marabi', bpm: 116, beats: 4,
    bars: [[c(0)], [c(5)], [c(0, '', 7)], [c(7, '7')]] },
  { id: 'blues', name: '12-bar blues', about: 'Jazz blues with a 2–5 turnaround.', feel: 'swing', bpm: 120, beats: 4, blues: true,
    bars: [[c(0, '7')], [c(5, '7')], [c(0, '7')], [c(0, '7')], [c(5, '7')], [c(6, 'dim7')], [c(0, '7')], [c(9, '7b9')], [c(2, 'm7')], [c(7, '7')],
      [c(0, '7', null, 2), c(9, '7b9', null, 2)], [c(2, 'm7', null, 2), c(7, '7', null, 2)]] },
  { id: '251', name: '2–5–1', about: 'The most common move in jazz, in four bars.', feel: 'swing', bpm: 108, beats: 4,
    bars: [[c(2, 'm7')], [c(7, '7')], [c(0, 'maj7')], [c(0, 'maj7')]] },
  { id: '251m', name: 'Minor 2–5–1', about: 'The same move into a minor key.', feel: 'swing', bpm: 104, beats: 4, minor: true,
    bars: [[c(2, 'm7b5')], [c(7, '7b9')], [c(0, 'm7')], [c(0, 'm7')]] },
];
export const FEELS = { marabi: 'Marabi', swing: 'Swing', ballad: 'Slow, straight' };

const PHRASE = ['State your idea', 'Play it again', 'Same rhythm, new notes', 'Finish it, then stop'];
/** Each constraint returns { tgt, soft, cue, rest }: notes to aim for, notes you may pass through, and what to do now. */
export const CONSTRAINTS = [
  { id: 'guide', name: 'Guide tones', how: 'Play only the two marked notes of each chord. Move to the nearest one when the chord changes.',
    organ: 'Hold each note right up to the change. There is no sustain pedal to hide the gap.',
    at: (x) => ({ tgt: guideTones(x.chord), soft: [], cue: 'Aim for the marked notes' }) },
  { id: 'three', name: 'Three notes', how: 'The same three notes for the whole round. Your only tools are rhythm, length and volume.',
    organ: 'Use the swell pedal to shape a repeated note.',
    at: (x) => ({ tgt: (x.blues || x.minor ? [0, 3, 5] : [2, 4, 7]).map((i) => mod12(i + x.tonic)), soft: [], cue: 'Three notes. Change the rhythm' }) },
  { id: 'enclose', name: 'Enclosures', how: 'Land on the 3rd of the chord. Get there from the note above, then the note just below.',
    organ: 'Play it legato, one finger handing over to the next.',
    at: (x) => {
      const third = guideTones(x.chord)[0], sc = chordScale(x.chord, x.tonic, x.minor);
      let up = third + 1; while (!sc.includes(mod12(up))) up++;
      return { tgt: [third], soft: [mod12(up), mod12(third - 1)], cue: 'Above, below, land' };
    } },
  { id: 'motif', name: 'One idea', how: 'Make a short phrase and develop it over four bars. Follow the prompt for each bar.',
    organ: 'Try the repeat on a different drawbar setting.',
    at: (x) => ({ tgt: chordTones(x.chord), soft: chordScale(x.chord, x.tonic, x.minor), cue: PHRASE[x.bar % 4] }) },
  { id: 'space', name: 'Leave space', how: 'Play for two bars, then rest for two. Listen to the band and plan your next entry.',
    organ: 'Lift your hands off completely. Silence is louder on an organ.',
    at: (x) => { const rest = x.bar % 4 > 1; return { tgt: rest ? [] : chordTones(x.chord), soft: rest ? [] : chordScale(x.chord, x.tonic, x.minor), cue: rest ? 'Rest' : 'Play', rest }; } },
  { id: 'free', name: 'Free', how: 'No rules. Use this after a constraint and see what stayed with you.',
    organ: 'Start with a few drawbars and add more as the solo builds.',
    at: (x) => ({ tgt: chordTones(x.chord), soft: chordScale(x.chord, x.tonic, x.minor), cue: 'Your solo' }) },
];
export const STAGES = ['Listen', 'Melody', 'Changes', 'Solo', 'From memory', 'Second key'];
export const SUGGESTED = [
  ['Mannenberg', 'Abdullah Ibrahim'], ['The Wedding', 'Abdullah Ibrahim'],
  ["Yakhal' Inkomo", 'Winston Mankunku Ngozi'], ['Ntyilo Ntyilo', 'Alan Silinga'],
];
