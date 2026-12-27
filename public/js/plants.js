// The plants of the Thiên nhiên mode: one watercolour picture each (img/cay), brought to life by the graphics card.
// The picture is cut into its parts (stems, leaves, flowers). show() lets every part unfold from the point where it is
// attached, one after the other and overlapping, so the plant grows in one unbroken movement; a stage is that same growth
// held still part of the way. Then the wind moves it and it casts its shadow. plantPicker() lets the student choose. Without WebGL, or with reduced motion, it stands still.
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

const { sin, cos, max, min, PI } = Math;
const src = (kind, small = '') => new URL(`../img/cay/${kind}${small}.webp`, import.meta.url).href;
/** How each plant moves, in thousandths of its picture: [bend of the whole plant, swing of its branch ends, flutter of its leaves], and where its foot is. */
const AIR = {
  xanh: [7, 5, 1.5, 0.93], phuong: [6, 6, 1.6, 0.85], 'anh-dao': [6, 5, 1.5, 0.93], mai: [7, 6, 1.5, 0.935], lieu: [4, 15, 1.3, 0.93], thong: [9, 5, 1.1, 0.93], dua: [11, 12, 1.5, 0.93],
  'huong-duong': [13, 6, 0.8, 0.92], sen: [9, 5, 0.4, 0.88], hong: [8, 5, 1.1, 0.9], tulip: [13, 6, 0.6, 0.91], cuc: [14, 6, 0.8, 0.9],
};
/** What comes loose and drifts down: [how many, colours]. */
const FALL = { 'anh-dao': [9, ['#F7B6CB', '#FBD3DE', '#EE95AE']], phuong: [6, ['#DE3A26', '#F0653F']], mai: [7, ['#F6C62F', '#FBDD6E']], xanh: [2, ['#86AC45', '#BFCB57']], lieu: [3, ['#A9BC4E', '#D2D36D']] };

/** The parts of the flowers, in the 1024 × 1024 picture. stems: lines from the ground up. heads: [stem, x, y, radius]; they hang on the
 *  end of their stem. leaves: [stem (-1: the ground), the point it hangs on, outline]. Trees have none: chart() cuts their crown into clumps.
 *  clumps: from which height down the foliage is cut the same way. spare: foliage to show where a flower has yet to open. */
