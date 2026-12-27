// The podcast player of the Âm nhạc mode: one dock kept across pages. What it borrows, and from where:
// every music app: cover and title left, transport in the middle over the bar, extras right, a queue that marks what
// is playing; Spotify: a bar cut into chapters, a transcript that follows the voice, a full-screen view on phones;
// Apple Podcasts: 15 s jumps, speed, a sleep timer with «end of the episode», named chapters; others: it remembers
// where each episode stopped, and «previous» restarts the episode when more than 3 s in.
import { h, icon } from '../ui.js';
import { speak, stopSpeaking, playFile, fileUrl, seekTo, setRate } from '../voice.js';
import { getLang, tr } from '../i18n.js';
import { award } from '../progress.js';
import { PODCAST, partId } from './podcast.js';
import { soundPads, stopSounds } from './sounds.js';

// ---- Time: an episode is its parts end to end. Everything on screen counts seconds of the episode.
const sum = (a) => a.reduce((x, y) => x + y, 0);
/** Which part second `sec` of an episode falls in, and how far into it. */
export function locate(lens, sec) {
  let part = 0;
  while (part < lens.length - 1 && sec >= lens[part]) sec -= lens[part++];
  return { part, at: Math.max(0, Math.min(sec, lens[part] - 0.5)) };
}
export const clock = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
/** Where «previous» goes from second `sec` of episode `ep`: the start of this one, or the episode before. */
export const back = (ep, sec) => (sec > 3 || ep === 0 ? { ep, restart: true } : { ep: ep - 1, restart: false });
/**
 * The sentences of a part and the second each one starts. The files carry no timings, so a sentence gets the share of
 * the part its letters take; measured against the pauses in the audio this is within about a second and a half.
 */
export function sentences(text, seconds) {
  const list = text.match(/[^.!?]+[.!?]+/g)?.map((s) => s.trim()) || [text], all = sum(list.map((s) => s.length));
  let done = 0;
  return list.map((s) => { const at = (done / all) * seconds; done += s.length; return { s, at }; });
}
export const SPEEDS = [0.8, 1, 1.2, 1.5, 2];

// ---- What is remembered on this device: the episode, where each one stopped, which were finished, the speed.
const KEY = 'xstk.v2.podcast';
export function readBook(raw) {
  let b = null;
  try { b = JSON.parse(raw); } catch { /* damaged: start afresh */ }
  const lang = (x) => ({ pos: Object.fromEntries(Object.entries(x?.pos ?? {}).filter(([, v]) => v > 0 && v < 1e5)), done: Array.isArray(x?.done) ? x.done.filter(Number.isInteger) : [] });
  return { ep: Number.isInteger(b?.ep) && b.ep >= 0 && b.ep < PODCAST.vi.length ? b.ep : 0, rate: SPEEDS.includes(b?.rate) ? b.rate : 1, vi: lang(b?.vi), en: lang(b?.en) };
}
const book = readBook((() => { try { return localStorage.getItem(KEY); } catch { return null; } })());
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(book)); } catch { /* private mode: this visit only */ } };

const podLang = () => (getLang() === 'en' ? 'en' : 'vi');
const eps = () => PODCAST[podLang()];
const mine = () => book[podLang()];

