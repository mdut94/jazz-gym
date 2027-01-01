import { KEYS, keyName, chordName, inKey, mod12, degree, noteName, parseChart, pretty } from './theory.js';
import { FORMS, FEELS, CONSTRAINTS, STAGES, SUGGESTED } from './gym.js';
import { Band, chordAt, keyAt, perKey } from './band.js';
import { barsPlayed, cutLick, lickSession, takeKey, phraseNotes, formFor } from './licks.js';
import { lickPage } from './lickpage.js';
import * as M from './midi.js';
import * as S from './store.js';

const $ = (id) => document.getElementById(id), { data } = S, set = data.set;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const opts = (list, v) => list.map(([k, t]) => `<option value="${esc(k)}"${String(k) === String(v) ? ' selected' : ''}>${esc(t)}</option>`).join('');
const band = new Band();
const preview = !!window.claude; // the try-out page: no offline mode or file backup there
let pos = { bar: 0, beat: 0 }, round = null, playing = null, openTake = null, wake = null, note = '';

// ---------- forms ----------
function tuneForm(t) {
  const { bars } = parseChart(t.chart || '', t.tonic, t.beats);
  return bars.length ? { id: 't:' + t.id, name: t.title, bars, beats: t.beats, minor: t.minor, feel: t.feel, bpm: t.bpm, tonic: t.tonic, about: 'Your own chart.' } : null;
}
const allForms = () => [...FORMS, ...data.tunes.map(tuneForm).filter(Boolean)];
const form = () => allForms().find((f) => f.id === set.form) || FORMS[0];
const con = () => CONSTRAINTS.find((c) => c.id === set.con) || CONSTRAINTS[0];

// ---------- piano ----------
const BLACK = [1, 3, 6, 8, 10], held = new Set();
let lo = 60, hi = 83, sig = '';
function buildPiano() {
  const l = innerWidth < 760 ? 60 : 48; if (l === lo && $('piano').children.length) return;
  lo = l; $('piano').innerHTML = pianoKeys(lo, hi); sig = '';
}
/** Keys from one note to another. Both ends must be white. */
function pianoKeys(lo, hi) {
  let html = '', w = 0, n = 0; for (let m = lo; m <= hi; m++) if (!BLACK.includes(m % 12)) n++;
  for (let m = lo; m <= hi; m++) {
    const b = BLACK.includes(m % 12);
    html += `<i class="${b ? 'b' : 'w'}" data-m="${m}" style="left:${(b ? w - 0.31 : w) / n * 100}%;width:${(b ? 0.62 : 1) / n * 100}%"></i>`; if (!b) w++;
  }
  return html;
}
const fold = (m) => { while (m < lo) m += 12; while (m > hi) m -= 12; return m; };
function paintPiano(r, chord) {
  const h = new Set([...held].map(fold)), k = JSON.stringify([r, chord.r, [...h]]); if (k === sig) return; sig = k;
  for (const el of $('piano').children) {
    const p = el.dataset.m % 12, t = r.tgt.includes(p), s = !t && r.soft.includes(p);
    el.classList.toggle('tgt', t); el.classList.toggle('soft', s); el.classList.toggle('held', h.has(+el.dataset.m)); el.textContent = t ? degree(p - chord.r) : '';
  }
}