const PARTS = {
  'huong-duong': { wide: 17, stems: [[505, 935, 500, 700, 485, 480, 478, 385], [452, 945, 410, 745, 375, 645, 335, 570], [592, 935, 600, 770, 640, 510, 662, 445], [540, 960, 548, 900, 572, 775]],
    heads: [[0, 437, 228, 200], [2, 757, 335, 184], [1, 248, 502, 178], [3, 606, 628, 168]],
    leaves: [[0, 430, 380, 200, 270, 330, 270, 330, 345, 200, 345], [0, 482, 390, 580, 165, 672, 165, 672, 258, 580, 258], [0, 486, 450, 500, 355, 665, 355, 665, 500, 500, 500], [0, 485, 482, 322, 378, 470, 378, 470, 475, 322, 475], [2, 640, 545, 725, 472, 902, 472, 902, 562, 690, 562], [1, 390, 690, 138, 625, 330, 625, 330, 738, 138, 738], [0, 485, 495, 378, 470, 522, 470, 522, 628, 378, 628], [1, 378, 650, 330, 612, 482, 612, 482, 757, 330, 757], [2, 618, 680, 700, 615, 876, 615, 876, 778, 700, 778], [1, 416, 782, 238, 725, 400, 725, 400, 915, 238, 915], [3, 565, 790, 408, 725, 545, 725, 545, 880, 408, 880], [3, 553, 852, 598, 762, 745, 762, 745, 928, 598, 928]] },
  sen: { wide: 15, stems: [[487, 895, 483, 700, 479, 500, 489, 328], [545, 890, 600, 700, 625, 620, 656, 506], [412, 890, 385, 665, 345, 520, 297, 368], [455, 910, 428, 830], [575, 912, 640, 835], [512, 870, 508, 660], [622, 885, 690, 720, 745, 618]],
    heads: [[0, 495, 208, 192], [1, 690, 440, 184], [2, 272, 305, 80]],
    leaves: [[5, 508, 660, 378, 508, 690, 508, 690, 636, 500, 665, 378, 625], [6, 745, 618, 712, 492, 938, 492, 938, 672, 712, 640], [2, 350, 600, 98, 408, 468, 408, 468, 600, 330, 645, 98, 678], [3, 428, 832, 243, 650, 517, 650, 517, 848, 243, 848], [4, 640, 838, 505, 622, 822, 622, 822, 848, 505, 848]] },
  tulip: { wide: 15, stems: [[410, 915, 365, 750, 345, 690, 264, 526], [470, 930, 445, 600, 415, 400, 385, 324], [550, 920, 555, 520, 565, 380, 586, 264], [610, 915, 665, 705, 700, 590, 766, 424], [580, 935, 582, 700, 600, 580, 626, 492], [488, 945, 490, 800, 479, 584]],
    heads: [[1, 338, 230, 124], [2, 613, 170, 118], [3, 820, 332, 120], [0, 207, 430, 120], [4, 662, 400, 106], [5, 445, 482, 130]],
    leaves: [[-1, 440, 900, 295, 335, 375, 420, 425, 540, 440, 660, 455, 900, 425, 900, 340, 545], [-1, 540, 900, 465, 195, 560, 230, 605, 420, 600, 660, 555, 900, 525, 900, 500, 660, 480, 380], [-1, 415, 925, 105, 545, 365, 640, 375, 840, 340, 805, 105, 615], [-1, 620, 915, 895, 462, 895, 545, 725, 745, 640, 800, 635, 680], [-1, 400, 930, 105, 742, 428, 742, 428, 935, 330, 835, 105, 925], [-1, 630, 925, 608, 708, 842, 708, 908, 892, 880, 890, 780, 795, 655, 935, 600, 935], [-1, 485, 945, 308, 518, 402, 558, 502, 700, 502, 955, 440, 955, 400, 765], [-1, 495, 940, 694, 515, 694, 625, 565, 835, 502, 955, 478, 850, 498, 680]] },
  hong: { clumps: 0, spare: [430, 690], heads: [[-1, 318, 243, 90], [-1, 530, 307, 96], [-1, 318, 512, 96], [-1, 622, 473, 90], [-1, 722, 642, 94]] },
  cuc: { clumps: 560, wide: 8, stems: [[466, 905, 420, 720, 300, 412, 246, 304], [566, 905, 620, 720, 730, 395, 783, 288], [481, 905, 450, 720, 380, 440, 352, 332], [491, 905, 470, 720, 440, 420, 428, 290, 409, 212], [531, 905, 550, 720, 585, 400, 621, 178], [536, 905, 560, 720, 590, 560, 609, 424], [514, 905, 515, 720, 525, 385, 525, 296], [546, 905, 580, 720, 612, 500, 659, 374], [456, 905, 400, 780, 285, 640, 173, 448], [566, 905, 620, 780, 735, 640, 851, 442], [496, 905, 480, 720, 440, 510, 420, 406], [476, 905, 440, 800, 372, 690, 318, 543], [541, 905, 570, 800, 640, 690, 702, 538], [431, 905, 350, 810, 245, 700, 192, 643], [596, 905, 680, 810, 780, 700, 829, 618], [509, 905, 505, 800, 512, 650, 515, 543], [501, 905, 490, 850, 470, 750, 439, 643], [521, 905, 530, 860, 560, 750, 593, 653]],
    heads: [[222, 270, 90], [810, 245, 88], [335, 302, 70], [395, 172, 92], [640, 138, 94], [622, 400, 64], [527, 243, 92], [685, 335, 86], [148, 425, 84], [873, 405, 92], [403, 348, 94], [295, 482, 90], [730, 480, 90], [158, 605, 60], [862, 570, 66], [527, 465, 92], [420, 580, 90], [618, 595, 90]].map((q, i) => [i, ...q]) },
};
const pairs = (flat) => flat.reduce((out, v, i) => (i % 2 ? out[out.length - 1].push(v) : out.push([v]), out), []);
const BLOSSOM = ['phuong', 'anh-dao', 'mai']; // trees whose clumps open green and then come into flower

