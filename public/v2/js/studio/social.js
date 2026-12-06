// Chế độ Tương tác xã hội: a live feed of the forum next to every page, study rooms, quick polls and a weekly quiz
// challenge with a leaderboard. All of it is built on the site's forum (shared with the main site), so the people,
// votes and scores are real; nothing is posted without the student pressing a button.
import { h, rich, run, toast } from '../ui.js';
import { api, keep } from '../views/forum.js';
import { award } from '../progress.js';
import { tool, field, fill } from './kit.js';

const TOPIC = 'Hỏi đáp chung';
const ROOM = '[Phòng học]', POLL = '[Bình chọn]', DUEL = '[Thách đấu]';
const NAME_KEY = 'xstk.forum.name';
const myName = () => { try { return JSON.parse(localStorage.getItem(NAME_KEY)) || ''; } catch { return ''; } };
const saveName = (n) => { try { localStorage.setItem(NAME_KEY, JSON.stringify(n.trim())); } catch { /* private mode */ } };
const hhmm = (t) => new Date(t).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
const nameField = () => field('Tên hiển thị', { value: myName(), maxlength: 40, inputmode: 'text', placeholder: 'Ẩn danh' });

async function threads() { return (await api('?topic=')).threads || []; }

// ---- Live feed: the newest threads, refreshed every 30 s while the page is visible.
function feed(id = 'dong-thao-luan') {
  const list = h('ol.feed', { 'aria-live': 'polite' });
  const stamp = h('small.muted');
  let timer = 0;
  const load = async () => {
    if (!list.isConnected && timer) { clearInterval(timer); return; }
    if (document.hidden) return;
    try {
      const t = await threads();
      list.replaceChildren(...(t.length ? t.slice(0, 8).map((x) => h('li', {}, h('a', { href: `#dien-dan?id=${x.id}` }, h('b', {}, x.title), h('small', {}, `${x.author} · ${x.replies} trả lời · ${hhmm(x.last)}`)))) : [h('li.muted', {}, 'Chưa có bài viết. Hãy mở đầu cuộc thảo luận.')]));
      stamp.textContent = `Cập nhật ${hhmm(Date.now())}`;
    } catch (e) { list.replaceChildren(h('li.error', { role: 'alert' }, e.message)); }
  };
  load(); timer = setInterval(load, 30000);
  return tool(id, 'Đang thảo luận', '', h('p.live', {}, h('span.live-dot', { 'aria-hidden': 'true' }), 'Trực tiếp từ diễn đàn ', stamp), list,
    h('a.btn.btn-ghost', { href: '#dien-dan' }, 'Mở diễn đàn'));
}

// ---- Study rooms: a forum thread titled «[Phòng học] …»; members reply to check in and ask each other.
function rooms() {
  const listBox = h('div'), msg = h('div');
  const nm = field('Tên phòng', { inputmode: 'text', maxlength: 100, placeholder: 'Ví dụ: Ôn Bài 5 tối thứ Năm' }), who = nameField();
  const b = h('button.btn.btn-primary', { type: 'button' }, 'Mở phòng');
  const load = () => fill(listBox, async () => {
    const r = (await threads()).filter((t) => t.title.startsWith(ROOM)).slice(0, 6);
    return r.length ? h('ul.rooms', {}, r.map((t) => h('li', {}, h('a', { href: `#dien-dan?id=${t.id}` }, t.title.slice(ROOM.length).trim()), h('small', {}, `${t.replies} lượt vào · ${hhmm(t.last)}`)))) : h('p.muted', {}, 'Chưa có phòng nào. Mở phòng đầu tiên.');
  }, 'Đang tải phòng…');
  b.onclick = () => run(b, msg, async () => {
    const name = nm.input.value.trim();
    if (name.length < 3) throw new Error('Đặt tên phòng ít nhất 3 kí tự.');
    saveName(who.input.value);
    const r = await api('', { title: `${ROOM} ${name}`, topic: TOPIC, author: who.input.value, body: `Phòng học nhóm: ${name}.\nVào phòng thì trả lời một dòng (đang học phần nào), rồi hỏi đáp nhau ngay trong chủ đề này.` });
    keep('thread', r.id, r.token);
    location.hash = `dien-dan?id=${r.id}`;
    return [];
  }, 'Đang mở phòng…');
  load();
  return tool('phong-hoc', 'Phòng học nhóm', 'Học cùng nhau: mỗi phòng là một chủ đề trên diễn đàn, ai cũng vào được.', listBox,
    h('details.new-room', {}, h('summary', {}, 'Mở phòng mới'), h('div.stack', {}, nm.el, who.el, h('div.btn-row', {}, b), msg)));
}

