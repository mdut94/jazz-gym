// The backing band: works out what bass, chords and drums play, then schedules it on the audio clock.
import { mod12, inKey, voice, chordTones } from './theory.js';

/** Chord sounding at a beat, plus the one after it. */
export function chordAt(form, bar, beat) {
  const n = form.bars.length, cells = form.bars[bar % n];
  let at = 0;
  for (let i = 0; i < cells.length; i++) {
    if (beat < at + cells[i].len) {
      const wraps = i + 1 >= cells.length;
      return { chord: cells[i], into: beat - at, next: wraps ? form.bars[(bar + 1) % n][0] : cells[i + 1], wraps };
    }
    at += cells[i].len;
  }
  return { chord: cells[cells.length - 1], into: 0, next: form.bars[(bar + 1) % n][0], wraps: true };
}
/** Choruses to play before moving key: about 16 bars, so short loops don't jump about. */
export const perKey = (form) => Math.max(1, Math.round(16 / form.bars.length));
export function keyAt(form, tonic, cycle, bar) {
  return cycle ? mod12(tonic + 5 * Math.floor(bar / (form.bars.length * perKey(form)))) : tonic;
}
const SWING = { marabi: 0.56, swing: 0.66, ballad: 0.5 };
const low = (pc) => 31 + mod12(pc - 31); // G1..F#2

/** Everything the band plays in one beat: [{ at, kind, n, dur, vel }]. `at` and `dur` are in beats. */
export function playBeat({ form, tonic, cycle, feel, bar, beat, mem }) {
  const out = [], { chord, into, next, wraps } = chordAt(form, bar, beat);
  const key = keyAt(form, tonic, cycle, bar);
  const c = inKey(chord, key), nx = inKey(next, wraps ? keyAt(form, tonic, cycle, bar + 1) : key);
  const half = SWING[feel], add = (at, kind, vel, n, dur) => out.push({ at: at ? half : 0, kind, vel, n, dur });
  const last = into === chord.len - 1, root = low(c.b ?? c.r), tones = chordTones(c);
  const fifth = c.b != null ? c.r : tones.includes(mod12(c.r + 7)) ? c.r + 7 : tones[2] ?? c.r;
  const near = (pc, ref) => { const d = mod12(pc - ref); return ref + (d > 6 ? d - 12 : d); };
  const nextRoot = near(nx.b ?? nx.r, root);
  if (into === 0) mem.v = voice(c, mem.v);
  const v = mem.v || voice(c);

  if (feel === 'swing') {
    const walk = into === 0 ? root : last ? nextRoot + (nextRoot >= root ? -1 : 1) : near(into === 1 ? tones[1] : fifth, root);
    add(0, 'bass', 0.9, [walk], 0.92);
    add(0, 'ride', beat % 2 ? 0.8 : 0.6); if (beat % 2) { add(1, 'ride', 0.45); add(0, 'hat', 0.6); }
    add(0, 'kick', 0.18);
    if (into === 0) add(0, 'comp', 0.7, v, bar % 2 ? 0.5 : 1.4); else if (into === 1 && bar % 2 === 0) add(1, 'comp', 0.55, v, 0.4);
  } else if (feel === 'marabi') {
    if (into === 0) add(0, 'bass', 1, [root], 1.3);
    else if (into === 1) add(1, 'bass', 0.75, [root], 0.4);
    else if (into === 2) add(0, 'bass', 0.95, [near(fifth, root)], 0.9);
    else { add(0, 'bass', 0.8, [root], 0.5); add(1, 'bass', 0.7, [nextRoot === root ? near(fifth, root) : nextRoot + (nextRoot > root ? -2 : 2)], 0.4); }
    if (into === 0) add(0, 'organ', 0.75, v, 1.1);
    add(1, 'organ', 0.6, v, 0.3);
    add(0, 'kick', beat % 2 ? 0.45 : 0.85); if (beat % 2) add(0, 'snare', 0.55);
    add(0, 'shaker', 0.35); add(1, 'shaker', 0.65);
  } else {
    if (into === 0) { add(0, 'bass', 0.9, [root], Math.min(chord.len, 2) - 0.1); add(0, 'comp', 0.65, v, chord.len - 0.1); }
    else if (into === 2) add(0, 'bass', 0.7, [near(fifth, root)], 1.8);
    add(0, 'shaker', 0.4); add(1, 'shaker', 0.25); if (beat === 0) add(0, 'kick', 0.6); if (beat === 2) add(0, 'snare', 0.3);
  }
  return out;
}

