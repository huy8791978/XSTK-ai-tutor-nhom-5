// Focus sounds of the Âm nhạc mode, synthesised in the browser (no audio files, nothing downloaded): rain, a lo-fi
// loop and a 10 Hz binaural beat. Any pad on the page ([data-snd]) turns one on or off; they all show the same state.
import { h } from '../ui.js';
import { audio } from './kit.js';

const sounds = { rain: null, lofi: null, binaural: null };
let master = null, level = 0.6;
const out = () => { const a = audio(); if (!master) { master = a.createGain(); master.gain.value = level; master.connect(a.destination); } return master; };
function noiseBuffer(a, sec = 2) {
  const b = a.createBuffer(1, a.sampleRate * sec, a.sampleRate), d = b.getChannelData(0);
  let last = 0;
  for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5 * 0.6 + w * 0.12; } // brown + a little white
  return b;
}
function startRain() {
  const a = audio(), src = a.createBufferSource(), lp = a.createBiquadFilter(), g = a.createGain();
  src.buffer = noiseBuffer(a); src.loop = true; lp.type = 'lowpass'; lp.frequency.value = 1800; g.gain.value = 0.5;
  src.connect(lp).connect(g).connect(out()); src.start();
  return () => { try { src.stop(); } catch { /* stopped */ } g.disconnect(); };
}
function startBinaural() {
  const a = audio(), m = a.createChannelMerger(2), g = a.createGain();
  g.gain.value = 0.08;
  const l = a.createOscillator(), r = a.createOscillator();
  l.frequency.value = 200; r.frequency.value = 210; // 10 Hz difference
  l.connect(m, 0, 0); r.connect(m, 0, 1); m.connect(g).connect(out()); l.start(); r.start();
  return () => { l.stop(); r.stop(); g.disconnect(); };
}
// Lo-fi loop at 72 bpm: Cmaj7 – Am7 – Dm7 – G7, soft pad, kick on 1 and 3, quiet hats, a little vinyl crackle.
const CHORDS = [[261.63, 329.63, 392, 493.88], [220, 261.63, 329.63, 392], [293.66, 349.23, 440, 523.25], [196, 246.94, 293.66, 349.23]];
function startLofi() {
  const a = audio(), bus = a.createGain(), lp = a.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = 1400; bus.gain.value = 0.5; bus.connect(lp).connect(out());
  const beat = 60 / 72, noise = noiseBuffer(a, 1);
  let next = a.currentTime + 0.1, step = 0;
  const pad = (t, f) => { const o = a.createOscillator(), g = a.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + beat * 4); o.connect(g).connect(bus); o.start(t); o.stop(t + beat * 4 + 0.1); };
  const kick = (t) => { const o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.18); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); o.connect(g).connect(bus); o.start(t); o.stop(t + 0.32); };
  const hat = (t, v) => { const s = a.createBufferSource(), hp = a.createBiquadFilter(), g = a.createGain(); s.buffer = noise; hp.type = 'highpass'; hp.frequency.value = 6000; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05); s.connect(hp).connect(g).connect(out()); s.start(t); s.stop(t + 0.06); };
  const tick = () => {
    while (next < a.currentTime + 0.3) {
      const eighth = step % 8;
      if (step % 8 === 0) CHORDS[Math.floor(step / 8) % 4].forEach((f) => pad(next, f));
      if (eighth === 0 || eighth === 4) kick(next);
      hat(next, eighth % 2 ? 0.02 : 0.035);
      if (Math.random() < 0.15) hat(next + Math.random() * beat / 2, 0.01); // crackle
      next += beat / 2; step++;
    }
  };
  const id = setInterval(tick, 50); tick();
  return () => { clearInterval(id); bus.disconnect(); };
}
const STARTERS = { rain: startRain, lofi: startLofi, binaural: startBinaural };
function toggleSound(k) {
  if (sounds[k]) { sounds[k](); sounds[k] = null; } else { audio().resume?.(); sounds[k] = STARTERS[k](); }
  return Boolean(sounds[k]);
}
export const stopSounds = () => { Object.keys(sounds).forEach((k) => { if (sounds[k]) { sounds[k](); sounds[k] = null; } }); paint(); };

const paint = () => document.querySelectorAll('[data-snd]').forEach((b) => b.setAttribute('aria-pressed', String(Boolean(sounds[b.dataset.snd]))));
/** The three pads and their volume. */
export function soundPads() {
  const vol = h('input', { type: 'range', min: 0, max: 100, value: Math.round(level * 100), 'aria-label': 'Âm lượng âm nền', oninput: (e) => { level = e.target.value / 100; if (master) master.gain.value = level; document.querySelectorAll('.snd-vol input').forEach((x) => { x.value = e.target.value; }); } });
  return h('div.snd', { role: 'group', 'aria-label': 'Âm nền tập trung' },
    [['rain', 'Mưa', 'Tiếng mưa đều'], ['lofi', 'Lo-fi', 'Nhịp chậm 72 bpm'], ['binaural', 'Binaural', 'Sóng 10 Hz, cần tai nghe']].map(([k, name, about]) =>
      h('button.snd-pad', { type: 'button', 'data-snd': k, 'aria-pressed': String(Boolean(sounds[k])), onclick: () => { toggleSound(k); paint(); } }, h('b', {}, name), h('small', {}, about))),
    h('label.snd-vol', {}, h('span', {}, 'Âm lượng'), vol));
}
