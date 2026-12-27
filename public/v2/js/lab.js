// Loads the 3D lab (public/lab/, built from lab/ with React and three.js) once its place is about to be seen and the
// page has finished loading, so it never delays the first paint. If it cannot load, its place is removed.
import { dec } from './i18n.js';

/** name: 'cage' | 'galton'. Removes the scene when `el` has left the page. */
export function showLab(el, name) {
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    const go = () => import('../../lab/lab.js').then((m) => {
      if (!el.isConnected) return;
      const stop = m.mount(el, name, { dec });
      const gone = new MutationObserver(() => { if (!el.isConnected) { gone.disconnect(); stop(); } });
      gone.observe(document.querySelector('[data-view]') || document.body, { childList: true, subtree: true });
    }).catch((err) => { console.warn('lab', err); el.remove(); });
    const idle = () => (window.requestIdleCallback ? requestIdleCallback(go, { timeout: 1500 }) : setTimeout(go, 200));
    if (document.readyState === 'complete') idle(); else addEventListener('load', idle, { once: true });
  }, { rootMargin: '200px' });
  io.observe(el);
}
