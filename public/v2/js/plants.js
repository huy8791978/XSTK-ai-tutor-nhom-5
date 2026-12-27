// The plants of the Thiên nhiên mode, drawn on a canvas. Every branch, leaf and petal is placed by a seeded random
// draw, so one seed always gives the same plant and each stage (0 = a seed … 9 = fully grown) has more of it.
// grow() is plain arithmetic (tested without a browser); show() paints it; plantPicker() lets the student choose.
import { h } from './ui.js';

/** [id, name] of every plant the student can choose: trees, then flowers. */
export const KINDS = [
  ['xanh', 'Cây xanh'], ['phuong', 'Phượng vĩ'], ['anh-dao', 'Hoa anh đào'], ['mai', 'Hoa mai'], ['lieu', 'Cây liễu'], ['thong', 'Cây thông'], ['dua', 'Cây dừa'],
  ['huong-duong', 'Hướng dương'], ['sen', 'Hoa sen'], ['hong', 'Hoa hồng'], ['tulip', 'Hoa tulip'], ['cuc', 'Hoa cúc'],
];
export const TOP = 9; // the last stage
const KEY = 'xstk.v2.tree.kind';
export const getKind = () => { try { const k = localStorage.getItem(KEY); return KINDS.some(([id]) => id === k) ? k : 'xanh'; } catch { return 'xanh'; } };
export function setKind(k) {
  try { localStorage.setItem(KEY, k); } catch { /* private mode: this page only */ }
  dispatchEvent(new CustomEvent('treekind', { detail: k }));
}