// ---------- stage ----------
function paint() {
  const f = form(), at = pos.count ? { bar: 0, beat: 0 } : pos, key = keyAt(f, set.tonic, set.cycle, at.bar), { chord, next, wraps } = chordAt(f, at.bar, at.beat);
  const c = inKey(chord, key), nk = wraps ? keyAt(f, set.tonic, set.cycle, at.bar + 1) : key, r = con().at({ chord: c, tonic: key, minor: f.minor, blues: f.blues, bar: at.bar });
  const put = (id, t) => { if ($(id).textContent !== t) $(id).textContent = t; };
  put('chord', pretty(chordName(c, key, f.minor))); put('next', pretty(chordName(inKey(next, nk), nk, f.minor)));
  put('cue', pos.count ? String(pos.count) : r.cue);
  put('where', `${f.name} in ${pretty(keyName(key, f.minor))}` + (band.running && round ? `, chorus ${Math.floor(at.bar / f.bars.length) + 1}` : ''));
  document.querySelector('.stage').classList.toggle('rest', !!r.rest);
  const beat = band.running && round ? pos.beat : -1;
  if ($('dots').children.length !== f.beats) $('dots').innerHTML = '<i></i>'.repeat(f.beats);
  [...$('dots').children].forEach((d, i) => d.classList.toggle('on', i === beat));
  const g = f.id + key + JSON.stringify(f.bars.length);
  if ($('grid').dataset.g !== g + f.bars.flat().length) {
    $('grid').dataset.g = g + f.bars.flat().length; $('grid').className = f.bars.length > 16 ? 'long' : '';
    $('grid').innerHTML = f.bars.map((b) => `<div>${b.map((x) => `<span>${esc(pretty(chordName(inKey(x, key), key, f.minor)))}</span>`).join('')}</div>`).join('');
  }
  const on = band.running && round && !pos.count ? at.bar % f.bars.length : -1;
  [...$('grid').children].forEach((d, i) => d.classList.toggle('on', i === on));
  $('k2t').hidden = document.querySelector('.k2').hidden = !r.soft.length && !r.rest;
  paintPiano(r, c);
}
function paintSetup() {
  const f = form(), c = con();
  $('cons').innerHTML = CONSTRAINTS.map((x) => `<button data-con="${x.id}" aria-pressed="${x === c}">${x.name}</button>`).join('');
  $('how').textContent = c.how; $('organ').textContent = 'On organ: ' + c.organ;
  const d = S.takes.find((t) => t.drill); $('drill').textContent = d ? 'You told yourself to work on: ' + d.drill : '';
  const k = data.licks.find((l) => l.id === set.lick); $('lick').hidden = !k; $('lickt').textContent = k ? `Lick for this round: ${k.title}. Play it once every chorus, in whatever key you're in.` : '';
  $('form').innerHTML = opts(allForms().map((x) => [x.id, x.name]), f.id); $('tonic').innerHTML = opts(KEYS.map((_, i) => [i, pretty(keyName(i, f.minor))]), set.tonic);
  $('feel').innerHTML = opts(Object.entries(FEELS), set.feel); $('mins').value = set.mins; $('rec').value = set.rec;
  $('bpm').value = set.bpm; $('bpmv').textContent = set.bpm; $('cycle').checked = set.cycle; $('echo').checked = set.echo;
  const n = perKey(f); $('cyclet').textContent = `Move up a 4th every ${n === 1 ? 'chorus' : n + ' choruses'}, through all 12 keys`;
  $('mutes').innerHTML = [['bass', 'Bass'], ['chords', 'Chords'], ['drums', 'Drums']].map(([k, t]) => `<button data-mute="${k}" aria-pressed="${!set.mute[k]}">${t} ${set.mute[k] ? 'off' : 'on'}</button>`).join('');
  $('midi').textContent = M.midiText(); $('lock').disabled = !!round; $('play').textContent = round ? 'Stop' : 'Play';
  const w = S.weekMinutes(); $('week').textContent = w ? `${w} min this week` : '';
  paint();
}
function status(t, take) { $('status').innerHTML = esc(t) + (take ? ` <button class="t" data-review="${take}">Review it</button>` : ''); }

