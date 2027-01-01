// Working out a phrase: loop and slow down a recording, then enter what you hear note by note.
import { KEYS, keyName, noteName, pretty } from './theory.js';
import { FEELS } from './gym.js';
import { enterLick, lickSession } from './licks.js';

const LENGTHS = [[0.25, '¼'], [1 / 3, '⅓'], [0.5, '½'], [1, '1'], [1.5, '1½'], [2, '2'], [3, '3'], [4, '4']];
const SPEEDS = [[1, 'Full speed'], [0.85, '85%'], [0.7, '70%'], [0.6, '60%'], [0.5, 'Half speed']];
const blank = () => ({ key: 0, chart: '', feel: 'swing', bpm: 90, steps: [], title: '', by: '', tune: '' });
const clock = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;

/** host: { quiet() stops any lick that is playing, saved(lick) is called with the finished lick } */
export function workshop(app, host) {
  const { band, S, esc, opts, held, pianoKeys } = app, set = S.data.set, $ = (id) => document.getElementById(id);
  let box = null, open = false, size = 0.5, together = false, lo = 60, lastHit = 0, hearing = false, said = '';
  const draft = () => (set.draft ||= blank()); // kept as you go, so closing the app doesn't lose a half-finished phrase

  // ---------- the recording ----------
  const song = { audio: null, name: '', url: '', from: null, to: null, speed: 1, timer: 0, at: -1, moved: 0, error: '' };
  function load(file) {
    pause(); if (song.url) URL.revokeObjectURL(song.url);
    const a = new Audio(), url = URL.createObjectURL(file);
    Object.assign(song, { audio: a, url, name: file.name, from: null, to: null, error: '' });
    a.preservesPitch = true; a.src = url; a.onloadedmetadata = a.onplay = a.onpause = () => { if (song.audio === a) paint(); };
    a.onerror = () => { if (song.audio !== a) return; song.audio = null; song.error = 'This browser can’t play that file. Try an MP3, M4A or WAV.'; paint(); };
    paint();
  }
  function pause() { song.audio?.pause(); clearInterval(song.timer); }
  function tick() {
    const a = song.audio; if (!a) return;
    if (song.to != null && a.currentTime >= song.to) a.currentTime = song.from ?? 0;
    // Browsers sometimes stall after a jump. If nothing has moved for a moment, jump to the same spot again.
    if (a.currentTime !== song.at) { song.at = a.currentTime; song.moved = performance.now(); } else if (!a.paused && performance.now() - song.moved > 400) { song.moved = performance.now(); a.currentTime = song.at; }
    const s = $('w-seek'); if (s && document.activeElement !== s) s.value = a.currentTime; if ($('w-time')) $('w-time').textContent = clock(a.currentTime);
  }
  function playSong() {
    const a = song.audio; if (!a.paused) return pause();
    host.quiet(); quiet(); if (song.from != null && (a.currentTime < song.from || (song.to != null && a.currentTime >= song.to))) a.currentTime = song.from;
    song.at = -1; a.playbackRate = song.speed; a.play().catch(() => {}); clearInterval(song.timer); song.timer = setInterval(tick, 30);
  }
  function mark(end, by) {
    const a = song.audio, max = a.duration || 0, now = by ? (song[end] ?? a.currentTime) + by : a.currentTime;
    song[end] = Math.min(max, Math.max(0, now));
    if (song.from != null && song.to != null && song.to - song.from < 0.2) { if (end === 'from') song.to = null; else song.from = null; } // the other end no longer makes sense
  }
  function songBox() {
    const a = song.audio, edge = (end, text) => `<div class="edge"><span>${text} <b>${song[end] == null ? 'not set' : clock(song[end])}</b></span><div class="row"><button class="line" data-w="${end}-" aria-label="${text} earlier" ${song[end] == null ? 'disabled' : ''}>−</button><button class="line" id="w-${end}" data-w="${end}">Set here</button><button class="line" data-w="${end}+" aria-label="${text} later" ${song[end] == null ? 'disabled' : ''}>+</button></div></div>`;
    return `<div class="phrase-box"><h3>Recording</h3>${a ? `<p class="dim">${esc(song.name)}</p>
      <div class="row"><button class="line main" id="w-song" data-w="song">${a.paused ? 'Play' : 'Pause'}</button><span id="w-time">${clock(a.currentTime)}</span><input id="w-seek" aria-label="Position" type="range" min="0" max="${a.duration || 0}" step="0.05" value="${a.currentTime}"></div>
      <div class="two">${edge('from', 'Loop start')}${edge('to', 'Loop end')}<label>Speed<select id="w-speed">${opts(SPEEDS, song.speed)}</select></label></div>` : `<p class="dim">${esc(song.error) || 'Optional. Open a song file you have, loop a few seconds and slow it down. The pitch stays the same. The file stays on this device and isn’t saved in the app.'}</p>`}
      <div class="row"><label class="line" for="w-file">${a ? 'Open another file' : 'Open an audio file'}</label><input id="w-file" type="file" accept="audio/*" hidden>${song.from != null || song.to != null ? '<button class="line" data-w="unloop">Clear loop</button>' : ''}</div></div>`;
  }

  // ---------- entering notes ----------
  const check = () => enterLick(draft(), S.uid());
  function steps() {
    const d = draft(), k = d.key % 12, minor = d.key > 11, text = (n) => LENGTHS.find(([x]) => Math.abs(x - n) < 0.01)?.[1] ?? n;
    return d.steps.map((s) => `<span>${s.n.length ? s.n.map((m) => esc(pretty(noteName(m, k, minor)))).join(' ') : 'rest'}<small>${text(s.d)}</small></span>`).join('') || '<span>Tap a length, then play a note</span>';
  }
  function message(c) { return said || c.error || `${c.used} of ${c.total} beats filled${c.used < c.total ? '. The rest counts as silence' : ''}`; }
  function noteBox() {
    const d = draft(), c = check();
    return `<div class="two"><label>Key<select id="w-key" data-d="key">${opts([0, 1].flatMap((m) => KEYS.map((_, i) => [i + 12 * m, pretty(keyName(i, !!m)) + (m ? '' : ' major')])), d.key)}</select></label>
      <label>Chords, 1 to 4 bars<input type="text" id="w-chart" data-d="chart" spellcheck="false" autocomplete="off" placeholder="| Dm7 G7 | Cmaj7 |" value="${esc(d.chart)}"></label>
      <label>Feel<select id="w-feel" data-d="feel">${opts(Object.entries(FEELS), d.feel)}</select></label><label>Tempo<input type="number" id="w-bpm" data-d="bpm" min="40" max="220" value="${d.bpm}"></label></div>
      <div class="lick"><p id="w-msg" aria-live="polite">${esc(message(c))}</p><div class="phrase"><p id="w-steps">${steps()}</p></div>
      <div class="chips dark" role="group" aria-label="Length in beats">${LENGTHS.map(([n, t], i) => `<button id="w-l${i}" data-len="${n}" aria-pressed="${n === size}">${t}</button>`).join('')}</div>
      <div class="piano" id="w-piano" aria-label="On-screen piano">${pianoKeys(lo, lo + 23)}</div>
      <div class="chips dark"><button id="w-rest" data-w="rest">Rest</button><button id="w-tog" data-w="together" aria-pressed="${together}">Add to last note</button><button id="w-undo" data-w="undo">Undo</button><button id="w-down" data-w="down">Lower</button><button id="w-up" data-w="up">Higher</button><button id="w-clear" data-w="clear">Start over</button></div></div>
      <div class="two"><label>Name<input type="text" id="w-title" data-d="title" placeholder="Call it something" value="${esc(d.title)}"></label><label>Player<input type="text" id="w-by" data-d="by" value="${esc(d.by)}"></label><label>Tune<input type="text" id="w-tune" data-d="tune" value="${esc(d.tune)}"></label></div>
      <div class="row"><button class="line" id="w-hear" data-w="hear" ${c.lick ? '' : 'disabled'}>${hearing ? 'Stop' : 'Hear it'}</button><button class="line main" id="w-save" data-w="save" ${c.lick ? '' : 'disabled'}>Save to licks</button></div>`;
  }
  function paint(el) {
    if (el) box = el; if (!box?.isConnected) return;
    const f = box.contains(document.activeElement) ? document.activeElement.id : '';
    box.innerHTML = `<div><div><h2>Add your own</h2><p class="dim">Work out a phrase by ear and enter it one note at a time.</p></div><button class="line${open ? '' : ' main'}" id="w-open" data-w="open">${open ? 'Close' : 'Enter a phrase'}</button></div>${open ? songBox() + noteBox() : ''}${!open && said ? `<p aria-live="polite">${esc(said)}</p>` : ''}`;
    if (f) $(f)?.focus({ preventScroll: true }); light();
  }
  /** Updates the parts that depend on typing, without redrawing the box being typed in. */
  function refresh() { const c = check(); $('w-msg').textContent = message(c); $('w-steps').innerHTML = steps(); $('w-hear').disabled = $('w-save').disabled = !c.lick; }
  function light() {
    const p = $('w-piano'); if (!p) return; const last = draft().steps.at(-1)?.n || [];
    for (const k of p.children) { const m = +k.dataset.m; k.classList.toggle('tgt', last.includes(m)); k.classList.toggle('held', held.has(m)); k.textContent = m % 12 ? '' : 'C' + (m / 12 - 1); }
  }
  function note(m, on) {
    if (on && !hearing) {
      const d = draft(), last = d.steps.at(-1), now = performance.now(), chord = now - lastHit < 50; lastHit = now; said = '';
      if (last?.n.length && (together || chord)) { if (!last.n.includes(m)) last.n.push(m); } else d.steps.push({ n: [m], d: size });
      S.save(); refresh();
    }
    light();
  }

  // ---------- events ----------
  function quiet() { if (!hearing) return; hearing = false; band.stop(true); }
  function hear() {
    if (hearing) { quiet(); return paint(); } const { lick } = check(); if (!lick) return;
    host.quiet(); pause(); band.audio(); band.mute = {}; band.onBeat = null; band.onEnd = () => { hearing = false; paint(); }; band.start(lickSession(lick, lick.key, lick.bpm)); hearing = true; paint();
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || !box?.contains(b)) return; const w = b.dataset.w, d = draft();
    if (b.dataset.len) size = +b.dataset.len;
    else if (w === 'song') return playSong(); else if (w === 'hear') return hear();
    else if (w === 'from' || w === 'to') mark(w); else if (/^(from|to)[+-]$/.test(w)) mark(w.slice(0, -1), w.endsWith('+') ? 0.1 : -0.1); else if (w === 'unloop') song.from = song.to = null;
    else if (w === 'rest') { said = ''; d.steps.push({ n: [], d: size }); } else if (w === 'undo') { said = ''; d.steps.pop(); } else if (w === 'clear') { said = ''; d.steps = []; }
    else if (w === 'together') together = !together; else if (w === 'down') lo = Math.max(24, lo - 12); else if (w === 'up') lo = Math.min(84, lo + 12);
    else if (w === 'open') { said = ''; if (open) stop(); else host.quiet(true); open = !open; }
    else if (w === 'save') {
      const { lick } = check(); if (!lick) return; quiet(); S.data.licks.push(lick);
      if (!S.save()) { S.data.licks.pop(); said = 'This device is out of space, so it was not saved.'; return paint(); }
      set.draft = { ...blank(), key: d.key, feel: d.feel, bpm: d.bpm, by: d.by, tune: d.tune }; said = `Saved “${lick.title}”. Ready for the next one.`; S.save(); return host.saved(lick);
    } else return;
    S.save(); paint();
  });
  document.addEventListener('input', (e) => {
    if (!box?.contains(e.target)) return; const { id, value, dataset } = e.target;
    if (id === 'w-seek') { song.audio.currentTime = +value; $('w-time').textContent = clock(+value); return; }
    if (id === 'w-speed') { song.speed = +value; song.audio.playbackRate = song.speed; return; }
    if (!dataset.d) return; said = '';
    if (dataset.d === 'bpm') { if (+value >= 40 && +value <= 220) draft().bpm = +value; } else draft()[dataset.d] = dataset.d === 'key' ? +value : value;
    S.save(); refresh();
  });
  document.addEventListener('change', (e) => { if (e.target.id === 'w-file' && e.target.files[0]) load(e.target.files[0]); });
  function stop() { pause(); quiet(); }
  return { paint, note, stop, isOpen: () => open, close() { if (open) { stop(); open = false; } } };
}