const hz = (m) => 440 * 2 ** ((m - 69) / 12);
export class Band {
  constructor() { this.running = false; this.onBeat = this.onEnd = null; this.mute = {}; this.live = new Map(); this.nodes = new Set(); }
  audio() {
    if (!this.ctx) {
      const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
      const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.connect(c.destination);
      this.bus = {};
      for (const k of ['bass', 'chords', 'drums', 'you']) { this.bus[k] = c.createGain(); this.bus[k].connect(comp); }
      const b = this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state !== 'running') this.ctx.resume();
    return this.ctx;
  }
  /** Time the player is hearing right now. */
  heard() { const c = this.ctx; return c ? c.currentTime - (c.outputLatency || c.baseLatency || 0) : 0; }
  levels() { for (const k of ['bass', 'chords', 'drums']) if (this.bus) this.bus[k].gain.setTargetAtTime(this.mute[k] ? 0 : 1, this.ctx.currentTime, 0.02); }

  /** o: { form, tonic, cycle, feel, bpm, seconds (finish the chorus), until (stop there), events, buffer, bufferAt, silent } */
  start(o) {
    this.stop(true);
    const c = this.audio();
    Object.assign(this, { o, mem: {}, beatNo: o.silent ? 0 : -o.form.beats, running: true, queue: [], next: c.currentTime + 0.12, evt: 0 });
    this.zero = this.next + (o.silent ? 0 : o.form.beats * 60 / o.bpm); // first downbeat after the count-in
    this.levels();
    if (o.buffer) {
      const s = c.createBufferSource(); s.buffer = o.buffer; s.connect(this.bus.you);
      const at = this.zero + o.bufferAt; s.start(Math.max(at, c.currentTime), Math.max(0, c.currentTime - at)); this.nodes.add(s);
    }
    this.timer = setInterval(() => this.tick(), 25); this.tick();
    const loop = () => { if (!this.running) return; while (this.queue.length && this.queue[0].t <= this.heard()) { const q = this.queue.shift(); if (q.end) return this.stop(); this.onBeat?.(q); } this.raf = requestAnimationFrame(loop); };
    loop();
  }
  tick() {
    const { o, ctx } = this, B = o.form.beats, ahead = document.hidden ? 1.5 : 0.15;
    if (document.hidden && this.queue.length && this.queue[0].end && this.queue[0].t <= this.heard()) return this.stop();
    while (!this.done && this.next < ctx.currentTime + ahead) {
      const n = this.beatNo, spb = 60 / o.bpm, t = this.next;
      if (n < 0) { this.hit('click', t, n === -B ? 1 : 0.6); this.queue.push({ t, count: B + n + 1, bar: 0, beat: 0 }); }
      else {
        const bar = Math.floor(n / B), beat = n % B;
        if (o.until && t - this.zero >= o.until) { this.done = true; this.queue.push({ t, end: true }); break; }
        if (o.seconds && beat === 0 && bar % o.form.bars.length === 0 && bar > 0 && t - this.zero >= o.seconds - 0.05) { this.done = true; this.queue.push({ t, end: true }); break; }
        if (!o.silent) for (const e of playBeat({ ...o, bar, beat, mem: this.mem })) this.sound(e, t + e.at * spb, (e.dur || 0) * spb);
        this.queue.push({ t, bar, beat });
      }
      this.next += spb; this.beatNo++;
    }
    while (o.events && this.evt < o.events.length && this.zero + o.events[this.evt][0] < ctx.currentTime + ahead) {
      const [at, m, dur, vel] = o.events[this.evt++]; this.keys(this.zero + at, m, dur, vel, this.bus.you);
    }
  }
  stop(quiet) {
    const was = this.running; this.running = this.done = false; clearInterval(this.timer); cancelAnimationFrame(this.raf);
    this.nodes.forEach((n) => { try { n.stop(); } catch { /* done */ } }); this.nodes.clear();
    if (was && !quiet) this.onEnd?.();
  }
  // ---- sounds ----
  env(t, peak, dur, rel, out, attack = 0.006) {
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.setValueAtTime(peak, t + Math.max(attack, dur)); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(attack, dur) + rel); g.connect(out); return g;
  }
  osc(type, f, t, end, to, level = 1) {
    const o = this.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (level !== 1) { const g = this.ctx.createGain(); g.gain.value = level; o.connect(g).connect(to); } else o.connect(to);
    o.start(t); o.stop(end); this.nodes.add(o); o.onended = () => this.nodes.delete(o); return o;
  }
  sound(e, t, dur) {
    if (e.kind === 'bass') {
      const g = this.env(t, 0.34 * e.vel, dur, 0.06, this.bus.bass), lp = this.ctx.createBiquadFilter(), end = t + dur + 0.1, f = hz(e.n[0]);
      lp.type = 'lowpass'; lp.frequency.setValueAtTime(1100, t); lp.frequency.exponentialRampToValueAtTime(380, t + 0.25); lp.connect(g);
      this.osc('sawtooth', f, t, end, lp, 0.5); this.osc('triangle', f, t, end, lp); this.osc('sine', f * 2, t, end, lp, 0.35);
    } else if (e.kind === 'comp') e.n.forEach((m) => this.keys(t, m, dur, e.vel * 0.55, this.bus.chords));
    else if (e.kind === 'organ') {
      const g = this.env(t, 0.055 * e.vel, dur, 0.04, this.bus.chords);
      e.n.forEach((m) => [[1, 1], [2, 0.7], [3, 0.45], [4, 0.25]].forEach(([h, l]) => this.osc('sine', hz(m) * h, t, t + dur + 0.05, g, l)));
    } else this.hit(e.kind, t, e.vel);
  }
  /** Soft electric piano, for the band's chords and for your own notes. */
  keys(t, m, dur, vel, out) {
    const f = hz(m), end = t + dur + 0.4, g = this.ctx.createGain(), p = 0.2 * vel + 0.001;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(p, t + 0.006); g.gain.exponentialRampToValueAtTime(p * 0.35, t + 0.006 + Math.max(0.05, dur));
    g.gain.exponentialRampToValueAtTime(0.0001, end); g.connect(out);
    this.osc('triangle', f, t, end, g); this.osc('sine', f * 2, t, end, g, 0.3);
  }
  noteOn(m, vel = 0.8) {
    const c = this.audio(); this.noteOff(m);
    const g = c.createGain(), t = c.currentTime, f = hz(m), p = 0.2 * vel + 0.001;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(p, t + 0.005); g.gain.exponentialRampToValueAtTime(p * 0.25, t + 2.5); g.connect(this.bus.you);
    const os = [['triangle', f, 1], ['sine', f * 2, 0.3]].map(([ty, fr, l]) => { const o = c.createOscillator(), a = c.createGain(); o.type = ty; o.frequency.value = fr; a.gain.value = l; o.connect(a).connect(g); o.start(); return o; });
    this.live.set(m, { g, os });
  }
  noteOff(m) {
    const n = this.live.get(m); if (!n) return; this.live.delete(m);
    const t = this.ctx.currentTime; n.g.gain.cancelScheduledValues(t); n.g.gain.setTargetAtTime(0, t, 0.06); n.os.forEach((o) => o.stop(t + 0.4));
  }
  hit(kind, t, vel) {
    const D = this.bus.drums;
    if (kind === 'kick') { const g = this.env(t, 0.6 * vel, 0.02, 0.16, D, 0.003), o = this.osc('sine', 130, t, t + 0.2, g); o.frequency.exponentialRampToValueAtTime(48, t + 0.09); return; }
    if (kind === 'click') { const g = this.env(t, 0.3 * vel, 0.01, 0.05, this.bus.you, 0.002); this.osc('square', vel > 0.9 ? 1500 : 1000, t, t + 0.08, g); return; }
    const [freq, peak, rel] = { snare: [1900, 0.28, 0.13], hat: [8000, 0.16, 0.05], ride: [6500, 0.11, 0.28], shaker: [5200, 0.13, 0.06] }[kind];
    const s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.env(t, peak * vel + 0.0002, 0.004, rel, D, kind === 'shaker' ? 0.018 : 0.002);
    s.buffer = this.noise; f.type = kind === 'snare' ? 'bandpass' : 'highpass'; f.frequency.value = freq; s.connect(f).connect(g); s.start(t, Math.random() * 0.5); s.stop(t + rel + 0.05);
    this.nodes.add(s); s.onended = () => this.nodes.delete(s);
  }
}