// ---------- a round ----------
async function begin() {
  if (round) return;
  if (playing) { band.stop(true); playing = null; }
  const f = form(), r = round = { f, notes: [], open: new Map(), snap: { form: f, tonic: set.tonic, cycle: set.cycle, feel: set.feel, bpm: set.bpm }, rule: con().name, rec: set.rec };
  band.audio(); status(''); paintSetup();
  if (r.rec === 'mic') {
    try {
      r.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      if (round !== r) return r.stream.getTracks().forEach((t) => t.stop());
      r.mr = new MediaRecorder(r.stream); r.parts = []; r.mr.ondataavailable = (e) => e.data.size && r.parts.push(e.data);
      await new Promise((ok) => { r.mr.onstart = ok; r.mr.start(); }); r.micAt = band.ctx.currentTime;
    } catch { r.rec = 'off'; status('The microphone isn’t available here, so this round won’t be recorded.'); }
    if (round !== r) return;
  }
  band.mute = set.mute; band.onBeat = (p) => { pos = p; paint(); }; band.onEnd = finish;
  band.start({ ...r.snap, seconds: set.mins * 60 });
  navigator.wakeLock?.request('screen').then((w) => { if (round) wake = w; else w.release(); }).catch(() => {});
}
async function finish() {
  const r = round; if (!r) return; round = null; pos = { bar: 0, beat: 0 }; wake?.release(); wake = null;
  const secs = Math.max(0, band.heard() - band.zero); if (secs > 5) S.logTime(Math.round(secs));
  const t = { id: S.uid(), when: Date.now(), secs: Math.round(secs), snap: r.snap, rule: r.rule };
  r.open.forEach((n) => { n[2] = Math.max(0.05, secs - n[0]); });
  paintSetup();
  if (r.mr) {
    await new Promise((ok) => { r.mr.onstop = ok; r.mr.stop(); }); r.stream.getTracks().forEach((x) => x.stop());
    t.blob = new Blob(r.parts, { type: r.mr.mimeType }); t.blobAt = r.micAt - band.zero - (band.ctx.outputLatency || 0);
  } else if (r.rec === 'notes' && r.notes.length) t.notes = r.notes;
  else { if (secs > 5 && r.rec === 'notes') status('Round done. No notes came in, so there is no take to review.'); return; }
  if (secs < 3) return;
  try { await S.putTake(t); status('Take saved.', t.id); } catch { status('This device is out of space, so the take will be lost when you close the app.', t.id); }
  paintSetup();
}
function noteOn(m, v, sound) {
  held.add(m); if (sound) band.noteOn(m, v); if (!$('licks').hidden) return licks.note(m, true);
  if (round?.rec === 'notes' && band.running && !pos.count) { const at = band.heard() - band.zero; if (at > -0.15) { const n = [Math.max(0, +at.toFixed(3)), m, 0.3, +v.toFixed(2)]; round.notes.push(n); round.open.set(m, n); } }
  paint();
}
function noteOff(m) {
  held.delete(m); band.noteOff(m); if (!$('licks').hidden) return licks.note(m, false);
  const n = round?.open.get(m); if (n) { n[2] = +Math.max(0.05, band.heard() - band.zero - n[0]).toFixed(3); round.open.delete(m); }
  paint();
}

