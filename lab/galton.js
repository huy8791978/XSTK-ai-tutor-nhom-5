// A Galton board: every ball turns left or right at 10 rows of pins, and the piles take the shape of B(10, p).
import {
  BoxGeometry, CatmullRomCurve3, CylinderGeometry, InstancedMesh, Matrix4, Mesh, MeshPhongMaterial, SphereGeometry, TubeGeometry, Vector3,
} from 'three';
import { calm, createStage } from './stage.js';
import { ROWS, BALLS, binomial, piles } from './chance.js';

const DX = 0.4, DY = 0.27, TOP = 2.6, FLOOR = -2.75, b = 0.068, ACROSS = 3, UP = 0.118; // piles are 3 balls wide
const HOP = 0.13, GAP = 0.034; // seconds per row, seconds between two balls
const binX = (k) => (k - ROWS / 2) * DX, pinY = (row) => TOP - 0.35 - row * DY, slotY = (j) => FLOOR + b + Math.floor(j / ACROSS) * UP;

export function createGalton(host, { onLost, onLanded }) {
  let clock = 0, balls = [], landed = 0;
  const stage = createStage(host, { view: { fov: 26, width: 5.3, height: 6.3, y: -0.05, tilt: 0.1, turn: -0.42 }, frame, onLost });
  const mat = { board: new MeshPhongMaterial({ shininess: 10 }), pin: new MeshPhongMaterial({ shininess: 70 }), wall: new MeshPhongMaterial({ shininess: 10 }), ball: new MeshPhongMaterial({ specular: 0x888888, shininess: 60 }), curve: new MeshPhongMaterial({ shininess: 20 }) };
  const paint = () => { for (const [k, name] of [['board', '--ultra-wash'], ['pin', '--ink-3'], ['wall', '--rule-2'], ['ball', '--ultra-fill'], ['curve', '--red']]) mat[k].color.copy(stage.ink(name)); stage.wake(); };

  const back = new Mesh(new BoxGeometry(DX * 12.2, 6, 0.1), mat.board); back.position.set(0, -0.02, -0.3);
  const sill = new Mesh(new BoxGeometry(DX * 12.2, 0.1, 0.72), mat.wall); sill.position.set(0, FLOOR - 0.05, 0);
  const M = new Matrix4();
  const pins = new InstancedMesh(new CylinderGeometry(0.036, 0.036, 0.5, 10).rotateX(Math.PI / 2), mat.pin, (ROWS * (ROWS + 1)) / 2);
  let n = 0; for (let row = 0; row < ROWS; row++) for (let k = 0; k <= row; k++) pins.setMatrixAt(n++, M.makeTranslation((k - row / 2) * DX, pinY(row), 0));
  const walls = new InstancedMesh(new BoxGeometry(0.022, 2.5, 0.46), mat.wall, ROWS + 2);
  for (let k = 0; k < ROWS + 2; k++) walls.setMatrixAt(k, M.makeTranslation(binX(k) - DX / 2, FLOOR + 1.25, 0));
  const dots = new InstancedMesh(new SphereGeometry(b, 14, 10), mat.ball, BALLS); dots.count = 0; dots.frustumCulled = false;
  const curve = new Mesh(undefined, mat.curve);
  stage.scene.add(back, sill, pins, walls, dots, curve);
  addEventListener('themechange', paint);
  paint();

  /** Where ball `q` is `t` seconds after it was let go; true once it lies in its pile. */
  function put(i, q, t) {
    const row = Math.floor(t / HOP), u = t / HOP - row;
    let x, y, z = 0, done = false;
    if (row < ROWS) { // from pin to pin in a small arc
      const x0 = (q.at[row] - row / 2) * DX, x1 = (q.at[row + 1] - (row + 1) / 2) * DX;
      x = x0 + (x1 - x0) * u; y = pinY(row) + 0.1 - DY * u * u + 0.09 * Math.sin(Math.PI * u);
    } else { // then falls into its bin
      const s = t - ROWS * HOP, y0 = pinY(ROWS) + 0.1, y1 = slotY(q.slot), side = ((q.slot % ACROSS) - 1) * 0.125;
      y = Math.max(y1, y0 - 2 * s - 6 * s * s); done = y === y1;
      x = binX(q.at[ROWS]) + side * Math.min(1, s * 6); z = ((q.slot * 7) % 5 - 2) * 0.03 * Math.min(1, s * 6);
    }
    dots.setMatrixAt(i, M.makeTranslation(x, y, z));
    return done;
  }
  function frame(dt) {
    if (landed === balls.length) return false;
    clock += dt;
    const before = landed;
    for (let i = 0; i < balls.length; i++) {
      const q = balls[i], t = clock - i * GAP;
      if (q.done) continue;
      if (t < 0) break;
      dots.count = Math.max(dots.count, i + 1);
      if (put(i, q, t)) { q.done = true; landed++; }
    }
    dots.instanceMatrix.needsUpdate = true;
    if (landed !== before) onLanded(balls.filter((q) => q.done).map((q) => q.at[ROWS]));
    return landed < balls.length;
  }

  return {
    /** Let BALLS balls go on a board that turns right with probability p. */
    drop(p) {
      balls = piles(p); clock = 0; landed = 0; dots.count = 0;
      const want = Array.from({ length: ROWS + 1 }, (_, k) => new Vector3(binX(k), FLOOR + (BALLS * binomial(k, p) * UP) / ACROSS + 0.05, 0.32));
      curve.geometry.dispose(); curve.geometry = new TubeGeometry(new CatmullRomCurve3(want, false, 'centripetal'), 120, 0.022, 6);
      if (calm()) { dots.count = BALLS; balls.forEach((q, i) => { put(i, q, 60); q.done = true; }); landed = BALLS; dots.instanceMatrix.needsUpdate = true; onLanded(balls.map((q) => q.at[ROWS])); }
      stage.wake();
    },
    destroy() { removeEventListener('themechange', paint); stage.destroy(); },
  };
}
