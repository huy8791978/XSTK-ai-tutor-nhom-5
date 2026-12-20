// Chế độ Âm nhạc – Nhịp điệu: a floating player kept across pages, with a podcast of each lesson read by the AI
// voice (formulas spoken in words), focus sounds made in the browser (rain, lo-fi, 10 Hz binaural beat) and
// rhymes that hold the formulas.
import { h, rich, icon } from '../ui.js';
import { speak, stopSpeaking, playFile } from '../voice.js';
import { getLang } from '../i18n.js';
import { award } from '../progress.js';
import { tool, audio } from './kit.js';
import { PODCAST, partId } from './podcast.js';

// ---- Podcast: one episode per lesson, in the page's language. A part with a ready MP3 (made by GitHub Actions,
// listed in the manifest) plays the file; any other part is read by the voice, so nothing breaks before the files exist.
const podLang = () => (getLang() === 'en' ? 'en' : 'vi');
const eps = () => PODCAST[podLang()];
let ready = null;
const loadReady = () => (ready ??= fetch('podcast/audio/manifest.json').then((r) => (r.ok ? r.json() : [])).then((a) => new Set(a)).catch(() => new Set()));

export const RHYMES = [
  ['Công thức cộng', 'Cộng hai biến cố chớ quên,\nTrừ phần giao lại mới nên kết quả.', String.raw`$P(A+B)=P(A)+P(B)-P(AB)$`],
  ['Biến cố đối', 'Ít nhất một, chớ lo âu,\nLấy một trừ đi "không lần nào" xảy ra.', String.raw`$P=1-P(\text{không lần nào})$`],
  ['Xác suất có điều kiện', 'Có điều kiện, nhớ lấy giao,\nChia cho điều kiện, thế nào cũng ra.', String.raw`$P(A/B)=\frac{P(A.B)}{P(B)}$`],
  ['Nhị thức', 'Nhị thức kì vọng n p,\nPhương sai thêm q, nhớ ghi n p q.', String.raw`$E(X)=np$, $Var(X)=npq$`],
  ['Poisson', 'Poisson một chữ lam-đa,\nKì vọng, phương sai cũng là lam-đa.', String.raw`$E(X)=Var(X)=\lambda$`],
  ['Chuẩn hoá', 'Trừ đi muy, chia xích-ma,\nBiến nào cũng hoá chuẩn ta dễ tra.', String.raw`$Z=\frac{X-\mu}{\sigma}\sim N(0;1)$`],
  ['Phân vị z', 'Chín mươi: một sáu lăm,\nChín lăm: một chín sáu; chín chín: hai năm tám.', String.raw`$z_{\alpha/2}$: 1,65 · 1,96 · 2,58`],
  ['z hay t', 'Mẫu to hay biết xích-ma,\nDùng z cho chuẩn; mẫu nhỏ thì t ra.', String.raw`$n<30$, chưa biết $\sigma$: $t_{\alpha/2}(n-1)$`],
  ['Cỡ mẫu', 'Muốn sai số giảm một nửa,\nCỡ mẫu phải gấp bốn lần mới vừa.', String.raw`$\varepsilon\sim\frac{1}{\sqrt{n}}$`],
];

// ---- Focus sounds, synthesised (no audio files, nothing downloaded).
const sounds = { rain: null, lofi: null, binaural: null };
let master = null;
const out = () => { const a = audio(); if (!master) { master = a.createGain(); master.gain.value = 0.6; master.connect(a.destination); } return master; };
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
const stopSounds = () => Object.keys(sounds).forEach((k) => { if (sounds[k]) { sounds[k](); sounds[k] = null; } });

// ---- The floating player
let player = null;
const state = { ep: 0, part: 0, playing: false };

function paintPlayer() {
  if (!player) return;
  const { ep, part, playing } = state, e = eps()[ep];
  const any = playing || Object.values(sounds).some(Boolean);
  player.classList.toggle('on', any);
  player.querySelector('.pl-title').textContent = e.title;
  player.querySelector('.pl-sub').textContent = playing ? `Đang đọc phần ${part + 1}/${e.parts.length}` : 'Podcast từng bài';
  player.querySelectorAll('.pl-pick option').forEach((o, i) => { o.textContent = eps()[i].title; });
  const pb = player.querySelector('.pl-play');
  pb.replaceChildren(icon(playing ? 'pause' : 'play'));
  pb.setAttribute('aria-label', playing ? 'Tạm dừng podcast' : 'Phát podcast');
  player.querySelectorAll('[data-snd]').forEach((b) => b.setAttribute('aria-pressed', String(Boolean(sounds[b.dataset.snd]))));
}
function readPart() {
  const e = eps()[state.ep];
  if (state.part >= e.parts.length) { state.playing = false; state.part = 0; award(10, `podcast-${state.ep}`); paintPlayer(); return; }
  const text = e.parts[state.part], id = partId(podLang(), state.ep, state.part, text), at = { ...state };
  const next = { onEnd: () => { if (!state.playing) return; state.part++; readPart(); paintPlayer(); } };
  loadReady().then((files) => {
    if (!state.playing || state.ep !== at.ep || state.part !== at.part) return; // paused or skipped meanwhile
    if (files.has(id)) playFile(`podcast/audio/${id}.mp3`, text, next); else speak(text, next);
  });
}
export function playLesson(i) {
  state.ep = i; state.part = 0; state.playing = true;
  paintPlayer(); readPart();
}
function togglePlay() {
  if (state.playing) { state.playing = false; stopSpeaking(); } else { state.playing = true; readPart(); }
  paintPlayer();
}