// ---------- takes ----------
const len = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
function paintTakes() {
  const ask = [['best', 'Best moment', 'What would you keep?'], ['missed', 'Missed chance', 'Where did you run out of ideas?'], ['drill', 'Work on next', 'One thing. It shows up in the gym.']];
  $('takes').innerHTML = `<h1>Takes</h1>` + (S.takes.length ? '<p class="dim">Listen once without stopping, then fill in the three lines.</p>' : '<p>Your recorded rounds will be here. Play a round in the gym using the on-screen piano, a USB keyboard or the microphone.</p><p><a class="line main" href="#gym">Go to the gym</a></p>') +
    S.takes.map((t) => { const o = t.id === openTake, p = playing === t.id; return `<section class="item" data-take="${t.id}"><div><div><h3>${esc(t.snap.form.name)} in ${esc(pretty(keyName(t.snap.tonic, t.snap.form.minor)))}</h3><p class="dim">${new Date(t.when).toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}, ${len(t.secs)}, ${esc(t.rule.toLowerCase())}, ${t.snap.bpm} bpm, ${t.blob ? 'microphone' : t.notes.length + ' notes'}</p></div><div class="row"><button class="line main" data-do="play">${p ? 'Stop' : 'Listen'}</button><button class="line" data-do="open">${o ? 'Close' : t.best || t.missed || t.drill ? 'Review notes' : 'Review'}</button></div></div>` +
      (o ? `<label class="tick"><input type="checkbox" id="with" ${t.solo ? '' : 'checked'}><span>Play the band behind it</span></label><div class="two">${ask.map(([k, l, h]) => `<label>${l}<textarea id="r-${k}" data-f="${k}" rows="2" placeholder="${h}">${esc(t[k])}</textarea></label>`).join('')}</div>${t.notes ? phraseBox(t) : ''}<div class="row"><button class="line warn" data-do="drop">Delete take</button></div>` : '') + '</section>'; }).join('');
}
// Cutting a phrase out of a take and keeping it as a lick.
let cut = { take: null, bar: 0, count: 1, name: '', said: '' };
function phraseBox(t) {
  const bars = barsPlayed(t); if (!bars.length) return ''; if (cut.take !== t.id) cut = { take: t.id, bar: bars[0].bar, count: 1, name: '', said: '' };
  const label = ({ bar }) => { const k = takeKey(t, bar), f = t.snap.form, n = phraseNotes(t, bar, cut.count).length; return `Bar ${bar + 1}, ${f.bars[bar % f.bars.length].map((c) => pretty(chordName(inKey(c, k), k, f.minor))).join(' ')}, ${n} note${n > 1 ? 's' : ''}`; };
  return `<div class="phrase-box"><h3>Keep a phrase</h3><p class="dim">Played something good? Save one or two bars and it comes back in new keys.</p><div class="two"><label>Starts at<select id="c-bar" data-cut="bar">${opts(bars.map((b) => [b.bar, label(b)]), cut.bar)}</select></label><label>How long<select id="c-count" data-cut="count">${opts([[1, '1 bar'], [2, '2 bars']], cut.count)}</select></label><label>Name<input type="text" id="c-name" data-cut="name" placeholder="Call it something" value="${esc(cut.name)}"></label></div>
    <div class="row"><button class="line" data-do="hear">${playing === 'phrase' ? 'Stop' : 'Hear it'}</button><button class="line main" data-do="keep">Save to licks</button><span aria-live="polite">${esc(cut.said)}</span></div></div>`;
}
const cutNow = (t) => cutLick(t, cut.bar, cut.count, cut.name.trim() || `Phrase from ${t.snap.form.name}`, S.uid());
function hearPhrase(t) {
  const stop = playing === 'phrase', l = cutNow(t); band.stop(true); playing = null; if (stop || !l) return paintTakes();
  playing = 'phrase'; band.audio(); band.mute = {}; band.onBeat = null; band.onEnd = () => { playing = null; paintTakes(); }; band.start(lickSession(l, l.key, l.bpm)); paintTakes();
}
async function playTake(t) {
  const stop = playing === t.id; band.stop(true); playing = null; if (stop) return paintTakes();
  playing = t.id; const o = { ...t.snap, until: t.secs, silent: !!t.solo };
  band.audio(); band.mute = {};
  if (t.blob) { try { o.buffer = await band.ctx.decodeAudioData(await t.blob.arrayBuffer()); o.bufferAt = t.blobAt; } catch { playing = null; note = 'That recording could not be opened.'; return paintTakes(); } } else o.events = [...t.notes].sort((a, b) => a[0] - b[0]);
  if (playing !== t.id) return;
  band.onBeat = null; band.onEnd = () => { playing = null; paintTakes(); }; band.start(o); paintTakes();
}