/** One part of the plant, placed by the matrix (X, Y), into the picture of the plant as it now stands. */
const PART_AT = `attribute vec2 a; varying vec2 u, m; uniform vec4 box, cell; uniform vec3 X, Y; uniform vec2 shift;
void main() { vec2 q = mix(box.xy, box.zw, a); u = q + shift; m = mix(cell.xy, cell.zw, a); gl_Position = vec4(dot(X, vec3(q, 1.)) * 2. - 1., dot(Y, vec3(q, 1.)) * 2. - 1., 0., 1.); }`;
const PART = `precision highp float; varying vec2 u, m; uniform sampler2D pic, map, cut; uniform float front, bloom, all, stem;
void main() {
  vec4 c = texture2D(pic, u), k = texture2D(map, u); float wood = k.a;
  if (all > .5) { gl_FragColor = c; return; }
  if (front >= 0.) { gl_FragColor = c * smoothstep(0., .4, wood) * smoothstep(0., .05, front - k.r); return; } // stems and wood, as far as they have grown
  if (bloom < 1.) { // still green
    vec3 x = c.rgb / max(c.a, .01); float L = pow(dot(x, vec3(.3, .59, .11)), 1.5);
    vec3 green = L < .4 ? mix(vec3(.13, .24, .12), vec3(.42, .6, .22), L / .4) : mix(vec3(.42, .6, .22), vec3(.86, .92, .6), (L - .4) / .6);
    c.rgb = mix(c.rgb, green * c.a, (1. - bloom) * smoothstep(.02, .14, (x.r - x.g) / max(x.r, .01)) * smoothstep(.12, .3, x.r));
  }
  gl_FragColor = c * texture2D(cut, m).a * (stem > .5 ? 1. : 1. - smoothstep(.6, 1., wood));
}`;
const SHADER = `precision highp float;
varying vec2 p; uniform sampler2D pic, map; uniform float t, on, foot, water, look, up; uniform vec2 size; uniform vec3 air;
float noise(vec2 q) { return .5 + .25 * (sin(q.x * 31. + sin(q.y * 23.) * 1.7) + sin(q.y * 37. + sin(q.x * 19.) * 2.1)); }
// Like a real plant: the trunk leads, branches follow later and swing wider, leaves shiver on top of it (GPU Gems 3, ch. 16).
vec2 sway(vec2 u, vec3 m) {
  float high = foot - u.y, h = clamp(high / .85, 0., 1.), late = t - m.r * 1.1, beat = sin(u.x * 7. + 1.) * 1.4 + sin(u.y * 6.) * 1.2;
  float gust = .62 + .38 * sin(t * .41 + 1.) * sin(t * .23 + u.x);
  vec2 d = vec2(pow(h, 1.6) * air.x * (sin(t * .95 - h * .6) + .35 * sin(t * 1.73 + 1.)), 0.);
  d += m.r * m.r * air.y * vec2(sin(late * 1.45 + beat), .55 * sin(late * 1.2 + beat * 1.6));
  d += m.g * air.z * vec2(sin(u.x * 58. + u.y * 41. + late * 4.1), .8 * sin(u.x * 43. - u.y * 67. - late * 3.6));
  return (d * gust * (.7 + .6 * m.b) + vec2((m.b - .45) * look * h, 0.)) * smoothstep(0., .1, high) * on;
}
void main() {
  vec2 u = (p - vec2(.5, .92)) / size + vec2(.5, foot);
  vec2 v = u - sway(u, texture2D(map, u).rgb);
  if (water > 0.) v += water * smoothstep(foot - .06, foot, u.y) * on * vec2(.003 * sin(u.y * 190. - t * 2.1), .0016 * sin(u.x * 45. + t * 1.6));
  vec4 c = texture2D(pic, v); vec3 m = texture2D(map, v).rgb;
  float inside = step(0., v.x) * step(v.x, 1.) * step(0., v.y) * step(v.y, 1.);
  // Depth: what stands nearer the light (up and to the left) shades what lies behind it, more or less as the wind moves it.
  vec2 lit = vec2(-.022, -.03) * (1. + .35 * on * sin(t * .9 + u.x * 5.));
  float hid = max(texture2D(map, v + lit).b - m.b, 0.) + max(texture2D(map, v + lit * .5).b - m.b, 0.);
  float leaf = smoothstep(.02, .1, foot - v.y);
  c.rgb *= mix(vec3(1.), vec3(.62, .71, .84), clamp(hid * 1.5, 0., .8) * leaf);
  c.rgb *= 1. + (.07 * (m.b - .5) + .035 * on * m.g * sin(t * .7 + u.x * 9. - u.y * 7.)) * leaf; // the near side catches the light; sun and cloud pass over the leaves
  if (water > 0. && c.b > c.g * .98 && u.y > foot - .06) { // rings of light on the open water
    float r = length((u - vec2(.5, foot + .015)) / vec2(1., .2));
    c.rgb += smoothstep(.75, 1., sin(r * 75. - t * 1.6)) * on * .16 * c.a * (1. - smoothstep(.2, .33, r));
  }
  c *= inside;
  // The shadow on the ground: the plant's own outline, laid down to the right, softer and paler with distance, moving with it.
  float back = (foot + .012 - u.y) / .1;
  if (water < 1. && back > -.12) {
    float H = max(back, 0.) * .8; vec2 q = vec2(u.x - H * .3, foot - .02 - H);
    q -= sway(q, vec3(.3, 0., .5));
    float soft = 3. + H * 3.5, s = texture2D(pic, q, soft).a * step(.02, q.y) * smoothstep(1., .2, back) * smoothstep(-.12, .12, back) * exp(-pow((u.x - .6) / .27, 2.));
    s = max(s * .62, .5 * exp(-pow((u.x - .53) / .16, 2.) - pow((u.y - foot - .004) / .013, 2.))); // and the dark touch where it stands
    s *= up * (1. - c.a);
    c += vec4(vec3(.09, .15, .2) * s, s);
  }
  gl_FragColor = c;
}`;

const pictures = new Map(); // kind → promise of { img, map, parts, cut }, kept while the page is open
const picture = (kind) => {
  if (!pictures.has(kind)) {
    const img = new Image(); img.src = src(kind);
    pictures.set(kind, img.decode().then(() => ({ img, ...chart(img, kind) })));
    pictures.get(kind).catch(() => pictures.delete(kind)); // offline: try again next time
  }
  return pictures.get(kind);
};

/** Read the picture once, small: red = how far along the plant from its root, green = leaf or petal (not wood), blue = how near,
 *  alpha = stem or wood; and cut it into its parts. */