// ---- Audio: a part with a ready MP3 (made by GitHub Actions, listed in the manifest) plays the file; any other part
// is read by the voice, so nothing breaks before the files exist.
let ready = null, files = {}; // files: part id → seconds
const loadReady = () => (ready ??= fetch('podcast/audio/manifest.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({})).then((m) => { files = m; }));
const heard = {}; // seconds of parts read by the voice, known once they play
const idOf = (ep, j) => partId(podLang(), ep, j, eps()[ep].parts[j]);
const urlOf = (id) => `podcast/audio/${id}.mp3`;
/** Seconds of each part; a part never heard is estimated from its text. */
const lengths = (ep = state.ep) => eps()[ep].parts.map((text, j) => files[idOf(ep, j)] ?? heard[idOf(ep, j)] ?? text.length / 15);

const state = { ep: book.ep, part: 0, at: 0, playing: false }; // at: seconds into the part
let turn = 0; // the request now playing; callbacks of older ones are ignored
let sounding = false, saved = 0;
const now = () => sum(lengths().slice(0, state.part)) + state.at;
/** Seconds listened of an episode, 0 when it was never started or was finished. */
const place = (ep) => (ep === state.ep ? now() : mine().pos[ep] || 0);

function keepPlace() {
  book.ep = state.ep;
  const sec = now();
  if (sec > 1) mine().pos[state.ep] = Math.round(sec); else delete mine().pos[state.ep];
  saved = sec; save();
}
function restore(ep) { Object.assign(state, { ep }, locate(lengths(ep), mine().pos[ep] || 0)); }

function read() {
  const id = ++turn, e = eps()[state.ep], { ep, part } = state;
  sounding = false;
  loadReady().then(() => {
    if (id !== turn || !state.playing) return; // paused or moved on meanwhile
    const text = e.parts[part], file = idOf(ep, part), live = (f) => (...a) => { if (id === turn) f(...a); };
    const opts = {
      at: state.at, rate: book.rate,
      onStart: live(() => { sounding = true; paint(); }),
      onTime: live((sec, len) => { state.at = sec; if (len > 0 && len < Infinity) heard[file] = len; paintTime(); if (Math.abs(now() - saved) > 3) keepPlace(); }),
      onEnd: live(partDone),
      onStop: live(() => { state.playing = sounding = false; keepPlace(); paint(); }), // the tutor or a voice command took over
    };
    if (files[file]) playFile(urlOf(file), text, opts); else speak(text, opts);
    const next = part + 1 < e.parts.length && idOf(ep, part + 1);
    if (files[next]) fileUrl(urlOf(next)).catch(() => {}); // ready before this part ends: no gap
  });
}
function partDone() {
  state.at = 0;
  if (++state.part < eps()[state.ep].parts.length) { read(); paint(); return; }
  const ep = state.ep;
  state.part = 0; award(10, `podcast-${ep}`);
  if (!mine().done.includes(ep)) mine().done.push(ep);
  delete mine().pos[ep]; save();
  if (sleep.mode === 'end') { sleep.set('0'); halt(); } else if (ep + 1 < eps().length) playLesson(ep + 1); else halt();
}
/** Stop the voice and keep the place. */
function halt() { state.playing = sounding = false; turn++; stopSpeaking(); keepPlace(); paint(); }
const start = () => { state.playing = true; read(); paint(); };
const toggle = () => (state.playing ? halt() : start());
/** Play episode i from where it was left. */
export function playLesson(i) {
  if (i !== state.ep) { keepPlace(); restore(i); }
  start(); keepPlace();
}
const pick = (i) => (i === state.ep ? toggle() : playLesson(i));
/** Move to a second of the episode. Paused stays paused. */
function goTo(sec) {
  const to = locate(lengths(), Math.max(0, sec)), same = to.part === state.part;
  Object.assign(state, to);
  if (state.playing && !(same && sounding && seekTo(to.at))) read();
  keepPlace(); paint();
}
const jump = (d) => { const lens = lengths(), t = now() + d; if (t >= sum(lens) && d > 0) return goTo(sum(lens) - 1); return goTo(t); };
function previous() {
  const to = back(state.ep, now());
  if (to.restart) goTo(0); else if (state.playing) playLesson(to.ep); else { keepPlace(); restore(to.ep); keepPlace(); paint(); }
}
function following() {
  if (state.ep + 1 >= eps().length) return;
  if (state.playing) playLesson(state.ep + 1); else { keepPlace(); restore(state.ep + 1); keepPlace(); paint(); }
}

// ---- Sleep timer: stops the voice and the focus sounds.
const sleep = {
  mode: '0', id: 0,
  set(v) {
    clearTimeout(sleep.id); sleep.mode = v;
    if (+v) sleep.id = setTimeout(() => { sleep.set('0'); if (state.playing) halt(); stopSounds(); }, v * 60000);
    const s = dock?.querySelector('.pl-sleep'); if (s) { s.value = v; s.parentElement.classList.toggle('set', v !== '0'); }
  },
};

// ---- Lock screen, headset and keyboard media keys.
const KEYS = { play: () => { if (!state.playing) start(); }, pause: () => { if (state.playing) halt(); }, previoustrack: previous, nexttrack: following, seekbackward: (d) => jump(-(d.seekOffset || 15)), seekforward: (d) => jump(d.seekOffset || 15), seekto: (d) => goTo(d.seekTo) };
const media = (on) => { if ('mediaSession' in navigator) for (const [k, f] of Object.entries(KEYS)) try { navigator.mediaSession.setActionHandler(k, on ? f : null); } catch { /* not on this browser */ } };
function tellSystem() {
  if (!('mediaSession' in navigator) || !dock) return;
  const m = navigator.mediaSession, e = eps()[state.ep], line = `${e.chapters[state.part]}|${e.title}`;
  if (state.playing && tellSystem.line !== line) { tellSystem.line = line; m.metadata = new MediaMetadata({ title: e.chapters[state.part], artist: e.title, album: 'AI Classroom', artwork: [{ src: new URL('favicon.svg', document.baseURI).href, sizes: 'any', type: 'image/svg+xml' }] }); }
  m.playbackState = state.playing ? 'playing' : tellSystem.line ? 'paused' : 'none';
  const duration = sum(lengths());
  try { m.setPositionState({ duration, position: Math.min(now(), duration), playbackRate: book.rate }); } catch { /* older browser */ }
}

// ---- Drawing. put() writes only what changed: time is painted four times a second.
const put = (el, vi) => { const s = tr(vi); if (el && el.textContent !== s) el.textContent = s; };
const attr = (el, k, v) => { if (el && el.getAttribute(k) !== v) el.setAttribute(k, v); };
// One small drawing per lesson: overlapping events, a table of values, the bell, a sample, an interval, a tail, two bells.
const BELL = 'M4 34C14 34 15 12 24 12S34 34 44 34';
const ART = ['<circle cx="19" cy="24" r="11"/><circle cx="29" cy="24" r="11"/>', '<path d="M11 36V26M20 36V14M29 36V19M38 36V30"/>', `<path d="${BELL}"/>`,
  '<circle cx="14" cy="16" r="3"/><circle cx="33" cy="13" r="3"/><circle cx="24" cy="25" r="3"/><circle cx="13" cy="34" r="3"/><circle cx="35" cy="33" r="3"/>',
  '<path d="M9 24h30M9 17v14M39 17v14"/><circle cx="24" cy="24" r="3"/>', `<path d="${BELL}M34 27v7M38 32v2"/>`, '<path d="M4 34C12 34 12 14 19 14S26 34 34 34M14 34C22 34 22 20 29 20S36 34 44 34"/>'];
const cover = (ep) => h('span.cov', { 'aria-hidden': 'true', style: `--c:var(--c${ep + 1})`, html: `<svg viewBox="0 0 48 48">${ART[ep]}</svg>` });

/** The episodes as a track list; the one playing opens its chapters. */
function trackList() {
  return h('ol.tracks', {}, eps().map((e, i) => h('li.ep', { 'data-ep': i, style: `--c:var(--c${i + 1})` },
    h('button.tr-go', { type: 'button', onclick: () => pick(i) },
      h('span.tr-n', { 'aria-hidden': 'true' }, h('span.tr-no', {}, String(i + 1)), icon('play'), icon('pause'), h('span.eq', {}, h('i'), h('i'), h('i'))),
      cover(i), h('span.tr-t', {}, h('b', {}, e.title), h('small.tr-s')), h('span.tr-len')),
    h('ol.chaps', { 'aria-label': 'Các phần của bài' }, e.chapters.map((c, j) => h('li', {}, h('button.chap', { type: 'button', 'data-part': j, onclick: () => { goTo(sum(lengths(i).slice(0, j))); if (!state.playing) start(); } }, h('span', {}, c), h('span.chap-t'))))))));
}
/** The written words of the episode; a click on a sentence plays from it. */
function transcript() {
  let from = 0;
  const lens = lengths();
  return h('div.words', { onclick: (e) => { const s = e.target.closest('.sen'); if (s && !String(getSelection())) { goTo(Math.max(+s.dataset.from, s.dataset.at - 0.6)); if (!state.playing) start(); } } },
    eps()[state.ep].parts.map((text, j) => {
      const start0 = from; from += lens[j];
      return h('section', {}, h('button.chap', { type: 'button', 'data-part': j, onclick: () => { goTo(start0); if (!state.playing) start(); } }, h('span', {}, eps()[state.ep].chapters[j]), h('span.chap-t')),
        h('p', {}, sentences(text, lens[j]).flatMap(({ s, at }) => [h('span.sen', { 'data-at': (start0 + at).toFixed(1), 'data-from': start0.toFixed(1) }, s), ' '])));
    }));
}

let dock = null, view = null, last = 'list', drawn = '', dragging = false, touched = 0; // view: the open panel, or null
const phone = typeof matchMedia === 'function' ? matchMedia('(max-width: 860px)') : { matches: false, addEventListener() {}, removeEventListener() {} };
const VIEWS = { list: 'Danh sách bài', read: 'Lời đọc', sound: 'Âm nền tập trung' };

function drawView(force) {
  const key = view && [view, podLang(), view === 'read' ? state.ep : ''].join();
  if (!force && key === drawn) return;
  drawn = key;
  dock.querySelector('.pl-view').replaceChildren(...(view === 'list' ? [trackList()] : view === 'read' ? [transcript()] : view === 'sound' ? [soundPads()] : []));
}
/** Open a panel (list, transcript, sounds) or close it. On a phone the dock then fills the screen. */
function show(v) {
  const was = view;
  view = v; if (v) last = v;
  const full = Boolean(v) && phone.matches;
  dock.classList.toggle('open', Boolean(v)); document.documentElement.classList.toggle('pl-full', full);
  document.querySelectorAll('.app, .vc').forEach((x) => { x.inert = full; });
  dock.querySelector('.pl-panel').hidden = !v;
  put(dock.querySelector('.pl-panel h2'), VIEWS[last]);
  dock.querySelectorAll('[data-view]').forEach((b) => attr(b, 'aria-pressed', String(b.dataset.view === v)));
  attr(dock.querySelector('.pl-now'), 'aria-expanded', String(Boolean(v)));
  touched = 0; drawView(); paint();
  if (v && !was) dock.querySelector('.pl-close').focus({ preventScroll: true }); else if (!v && was) dock.querySelector('.pl-now').focus({ preventScroll: true });
}
const resized = () => { if (view) show(view); };

function paintTime() {
  if (!dock) return;
  const lens = lengths(), total = sum(lens), bar = dock.querySelector('.pl-seek');
  bar.max = Math.round(total);
  if (!dragging) bar.value = now();
  const sec = +bar.value, times = [clock(sec), clock(total)], { part } = locate(lens, sec), e = eps()[state.ep];
  dock.querySelectorAll('.pl-time').forEach((x, i) => put(x, times[i]));
  attr(bar, 'aria-valuetext', `${times.join(' / ')}, ${e.chapters[part]}`);
  let from = 0;
  dock.querySelectorAll('.pl-segs i').forEach((x, j) => { x.style.flexGrow = lens[j]; x.style.setProperty('--f', Math.max(0, Math.min(1, (sec - from) / lens[j])).toFixed(4)); from += lens[j]; });
  if (dragging) tip(sec / total);
  const chapter = now() > 1 || state.playing ? e.chapters[part] : 'Podcast từng bài';
  put(dock.querySelector('.pl-sub'), chapter);
  for (const li of document.querySelectorAll(`.ep[data-ep="${state.ep}"]`)) put(li.querySelector('.tr-s'), status(state.ep));
  followWords();
}
/** The line under a title: how much is left, or that it was finished. */
function status(ep) {
  const at = place(ep);
  if (at > 1) return `Còn ${clock(Math.max(0, sum(lengths(ep)) - at))}`;
  return mine().done.includes(ep) ? 'Đã nghe' : `${eps()[ep].parts.length} phần`;
}
function followWords() {
  if (view !== 'read') return;
  const all = [...dock.querySelectorAll('.sen')], sec = now() + 0.05, cur = now() > 1 || state.playing ? all.findLast((s) => +s.dataset.at <= sec) : null;
  if (cur?.classList.contains('on')) return;
  all.forEach((s) => s.classList.toggle('on', s === cur));
  if (!cur || Date.now() - touched < 4000) return; // the student is scrolling: leave the page where it is
  const box = dock.querySelector('.pl-view'), a = cur.getBoundingClientRect(), b = box.getBoundingClientRect();
  box.scrollTo({ top: box.scrollTop + a.top - b.top - box.clientHeight / 3, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
function paint() {
  if (!dock) return;
  const { ep, part, playing } = state, e = eps()[ep], go = dock.querySelector('.pl-play');
  drawView();
  dock.classList.toggle('on', sounding); dock.style.setProperty('--c', `var(--c${ep + 1})`);
  put(dock.querySelector('.pl-title'), e.title);
  if (dock.dataset.ep !== String(ep)) { dock.dataset.ep = ep; dock.querySelector('.pl-now .cov').replaceWith(cover(ep)); dock.querySelector('.pl-segs').replaceChildren(...e.parts.map(() => h('i'))); }
  if (go.dataset.on !== String(playing)) { go.dataset.on = playing; go.replaceChildren(icon(playing ? 'pause' : 'play')); }
  attr(go, 'aria-label', tr(playing ? 'Tạm dừng podcast' : 'Phát podcast'));
  dock.querySelector('.pl-next').disabled = ep + 1 >= eps().length;
  for (const li of document.querySelectorAll('.ep')) {
    const i = +li.dataset.ep, here = i === ep, lens = lengths(i);
    li.classList.toggle('cur', here); li.classList.toggle('playing', here && playing);
    attr(li.firstChild, 'aria-current', String(here));
    put(li.querySelector('.tr-s'), status(i)); put(li.querySelector('.tr-len'), clock(sum(lens)));
    li.querySelector('.chaps').hidden = !here;
    li.querySelectorAll('.chap').forEach((b, j) => { put(b.lastChild, clock(sum(lens.slice(0, j)))); attr(b, 'aria-current', String(here && j === part && now() > 1)); });
  }
  dock.querySelectorAll('.words .chap').forEach((b, j) => put(b.lastChild, clock(sum(lengths().slice(0, j)))));
  document.querySelectorAll('.pod-go').forEach((b) => { if (b.dataset.on !== String(playing)) { b.dataset.on = playing; b.firstChild.replaceWith(icon(playing ? 'pause' : 'play')); } put(b.lastChild, playing ? 'Tạm dừng' : now() > 1 ? 'Nghe tiếp' : 'Phát podcast'); });
  paintTime(); tellSystem();
}

/** The small label over the bar: the time and the chapter under the pointer. */
function tip(frac) {
  const lens = lengths(), t = Math.max(0, Math.min(1, frac)), sec = t * sum(lens), el = dock.querySelector('.pl-tip');
  el.hidden = false; el.style.setProperty('--x', t);
  put(el, `${clock(sec)} · ${eps()[state.ep].chapters[locate(lens, sec).part]}`);
}
/** The student let go of the bar: go there. */
function drop(e) {
  if (!dragging) return;
  dragging = false; goTo(+e.target.value);
  if (e.type !== 'change') dock.querySelector('.pl-tip').hidden = true;
}
const ARROWS = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5 };

function makeDock() {
  const btn = (cls, name, id, onclick) => h(`button.${cls}`, { type: 'button', 'aria-label': name, title: name, onclick }, icon(id));
  const choice = (cls, name, id, opts, value, onchange) => { const s = h(`select.${cls}`, { 'aria-label': name, title: name, onchange }, opts.map(([v, t]) => h('option', { value: v }, t))); s.value = value; return h('label.pl-choice', {}, id ? icon(id) : '', s); };
  const seek = h('input.pl-seek', { type: 'range', min: 0, step: 1, value: 0, 'aria-label': 'Tiến độ bài nghe', oninput: () => { dragging = true; paintTime(); }, onchange: drop, onpointerup: drop, onpointercancel: drop, onblur: drop,
    onkeydown: (e) => { if (ARROWS[e.key]) { e.preventDefault(); jump(ARROWS[e.key]); } } });
  const track = h('div.pl-track', { onpointermove: (e) => { if (e.pointerType !== 'mouse' || dragging) return; const r = seek.getBoundingClientRect(); tip((e.clientX - r.left - 7) / (r.width - 14)); }, onpointerleave: () => { if (!dragging) track.querySelector('.pl-tip').hidden = true; } },
    h('span.pl-segs', { 'aria-hidden': 'true' }), seek, h('span.pl-tip', { hidden: true, 'aria-hidden': 'true' }));
  const tab = (v, id) => h('button.pl-tab', { type: 'button', 'data-view': v, 'aria-label': VIEWS[v], title: VIEWS[v], 'aria-pressed': 'false', onclick: () => show(view === v && !phone.matches ? null : v) }, icon(id), h('span', {}, VIEWS[v]));
  const el = h('section.player', { 'aria-label': 'Máy phát', onkeydown: (e) => { if (e.key === 'Escape' && view) { e.stopPropagation(); show(null); } } },
    h('button.pl-now', { type: 'button', 'aria-expanded': 'false', title: 'Mở máy phát', onclick: () => show(view ? null : last) }, h('span.cov'), h('span.pl-text', {}, h('b.pl-title'), h('small.pl-sub'))),
    h('div.pl-ctrl', { role: 'group', 'aria-label': 'Điều khiển phát' },
      btn('pl-prev', 'Bài trước hoặc nghe lại từ đầu', 'prev', previous), btn('pl-back', 'Lùi 15 giây', 'back15', () => jump(-15)),
      h('button.pl-play', { type: 'button', onclick: toggle }),
      btn('pl-fwd', 'Tới 15 giây', 'fwd15', () => jump(15)), btn('pl-next', 'Bài tiếp theo', 'skip', following)),
    h('div.pl-bar', {}, h('span.pl-time'), track, h('span.pl-time')),
    h('div.pl-side', {},
      tab('list', 'queue'), tab('read', 'file'), tab('sound', 'music'),
      choice('pl-rate', 'Tốc độ đọc', '', SPEEDS.map((x) => [x, `${String(x).replace('.', ',')}×`]), book.rate, (e) => { book.rate = +e.target.value; setRate(book.rate); save(); tellSystem(); }),
      choice('pl-sleep', 'Hẹn giờ tắt', 'moon', [['0', 'Tắt hẹn giờ'], ['end', 'Hết bài này'], ['5', '5 phút'], ['15', '15 phút'], ['30', '30 phút'], ['60', '60 phút']], sleep.mode, (e) => sleep.set(e.target.value))),
    h('div.pl-panel', { hidden: true }, h('header', {}, h('h2'), btn('pl-close', 'Thu gọn máy phát', 'down', () => show(null))),
      h('div.pl-view', { onwheel: () => { touched = Date.now(); }, ontouchmove: () => { touched = Date.now(); } })));
  return el;
}

/** The podcast on the mode's home page: play or resume, then every episode. */
export function podcastPage() {
  const list = h('div.pod-list', {}, trackList());
  const relang = () => { if (list.isConnected) { list.replaceChildren(trackList()); paint(); } else removeEventListener('langchange', relang); };
  addEventListener('langchange', relang);
  queueMicrotask(paint);
  return h('div.pod', {}, h('button.btn.btn-primary.pod-go', { type: 'button', 'data-on': 'false', onclick: toggle }, icon('play'), h('span')), list);
}

export function global() {
  dock = makeDock(); drawn = ''; view = null; restore(book.ep);
  document.body.append(dock); document.body.classList.add('has-player');
  media(true); paint();
  loadReady().then(() => { if (dock && !state.playing) restore(state.ep); paint(); drawView(true); }); // the real lengths
  let lang = podLang();
  // EN/VI switch: stop the old language, show the new one where it was left.
  const relang = () => { if (podLang() === lang) return; lang = podLang(); if (state.playing) { state.playing = sounding = false; turn++; stopSpeaking(); } restore(state.ep); dock.querySelector('.pl-tip').hidden = true; drawView(true); paint(); };
  const leave = () => { if (now() > 1) keepPlace(); };
  const hero = (e) => { if (!state.playing && e.target.closest('.desk-hero a[href$="cong-cu=podcast"]')) start(); }; // «Phát podcast» plays
  addEventListener('langchange', relang); addEventListener('pagehide', leave); addEventListener('click', hero); phone.addEventListener('change', resized);
  return () => {
    if (view) show(null);
    removeEventListener('langchange', relang); removeEventListener('pagehide', leave); removeEventListener('click', hero); phone.removeEventListener('change', resized);
    if (state.playing) halt(); sleep.set('0'); stopSounds(); media(false); tellSystem.line = '';
    if ('mediaSession' in navigator) { navigator.mediaSession.metadata = null; navigator.mediaSession.playbackState = 'none'; }
    dock?.remove(); dock = null; document.body.classList.remove('has-player');
  };
}