// ---------- tunes ----------
let openTune = null;
function paintTunes() {
  const mem = data.tunes.filter((t) => t.stage >= 5).length, left = SUGGESTED.filter(([n]) => !data.tunes.some((t) => t.title === n));
  $('tunes').innerHTML = `<h1>${mem ? `${mem} tune${mem > 1 ? 's' : ''} from memory` : 'Tunes'}</h1><p class="dim">Take one tune all the way through before you start the next.</p>` +
    data.tunes.map((t) => { const o = t.id === openTune, err = o ? parseChart(t.chart || '', t.tonic, t.beats) : null; return `<section class="item" data-tune="${t.id}"><div><div><h3>${esc(t.title)}</h3><p class="dim">${esc(t.by)}</p></div><div class="row">${tuneForm(t) ? '<button class="line main" data-do="practise">Practise it</button>' : ''}<button class="line" data-do="open">${o ? 'Close' : 'Chart and notes'}</button></div></div>
      <div class="steps" role="group" aria-label="Progress">${STAGES.map((s, i) => `<button data-stage="${i + 1}" class="${t.stage > i ? 'done' : ''}" aria-pressed="${t.stage > i}">${s}</button>`).join('')}</div>` +
      (o ? `<div class="two"><label>Title<input type="text" id="t-title" data-f="title" value="${esc(t.title)}"></label><label>Composer<input type="text" id="t-by" data-f="by" value="${esc(t.by)}"></label>
      <label>Key<select id="t-key" data-f="key">${opts([0, 1].flatMap((m) => KEYS.map((_, i) => [i + 12 * m, pretty(keyName(i, !!m)) + (m ? '' : ' major')])), t.tonic + (t.minor ? 12 : 0))}</select></label>
      <label>Time<select id="t-beats" data-f="beats">${opts([[4, '4/4'], [3, '3/4']], t.beats)}</select></label><label>Feel<select id="t-feel" data-f="feel">${opts(Object.entries(FEELS), t.feel)}</select></label><label>Tempo<input type="number" id="t-bpm" data-f="bpm" min="50" max="240" value="${t.bpm}"></label></div>
      <label>Chords, worked out by you<textarea class="chart" id="t-chart" data-f="chart" spellcheck="false" placeholder="| F | Bb | F/C | C7 |&#10;| Gm7 C7 | F | % | C7 |">${esc(t.chart)}</textarea></label><p id="t-err" class="dim">${chartNote(err)}</p>
      <label>Link to the recording<input type="url" id="t-link" data-f="link" placeholder="https://" value="${esc(t.link)}"></label><label>Notes<textarea id="t-notes" data-f="notes" rows="3" placeholder="Phrases to steal, who plays it best, where you get lost">${esc(t.notes)}</textarea></label>
      <div class="row"><a class="line" target="_blank" rel="noopener" href="${esc(/^https?:\/\//.test(t.link || '') ? t.link : 'https://www.youtube.com/results?search_query=' + encodeURIComponent(t.title + ' ' + t.by))}">${/^https?:\/\//.test(t.link || '') ? 'Open recording' : 'Find it on YouTube'}</a><button class="line warn" data-do="drop">Delete tune</button></div>` : '') + '</section>'; }).join('') +
    `<section class="item"><h2>${data.tunes.length ? 'Add another' : 'Pick your first tune'}</h2><div class="chips">${left.map(([n, b]) => `<button data-add="${esc(n)}">${esc(n)}, ${esc(b)}</button>`).join('')}<button data-add="">Something else</button></div></section>` +
    (preview ? '' : `<details class="item"><summary>Back up or move to another device</summary><p class="dim">The file holds your tunes, licks, practice time and note takes. Microphone takes stay on this device.</p><div class="row"><button class="line" data-do="backup">Save backup file</button><label class="line" for="restore">Open backup file</label><input id="restore" type="file" accept=".json,application/json" hidden></div><p id="bk">${esc(note)}</p></details>`);
  note = '';
}
const chartNote = ({ bars, errors }) => errors.length ? `Can’t read: ${errors.slice(0, 4).map(esc).join(', ')}` : bars.length ? `${bars.length} bars, ready to practise` : 'Put a | between bars and a % to repeat one. Enter it in the key you chose above.';
function useForm(f) { set.form = f.id; set.feel = f.feel; set.bpm = f.bpm; if (f.tonic != null) set.tonic = f.tonic; S.save(); }