function chart(img, kind) {
  const N = 256, foot = AIR[kind][3], known = PARTS[kind] || {}, c = Object.assign(document.createElement('canvas'), { width: N, height: N }).getContext('2d', { willReadFrequently: true });
  c.drawImage(img, 0, 0, N, N);
  const d = c.getImageData(0, 0, N, N).data, n = N * N;
  const far = new Float32Array(n).fill(Infinity), leaf = new Float32Array(n), near = new Float32Array(n), solid = new Float32Array(n), lum = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const [r, g, b] = [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]], hi = max(r, g, b), lo = min(r, g, b);
    solid[i] = d[i * 4 + 3] / 255; lum[i] = (r * 0.3 + g * 0.59 + b * 0.11) / 255;
    leaf[i] = solid[i] * (r > g && g > b && hi < 175 && hi - lo < 105 ? 0 : 1); // brown is wood
  }
  // How far from the root, walking through the plant (through empty paper much slower): Dijkstra with buckets.
  const steps = [[]], reach = (i, at) => { if (at < far[i]) { far[i] = at; (steps[at] ||= []).push(i); } };
  for (let y = Math.round(foot * N); y < N; y++) for (let x = 0; x < N; x++) if (y > foot * N + 2 || Math.abs(x - N / 2) < N * 0.09) reach(y * N + x, 0);
  let end = 1;
  for (let at = 0; at < steps.length; at++) for (const i of steps[at] || []) {
    if (far[i] !== at) continue;
    if (solid[i] > 0.4) end = at;
    const x = i % N, y = (i / N) | 0;
    for (const [a, b, w] of [[1, 0, 5], [-1, 0, 5], [0, 1, 5], [0, -1, 5], [1, 1, 7], [1, -1, 7], [-1, 1, 7], [-1, -1, 7]]) if (x + a >= 0 && x + a < N && y + b >= 0 && y + b < N) { const j = (y + b) * N + x + a; reach(j, at + (solid[j] > 0.4 ? w : w * 14)); }
  }
  // Near things are drawn with ink and strong light and dark; the washes behind them are pale and plain.
  const wide = blur(lum, N, 3), ink = new Float32Array(n);
  for (let i = 0; i < n; i++) ink[i] = Math.abs(lum[i] - wide[i]) * solid[i];
  const drawn = blur(ink, N, 5), light = blur(lum, N, 4), body = blur(solid, N, 4);
  for (let i = 0; i < n; i++) near[i] = body[i] > 0.05 ? min(1, (drawn[i] * 7 + (light[i] / body[i]) * 0.55) * min(1, body[i] * 1.4)) : 0;
  const R = blur(far.map((v) => min(1, v / end)), N, 4), G = blur(leaf, N, 3), B = blur(near, N, 2);

  // The parts. Each: its outline, the point it hangs on, when it opens (0-1 of the growth) and how near it is.
  const at = (x, y) => min(N - 1, max(0, Math.round(y / 4))) * N + min(N - 1, max(0, Math.round(x / 4))), rnd = lot(kind), late = (a, b, x) => a + (b - a) * min(1, max(0, x));
  const stems = (known.stems || []).map((l, i, all) => { const line = pairs(l), W = known.wide * 0.9 + 4; return { line: [...line.map(([x, y]) => [x - W, y]), ...line.map(([x, y]) => [x + W, y]).reverse()], stem: true, tip: line.at(-1), px: line[0][0], py: line[0][1], t: -0.06 + (0.14 * i) / all.length, long: 0.5, z: 0.05 + i / 1000 }; });
  const heads = (known.heads || []).map(([i, x, y, r], k, all) => ({ line: ring(x, y, r, 0, rnd), mother: stems[i], px: stems[i]?.tip[0] ?? x, py: stems[i]?.tip[1] ?? y, t: late(0.3, 0.5, k / all.length), z: 2 + y / 1024, x, y, r }));
  const leaves = (known.leaves || []).map(([i, px, py, ...l], k, all) => ({ line: pairs(l), mother: stems[i], px, py, t: late(0.04, 0.3, (stems[i] ? 1 - (py - 300) / 650 : k / all.length)), z: 1 + k / 100, green: true }));
  if (kind === 'dua') for (let i = 0; i < 13; i++) { // the fronds, out of the heart of the palm; the young ones stand upright
    const a = (112 + (i * 316) / 12) * PI / 180, edge = (d, r) => [515 + cos(a + d) * r, 392 + sin(a + d) * r], old = Math.abs(a - 1.5 * PI) / 2.8;
    leaves.push({ line: [edge(PI, 26), edge(-0.36, 60), edge(-0.31, 560), edge(0.31, 560), edge(0.36, 60)], px: 515, py: 392, t: 0.06 + 0.42 * old, z: 1 + old });
  }
  if (kind === 'thong') for (let y = 862, i = 0; y > 60; y -= 72, i++) for (const side of [-1, 1]) leaves.push({ mother: leaves[2 * i - 2 + (side > 0 ? 1 : 0)], line: [[512 - side * 34, y - 62], [512 + side * 430, y - 25], [512 + side * 430, y + 118], [512 - side * 34, y + 62]], px: 512, py: y - 6, t: 0.02 + 0.45 * (1 - (y - 70) / 800), z: 1 + (y + side) / 1024 }); // each tier is carried up by the one below it
  if (known.spare) for (const o of heads) { const [x, y, r] = [o.px, o.py, 82]; leaves.push({ line: ring(x, y, r, 0.05, rnd), px: x, py: y, t: 0.02 + 0.3 * R[at(x, y)], z: 0.1, green: true, shift: [(known.spare[0] - x) / 1024, (known.spare[1] - y) / 1024] }); }
  const taken = shapes(known.leaves ? [...heads, ...leaves] : heads, N), brown = blur(leaf.map((v, i) => solid[i] - v), N, 1), trunk = new Uint8Array(n), grass = (i) => i > (foot - 0.1) * n && Math.abs(i % N - N / 2) < 60;
  for (const q = [Math.round(foot * N - 6) * N + N / 2, Math.round(foot * N - 14) * N + N / 2 - 4]; q.length;) { const i = q.pop(); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const j = i + a + b * N; if (j > 0 && j < n && !trunk[j] && brown[j] > 0.45) { trunk[j] = 1; q.push(j); } } } // brown and joined to the foot: a loose brown spot is a dry leaf
  const wood = (i) => trunk[i] === 1;
  let start = kind === 'dua' ? R[at(515, 400)] : 0.12; const woody = !known.leaves, free = (i) => solid[i] > 0.4 && !wood(i) && !taken[i] && (known.heads || !grass(i)) && i < (foot - 0.03) * n && i >= ((known.clumps || 0) / 4) * N;
  if (kind !== 'dua' && kind !== 'thong' && woody) { // foliage: clumps that together cover every leaf
    const all = []; for (let i = 0; i < n; i++) if (free(i)) all.push(i);
    for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
    let mid, r = 13; do { mid = []; r += 1; for (const i of all) if (!mid.some((j) => (i % N - j % N) ** 2 + (((i / N) | 0) - ((j / N) | 0)) ** 2 < r * r)) mid.push(i); } while (mid.length + heads.length + stems.length + leaves.length > 100);
    mid.sort((a, b) => R[a] - R[b]);
    const fork = R[mid[Math.floor(mid.length * 0.08)]], clumps = [], close = (x, y) => clumps.reduce((best, o) => (!best || (o.x - x) ** 2 + (o.y - y) ** 2 < (best.x - x) ** 2 + (best.y - y) ** 2 ? o : best), null);
    for (const i of mid) { // each hangs on the wood it comes from, or else on the clump before it, which carries it along
      let p = i; const x = i % N, y = (i / N) | 0;
      for (let k = 0; k < 200 && !(wood(p) && k > 3) && Math.hypot(p % N - x, ((p / N) | 0) - y) < r * 1.1; k++) { let q = p; for (const o of [1, -1, N, -N, N + 1, N - 1, 1 - N, -1 - N]) if (far[p + o] < far[q]) q = p + o; if (q === p) break; p = q; }
      const hangs = [(p % N) * 4, ((p / N) | 0) * 4], mother = wood(p) ? null : close(...hangs);
      clumps.push({ line: ring(x * 4, y * 4, r * 4 * 1.3, 0.1, rnd), x: x * 4, y: y * 4, px: hangs[0], py: hangs[1], mother, t: max(0.06 + 0.38 * max(0, R[i] - fork) / (1 - fork) + 0.05 * rnd(), mother ? mother.t + 0.03 : 0), z: near[i], green: Boolean(known.heads) });
    }
    leaves.push(...clumps);
    for (const o of leaves) if (o.shift) o.mother = close(o.px, o.py);
    for (const o of heads) if (!o.mother) o.mother = close(o.px, o.py);
    start = known.heads ? 0.1 : fork * 0.9;
  }
  const parts = [...stems, ...leaves, ...heads].sort((a, b) => a.z - b.z), sheet = Object.assign(document.createElement('canvas'), { width: 1024, height: 1024 }).getContext('2d'), C = 102;
  parts.forEach((o, i) => { // their outlines, side by side on one sheet
    const xs = o.line.map((q) => q[0]), ys = o.line.map((q) => q[1]), box = [max(0, min(...xs) - 12), max(0, min(...ys) - 12), min(1024, max(...xs) + 12), min(1024, max(...ys) + 12)], cx = (i % 10) * C, cy = ((i / 10) | 0) * C;
    sheet.save(); sheet.beginPath(); sheet.rect(cx, cy, C, C); sheet.clip(); sheet.translate(cx + 1, cy + 1); sheet.scale((C - 2) / (box[2] - box[0]), (C - 2) / (box[3] - box[1])); sheet.translate(-box[0], -box[1]);
    trace(sheet, o.line); sheet.fillStyle = '#fff'; sheet.fill(); if (o.green && !o.shift) { sheet.globalCompositeOperation = 'destination-out'; for (const q of heads) { trace(sheet, ring(q.x, q.y, q.r * (known.leaves ? 0.86 : 0.7), 0, () => 0)); sheet.fill(); } } sheet.restore();
    o.box = box.map((v) => v / 1024); o.cell = [cx + 1, cy + 1, cx + C - 1, cy + C - 1].map((v) => v / 1024); o.at = [o.px / 1024, o.py / 1024]; o.turn = o.stem ? 0 : (rnd() - 0.5) * 0.5;
  });
  const W = new Float32Array(n);
  for (let i = 0; i < n; i++) W[i] = i > (foot - 0.025) * n || (woody && (wood(i) || (!known.heads && grass(i))) && !(known.heads && taken[i])) ? 1 : 0;
  const A = blur(W, N, 1), map = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { map[i * 4] = R[i] * 255; map[i * 4 + 1] = G[i] * 255; map[i * 4 + 2] = B[i] * 255; map[i * 4 + 3] = A[i] * 255; }
  return { map, parts, start, cut: sheet.canvas, stalks: known.stems && stalks(known) };
}
/** The stems on their own, whole: painted in full, since in the picture flowers and leaves stand before them. */
function stalks({ stems, wide }) {
  const c = Object.assign(document.createElement('canvas'), { width: 1024, height: 1024 }).getContext('2d');
  c.lineCap = 'round';
  for (const l of stems) {
    const [first, ...rest] = pairs(l);
    for (const [w, col, dx] of [[wide, '#39452A', 0], [wide - 3, '#6E8A45', 0], [wide * 0.35, '#A3B868', -wide * 0.16]]) { // ink, colour, light from the left
      c.beginPath(); c.moveTo(first[0] + dx, first[1]); rest.forEach(([x, y], i) => { const to = rest[i + 1]; if (to) c.quadraticCurveTo(x + dx, y, (x + to[0]) / 2 + dx, (y + to[1]) / 2); else c.lineTo(x + dx, y); }); c.lineWidth = w; c.strokeStyle = col; c.stroke();
    }
  }
  return c.canvas;
}
/** The same numbers every time for the same plant. */
function lot(word) { let s = 7; for (const c of word) s = (s * 31 + c.charCodeAt(0)) >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32); }
const ring = (x, y, r, rough, rnd) => { const a = rnd() * 6, b = rnd() * 6; return Array.from({ length: 28 }, (_, i) => { const t = (i / 28) * 2 * PI, q = r * (1 + rough * (sin(t * 5 + a) + 0.6 * sin(t * 9 + b))); return [x + q * cos(t), y + q * sin(t)]; }); };
const trace = (c, line) => { c.beginPath(); line.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };
/** Which of the N × N points lie inside the parts. */
function shapes(parts, N) {
  const c = Object.assign(document.createElement('canvas'), { width: N, height: N }).getContext('2d', { willReadFrequently: true });
  c.scale(N / 1024, N / 1024); for (const o of parts) { trace(c, o.line); c.fill(); }
  const d = c.getImageData(0, 0, N, N).data; return Uint8Array.from({ length: N * N }, (_, i) => (d[i * 4 + 3] > 127 ? 1 : 0));
}
/** Two box blurs of radius r. */
function blur(a, N, r) {
  let from = a;
  for (let pass = 0; pass < 4; pass++) {
    const out = new Float32Array(a.length), [along, across] = pass % 2 ? [N, 1] : [1, N];
    for (let row = 0; row < N; row++) {
      let sum = 0; const at = (k) => from[row * across + min(N - 1, max(0, k)) * along];
      for (let k = -r; k <= r; k++) sum += at(k);
      for (let k = 0; k < N; k++) { out[row * across + k * along] = sum / (2 * r + 1); sum += at(k + r + 1) - at(k - r); }
    }
    from = out;
  }
  return from;
}