// ---- Arithmetic
const GOLD = Math.PI * (3 - Math.sqrt(5)), { sin, cos, max, min, hypot, atan2, PI } = Math;
function seeded(str) { let s = 7; for (const c of str) s = (s * 31 + c.charCodeAt(0)) >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32); }
const unit = (v) => { const l = hypot(...v) || 1; return v.map((x) => x / l); };
/** v turned by `angle` away from itself, towards `roll` around it. */
function tilt(v, angle, roll) {
  const u = unit(Math.abs(v[1]) < 0.95 ? [v[2], 0, -v[0]] : [1, 0, 0]), w = [v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]];
  return unit(v.map((x, i) => x * cos(angle) + (u[i] * cos(roll) + w[i] * sin(roll)) * sin(angle)));
}
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, t) => { const [x, y] = [hex(a), hex(b)]; return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`; };
/** Six shades from shadow through the plant's own colour to sunlight; pick one with a light value 0…1. */
const ramp = (dark, mid, light) => [0, 0.5, 1].flatMap((t) => [mix(dark, mid, t)]).concat([0.35, 0.7, 1].map((t) => mix(mid, light, t)));
const shade = (r, l) => r[max(0, min(5, Math.floor(l * 6)))];

// ---- Woody plants. Lengths are in arbitrary units (the result is fitted to the frame), y points up, z to the viewer.
const WOOD = {
  xanh: { depth: 5, kids: 2.5, spread: 0.55, shrink: 0.78, lift: 0.05, wob: 0.2, trunk: 40, r: 6.5, bark: ['#4B3524', '#9A7452'], shape: 'leaf', leaf: 6, n: 2800, puff: 12, wide: 1.05, cols: ramp('#1E4A26', '#3F8A3A', '#B9D86A') },
  phuong: { depth: 5, kids: 2.6, spread: 0.62, shrink: 0.8, lift: 0.03, wob: 0.24, trunk: 46, r: 7.5, bark: ['#55473C', '#A8968A'], shape: 'fern', leaf: 14, n: 850, puff: 10, wide: 1.3, cols: ramp('#1F5130', '#46924A', '#A6D06C'), bloom: 'flame', size: 7, blooms: 1900, petals: ramp('#8E1412', '#DB2B1E', '#FF8A4C') },
  'anh-dao': { depth: 5, kids: 2.5, spread: 0.6, shrink: 0.8, lift: 0.02, wob: 0.3, trunk: 32, r: 6, bark: ['#3B2A2C', '#8A6A66'], shape: 'leaf', leaf: 5, n: 90, puff: 8.5, wide: 1.2, cols: ramp('#7A4A3A', '#A8694C', '#D9A06B'), bloom: 'cherry', size: 5.6, blooms: 1700, petals: ramp('#C96A8C', '#F2A9C1', '#FFF0F4') },
  mai: { depth: 5, kids: 2.2, spread: 0.62, shrink: 0.8, lift: 0.04, wob: 0.55, trunk: 30, r: 4.8, bark: ['#3E3026', '#8D7159'], shape: 'leaf', leaf: 6, n: 200, puff: 6, wide: 1.1, cols: ramp('#4F7A2A', '#86B23E', '#CFE08A'), bloom: 'apricot', size: 6.6, blooms: 520, petals: ramp('#C98A00', '#F6C416', '#FFF0A0') },
};
function woody(add, kind, stage, rnd, detail) {
  const o = WOOD[kind], depth = min(o.depth, 1 + Math.ceil(stage / 2)), tips = [];
  const branch = (p, dir, len, r, d, t) => {
    const pts = [[...p, r]], N = 5, end = r * (d ? 0.72 : 0.35);
    let q = p, v = dir;
    for (let i = 1; i <= N; i++) {
      v = unit([v[0] + (rnd() - 0.5) * o.wob, v[1] + (rnd() - 0.5) * o.wob + o.lift, v[2] + (rnd() - 0.5) * o.wob]);
      q = q.map((x, k) => x + (v[k] * len) / N);
      pts.push([...q, r + ((end - r) * i) / N]);
      if (d <= 1 && i > 2) tips.push([q, v, t + (i / N) * 0.8]);
    }
    if (!t) pts[0][3] *= 1.45; // the foot of the trunk
    add.limb(pts, t, t + 0.9, o.bark);
    if (!d) return;
    const k = Math.floor(o.kids + rnd()), roll = rnd() * 2 * PI;
    for (let j = 0; j < k; j++) branch(q, tilt(v, o.spread * (0.6 + rnd() * 0.7), roll + (j * 2 * PI) / k + rnd() * 0.6), len * o.shrink * (0.8 + rnd() * 0.35), end * (k > 2 ? 0.74 : 0.82), d - 1, t + 0.85);
    if (d >= 3 && rnd() < 0.7) { const m = pts[3]; branch(m.slice(0, 3), tilt(v, 0.9, rnd() * 2 * PI), len * 0.7, m[3] * 0.5, d - 2, t + 0.6); } // a side shoot
  };
  branch([0, 0, 0], unit([(rnd() - 0.5) * 0.25, 1, 0]), o.trunk, o.r, depth, 0);
  // The crown: leaves scattered round the twigs, lit from the upper left.
  const mid = [0, 1, 2].map((i) => tips.reduce((a, [p]) => a + p[i], 0) / tips.length), size = max(...tips.map(([p]) => hypot(...p.map((x, i) => x - mid[i])))) + 1;
  const scatter = (n, shape, cols, big, puff, up) => {
    for (let i = 0; i < n; i++) {
      const [p, v, t] = tips[Math.floor(rnd() * tips.length)], a = rnd() * 2 * PI, e = rnd() * 2 - 1, s = Math.cbrt(rnd()) * puff, c = Math.sqrt(1 - e * e);
      const off = [cos(a) * c * s, e * s * 0.8 + up * puff, sin(a) * c * s], at = p.map((x, k) => x + off[k]);
      const far = at.map((x, k) => (x - mid[k]) / size), near = off.map((x) => x / puff);
      const l = 0.44 + 0.3 * (0.8 * far[1] - 0.5 * far[0] + 0.45 * far[2]) + 0.2 * (0.8 * near[1] - 0.5 * near[0] + 0.3 * near[2]) + (rnd() - 0.5) * 0.24;
      add.put(shape, at, big * (0.7 + rnd() * 0.6), { a: shape === 'fern' ? atan2(v[0] + near[0] * 1.4, -0.15 + near[1] * 0.5) : rnd() * 2 * PI, w: 0.7 + rnd() * 0.3, col: shade(cols, l), t: t + 0.7 + rnd() * 1.2 });
    }
  };
  const full = detail * (0.12 + 0.88 * (stage / TOP) ** 1.3), k = detail < 1 ? 1.6 : 1; // small pictures: fewer, larger leaves
  scatter(Math.ceil(o.n * full), o.shape, o.cols, o.leaf * k, o.puff, 0);
  if (o.bloom && stage >= 3) scatter(Math.ceil(o.blooms * full), o.bloom, o.petals, o.size * k, o.puff, kind === 'phuong' ? 0.45 : 0);
}

function willow(add, stage, rnd, detail) {
  const bark = ['#4A3D2C', '#97815F'], cols = ramp('#3C6424', '#7DA83A', '#DCE88A'), arms = 5 + stage, H = 80;
  add.limb([[0, 0, 0, 7.5], [2, 14, 0, 5], [-2, 42, 0, 4.4], [2, H * 0.85, 0, 3.4]], 0, 1, bark);
  for (let i = 0; i < arms; i++) {
    const a = i * GOLD, out = 26 + rnd() * 26, y0 = H * (0.55 + 0.3 * rnd()), top = H + 14 + rnd() * 26, z = sin(a) * out;
    const arch = [0, 0.3, 0.65, 1].map((u) => [cos(a) * out * u, y0 + (top - y0) * sin((u * PI) / 1.7), z * u, 3 * (1 - u * 0.75)]);
    add.limb(arch, 1, 2, bark);
    for (let j = 0; j < 26 * detail + 8; j++) { const q = 0.2 + rnd() * 0.85, m = min(2, Math.floor(q * 3)), p = arch[m].map((x, k) => x + (arch[m + 1][k] - x) * (q * 3 - m)); add.put('blade', [p[0] + (rnd() - 0.5) * 7, p[1] + rnd() * 5, p[2] + 2], 10, { a: (rnd() - 0.5) * 4.4, w: 0.6, col: shade(cols, 0.6 + rnd() * 0.4 - cos(a) * 0.15), t: 1.6 + q }); }
    const strands = Math.ceil((4 + stage) * (detail < 1 ? 0.7 : 1));
    for (let j = 0; j < strands; j++) {
      const u = 0.35 + (0.65 * (j + rnd())) / strands, s = min(2, Math.floor(u * 3)), f = u * 3 - s, at = arch[s].map((x, k) => x + (arch[min(3, s + 1)][k] - x) * f);
      const len = (at[1] - 8) * (0.55 + 0.4 * rnd()) * (0.45 + (0.55 * stage) / TOP), dx = (rnd() - 0.3) * 16 * Math.sign(cos(a)), dz = (rnd() - 0.5) * 14, line = [];
      for (let k = 0; k <= 6; k++) { const q = k / 6; line.push([at[0] + dx * Math.sqrt(q) + sin(q * 5 + j) * 1.2, at[1] - len * q ** 1.25 + 5 * sin(q * PI * 0.4), at[2] + dz * q, 0.7 * (1 - q * 0.6)]); }
      add.limb(line, 1.8, 3.2, ['#6B7F33', '#8FA64A']);
      const n = Math.ceil((len / 3.4) * (detail < 1 ? 0.45 : 1)), front = at[2] / 50;
      for (let k = 1; k < n; k++) {
        const q = (k / n) * 6, m = Math.floor(q), g = q - m, p = [0, 1, 2].map((d) => line[m][d] + (line[m + 1][d] - line[m][d]) * g), side = k % 2 ? 1 : -1;
        add.put('blade', p, (detail < 1 ? 13 : 8.5) * (0.8 + rnd() * 0.5), { a: PI + side * (0.35 + rnd() * 0.35), w: 0.55, col: shade(cols, 0.5 + front * 0.3 - (at[0] / 60) * 0.18 + (rnd() - 0.5) * 0.35 - 0.12 * (q / 6)), t: 2 + (q / 6) * 1.4 });
      }
    }
  }
}

function pine(add, stage, rnd, detail) {
  const H = 150, bark = ['#4A3222', '#94694A'], cols = ramp('#12382A', '#2C6B47', '#9CC98A'), rows = 7 + stage;
  add.limb([[0, 0, 0, 6], [1, H * 0.35, 0, 4.4], [-1, H * 0.7, 0, 2.4], [0, H, 0, 0.6]], 0, 1.6, bark);
  for (let i = 0; i < rows; i++) {
    const u = i / rows, y = H * (0.14 + 0.83 * u), reach = 50 * (1 - u) ** 0.9 + 3, n = detail < 1 ? 7 : 11;
    for (let j = 0; j < n; j++) {
      const a = (j / n) * 2 * PI + i * GOLD + rnd() * 0.3, len = reach * (0.82 + rnd() * 0.3), dir = [cos(a), sin(a)], t = 0.6 + u * 1.4;
      const at = (q) => [dir[0] * len * q, y - len * 0.42 * q + len * 0.22 * q * q, dir[1] * len * q];
      add.limb([[0, 1.2], [0.5, 0.8], [0.9, 0.3]].map(([q, r]) => { const p = at(q); return [p[0], p[1], p[2] - 14, r]; }), t, t + 0.6, bark); // behind its own needles
      const tufts = Math.ceil((len / 4.2) * (detail < 1 ? 0.6 : 1));
      for (let k = 1; k <= tufts; k++) {
        const q = k / tufts, p = at(q), l = 0.42 + dir[1] * 0.16 - dir[0] * 0.14 + q * 0.22 + (rnd() - 0.5) * 0.22;
        for (const s of [-1, 0, 1]) add.put('needles', [p[0], p[1] + rnd() * 1.5, p[2]], 11 * (1 - 0.4 * u) * (0.85 + rnd() * 0.35), { a: atan2(dir[0] * 0.9, -0.42 + 0.3 * q) + s * 0.75, w: 0.8, col: shade(cols, l - (s ? 0.1 : -0.04) - 0.2 * (1 - q)), t: t + q * 0.7 });
      }
    }
  }
  for (let k = 0; k < 3; k++) add.put('needles', [0, H - 9 + k * 4, 1], 10, { a: (k - 1) * 0.35, w: 0.7, col: cols[3], t: 2.4 });
}

function palm(add, stage, rnd, detail) {
  const H = 105 + stage * 3, cols = ramp('#1D4F2B', '#4B9440', '#CBE07A'), top = [22, H, 0], line = [];
  for (let i = 0; i <= 8; i++) { const q = i / 8; line.push([22 * q * q + sin(q * 3) * 2, H * q, 0, 5.4 - 2.4 * q + (i ? 0 : 2)]); }
  add.limb(line, 0, 1.4, ['#5B4A38', '#B79F80'], 26);
  const fronds = 9 + stage;
  for (let i = 0; i < fronds; i++) {
    const a = i * GOLD, rise = 0.95 - (i / fronds) * 1.25, len = 62 + rnd() * 14, x = cos(a), z = sin(a), t = 1.4 + (i / fronds) * 0.8;
    const at = (q) => [top[0] + x * len * q * (0.95 - 0.12 * q), top[1] + len * (rise * q - (0.75 + rise * 0.35) * q * q), z * len * q * 0.8];
    add.limb([0, 0.25, 0.5, 0.75, 1].map((q) => [...at(q), 1.3 * (1 - q * 0.8)]), t, t + 0.8, ['#5E7A2C', '#A9B95A']);
    const n = detail < 1 ? 13 : 30;
    for (let k = 2; k <= n; k++) {
      const q = k / n, p = at(q), b = at(q - 0.03), dir = atan2(p[0] - b[0], p[1] - b[1]);
      for (const s of [-1, 1]) add.put('blade', p, (detail < 1 ? 25 : 21) * sin(PI * (0.14 + 0.78 * q)) * (0.85 + rnd() * 0.25), { a: dir + s * (0.95 - q * 0.45), w: detail < 1 ? 0.5 : 0.34, col: shade(cols, 0.45 + z * 0.16 + (s * Math.sign(x) < 0 ? 0.16 : -0.1) + rise * 0.12 + (rnd() - 0.5) * 0.2), t: t + q * 0.8 });
    }
  }
  if (stage >= 5) for (let i = 0; i < 6; i++) add.put('ball', [top[0] + cos(i * GOLD) * 6, top[1] - 5 - (i % 2) * 4, 9 + i], 10.5, { col: i % 2 ? '#8A9A3A' : '#6F7F2C', t: 2.6 });
}

// ---- Flowers. A head is drawn on a disc that is turned (rot) and seen at a slant (flat).
const turned = (rot, flat) => [cos(rot), sin(rot), -sin(rot) * flat, cos(rot) * flat];
function stalk(add, x0, x1, h, r, t, cols, z = 0) {
  const bend = (x1 - x0) * 0.5, at = (q) => [x0 + (x1 - x0) * q * q + sin(q * PI) * bend * 0.25, h * q, z];
  add.limb([0, 0.25, 0.5, 0.75, 1].map((q) => [...at(q), r * (1 - 0.35 * q)]), t, t + 1, cols);
  return at;
}
const GREEN = ['#2F6A2C', '#8CBF4E'], LEAVES = ramp('#22542A', '#4A9240', '#BDDB72');
/** Places the flowers of a bed: the tallest in the middle, others round it, those in front lower. */
const bed = (n, gap, rnd) => Array.from({ length: n }, (_, i) => { const s = i ? (i % 2 ? 1 : -1) * Math.ceil(i / 2) : 0; return { x: s * gap + (rnd() - 0.5) * gap * 0.35, s, z: -Math.abs(s) * 2 + (i % 3) * 5, up: 1 - 0.13 * Math.abs(s) - (i % 3) * 0.09 + rnd() * 0.06, t: i * 0.22 }; });

function sunflower(add, stage, rnd, detail) {
  const cols = ramp('#C46A00', '#F4B51B', '#FFE672');
  for (const f of bed(1 + Math.floor(stage / 3), 37, rnd)) {
    const h = 132 * f.up, r = (13 + stage * 0.7) * (0.85 + 0.2 * f.up), x1 = f.x * 1.22, at = stalk(add, f.x * 0.55, x1, h, 2.6, f.t, GREEN, f.z);
    for (let i = 0; i < 6; i++) { const q = 0.16 + i * 0.115, s = i % 2 ? 1 : -1; add.put('heart', at(q), 34 * (1 - q * 0.45), { a: s * (1.15 + rnd() * 0.3), w: 0.85, z: f.z + (i % 3) - 1, col: shade(LEAVES, 0.42 - s * 0.14 + rnd() * 0.25), t: f.t + q + 0.25 }); }
    const q = turned(f.s * 0.16, 0.9), c = [x1, h, f.z + 8];
    for (const [ring, n, len] of [[0, 21, 1.42], [1, 21, 1.22]]) for (let i = 0; i < n; i++) { const a = ((i + ring / 2) / n) * 2 * PI + (rnd() - 0.5) * 0.09; add.put('ray', c, r * len * (0.92 + rnd() * 0.18), { a, q, off: r * 0.72, w: 0.95, z: c[2] + ring * 0.1, col: shade(cols, 0.36 + ring * 0.2 + 0.22 * cos(a + 0.6) + rnd() * 0.18), t: f.t + 1 + i / n * 0.35 }); }
    add.put('seeds', c, r * 2.05, { q, z: c[2] + 1, col: '#5A3216', t: f.t + 1 });
  }
}
function daisy(add, stage, rnd, detail) {
  const n = 3 + stage, cols = ramp('#B9C3DA', '#F3F5FB', '#FFFFFF');
  for (let i = 0; i < n * 7; i++) add.put('fern', [(rnd() - 0.5) * 90, 0, rnd() * 12 - 8], 24 + rnd() * 26, { a: (rnd() - 0.5) * 1.5, w: 0.7, col: shade(LEAVES, rnd() * 0.9), t: rnd() * 0.9 });
  for (let i = 0; i < n; i++) {
    const s = i / max(1, n - 1) - 0.5, h = (70 + 45 * cos(s * 2.4)) * (0.72 + 0.36 * ((i * 0.618) % 1)), x = s * 118, z = 12 - h / 12, t = 0.2 + rnd() * 0.7, r = 11.5 + rnd() * 4;
    stalk(add, x * 0.35, x, h, 1.3, t, GREEN, z - 1);
    const q = turned(s * 0.7, 0.72 + rnd() * 0.24), m = 21;
    for (let k = 0; k < m; k++) { const a = (k / m) * 2 * PI + (rnd() - 0.5) * 0.12; add.put('ray', [x, h, z], r * (0.95 + rnd() * 0.14), { a, q, off: r * 0.25, w: 0.8, z, col: shade(cols, 0.42 + 0.3 * cos(a + 0.6) + rnd() * 0.3), t: t + 1 + (k / m) * 0.3 }); }
    add.put('ball', [x, h, z], r * 0.82, { q, z: z + 0.2, col: '#F0AE13', t: t + 0.95 });
  }
}
function tulip(add, stage, rnd, detail) {
  const tones = [ramp('#8E1230', '#DC2F4C', '#FF9AA0'), ramp('#B65A00', '#F6A21E', '#FFE08A'), ramp('#7A2F86', '#B65CC4', '#EBC1F0'), ramp('#C24A7C', '#F48FB4', '#FFDCE7')];
  bed(2 + Math.floor(stage * 0.6), 17, rnd).forEach((f, i) => {
    const h = 104 * f.up, x1 = f.x * 1.3, lean = f.s * 0.09, cols = tones[i % 4], S = 33, q = turned(lean, 1), c = [x1, h - 3, f.z + 6];
    stalk(add, f.x * 0.7, x1, h, 1.9, f.t, GREEN, f.z);
    for (const s of [-1, 1]) add.put('strap', [f.x * 0.7, 0, f.z + s], 66 + rnd() * 22, { a: s * (0.2 + rnd() * 0.22) + lean, w: 0.9, col: shade(LEAVES, 0.5 - s * 0.16 + rnd() * 0.15), t: f.t + 0.3 });
    for (const [a, len, w, l] of [[-0.2, 1, 0.9, 0.1], [0.2, 1, 0.9, 0.2], [0, 1.04, 0.9, 0.28], [-0.27, 0.95, 0.95, 0.68], [0.27, 0.95, 0.95, 0.42], [0, 0.9, 1.05, 0.58]]) add.put('cup', c, S * len, { a, q, w, z: c[2] + l / 10 + (l > 0.4 ? 1 : 0) + (a ? 0 : 0.2), col: shade(cols, l), t: f.t + 1 });
  });
}
function rose(add, stage, rnd, detail) {
  const cols = ramp('#5E0A1E', '#C41F3C', '#FF8E97'), n = 1 + Math.floor(stage / 2);
  for (const f of bed(n, 28, rnd)) {
    const h = 118 * f.up, x1 = f.x * 1.25, at = stalk(add, f.x * 0.25, x1, h, 2, f.t, ['#3C5A28', '#84A84C'], f.z), c = [x1, h, f.z + 8], R = 17 + stage * 0.5, q = turned(f.s * 0.18, 0.9);
    for (let i = 0; i < 7; i++) { // leaves of five leaflets
      const u = 0.12 + i * 0.11, s = i % 2 ? 1 : -1, p = at(u), a = s * (1.05 + rnd() * 0.35), L = 26 * (1 - u * 0.35);
      add.limb([[...p, 0.6], [p[0] + sin(a) * L, p[1] + cos(a) * L, p[2], 0.4]], f.t + u, f.t + u + 0.3, GREEN);
      for (const [k, b] of [[1, 0], [0.75, 0.95], [0.75, -0.95], [0.4, 1.05], [0.4, -1.05]]) add.put('heart', [p[0] + sin(a) * L * k * 0.8, p[1] + cos(a) * L * k * 0.8, p[2] + 1], 13.5, { a: a + b, w: 0.75, col: shade(LEAVES, 0.38 - s * 0.16 + rnd() * 0.3), t: f.t + u + 0.35 });
    }
    for (let i = 0; i < 5; i++) add.put('leaf', c, R * 1.25, { a: i * 1.2566 + 0.3, q, off: R * 0.35, w: 0.6, z: c[2] - 0.5, col: LEAVES[2], t: f.t + 1 });
    // rings of petals from the open outside to the rolled heart
    [[8, 0.42, 1.0, 0.62], [7, 0.28, 0.88, 0.5], [6, 0.17, 0.72, 0.4], [5, 0.09, 0.55, 0.3], [4, 0.03, 0.4, 0.2]].forEach(([m, off, len, l], ring) => { for (let i = 0; i < m; i++) { const a = (i / m) * 2 * PI + ring * GOLD; add.put('round', c, R * len, { a, q, off: R * off, w: 1.15, z: c[2] + ring * 0.2 + i * 0.01, col: shade(cols, l + 0.2 * cos(a + 0.7) + rnd() * 0.08), t: f.t + 1.35 - ring * 0.08 }); } });
    add.put('swirl', c, R * 0.62, { q, z: c[2] + 2, col: '#7A0F28', t: f.t + 1 });
  }
}
function lotus(add, stage, rnd, detail) {
  const cols = ramp('#C2477E', '#F29BBD', '#FFF1F5'), pads = ramp('#1F5A3A', '#3F8F58', '#A9D68B');
  const pad = (x, y, z, s, t) => add.put('pad', [x, y, z], s, { q: turned(rnd() * 0.16 - 0.08, 0.34), col: shade(pads, 0.35 + rnd() * 0.45), t });
  for (let i = 0; i < 4 + stage; i++) pad((((i * 0.618) % 1) - 0.5) * 168, 3 - (i % 4) * 3.4, i % 4 + 14, 36 + rnd() * 16, 0.1 + rnd() * 0.5); // floating
  for (let i = 0; i < Math.floor(stage / 2); i++) { const s = i % 2 ? 1 : -1, x = s * (40 + i * 9), h = 40 + ((i * 17) % 34); stalk(add, x * 0.5, x, h, 1.6, 0.3, GREEN, -4 - i); pad(x, h, -3 - i, 56, 1); } // raised
  const bloom = (x, h, S, open, t, z) => {
    stalk(add, x * 0.35, x, h, 2, t, GREEN, z - 1);
    const fan = (n, span, len, l, dz) => { for (let i = 0; i < n; i++) { const u = n > 1 ? (i / (n - 1)) * 2 - 1 : 0, a = u * span * open; add.put('lotus', [x, h - 3, z], S * len * (1 - 0.1 * Math.abs(u)), { a, w: 0.95, z: z + dz + (1 - Math.abs(u)) * 0.3, col: shade(cols, l - u * 0.16), t: t + 1 + dz * 0.08 }); } };
    fan(8, 1.12, 1, 0.24, 0); fan(7, 0.86, 0.98, 0.46, 1);
    if (open > 0.5) { fan(2, 1.62, 0.84, 0.55, 1.4); fan(4, 1.36, 0.8, 0.68, 2); }
    fan(5, 0.72, 0.74, 0.74, 3); fan(2, 0.24, 0.66, 0.9, 4);
  };
  bloom(4, 92, 46, 1, 0.3, 6);
  if (stage >= 4) bloom(-56, 66, 34, 0.9, 0.7, 8);
  if (stage >= 6) bloom(52, 104, 27, 0.22, 0.9, 3); // a bud
}

const DRAW = { lieu: willow, thong: pine, dua: palm, 'huong-duong': sunflower, cuc: daisy, tulip, hong: rose, sen: lotus };

/**
 * Everything to paint, back to front, in a 200 × 200 frame with the ground at y = 184. t: when it appears, 0…1.
 * detail < 1 draws a lighter version for small pictures. sprouted: a seed that has begun to grow (stage 0).
 */
export function grow(kind, stage, { seed = 'XS', detail = 1, sprouted = false } = {}) {
  const ops = [], rnd = seeded(`${seed}${kind}`);
  const add = {
    limb: (pts, t0, t1, cols, rings = 0) => ops.push({ pts, t0, t1, cols, rings, z: pts.reduce((a, p) => a + p[2], 0) / pts.length }),
    put: (shape, [x, y, z], s, { a = 0, w = 1, q = [1, 0, 0, 1], off = 0, col, t, z: zz = z }) => {
      const px = off * sin(a), py = -off * cos(a); // on the head, before it is turned
      ops.push({ shape, x: x + q[0] * px + q[2] * py, y: y - q[1] * px - q[3] * py, s, a, w, q, col, t0: t, t1: t + 0.35, z: zz });
    },
  };
  if (!stage) {
    if (sprouted) { add.limb([[0, 0, 0, 2], [1, 14, 0, 1.6], [0, 30, 0, 1.2]], 0, 1, GREEN); for (const s of [-1, 1]) add.put('heart', [0, 29, 1], 22, { a: s * 1.05, col: LEAVES[s < 0 ? 4 : 3], t: 0.8 }); }
    add.put('ball', [0, 1, 2], 13, { q: turned(0.3, 0.7), col: '#8A5A33', t: 0 });
  } else if (WOOD[kind]) woody(add, kind, stage, rnd, detail);
  else DRAW[kind](add, stage, rnd, detail);
  const foot = max(...ops.filter((o) => o.pts && !o.t0).map((o) => o.pts[0][3]), 2), front = max(...ops.map((o) => o.z));
  if (stage && kind !== 'sen') for (let i = 0; i < 34 * detail; i++) { const x = (rnd() + rnd() - 1) * foot * 5; add.put('strap', [x, -foot * 0.1 - rnd() * foot * 0.4, front + rnd()], foot * (0.6 + rnd() * 1.1), { a: (rnd() - 0.5) * 1.1, w: 0.6, col: shade(LEAVES, 0.2 + rnd() * 0.7), t: rnd() * 0.4 }); } // grass

  // Fit: the plant's own proportions, as tall as its stage and never wider than the frame.
  let [x0, x1, y1] = [0, 0, 1];
  for (const o of ops) for (const [x, y, r] of o.pts ? o.pts.map((p) => [p[0], p[1], p[3]]) : [MID[o.shape] ? [o.x, o.y, o.s / 2] : [o.x + (o.q[0] * sin(o.a) - o.q[2] * cos(o.a)) * o.s * 0.5, o.y - (o.q[1] * sin(o.a) - o.q[3] * cos(o.a)) * o.s * 0.5, o.s * 0.5]]) { x0 = min(x0, x - r); x1 = max(x1, x + r); y1 = max(y1, y + r); }
  const tall = stage ? 80 + (94 * stage) / TOP : sprouted ? 40 : 13, wide = WOOD[kind]?.wide || 1, k = min(tall / y1, 192 / ((x1 - x0) * wide)), kx = k * wide, ky = k, mid = stage ? ((x0 + x1) / 2) * kx : 0;
  const end = max(...ops.map((o) => o.t1)), last = max(...ops.map((o) => o.z)) - min(...ops.map((o) => o.z)) || 1;
  for (const o of ops) {
    if (o.pts) o.pts = o.pts.map(([x, y, , r]) => [100 + x * kx - mid, 184 - y * ky, r * k]);
    else { o.x = 100 + o.x * kx - mid; o.y = 184 - o.y * ky; o.s *= k; }
    o.t0 /= end; o.t1 /= end; o.z /= last;
  }
  return { kind, ops: ops.sort((a, b) => a.z - b.z) };
}

// ---- Painting. Leaves and petals are small pictures drawn once per shape and colour, then stamped.
const drop = (c, w, low = 0.3, high = 0.75) => { c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(w, -low, w * 0.9, -high, 0, -1); c.bezierCurveTo(-w * 0.9, -high, -w, -low, 0, 0); };
const fill = (c, col, dark = 0.28, light = 0.22) => { const g = c.createLinearGradient(0, 0, 0, -1); g.addColorStop(0, mix(col, '#10210F', dark)); g.addColorStop(0.55, col); g.addColorStop(1, mix(col, '#FFFFFF', light)); c.fillStyle = g; c.fill(); };
const line = (c, col, w, ...pts) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
const veins = (c, col, w, n, span) => { line(c, mix(col, '#FFFFFF', 0.35), w, [0, 0], [0, -0.92]); for (let i = 1; i <= n; i++) for (const s of [-1, 1]) { const y = -i / (n + 1.6); line(c, mix(col, '#FFFFFF', 0.22), w * 0.6, [0, y], [s * span * sin(PI * (0.2 + 0.7 * (i / n))), y - 0.13]); } };
/** Five petals round a centre, on a disc of diameter 1. */
const five = (c, col, w, notch, eye, dots) => {
  for (let i = 0; i < 5; i++) {
    c.save(); c.rotate((i * 2 * PI) / 5); c.scale(0.5, 0.5); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(w, -0.25, w * 0.95, -1, 0.12, -1); c.lineTo(0, -1 + notch); c.lineTo(-0.12, -1); c.bezierCurveTo(-w * 0.95, -1, -w, -0.25, 0, 0);
    const g = c.createLinearGradient(0, 0, 0, -1); g.addColorStop(0, mix(col, eye, 0.45)); g.addColorStop(0.5, col); g.addColorStop(1, mix(col, '#FFFFFF', 0.28)); c.fillStyle = g; c.fill(); c.strokeStyle = mix(col, '#40101A', 0.22); c.lineWidth = 0.025; c.stroke(); c.restore();
  }
  for (let i = 0; i < 9; i++) { const a = i * 0.7, r = 0.13 + (i % 3) * 0.025; line(c, eye, 0.012, [0, 0], [cos(a) * r, sin(a) * r]); c.fillStyle = dots; c.beginPath(); c.arc(cos(a) * r, sin(a) * r, 0.02, 0, 7); c.fill(); }
};
const SHAPES = { // unit size: the base at (0, 0) and the tip at (0, -1); MID shapes are centred on (0, 0)
  leaf: (c, col) => { drop(c, 0.5); fill(c, col); line(c, mix(col, '#FFFFFF', 0.3), 0.03, [0, -0.05], [0, -0.85]); },
  blade: (c, col) => { drop(c, 0.3, 0.25, 0.6); fill(c, col); line(c, mix(col, '#FFFFFF', 0.25), 0.025, [0, 0], [0, -0.9]); },
  strap: (c, col) => { drop(c, 0.2, 0.3, 0.7); fill(c, col); for (const x of [-0.05, 0, 0.05]) line(c, mix(col, '#FFFFFF', 0.22), 0.008, [x * 0.5, -0.04], [x, -0.5], [0, -0.95]); },
  heart: (c, col) => { c.beginPath(); c.moveTo(0, -0.1); c.bezierCurveTo(0.2, 0.06, 0.52, -0.12, 0.42, -0.42); c.bezierCurveTo(0.36, -0.66, 0.12, -0.82, 0, -1); c.bezierCurveTo(-0.12, -0.82, -0.36, -0.66, -0.42, -0.42); c.bezierCurveTo(-0.52, -0.12, -0.2, 0.06, 0, -0.1); fill(c, col); veins(c, col, 0.018, 5, 0.32); },
  fern: (c, col) => { line(c, mix(col, '#10210F', 0.25), 0.025, [0, 0], [0, -0.97]); for (let i = 1; i <= 11; i++) for (const s of [-1, 1]) { c.save(); c.translate(0, -i / 11.8); c.rotate(s * 1.05); c.scale(0.3 * sin(PI * (0.18 + 0.72 * (i / 11))), 0.3 * sin(PI * (0.18 + 0.72 * (i / 11)))); drop(c, 0.42); fill(c, col, 0.15, 0.2); c.restore(); } },
  needles: (c, col) => { for (let i = -5; i <= 5; i++) { const a = i * 0.1, l = 1 - Math.abs(i) * 0.05; line(c, mix(col, i % 2 ? '#10210F' : '#FFFFFF', 0.16), 0.05, [0, 0], [sin(a) * l * 0.9, -cos(a) * l * 0.96]); } },
  ray: (c, col) => { drop(c, 0.27, 0.35, 0.8); fill(c, col, 0.12, 0.18); for (const x of [-0.05, 0.05]) line(c, mix(col, '#5A2A00', 0.16), 0.014, [x * 0.6, -0.1], [x, -0.75]); },
  cup: (c, col) => { drop(c, 0.62, 0.22, 0.72); fill(c, col, 0.18, 0.16); for (const x of [-0.16, -0.06, 0.06, 0.16]) line(c, mix(col, '#FFFFFF', 0.2), 0.012, [x * 0.5, -0.1], [x, -0.55], [x * 0.4, -0.88]); },
  lotus: (c, col) => { drop(c, 0.46, 0.35, 0.72); const g = c.createLinearGradient(0, 0, 0, -1); g.addColorStop(0, '#FFF8E4'); g.addColorStop(0.3, mix(col, '#FFFFFF', 0.4)); g.addColorStop(0.75, col); g.addColorStop(1, mix(col, '#D42A72', 0.45)); c.fillStyle = g; c.fill(); c.strokeStyle = mix(col, '#A3235C', 0.35); c.lineWidth = 0.012; c.stroke(); for (const x of [-0.2, -0.1, 0, 0.1, 0.2]) line(c, mix(col, '#C2477E', 0.22), 0.006, [x * 0.3, -0.08], [x, -0.5], [x * 0.35, -0.9]); },
  round: (c, col) => { c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(0.3, -0.08, 0.62, -0.5, 0.43, -0.86); c.bezierCurveTo(0.28, -1.02, -0.28, -1.02, -0.43, -0.86); c.bezierCurveTo(-0.62, -0.5, -0.3, -0.08, 0, 0); const g = c.createLinearGradient(0, 0, 0, -1); g.addColorStop(0, mix(col, '#2A0510', 0.55)); g.addColorStop(0.7, col); g.addColorStop(1, mix(col, '#FFFFFF', 0.32)); c.fillStyle = g; c.fill(); c.strokeStyle = mix(col, '#2A0510', 0.3); c.lineWidth = 0.02; c.stroke(); },
};
const MID = {
  cherry: (c, col) => five(c, col, 0.66, 0.16, '#B03A62', '#F7D774'),
  apricot: (c, col) => five(c, col, 0.74, 0.03, '#C05A10', '#8E3B0C'),
  flame: (c, col) => five(c, col, 0.52, 0.02, '#7A0E0C', '#FFD76A'),
  ball: (c, col) => { const g = c.createRadialGradient(-0.16, -0.18, 0.02, 0, 0, 0.5); g.addColorStop(0, mix(col, '#FFFFFF', 0.5)); g.addColorStop(0.5, col); g.addColorStop(1, mix(col, '#1A1206', 0.45)); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 0.48, 0, 7); c.fill(); },
  seeds: (c, col) => { const g = c.createRadialGradient(0, 0, 0.05, 0, 0, 0.5); g.addColorStop(0, '#7C8A2E'); g.addColorStop(0.35, col); g.addColorStop(1, mix(col, '#1A0B02', 0.45)); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 0.49, 0, 7); c.fill(); for (let i = 0; i < 320; i++) { const r = 0.026 * Math.sqrt(i), a = i * GOLD; c.fillStyle = i < 90 ? '#A9B24A' : i > 240 ? '#E0952A' : '#8F5A26'; c.beginPath(); c.arc(cos(a) * r, sin(a) * r, 0.0095, 0, 7); c.fill(); } }, // the real sunflower spiral
  swirl: (c, col) => { c.strokeStyle = col; c.lineWidth = 0.05; c.beginPath(); for (let i = 0; i < 46; i++) { const a = i * 0.32, r = 0.02 + i * 0.0085; c.lineTo(cos(a) * r, sin(a) * r * 0.92); } c.stroke(); },
  pad: (c, col) => { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 0.49, 0.62, 2 * PI + 0.44); c.closePath(); const g = c.createRadialGradient(0, 0, 0.02, 0, 0, 0.5); g.addColorStop(0, mix(col, '#FFFFFF', 0.3)); g.addColorStop(0.3, col); g.addColorStop(1, mix(col, '#10210F', 0.22)); c.fillStyle = g; c.fill(); for (let i = 0; i < 15; i++) { const a = 0.8 + i * 0.385; line(c, mix(col, '#FFFFFF', 0.25), 0.008, [0, 0], [cos(a) * 0.45, sin(a) * 0.45]); } },
};
const stamps = new Map();
function stamp(shape, col, px) {
  const n = px > 90 ? 256 : px > 36 ? 128 : 64, key = shape + col + n;
  if (!stamps.has(key)) {
    const cv = Object.assign(document.createElement('canvas'), { width: n, height: n }), c = cv.getContext('2d');
    c.scale(n / 1.1, n / 1.1); c.translate(0.55, MID[shape] ? 0.55 : 1.03);
    (MID[shape] || SHAPES[shape])(c, col);
    stamps.set(key, cv);
  }
  return stamps.get(key);
}
/** Outline of a limb: down its left side and back up the right, `wide` × its radius, moved `side` radii to the left. */
function outline(c, pts, wide, side) {
  const L = [], R = [];
  pts.forEach(([x, y, r], i) => { const a = pts[max(0, i - 1)], b = pts[min(pts.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l, cx = x - side * r, w = r * wide; L.push([cx + nx * w, y + ny * w]); R.unshift([cx - nx * w, y - ny * w]); });
  c.beginPath(); c.moveTo(...L[0]);
  for (const S of [L, R]) { c.lineTo(...S[0]); for (let i = 1; i < S.length - 1; i++) c.quadraticCurveTo(...S[i], (S[i][0] + S[i + 1][0]) / 2, (S[i][1] + S[i + 1][1]) / 2); c.lineTo(...S.at(-1)); }
  c.closePath();
}
function limb(c, o, g) {
  let pts = o.pts;
  if (g < 1) { const n = g * (pts.length - 1), i = Math.floor(n), f = n - i; pts = [...pts.slice(0, i + 1), pts[i].map((x, k) => x + (pts[i + 1][k] - x) * f)].map(([x, y, r]) => [x, y, r * (0.4 + 0.6 * g)]); }
  if (pts[0][2] < 0.7) { line(c, mix(...o.cols, 0.35), max(0.35, pts[0][2] * 1.8), ...pts); return; }
  c.fillStyle = o.cols[0]; outline(c, pts, 1, 0); c.fill();
  c.fillStyle = mix(...o.cols, 0.55); outline(c, pts, 0.66, 0.24); c.fill();
  c.fillStyle = o.cols[1]; outline(c, pts, 0.26, 0.48); c.fill();
  if (o.rings) for (let i = 1; i < o.rings * g; i++) { const n = (i / o.rings) * (o.pts.length - 1), k = Math.floor(n), [x, y, r] = o.pts[k].map((v, j) => v + (o.pts[k + 1][j] - v) * (n - k)); line(c, mix(...o.cols, 0.12), 0.45, [x - r * 0.95, y - 0.3], [x, y + 0.7], [x + r * 0.95, y - 0.3]); }
  else if (pts[0][2] > 2.6) for (let i = 0; i < 9; i++) { const s = ((i * 0.618) % 1) * 1.3 - 0.65; line(c, mix(...o.cols, i % 2 ? 0.1 : 0.8), 0.3, ...pts.slice(i % 2, 3 + (i % 3)).map(([x, y, r], k) => [x + s * r + sin(i * 9 + k * 2) * r * 0.1, y])); } // bark
}
function paint(c, plant, g) {
  const k = c.canvas.width / 200, back = 1.70158;
  c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, 200, 200);
  // the ground: water for the lotus, a soft shadow for the others
  const water = plant.kind === 'sen';
  c.save(); c.translate(100, water ? 187 : 185); c.scale(1, water ? 0.13 : 0.085);
  const gr = c.createRadialGradient(0, 0, 5, 0, 0, water ? 98 : 64); gr.addColorStop(0, water ? '#5FA8B4' : 'rgba(24, 42, 22, .55)'); gr.addColorStop(water ? 0.75 : 0.5, water ? '#7FBDC4' : 'rgba(24, 42, 22, .28)'); gr.addColorStop(1, water ? 'rgba(127, 189, 196, 0)' : 'rgba(24, 42, 22, 0)');
  c.fillStyle = gr; c.beginPath(); c.arc(0, 0, water ? 98 : 64, 0, 7); c.fill(); c.restore();
  for (const o of plant.ops) {
    let u = min(1, (g - o.t0) / (o.t1 - o.t0));
    if (u <= 0) continue;
    if (o.pts) { c.setTransform(k, 0, 0, k, 0, 0); limb(c, o, u); continue; }
    if (u < 1) u = 1 + (back + 1) * (u - 1) ** 3 + back * (u - 1) ** 2; // opens a little past its size, then settles
    const s = o.s * u, [q0, q1, q2, q3] = o.q, ca = cos(o.a), sa = sin(o.a), sx = s * o.w * k, sy = s * k;
    c.setTransform((q0 * ca + q2 * sa) * sx, (q1 * ca + q3 * sa) * sx, (q2 * ca - q0 * sa) * sy, (q3 * ca - q1 * sa) * sy, o.x * k, o.y * k);
    c.drawImage(stamp(o.shape, o.col, sy), -0.55, MID[o.shape] ? -0.55 : -1.03, 1.1, 1.1);
  }
}

/** Paint a plant on `canvas` (its width and height attributes set the sharpness). animate: watch it grow. */
export function show(canvas, kind, stage, { animate = false, ...how } = {}) {
  const c = canvas.getContext('2d'), plant = grow(kind, stage, how), run = (canvas.run = {});
  if (!animate || matchMedia('(prefers-reduced-motion: reduce)').matches) { paint(c, plant, 1); return; }
  const t0 = performance.now(), MS = 2200;
  const next = (now) => {
    if (canvas.run !== run) return; // another plant was chosen
    const g = min(1, max(0, now - t0) / MS);
    paint(c, plant, g);
    if (g < 1) requestAnimationFrame(next);
  };
  next(t0);
}

/** A small picture per plant; choosing one tells every plant on the page ('treekind'). */
export function plantPicker() {
  const buttons = KINDS.map(([k, name]) => {
    const pic = h('canvas', { width: 128, height: 128, 'aria-hidden': 'true' });
    show(pic, k, TOP, { detail: 0.3 });
    return h('button.plant-opt', { type: 'button', 'data-k': k, onclick: () => setKind(k) }, pic, h('span', {}, name));
  });
  const box = h('div.plant-pick', { role: 'group', 'aria-label': 'Chọn cây hoặc hoa của bạn' }, buttons);
  const mark = (kind) => buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === kind)));
  const changed = (e) => { if (box.isConnected) mark(e.detail); else removeEventListener('treekind', changed); };
  addEventListener('treekind', changed);
  mark(getKind());
  return box;
}