// ---------- pages and events ----------
function useInRound(l) {
  const f = allForms().find((x) => x.id === formFor(l)) || FORMS[0], key = l.key; if (set.form !== f.id) useForm(f);
  Object.assign(set, { lick: l.id, tonic: key, con: 'free' }); S.save(); location.hash = 'gym';
}
const PAGES = ['gym', 'licks', 'takes', 'tunes'];
const licks = lickPage({ band, S, esc, opts, held, pianoKeys, sure, useInRound });
function route() {
  const p = PAGES.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'gym';
  if (p !== 'gym' && round) $('play').onclick(); // stops the round, or cancels one still waiting for the microphone
if (p !== 'takes' && playing) { band.stop(true); playing = null; } if (p !== 'licks') licks.stop();
  for (const id of PAGES) $(id).hidden = id !== p;
  document.querySelectorAll('header a').forEach((a) => a.hash === '#' + p ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  draw(p); scrollTo(0, 0);
}
function draw(p) {
  p === 'licks' ? licks.paint() : p === 'takes' ? paintTakes() : p === 'tunes' ? paintTunes() : paintSetup();
}
S.onOutsideSave(() => { if (!round && !playing) draw(PAGES.find((id) => !$(id).hidden)); });
addEventListener('hashchange', route);
function sure(b) { if (b.dataset.sure) return true; b.dataset.sure = 1; b.textContent = 'Tap again to delete'; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = 'Delete'; } }, 3000); return false; }
$('play').onclick = () => (round ? (band.running ? band.stop() : (round.stream?.getTracks().forEach((t) => t.stop()), round = null, paintSetup())) : begin());
addEventListener('keydown', (e) => { if (e.code === 'Space' && !$('gym').hidden && !/^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(e.target.tagName)) { e.preventDefault(); $('play').click(); } });
$('gym').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.con) { set.con = d.con; if (round) round.rule = con().name; } else if (d.mute) { set.mute[d.mute] = !set.mute[d.mute]; band.mute = set.mute; if (band.running) band.levels(); }
  else if (d.review) { openTake = d.review; location.hash = 'takes'; return; } else if (b.id === 'midi') return M.connect();
  else if (b.id === 'lickx') set.lick = null;
  else if (b.id === 'slower' || b.id === 'faster') set.bpm = Math.min(240, Math.max(50, set.bpm + (b.id === 'slower' ? -4 : 4))); else return;
  S.save(); paintSetup();
  if (d.con || d.mute) document.querySelector(d.con ? `[data-con=${d.con}]` : `[data-mute=${d.mute}]`).focus({ preventScroll: true });
});
$('gym').addEventListener('input', (e) => {
  const { id, value, checked } = e.target;
  if (id === 'form') useForm(allForms().find((f) => f.id === value)); else if (['tonic', 'bpm', 'mins'].includes(id)) set[id] = +value;
  else if (['feel', 'rec'].includes(id)) set[id] = value; else if (['cycle', 'echo'].includes(id)) set[id] = checked;
  S.save(); if (id === 'bpm') $('bpmv').textContent = value; else paintSetup();
});
const touch = new Map();
document.addEventListener('pointerdown', (e) => { const k = e.target.closest('.piano [data-m]'); if (!k) return; e.preventDefault(); k.releasePointerCapture?.(e.pointerId); touch.set(e.pointerId, +k.dataset.m); noteOn(+k.dataset.m, 0.8, true); });
document.addEventListener('pointermove', (e) => { if (!touch.has(e.pointerId)) return; const m = +document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.piano [data-m]')?.dataset.m; if (m && m !== touch.get(e.pointerId)) { noteOff(touch.get(e.pointerId)); touch.set(e.pointerId, m); noteOn(m, 0.8, true); } });
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, (e) => { if (touch.has(e.pointerId)) { noteOff(touch.get(e.pointerId)); touch.delete(e.pointerId); } });
M.listen((type, m, v) => { if (type === 'on') noteOn(m, v, set.echo); else if (type === 'off') noteOff(m); else { try { if (M.midi.state === 'ready') localStorage.setItem('jazz-gym.midi', '1'); } catch { /* fine */ } $('midi').textContent = M.midiText(); } });

$('takes').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-do]'), t = b && S.takes.find((x) => x.id === b.closest('[data-take]').dataset.take); if (!t) return;
  if (b.dataset.do === 'play') return playTake(t); if (b.dataset.do === 'hear') return hearPhrase(t);
  if (b.dataset.do === 'keep') { const l = cutNow(t); if (l) { data.licks.push(l); cut.said = S.save() ? `Saved as "${l.title}" in Licks.` : 'This device is out of space, so it was not saved.'; } return paintTakes(); } if (b.dataset.do === 'open') openTake = openTake === t.id ? null : t.id;
  else { if (!sure(b)) return; if (playing === t.id) { band.stop(true); playing = null; } await S.dropTake(t.id); }
  paintTakes();
});
$('takes').addEventListener('input', (e) => { const t = S.takes.find((x) => x.id === e.target.closest('[data-take]')?.dataset.take); if (!t) return;
  const c = e.target.dataset.cut; if (c) { cut[c] = c === 'name' ? e.target.value : +e.target.value; cut.said = ''; if (c !== 'name') { paintTakes(); $('c-' + c).focus({ preventScroll: true }); } return; }
  if (e.target.id === 'with') t.solo = !e.target.checked; else t[e.target.dataset.f] = e.target.value; S.putTake(t).catch(() => {}); });