function painter(n) {
  const gl = Object.assign(document.createElement('canvas'), { width: n, height: n }).getContext('webgl', { antialias: false });
  if (!gl || gl.isContextLost()) return null; // an iPhone can hand over a context that is already lost
  const program = (...code) => {
    const prog = gl.createProgram();
    code.forEach((src, i) => { const s = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s); });
    gl.bindAttribLocation(prog, 0, 'a'); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    const at = {}; for (let i = 0; i < gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS); i++) { const { name } = gl.getActiveUniform(prog, i); at[name] = gl.getUniformLocation(prog, name); }
    const set = (all) => { for (const [k, v] of Object.entries(all)) if (at[k]) { if (v.length) gl[`uniform${v.length}fv`](at[k], v); else gl.uniform1f(at[k], v); } };
    gl.useProgram(prog); gl.uniform1i(at.pic, 0); gl.uniform1i(at.map, 1); if (at.cut) gl.uniform1i(at.cut, 2);
    return { use: () => gl.useProgram(prog), set, at };
  };
  const whole = program('attribute vec2 a; varying vec2 p; void main() { p = vec2(a.x, 1. - a.y); gl_Position = vec4(a * 2. - 1., 0., 1.); }', SHADER), part = program(PART_AT, PART);
  if (!whole || !part) return null;
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  // 0: the painting · 1: its map · 2: the outlines of its parts · 3: the plant as far as it has grown · 4: its stems
  const sheets = [0, 1, 2, 4, 3].map((i) => { const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, i % 3 ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR); return x; });
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1024, 1024, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  const frame = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sheets[4], 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  let parts = [], blossom = false, start = 0.35, shown = -1;
  const ease = (x) => { const v = max(0, min(1, x)); return v * v * (3 - 2 * v); };
  const quad = () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  /** Put the plant together as it stands at `g` (0-1) of its growth. */
  const grow = (g) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.viewport(0, 0, 1024, 1024); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); part.use();
    const full = { box: [0, 0, 1, 1], cell: [0, 0, 1, 1], X: [1, 0, 0], Y: [0, 1, 0], shift: [0, 0], bloom: 1, stem: 0 }, from = (i) => gl.uniform1i(part.at.pic, i);
    from(0); part.set({ ...full, all: 0, front: 0.02 + (g < 0.1 ? (start * g) / 0.1 : start + ((1 - start) * (g - 0.1)) / 0.4) }); quad(); // the trunk first, then the branches
    part.set({ front: -1 });
    for (const o of parts) o.now = null;
    const place = (o) => { // where the part stands now: carried by the one it hangs on, then unfolded around that point
      if (o.now) return o.now;
      const [a, b, c, d, e, f] = o.mother ? place(o.mother) : [1, 0, 0, 0, 1, 0], s = ease((g - o.t) / (o.long || 0.3)), t = o.turn * (1 - s), C = cos(t) * s, S = sin(t) * s, [x, y] = o.at, X = x - x * C + y * S, Y = y - x * S - y * C;
      return (o.now = [a * C + b * S, b * C - a * S, a * X + b * Y + c, d * C + e * S, e * C - d * S, d * X + e * Y + f]);
    };
    for (const o of parts) {
      if (g - o.t < 0.02) continue;
      const m = place(o); from(o.stem ? 4 : 0);
      part.set({ box: o.box, cell: o.cell, X: m.slice(0, 3), Y: m.slice(3), shift: o.shift || [0, 0], stem: o.stem ? 1 : 0, bloom: o.green ? 0 : blossom ? ease((g - o.t - 0.15) / 0.2) : 1 }); quad();
    }
    from(0);
    if (g > 0.8) { gl.blendColor(0, 0, 0, ease((g - 0.8) / 0.18)); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); part.set({ ...full, all: 1 }); quad(); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); } // every part is in its place: the last gaps close into the painting itself
    gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, n, n);
    gl.activeTexture(gl.TEXTURE0 + 3); gl.generateMipmap(gl.TEXTURE_2D); shown = g;
  };
  return {
    canvas: gl.canvas,
    lost: () => gl.isContextLost(),
    load(kind, { img, map, cut, stalks, parts: list, start: low }) {
      if (parts === list) return;
      parts = list; start = low; blossom = BLOSSOM.includes(kind); shown = -1;
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      for (const [i, from] of [[0, img], [2, cut], ...(stalks ? [[4, stalks]] : [])]) { gl.activeTexture(gl.TEXTURE0 + i); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, from); if (!i) gl.generateMipmap(gl.TEXTURE_2D); }
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, map);
      const [bend, swing, shiver, foot] = AIR[kind];
      whole.use(); whole.set({ air: [bend / 1000, swing / 1000, shiver / 1000], foot, water: kind === 'sen' ? 1 : 0 });
    },
    draw(g, now) {
      if (g < 1 && g !== shown) grow(g);
      whole.use(); gl.uniform1i(whole.at.pic, g < 1 ? 3 : 0);
      const tall = sized(g); whole.set({ ...now, up: ease(g / 0.3), size: [tall * (0.74 + 0.26 * g), tall] }); // a young plant is slender
      gl.clear(gl.COLOR_BUFFER_BIT); quad();
    },
  };
}
/** How tall the plant is (1 = the whole frame) at `g` of its growth, and the growth of each stage. */
const sized = (g) => 0.95 * (0.36 + 0.64 * g ** 0.8), grown = (stage) => 0.16 + (0.84 * stage) / TOP;

