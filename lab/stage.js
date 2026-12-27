// What both scenes share: one canvas that draws only while something moves and is on screen.
import { PerspectiveCamera, Scene, WebGLRenderer, HemisphereLight, DirectionalLight, Color } from 'three';

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * frame(dt) moves the scene and returns true while it still moves; view: { fov, height, width, y, tilt } frames
 * `width` × `height` world units around y. onLost: the GPU dropped the canvas. Returns { scene, wake, ink, destroy }.
 */
export function createStage(host, { view, frame, onLost }) {
  const renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  const el = renderer.domElement, scene = new Scene(), camera = new PerspectiveCamera(view.fov, 1, 0.1, 60);
  host.append(el);
  const sun = new DirectionalLight(0xffffff, 2.4);
  sun.position.set(-3, 5, 6);
  scene.add(new HemisphereLight(0xffffff, 0x8890c0, 1.7), sun);

  let raf = 0, last = 0, seen = false, turn = view.turn ?? 0;
  const place = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, innerWidth < 700 ? 1.5 : 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const half = Math.tan((view.fov * Math.PI) / 360), d = Math.max(view.height / 2 / half, view.width / 2 / half / camera.aspect);
    camera.position.set(Math.sin(turn) * d, view.y + d * view.tilt, Math.cos(turn) * d);
    camera.lookAt(0, view.y, 0);
    camera.updateProjectionMatrix();
  };
  const loop = (t) => {
    raf = 0;
    const dt = Math.min(0.05, last ? (t - last) / 1000 : 1 / 60), more = frame(dt);
    last = more ? t : 0;
    renderer.render(scene, camera);
    if (more) wake();
  };
  const wake = () => { if (!raf && seen && !document.hidden) raf = requestAnimationFrame(loop); };

  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; last = 0; wake(); });
  io.observe(host);
  const ro = new ResizeObserver(() => { place(); wake(); });
  ro.observe(host);
  const shown = () => { last = 0; wake(); };
  document.addEventListener('visibilitychange', shown);

  // Drag sideways to look around; vertical swipes still scroll the page.
  let from = null;
  const down = (e) => { from = { x: e.clientX, turn }; el.setPointerCapture(e.pointerId); };
  const move = (e) => { if (!from) return; turn = Math.max(-0.7, Math.min(0.7, from.turn - (e.clientX - from.x) / 260)); place(); wake(); };
  const up = () => { from = null; };
  el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move);
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('webglcontextlost', (e) => { e.preventDefault(); onLost(); });

  return {
    scene, wake,
    /** A colour of the page's current theme, by its CSS variable. */
    ink: (name) => new Color(getComputedStyle(host).getPropertyValue(name).trim() || '#888'),
    destroy() {
      cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); document.removeEventListener('visibilitychange', shown);
      scene.traverse((o) => { o.geometry?.dispose(); for (const m of [o.material].flat()) { m?.map?.dispose(); m?.dispose(); } if (o.isInstancedMesh) o.dispose(); });
      renderer.dispose(); el.remove();
    },
  };
}