// ---- Quick polls: «[Bình chọn] question», options "A. …" in the body, votes are replies "Bình chọn: A".
export const parsePoll = (body) => [...String(body).matchAll(/^([A-D])\. (.+)$/gm)].map((m) => [m[1], m[2]]);
export const countVotes = (replies) => replies.reduce((c, r) => { const m = String(r.body).match(/^Bình chọn: ([A-D])\b/); if (m) c[m[1]] = (c[m[1]] || 0) + 1; return c; }, {});
const VOTED = 'xstk.v2.voted';
const voted = () => { try { return JSON.parse(localStorage.getItem(VOTED)) || {}; } catch { return {}; } };
function polls() {
  const box = h('div', { 'aria-live': 'polite' }), msg = h('div');
  const show = () => fill(box, async () => {
    const p = (await threads()).find((t) => t.title.startsWith(POLL));
    if (!p) return h('p.muted', {}, 'Chưa có cuộc thăm dò nào.');
    const { thread: t, replies } = await api(`/${p.id}`);
    const opts = parsePoll(t.body), votes = countVotes(replies), total = Object.values(votes).reduce((a, b) => a + b, 0);
    const mine = voted()[t.id];
    return h('div.poll', {}, h('h3', {}, t.title.slice(POLL.length).trim()),
      h('ul.poll-opts', {}, opts.map(([k, text]) => {
        const n = votes[k] || 0, pct = total ? Math.round((n / total) * 100) : 0;
        return h('li', {}, h('button.poll-opt', { type: 'button', disabled: Boolean(mine), 'aria-pressed': String(mine === k), style: `--pct:${pct}%`, onclick: async (e) => {
          e.currentTarget.disabled = true;
          try { const r = await api(`/${t.id}/reply`, { body: `Bình chọn: ${k}`, author: myName() }); keep('reply', r.id, r.token); localStorage.setItem(VOTED, JSON.stringify({ ...voted(), [t.id]: k })); show(); }
          catch (err) { toast(err.message); e.currentTarget.disabled = false; }
        } }, h('span', {}, `${k}. ${text}`), h('b', {}, `${pct}%`)));
      })),
      h('p.muted', {}, `${total} phiếu${mine ? ` · bạn chọn ${mine}` : ''}. `, h('a', { href: `#dien-dan?id=${t.id}` }, 'Xem thảo luận')));
  }, 'Đang tải thăm dò…');
  const q = field('Câu hỏi', { inputmode: 'text', maxlength: 140 });
  const opts = ['A', 'B', 'C', 'D'].map((k) => field(`Phương án ${k}${k > 'B' ? ' (không bắt buộc)' : ''}`, { inputmode: 'text', maxlength: 80 }));
  const b = h('button.btn.btn-primary', { type: 'button' }, 'Đăng thăm dò');
  b.onclick = () => run(b, msg, async () => {
    const filled = opts.map((o, i) => ['ABCD'[i], o.input.value.trim()]).filter(([, t]) => t);
    if (q.input.value.trim().length < 4) throw new Error('Câu hỏi cần ít nhất 4 kí tự.');
    if (filled.length < 2) throw new Error('Cần ít nhất 2 phương án.');
    const r = await api('', { title: `${POLL} ${q.input.value.trim()}`, topic: TOPIC, author: myName(), body: filled.map(([k, t], i) => `${'ABCD'[i]}. ${t}`).join('\n') });
    keep('thread', r.id, r.token);
    show();
    return h('p', {}, 'Đã đăng.');
  }, 'Đang đăng…');
  show();
  return tool('tham-do', 'Thăm dò nhanh', 'Cuộc thăm dò mới nhất của cả lớp. Mỗi trình duyệt bầu một lần.', box,
    h('details', {}, h('summary', {}, 'Tạo thăm dò'), h('div.stack', {}, q.el, ...opts.map((o) => o.el), h('div.btn-row', {}, b), msg)));
}