function makePlayer() {
  const pick = h('select.pl-pick', { 'aria-label': 'Chọn bài để nghe', onchange: (e) => playLesson(+e.target.value) }, eps().map((e, i) => h('option', { value: i }, e.title)));
  const vol = h('input', { type: 'range', min: 0, max: 100, value: 60, 'aria-label': 'Âm lượng âm nền', oninput: (e) => { out().gain.value = e.target.value / 100; } });
  const el = h('section.player', { 'aria-label': 'Máy phát' },
    h('div.pl-now', {},
      h('span.eq', { 'aria-hidden': 'true' }, h('i'), h('i'), h('i'), h('i')),
      h('div', {}, h('b.pl-title'), h('small.pl-sub'))),
    h('div.pl-ctrl', {},
      h('button.pl-play', { type: 'button', onclick: togglePlay }),
      h('button.pl-next', { type: 'button', 'aria-label': 'Phần tiếp theo', onclick: () => { stopSpeaking(); state.part++; state.playing = true; readPart(); paintPlayer(); } }, icon('skip')),
      pick),
    h('div.pl-snd', { role: 'group', 'aria-label': 'Âm nền tập trung' },
      [['rain', 'Mưa'], ['lofi', 'Lo-fi'], ['binaural', 'Binaural']].map(([k, t]) => h('button', { type: 'button', 'data-snd': k, title: k === 'binaural' ? 'Sóng 10 Hz: cần tai nghe. Hiệu quả khác nhau tuỳ người.' : '', onclick: () => { toggleSound(k); paintPlayer(); } }, t)),
      h('label.pl-vol', {}, h('span.sr', {}, 'Âm lượng'), vol)));
  return el;
}

export function global() {
  player = makePlayer();
  document.body.append(player);
  document.body.classList.add('has-player');
  paintPlayer();
  // EN/VI switch: stop the episode in the old language and show the titles in the new one.
  const relang = () => { if (state.playing) { state.playing = false; stopSpeaking(); } paintPlayer(); };
  addEventListener('langchange', relang);
  return () => { removeEventListener('langchange', relang); state.playing = false; stopSpeaking(); stopSounds(); player?.remove(); player = null; document.body.classList.remove('has-player'); };
}

export function home(root) {
  // Episodes in the page's language, each with the public lecture it pairs with; redrawn on the EN/VI switch.
  const list = h('ol.ep-list');
  const fill = () => list.replaceChildren(...eps().map((e, i) => h('li', {},
    h('button.ep', { type: 'button', onclick: () => playLesson(i) }, icon('play'), h('span', {}, e.title), h('small', {}, `${e.parts.length} phần`)),
    h('p.ep-src', {}, h('span', {}, 'Bài giảng đầy đủ: '), h('a', { href: e.source.url, target: '_blank', rel: 'noopener' }, `${e.source.channel} · ${e.source.title}`)))));
  const relang = () => (list.isConnected ? fill() : removeEventListener('langchange', relang));
  fill(); addEventListener('langchange', relang);
  root.append(
    tool('podcast', 'Podcast từng bài', 'Mỗi bài một tập ngắn: một tình huống thật, một ví dụ có số, cách bấm máy và lỗi hay gặp. Dưới mỗi tập có bài giảng đầy đủ để nghe thêm.', list),
    tool('van-dieu', 'Vần điệu nhớ công thức', 'Đọc thành tiếng theo nhịp, hoặc bấm để nghe.',
      h('div.rhymes', {}, RHYMES.map(([t, verse, f]) => h('article.rhyme', {}, h('h3', {}, t), h('p.verse', {}, verse), rich(f, 'p', false, true),
        h('button.btn.btn-ghost', { type: 'button', onclick: () => speak(verse.replace('\n', ', ')) }, icon('speaker'), 'Nghe'))))),
    tool('am-nen', 'Âm nền tập trung', 'Mưa, lo-fi và sóng binaural 10 Hz được tạo ngay trong trình duyệt, không tải tệp nào. Bật ở máy phát phía dưới; sóng binaural cần tai nghe.'));
}
