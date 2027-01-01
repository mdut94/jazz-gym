// The Licks screen: today's lick, trading it with the band, and the starter library.
import { KEYS, keyName, chordName, inKey, degree, noteName, pretty } from './theory.js';
import { LIBRARY, lickNotes, lickBeats, lickSession, compare, learn, isDue, gotIt, notYet, chordIn } from './licks.js';
import { workshop } from './workshop.js';

const ROUNDS = 12; // passes in one go of trading

/** app gives us: band, S (storage), esc, opts, held notes, pianoKeys(lo, hi), sure(button), useInRound(lick) */
export function lickPage(app) {
  const { band, S, esc, opts, held, pianoKeys, sure } = app, { data } = S, page = document.getElementById('licks');
  let open = null, run = null, said = '', filter = 'all', raf = 0;
  const find = (id) => data.licks.find((l) => l.id === id), name = (k, l) => pretty(keyName(k, !!l.minor));
  const today = () => S.today();

  const work = workshop(app, { quiet(close) { stop(); if (close && open) { open = null; said = ''; paint(); } }, saved() { paint(); } });

  // ---------- drawing ----------
  function dueText(l) {
    if (isDue(l, today())) return 'Ready now';
    const days = Math.round((new Date(l.due + 'T12:00') - new Date(today() + 'T12:00')) / 864e5);
    return days === 1 ? 'Back tomorrow' : `Back in ${days} days`;
  }
  /** The phrase as note names with their number in the chord, bar by bar. */
  function strip(l, key) {
    let from = 0;
    return `<div class="phrase">${l.bars.map((bar, i) => {
      const to = from + l.beats, inBar = l.notes.map((n, x) => [n, x]).filter(([n]) => n[0] >= from && n[0] < to); from = to;
      return `<div><b>${bar.map((c) => esc(pretty(chordName(inKey(c, key), key, l.minor)))).join(' &nbsp; ')}</b><p>${inBar.map(([n, x]) => `<span data-n="${x}">${esc(pretty(noteName(key + n[1], key, l.minor)))}<small>${degree(n[1] - chordIn(l, n[0]).r)}</small></span>`).join('') || '<span>rest</span>'}</p></div>`;
    }).join('')}</div>`;
  }
  function range(l, key) {
    const ns = lickNotes(l, key).map((n) => n[1]); let lo = Math.min(...ns), hi = Math.max(...ns);
    while (![0, 5].includes(lo % 12)) lo--; while (![4, 11].includes(hi % 12)) hi++;
    while (hi - lo < 16) { hi++; while (![4, 11].includes(hi % 12)) hi++; }
    return [lo, hi];
  }
  function detail(l) {
    const r = run?.id === l.id ? run.kind : '';
    return `<div class="lick"><p id="l-cue" aria-live="polite">${esc(said || l.tip || 'Listen first. Then sing it. Then play it.')}</p>${strip(l, l.key)}
      <div class="piano" id="l-piano" aria-label="On-screen piano">${pianoKeys(...range(l, l.key))}</div>
      <div class="row"><button class="line hot" id="l-listen" data-do="listen">${r === 'listen' ? 'Stop' : 'Listen'}</button><button class="line hot" id="l-trade" data-do="trade">${r === 'trade' ? 'Stop' : 'Trade with the band'}</button></div></div>
      <p class="dim">Trading: the app plays the lick, then leaves the same space for you. It counts the notes you play on a USB keyboard or the piano above. Your ear judges the rhythm.</p>
      <div class="two"><label>Key<select id="l-key" data-f="key">${opts(KEYS.map((_, i) => [i, name(i, l) + (l.keys.includes(i) ? ', done' : '')]), l.key)}</select></label>
      <label>Tempo <output id="l-bpmv">${l.bpm}</output><span class="tempo"><input id="l-bpm" data-f="bpm" type="range" min="40" max="220" value="${l.bpm}"></span></label></div>
      <div class="row"><button class="line main" id="l-got" data-do="got">Got it in ${name(l.key, l)}</button><button class="line" id="l-not" data-do="not">Not yet</button><button class="line" id="l-use" data-do="use">Use it in a round</button></div>
      <label>Make it yours<textarea id="l-change" data-f="change" rows="2" placeholder="Change the rhythm, the ending or one note. What did you find?">${esc(l.change)}</textarea></label>
      <details><summary>Name, player and tune</summary><div class="two"><label>Name<input type="text" id="l-title" data-f="title" value="${esc(l.title)}"></label><label>Player<input type="text" id="l-by" data-f="by" value="${esc(l.by)}"></label><label>Tune<input type="text" id="l-tune" data-f="tune" value="${esc(l.tune)}"></label></div>
      <div class="row"><button class="line warn" data-do="drop">Delete lick</button></div></details>`;
  }
  function paint() {
    const focus = page.contains(document.activeElement) ? document.activeElement.id : '', y = scrollY;
    const mine = [...data.licks].sort((a, b) => (a.due || '') < (b.due || '') ? -1 : 1), due = mine.filter((l) => isDue(l, today())).length;
    const groups = [...new Set(LIBRARY.map((l) => l.group))], left = LIBRARY.filter((l) => !find(l.id) && (filter === 'all' || l.group === filter));
    page.innerHTML = `<h1>${mine.length ? (due ? `${due} lick${due > 1 ? 's' : ''} ready` : 'Licks') : 'Licks'}</h1>
      <p class="dim">${mine.length ? 'One a week is plenty. Learn it, move it through the keys, change it, then use it in a round.' : 'Pick one short phrase to start with. You can also save your own from a take, which is the best kind.'}</p>` +
      mine.map((l) => { const o = l.id === open; return `<section class="item" data-lick="${esc(l.id)}"><div><div><h3>${esc(l.title)}</h3><p class="dim">${[dueText(l), 'next in ' + name(l.key, l), `${l.keys.length} of 12 keys`, [l.by, l.tune].filter(Boolean).join(', ') || (l.starter ? 'exercise' : '')].filter(Boolean).map(esc).join(' · ')}</p></div><button class="line${o ? '' : ' main'}" id="o-${esc(l.id)}" data-do="open">${o ? 'Close' : 'Practise'}</button></div>${o ? detail(l) : ''}</section>`; }).join('') +
      `<section class="item" id="work"></section><section class="item"><h2>Starter exercises</h2><p class="dim">Common building blocks, written for this app. They aren’t anyone’s licks, and the marabi-style ones need your ear to say if they sound right.</p>
      <div class="chips" role="group" aria-label="Type">${[['all', 'All'], ...groups.map((g) => [g, g])].map(([k, t]) => `<button data-filter="${esc(k)}" aria-pressed="${filter === k}">${esc(t)}</button>`).join('')}</div>
      ${left.length ? `<div class="lib">${left.map((l) => `<div data-lick="${l.id}"><div><h3>${esc(l.title)}</h3><p class="dim">${esc(l.tip)}</p></div><div class="row"><button class="line" id="p-${l.id}" data-do="listen">${run?.id === l.id ? 'Stop' : 'Listen'}</button><button class="line" data-do="learn">Learn it</button></div></div>`).join('')}</div>` : '<p>You’ve picked all of these.</p>'}</section>`;
    work.paint(document.getElementById('work')); scrollTo(0, y); if (focus) document.getElementById(focus)?.focus({ preventScroll: true });
    light();
  }
  /** Colours the keys and the phrase: the note sounding now, the lick's notes, and what you are holding. */
  function light() {
    const l = find(open), p = document.getElementById('l-piano'); if (!l || !p) return;
    const notes = lickNotes(l, l.key), ks = [...p.children], lo = +ks[0].dataset.m, hi = +ks.at(-1).dataset.m;
    const fold = (m) => { while (m < lo) m += 12; while (m > hi) m -= 12; return m; }, mine = new Set([...held].map(fold));
    let now = new Set();
    if (run?.id === l.id && band.running) {
      const t = (band.heard() - band.zero), size = lickBeats(l) * 60 / run.bpm * (run.kind === 'trade' ? 2 : 1), round = Math.floor(t / size);
      run.sess.events.forEach(([at, m, dur], i) => { if (t >= at && t < at + Math.max(dur, 0.08) && Math.floor(i / notes.length) === round) now.add(m); });
    }
    const all = new Set(notes.map((n) => n[1]));
    for (const k of ks) {
      const m = +k.dataset.m; k.classList.toggle('tgt', now.has(m)); k.classList.toggle('soft', all.has(m) && !now.has(m)); k.classList.toggle('held', mine.has(m));
      const t = all.has(m) ? pretty(noteName(m, l.key, l.minor)) : ''; if (k.textContent !== t) k.textContent = t;
    }
  }
  function cue(t) { said = t; const c = document.getElementById('l-cue'); if (c && c.textContent !== t) c.textContent = t; }

  // ---------- playing ----------
  function stop() { if (!run) return; const r = run; run = null; cancelAnimationFrame(raf); if (r.kind === 'trade' && band.running) { const s = band.heard() - band.zero; if (s > 5) S.logTime(Math.round(s)); } band.stop(true); }
  function play(l, key, kind) {
    const again = run?.id === l.id && run.kind === kind; stop(); work.stop(); if (again) { said = ''; return paint(); }
    const trade = kind === 'trade', sess = lickSession(l, key, l.bpm, { trade, times: trade ? ROUNDS : 1 });
    run = { id: l.id, kind, sess, bpm: l.bpm, played: [] }; said = '';
    band.audio(); band.mute = l.low ? { bass: true } : {};
    band.onBeat = ({ bar, beat, count }) => {
      if (!run || open !== l.id) return; if (count) return cue(String(count)); if (!trade) return cue('Listen');
      const n = l.bars.length, turn = bar % (2 * n) >= n;
      if (beat === 0 && bar % (2 * n) === 0 && bar) score(l, bar / (2 * n) - 1);
      else if (beat === 0 && bar % (2 * n) === n) cue('Your turn');
      else if (!turn && !bar && !beat) cue('Listen');
    };
    band.onEnd = () => { if (!run) return; if (trade) { score(l, ROUNDS - 1); S.logTime(Math.round(sess.until)); } else said = ''; run = null; cancelAnimationFrame(raf); paint(); };
    band.start(sess);
    const loop = () => { if (!run) return; light(); raf = requestAnimationFrame(loop); }; loop(); paint();
  }
  /** Marks your turn in pass number i. A little early or late still counts. */
  function score(l, i) {
    const size = lickBeats(l), from = (2 * i + 1) * size, mine = run.played.filter((n) => n[0] >= from - 0.4 && n[0] < from + size + 0.1);
    if (!mine.length) return cue('I didn’t hear any notes that time. Listen again');
    const { hit, of, extra } = compare(l.notes, mine);
    cue(hit === of && !extra ? `All ${of} notes. Again, or try it faster` : hit === of ? `All ${of} notes, plus ${extra} extra. Listen again` : `${hit} of ${of} notes. Listen again`);
  }
  function note(m, on) {
    if (work.isOpen()) return work.note(m, on);
    if (on && run?.kind === 'trade' && band.running) run.played.push([(band.heard() - band.zero) * run.bpm / 60, m]);
    light();
  }

  // ---------- events ----------
  page.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.filter) { filter = d.filter; return paint(); }
    const id = b.closest('[data-lick]')?.dataset.lick, l = find(id) || LIBRARY.find((x) => x.id === id); if (!l || !d.do) return;
    if (d.do === 'listen' || d.do === 'trade') return play(l, l.key ?? 0, d.do);
    if (d.do === 'drop' && !sure(b)) return;
    stop(); said = '';
    if (d.do === 'learn') { data.licks.push(learn(l)); open = l.id; work.close(); S.save(); paint(); page.querySelector(`[data-lick="${CSS.escape(l.id)}"]`).scrollIntoView({ block: 'start' }); return; }
    if (d.do === 'open') { open = open === l.id ? null : l.id; if (open) work.close(); }
    else if (d.do === 'got') { const k = name(l.key, l), had = l.keys.length; gotIt(l, today()); said = l.keys.length === 12 && had < 12 ? 'That’s all 12 keys. Now make it yours' : `${k} done. ${dueText(l)}, or carry on now in ${name(l.key, l)}`; }
    else if (d.do === 'not') { notYet(l, today()); said = `No problem. It comes back tomorrow in ${name(l.key, l)}`; }
    else if (d.do === 'use') return app.useInRound(l);
    else if (d.do === 'drop') { data.licks = data.licks.filter((x) => x !== l); if (data.set.lick === l.id) data.set.lick = null; open = null; }
    S.save(); paint();
  });
  page.addEventListener('input', (e) => {
    const l = find(e.target.closest('[data-lick]')?.dataset.lick), f = e.target.dataset.f; if (!l || !f) return;
    l[f] = f === 'key' || f === 'bpm' ? +e.target.value : e.target.value; S.save();
    if (f === 'bpm') document.getElementById('l-bpmv').textContent = l.bpm;
    if ((f === 'bpm' || f === 'key') && run) { stop(); said = ''; paint(); } else if (f === 'key') paint();
  });
  return { paint, stop() { stop(); work.stop(); }, note, show(id) { open = id; said = ''; } };
}