$('tunes').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return; const t = data.tunes.find((x) => x.id === b.closest('[data-tune]')?.dataset.tune), d = b.dataset;
  if (d.add !== undefined) { const s = SUGGESTED.find(([n]) => n === d.add), n = { id: S.uid(), title: s?.[0] || 'New tune', by: s?.[1] || '', tonic: 0, minor: false, beats: 4, feel: 'marabi', bpm: 110, stage: 0, chart: '', notes: '', link: '' }; data.tunes.push(n); openTune = n.id; }
  else if (d.stage) t.stage = t.stage === +d.stage ? d.stage - 1 : +d.stage;
  else if (d.do === 'open') openTune = openTune === t.id ? null : t.id; else if (d.do === 'practise') { useForm(tuneForm(t)); location.hash = 'gym'; return; }
  else if (d.do === 'drop') { if (!sure(b)) return; data.tunes = data.tunes.filter((x) => x !== t); if (set.form === 't:' + t.id) useForm(FORMS[0]); }
  else if (d.do === 'backup') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([S.backup()], { type: 'application/json' })); a.download = `jazz-gym-${S.today()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return; } else return;
  S.save(); paintTunes();
});
$('tunes').addEventListener('input', (e) => {
  const t = data.tunes.find((x) => x.id === e.target.closest('[data-tune]')?.dataset.tune), f = e.target.dataset.f; if (!t || !f) return; const v = e.target.value;
  if (f === 'key') { t.tonic = mod12(+v); t.minor = +v > 11; } else if (f === 'beats') t.beats = +v; else if (f === 'bpm') { if (+v >= 50 && +v <= 240) t.bpm = +v; } else t[f] = v;
  S.save(); $('t-err').innerHTML = chartNote(parseChart(t.chart || '', t.tonic, t.beats));
});
$('tunes').addEventListener('change', async (e) => { if (e.target.id !== 'restore' || !e.target.files[0]) return; try { await S.restore(await e.target.files[0].text()); note = 'Backup added.'; } catch { note = 'That isn’t a Jazz Gym backup file.'; } paintTunes(); document.querySelector('#tunes details').open = true; });

addEventListener('resize', () => { buildPiano(); paint(); });
buildPiano(); route();
S.loadTakes().catch(() => {}).then(() => { if (!$('takes').hidden) paintTakes(); paintSetup(); });
try { if (localStorage.getItem('jazz-gym.midi')) M.connect(); } catch { /* fine */ }
if (!preview && 'serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
window.__gym = { band, M, S }; // handy in the browser console
