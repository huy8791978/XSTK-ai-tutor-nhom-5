// The draw cage of a Vietnamese lottery: ten numbered balls tumble in a wire sphere and one rolls out.
import {
  BoxGeometry, CanvasTexture, CatmullRomCurve3, CylinderGeometry, Group, Mesh, MeshPhongMaterial, Quaternion, SphereGeometry, SRGBColorSpace,
  TorusGeometry, Vector3,
} from 'three';
import { calm, createStage } from './stage.js';

const R = 1.5, r = 0.3, IN = R - r - 0.03, G = 9;
const OUT = new CatmullRomCurve3([[0, -R, 0.2], [0, -R - 0.12, 0.9], [0, -R - 0.05, 1.4], [0, -R, 1.75]].map((p) => new Vector3(...p)));

/** The digit on both sides of the ball; 6 and 9 are underlined, as on the real ones. */
function face(n, ink) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#FFFDF4'; g.fillRect(0, 0, 512, 256);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 124px "Barlow Condensed", sans-serif';
  for (const x of [128, 384]) {
    g.strokeStyle = ink; g.lineWidth = 7; g.beginPath(); g.arc(x, 128, 68, 0, 7); g.stroke();
    g.fillStyle = ink; g.fillText(String(n), x, 134);
    if (n === 6 || n === 9) g.fillRect(x - 24, 176, 48, 7);
  }
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export async function createCage(host, { onLost }) {
  await document.fonts?.load('800 124px "Barlow Condensed"').catch(() => {});
  let spin = 0, target = 0, still = 0, out = null; // out: { ball, t, done } the ball rolling down the chute
  const stage = createStage(host, { view: { fov: 28, width: 5.3, height: 5, y: -0.42, tilt: 0.2, turn: 0.38 }, frame, onLost });

  const brass = new MeshPhongMaterial({ color: 0xf2b705, specular: 0xfff1c0, shininess: 60 }), frameMat = new MeshPhongMaterial({ color: 0xaeb9f2, shininess: 30 });
  const cage = new Group(), ring = new TorusGeometry(R, 0.018, 6, 72);
  for (let i = 0; i < 6; i++) { const m = new Mesh(ring, brass); m.rotation.x = (i * Math.PI) / 6; cage.add(m); } // circles through the axle
  for (const x of [-0.95, -0.42, 0.42, 0.95]) { const m = new Mesh(new TorusGeometry(Math.sqrt(R * R - x * x), 0.018, 6, 64), brass); m.rotation.y = Math.PI / 2; m.position.x = x; cage.add(m); }
  const bar = (a, b, w, mat) => { const d = b.clone().sub(a), m = new Mesh(new CylinderGeometry(w, w, d.length(), 10), mat); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), d.normalize()); return m; };
  const v = (x, y, z) => new Vector3(x, y, z);
  cage.add(bar(v(-1.78, 0, 0), v(-R, 0, 0), 0.05, brass), bar(v(R, 0, 0), v(1.95, 0, 0), 0.05, brass), bar(v(1.95, 0, 0), v(1.95, 0.5, 0), 0.04, brass), bar(v(1.95, 0.5, 0), v(2.25, 0.5, 0), 0.06, brass));
  const stand = new Group();
  for (const x of [-1.72, 1.72]) for (const z of [-0.6, 0.6]) stand.add(bar(v(x, 0, 0), v(x, -1.95, z), 0.05, frameMat));
  const base = new Mesh(new BoxGeometry(3.9, 0.12, 1.7), frameMat); base.position.y = -2; stand.add(base);
  for (const x of [-0.36, 0.36]) stand.add(bar(v(x, -R - 0.3, 0.2), v(x, -R - 0.42, 1.95), 0.03, brass)); // the chute
  stand.add(bar(v(-0.36, -R - 0.42, 1.95), v(0.36, -R - 0.42, 1.95), 0.03, brass));
  stage.scene.add(cage, stand);

  const ball = new SphereGeometry(r, 28, 20);
  const balls = Array.from({ length: 10 }, (_, n) => {
    const m = new Mesh(ball, new MeshPhongMaterial({ map: face(n, '#1B2A8C'), specular: 0x666666, shininess: 50 }));
    const a = n * 2.4; m.position.set(Math.cos(a) * 0.6, -0.5 + (n % 3) * 0.45, Math.sin(a) * 0.6);
    m.quaternion.setFromAxisAngle(v(Math.sin(n), Math.cos(n), 0.3).normalize(), n);
    m.userData.v = v(0, 0, 0);
    stage.scene.add(m);
    return m;
  });

  const nrm = v(0, 0, 0), wall = v(0, 0, 0), tmp = v(0, 0, 0), q = new Quaternion();
  function step(dt) {
    let fastest = 0;
    for (const m of balls) {
      if (m === out?.ball) continue;
      const p = m.position, vel = m.userData.v;
      vel.y -= G * dt; p.addScaledVector(vel, dt);
      const d = p.length();
      if (d > IN) { // the wires push the ball back in and drag it round
        nrm.copy(p).divideScalar(d); p.copy(nrm).multiplyScalar(IN);
        const into = vel.dot(nrm); if (into > 0) vel.addScaledVector(nrm, -1.35 * into);
        wall.set(0, -spin * p.z, spin * p.y); vel.lerp(wall, Math.min(1, dt * (spin ? 7 : 3)));
      }
      const speed = vel.length(); fastest = Math.max(fastest, speed);
      if (speed > 0.05) { tmp.set(vel.z, 0.2, -vel.x).normalize(); m.quaternion.premultiply(q.setFromAxisAngle(tmp, (speed * dt) / r)); }
    }
    for (let i = 0; i < 10; i++) for (let j = i + 1; j < 10; j++) {
      const a = balls[i], b = balls[j];
      if (a === out?.ball || b === out?.ball) continue;
      const d = nrm.subVectors(b.position, a.position).length();
      if (d >= 2 * r || !d) continue;
      nrm.divideScalar(d); a.position.addScaledVector(nrm, d / 2 - r); b.position.addScaledVector(nrm, r - d / 2);
      const k = a.userData.v.dot(nrm) - b.userData.v.dot(nrm);
      if (k > 0) { a.userData.v.addScaledVector(nrm, -0.8 * k); b.userData.v.addScaledVector(nrm, 0.8 * k); }
    }
    return fastest;
  }

  const front = new Quaternion();
  /** t = 0…1 along the chute, turning so the digit ends up towards the viewer. */
  function roll(t) {
    const m = out.ball, e = 1 - (1 - t) ** 3;
    OUT.getPoint(e, m.position); m.scale.setScalar(1 + 0.6 * e);
    front.setFromAxisAngle(v(0, 1, 0), 0.38);
    q.setFromAxisAngle(v(1, 0, 0), (1 - e) * 9);
    m.quaternion.copy(front).multiply(q);
  }

  function frame(dt) {
    spin += (target - spin) * Math.min(1, dt * 3.5); if (!target && Math.abs(spin) < 0.02) spin = 0;
    cage.rotation.x += spin * dt;
    let fast = 0;
    for (let i = 0; i < 4; i++) fast = Math.max(fast, step(dt / 4));
    if (out && out.t < 1) { out.t = Math.min(1, out.t + dt / 0.9); roll(out.t); if (out.t === 1) out.done(); }
    still = spin || fast > 0.12 || (out && out.t < 1) ? 0 : still + dt;
    return still < 0.5;
  }
  const back = () => { // the last ball goes back in from the top
    if (!out) return;
    out.ball.scale.setScalar(1); out.ball.position.set(0, 0.7, 0); out.ball.userData.v.set(0.5, 0, 0.3); out = null;
  };

  if (calm()) for (let i = 0; i < 900; i++) step(1 / 120); // settled from the first frame
  stage.wake();
  return {
    /** Turn the cage for `ms`, then let ball `n` roll out. Resolves when it has stopped. */
    async draw(n, ms) {
      back();
      if (calm()) { out = { ball: balls[n], t: 1, done() {} }; roll(1); still = 0; stage.wake(); return; }
      still = 0; target = 7; stage.wake();
      await new Promise((f) => { setTimeout(f, ms); });
      target = 0;
      await new Promise((done) => { out = { ball: balls[n], t: 0, done }; still = 0; stage.wake(); setTimeout(done, 1600); }); // off screen the loop is paused: do not wait for it
    },
    reset() { back(); still = 0; stage.wake(); },
    destroy: stage.destroy,
  };
}
