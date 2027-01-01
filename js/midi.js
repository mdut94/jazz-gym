// Web MIDI input, from Worship Prep, with sustain pedal support added.
const subs = new Set(), down = new Set(), sustained = new Set();
let access = null, pedal = false;
export const midi = { state: 'off', devices: [] };
export const listen = (fn) => subs.add(fn);
const emit = (...a) => subs.forEach((f) => f(...a));
function message({ data: [cmd, n, v] }) {
  const t = cmd & 0xf0;
  if (t === 0x90 && v > 0) { down.add(n); sustained.delete(n); emit('on', n, v / 127); }
  else if (t === 0x80 || t === 0x90) { down.delete(n); if (pedal) sustained.add(n); else emit('off', n); }
  else if (t === 0xb0 && n === 64) { pedal = v >= 64; if (!pedal) { sustained.forEach((m) => emit('off', m)); sustained.clear(); } }
  else if (t === 0xb0 && (n === 120 || n === 123)) { [...down, ...sustained].forEach((m) => emit('off', m)); down.clear(); sustained.clear(); }
}
function refresh() {
  midi.devices = []; access.inputs.forEach((i) => { i.onmidimessage = message; if (i.state !== 'disconnected') midi.devices.push(i.name || 'Keyboard'); });
  midi.state = midi.devices.length ? 'ready' : 'none'; emit('status');
}
export async function connect() {
  if (!navigator.requestMIDIAccess) midi.state = 'unsupported';
  else try { access ||= await navigator.requestMIDIAccess(); access.onstatechange = refresh; return refresh(); } catch { midi.state = 'denied'; }
  emit('status');
}
export const midiText = () => ({ ready: 'Connected: ' + midi.devices.join(', '), none: 'No keyboard found. Plug it in by USB', denied: 'MIDI is blocked here. Allow it in the browser’s site settings', unsupported: 'This browser has no MIDI. Use Chrome, Edge or Brave' }[midi.state] || 'Connect keyboard');
export const _message = message; // for tests