/** Show a plant on `canvas` (its width and height attributes set the sharpness). animate: watch it grow. windy: it then moves in the wind. */
export async function show(canvas, kind, stage, { animate = false, windy = false, sprouted = false } = {}) {
  const c = canvas.getContext('2d'), run = (canvas.run = {}), current = () => canvas.run === run, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let pic;
  try { if (!stage) { pic = new Image(); pic.src = src(sprouted ? 'mam' : 'hat'); await pic.decode(); } else pic = await picture(kind); } catch { return; } // offline and never seen: the frame stays empty
  if (!current()) return;
  if (!stage) { // a seed on the ground, or its first two leaves
    const w = canvas.width; canvas.grown = null; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, w); c.drawImage(pic, w * 0.05, w * 0.92 - w * 0.9 * 0.9, w * 0.9, w * 0.9); return;
  }
  if (canvas.painter?.lost()) canvas.painter = null;
  const n = canvas.width, art = (canvas.painter ??= painter(n)), foot = AIR[kind][3], goal = grown(stage), size = sized(goal);
  const from = !animate ? goal : canvas.grown?.kind === kind ? canvas.grown.g : 0.03, long = 1 + 4 * Math.abs(goal - from); // a new stage grows on from the last one
  canvas.grown = { kind, g: goal };
  const plain = () => { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; };
  const flat = () => { plain(); c.clearRect(0, 0, n, n); c.drawImage(pic.img, n * (0.5 - size / 2), n * (0.92 - foot * size), n * size, n * size); }; // the painting itself, without WebGL
  if (!art) { flat(); return; }
  art.load(kind, pic);
  const put = (g, now) => { art.draw(g, now); if (art.lost()) { flat(); return; } plain(); c.globalCompositeOperation = 'copy'; c.drawImage(art.canvas, 0, 0); c.globalCompositeOperation = 'source-over'; };
  if (still || (!animate && !windy)) { put(goal, { t: 0, on: 0, look: 0 }); return; }

  const [count = 0, cols] = FALL[kind] || [];
  const loose = (first) => ({ x: 0.5 + (Math.random() - 0.5) * 0.7 * size, y: 0.92 - (0.42 + Math.random() * 0.3) * size, ground: 0.915 + Math.random() * 0.04, a: Math.random() * 6, turn: 1 + Math.random() * 1.6, v: 0.045 + Math.random() * 0.035, col: cols[Math.floor(Math.random() * cols.length)], s: (0.012 + Math.random() * 0.005) * size, wait: first ? Math.random() * 9 : 1 + Math.random() * 5, life: 0 });
  const bits = windy && stage > 5 ? Array.from({ length: count }, () => loose(true)) : [];
  let t = 0, last = 0, seen = true, aim = 0, look = 0;
  const eye = new IntersectionObserver(([e]) => { seen = e.isIntersecting; }); eye.observe(canvas);
  const point = (e) => { const r = canvas.getBoundingClientRect(); aim = max(-1, min(1, (e.clientX - r.x - r.width / 2) / innerWidth)) * 0.03; }; // the near leaves slide past the far ones as the pointer moves
  if (windy) addEventListener('pointermove', point, { passive: true });
  const stop = () => { eye.disconnect(); removeEventListener('pointermove', point); };
  const next = (now) => {
    if (!current() || !canvas.isConnected) { stop(); return; }
    requestAnimationFrame(next);
    const done = from === goal || t > long;
    if (!seen || now - last < (done ? 30 : 14)) return; // off screen: nothing to draw; 30 pictures a second are enough for a breeze
    if (art.lost()) { // the browser took WebGL away (phones do, to save memory): the still painting, and a new start a moment later
      flat(); stop(); canvas.lost = (canvas.lost || 0) + 1;
      if (canvas.lost < 4) setTimeout(() => { if (current() && canvas.isConnected) show(canvas, kind, stage, { windy }); }, 1000);
      return;
    }
    const dt = min(0.06, (now - last) / 1000); last = now; t += dt; look += (aim - look) * min(1, dt * 4);
    const x = min(1, t / long), g = done ? goal : from + (goal - from) * (0.6 * x + 0.4 * x * x * (3 - 2 * x)); // one even movement, with no stop on the way
    put(g, { t, look, on: windy ? min(1, t / 3) : 0 });
    if (done && !windy) { canvas.run = {}; return; }
    if (done) bits.forEach((b, i) => {
      if ((b.wait -= dt) > 0) return;
      const down = b.y >= b.ground;
      if (!down) { b.y += b.v * dt; b.a += b.turn * dt; b.x += (0.025 + 0.045 * sin(b.a * 1.3)) * dt; } else if ((b.life += dt) > 4) { bits[i] = loose(); return; } // lies on the ground a while
      const s = b.s * n, flat = down ? 0.4 : 0.35 + 0.65 * Math.abs(cos(b.a));
      plain(); c.globalAlpha = min(1, -b.wait * 2) * min(1, 4 - b.life);
      c.translate(b.x * n, b.y * n); c.scale(1, down ? 0.45 : 1); c.rotate(b.a); c.scale(s, s * flat);
      c.beginPath(); c.moveTo(-0.6, 0); c.bezierCurveTo(-0.3, -0.62, 0.45, -0.6, 0.6, -0.12); c.lineTo(0.5, 0.02); c.lineTo(0.6, 0.16); c.bezierCurveTo(0.4, 0.6, -0.3, 0.55, -0.6, 0);
      c.fillStyle = b.col; c.fill(); c.lineWidth = 0.09; c.strokeStyle = 'rgba(50, 40, 30, .75)'; c.stroke();
    });
  };
  requestAnimationFrame(next);
}

/** The picker: every plant as a small button. */
export function plantPicker() {
  const buttons = KINDS.map(([k, name]) => h('button.plant-opt', { type: 'button', 'data-k': k, onclick: () => setKind(k) }, h('img', { src: src(k, '-nho'), width: 56, height: 56, alt: '' }), h('span', {}, name)));
  const box = h('div.plant-pick', { role: 'group', 'aria-label': 'Chọn cây hoặc hoa của bạn' }, buttons);
  const mark = (kind) => buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === kind)));
  const changed = (e) => { if (box.isConnected) mark(e.detail); else removeEventListener('treekind', changed); };
  addEventListener('treekind', changed);
  mark(getKind());
  return box;
}