// ---- Weekly quiz challenge: 5 questions, timed; the score can be posted to this week's thread.
export const DUEL_Q = [
  [String.raw`$P(A)=0{,}3$, $P(B)=0{,}5$, A và B độc lập. $P(A.B)=?$`, ['0,8', '0,15', '0,2', '0,65'], 1],
  [String.raw`$X\sim B(10;\ 0{,}2)$. $E(X)=?$`, ['1,6', '0,2', '8', '2'], 3],
  [String.raw`$X\sim P(3)$. $Var(X)=?$`, ['9', '√3', '3', '1/3'], 2],
  [String.raw`Độ tin cậy 95% thì $z_{\alpha/2}=?$`, ['1,65', '1,96', '2,58', '0,95'], 1],
  [String.raw`$n=16$, chưa biết $\sigma$, tổng thể chuẩn. Ước lượng trung bình dùng:`, ['Phân phối chuẩn z', 'Student t(15)', 'Student t(16)', 'Khi bình phương χ²(15)'], 1],
];
export function weekTitle(now = new Date()) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); // Monday
  return `${DUEL} Tuần ${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}
export const parseScores = (replies) => replies.map((r) => { const m = String(r.body).match(/^Điểm: (\d)\/5 · (\d+) giây/); return m && { who: r.author, score: +m[1], sec: +m[2] }; })
  .filter(Boolean).sort((a, b) => b.score - a.score || a.sec - b.sec);
function duel() {
  const stage = h('div.duel'), board = h('div.board-box', { 'aria-live': 'polite' });
  const findWeek = async () => (await threads()).find((t) => t.title === weekTitle());
  const showBoard = () => fill(board, async () => {
    const w = await findWeek();
    if (!w) return h('p.muted', {}, 'Tuần này chưa ai đăng điểm.');
    const s = parseScores((await api(`/${w.id}`)).replies).slice(0, 10);
    return h('ol.leader', {}, s.map((x) => h('li', {}, h('span', {}, x.who), h('b', {}, `${x.score}/5`), h('small', {}, `${x.sec} giây`))));
  }, 'Đang tải bảng xếp hạng…');
  const start = () => {
    let i = 0, score = 0;
    const t0 = Date.now();
    const ask = () => {
      if (i >= DUEL_Q.length) return done();
      const [q, opts, ans] = DUEL_Q[i];
      stage.replaceChildren(h('p.duel-n', {}, `Câu ${i + 1}/5`), rich(q, 'p'), h('div.duel-opts', {}, opts.map((o, k) => h('button.btn.btn-ghost', { type: 'button', onclick: () => { if (k === ans) score++; i++; ask(); } }, o))));
      stage.querySelector('.duel-opts button').focus();
    };
    const done = () => {
      const sec = Math.round((Date.now() - t0) / 1000);
      award(score * 4, 'thach-dau');
      const who = nameField(), msg = h('div');
      const b = h('button.btn.btn-primary', { type: 'button' }, 'Đăng điểm lên bảng xếp hạng');
      b.onclick = () => run(b, msg, async () => {
        saveName(who.input.value);
        let w = await findWeek();
        if (!w) { const r = await api('', { title: weekTitle(), topic: TOPIC, author: who.input.value, body: 'Thách đấu quiz 5 câu của tuần. Mỗi trả lời là một lượt điểm.' }); keep('thread', r.id, r.token); w = { id: r.id }; }
        const r = await api(`/${w.id}/reply`, { body: `Điểm: ${score}/5 · ${sec} giây`, author: who.input.value });
        keep('reply', r.id, r.token);
        showBoard();
        return h('p', {}, 'Đã đăng điểm.');
      }, 'Đang đăng…');
      stage.replaceChildren(h('p.duel-score', {}, `${score}/5 trong ${sec} giây`), who.el, h('div.btn-row', {}, b, h('button.btn.btn-ghost', { type: 'button', onclick: start }, 'Chơi lại')), msg);
    };
    ask();
  };
  stage.append(h('button.btn.btn-primary', { type: 'button', onclick: start }, 'Bắt đầu thách đấu'));
  showBoard();
  return tool('thach-dau', 'Thách đấu quiz', '5 câu, tính giờ. Đăng điểm để lên bảng xếp hạng của tuần (không bắt buộc).', stage, h('h3', {}, 'Bảng xếp hạng tuần này'), board);
}

export function home(root) { root.append(h('div.social-grid', {}, h('div.stack', {}, duel(), polls(), rooms()), feed())); }
export function side(el) { el.append(feed('dong-thao-luan-side')); }
