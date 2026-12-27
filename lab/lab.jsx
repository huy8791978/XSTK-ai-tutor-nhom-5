// 3D lab: React draws the controls and the results, three.js the scene. Loaded only when a page shows it.
// Text is written in Vietnamese; js/i18n.js swaps it in English mode like everywhere else.
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BALLS, ROWS, drawDigits, worstGap } from './chance.js';

const NONE = new Array(10).fill(0);
const wait = (ms) => new Promise((f) => { setTimeout(f, ms); });

/** The scene of a component: made after the first paint, removed with it. `null` when WebGL is not available. */
function useScene(load, options) {
  const host = useRef(null), scene = useRef(null), [state, setState] = useState('loading');
  useEffect(() => {
    let gone = false;
    const off = () => { scene.current?.destroy(); scene.current = null; if (!gone) setState('off'); };
    load().then((make) => (gone ? null : make(host.current, { ...options, onLost: off })))
      .then((s) => { if (gone) { s?.destroy(); return; } scene.current = s; setState('on'); })
      .catch((e) => { console.warn('lab: no 3D', e); host.current?.replaceChildren(); off(); });
    return () => { gone = true; scene.current?.destroy(); scene.current = null; };
  }, []);
  return [host, scene, state];
}

/** Re-render when the language changes (decimal comma or point). */
function useLanguage() {
  const [, again] = useState(0);
  useEffect(() => { const f = () => again((x) => x + 1); addEventListener('langchange', f); return () => removeEventListener('langchange', f); }, []);
}

function DrawCage({ dec }) {
  useLanguage();
  const [host, scene, state] = useScene(() => import('./cage.js').then((m) => m.createCage), {});
  const [counts, setCounts] = useState(NONE), [last, setLast] = useState(null), [busy, setBusy] = useState(false);
  const n = counts.reduce((a, x) => a + x, 0), alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  async function spin(times) {
    const digits = drawDigits(times), ms = times === 1 ? 1100 : 1700, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const add = (part) => setCounts((c) => { const next = [...c]; for (const d of part) next[d]++; return next; });
    setBusy(true); setLast(null);
    const shown = scene.current?.draw(digits.at(-1), ms) ?? wait(0);
    // Many draws: the results come in while the cage turns.
    const parts = times === 1 || still ? 1 : 24, size = Math.ceil(times / parts);
    if (times === 1) await shown;
    for (let i = 0; i < parts; i++) { if (parts > 1) await wait(ms / parts); if (!alive.current) return; add(digits.slice(i * size, (i + 1) * size)); }
    await shown;
    if (!alive.current) return;
    setLast(digits.at(-1)); setBusy(false);
  }
  const reset = () => { setCounts(NONE); setLast(null); scene.current?.reset(); };

  return (
    <>
      <div className="lab-stage" data-state={state}>
        <div className="lab-canvas" ref={host} aria-hidden="true" />
        {state === 'off' && <b className="lab-flat" aria-hidden="true">{last ?? '?'}</b>}
      </div>
      <div className="lab-side">
        <h2 id="lab-h">Quay thử lồng cầu</h2>
        <p>Mười quả cầu, mỗi quả có xác suất 1/10. Quay ít thì tần suất lệch nhiều; quay càng nhiều, các cột càng sát vạch 0,1.</p>
        <div className="btn-row">
          <button type="button" className="btn btn-primary" disabled={busy} onClick={() => spin(1)}>Quay 1 lần</button>
          <button type="button" className="btn btn-alt" disabled={busy} onClick={() => spin(100)}>Quay 100 lần</button>
          <button type="button" className="btn btn-alt" disabled={busy} onClick={() => spin(1000)}>Quay 1000 lần</button>
          <button type="button" className="btn btn-ghost" disabled={busy || !n} onClick={reset}>Làm lại</button>
        </div>
        <ol className="lab-bars" aria-label="Tần suất của từng số">
          {counts.map((c, d) => (
            <li key={d} data-last={d === last || undefined}>
              <span className="lab-bar"><i style={{ '--f': n ? Math.min(1, c / n / 0.25) : 0 }} /></span>
              <b>{d}</b><small>{n ? dec((c / n).toFixed(2)) : '–'}</small>
            </li>
          ))}
        </ol>
        <dl className="lab-sum">
          <div><dt>Số vừa ra</dt><dd aria-live="polite">{last ?? '–'}</dd></div>
          <div><dt>Số lần quay</dt><dd>{n}</dd></div>
          <div><dt>Lệch xa 0,1 nhất</dt><dd>{n ? dec(worstGap(counts).toFixed(3)) : '–'}</dd></div>
        </dl>
        <p className="lab-more"><a href="#mo-phong">Tự thử luật số lớn ở Phòng mô phỏng</a></p>
      </div>
    </>
  );
}

function Galton({ dec }) {
  useLanguage();
  const [p, setP] = useState(0.5), [fallen, setFallen] = useState([]);
  const [host, scene, state] = useScene(() => import('./galton.js').then((m) => m.createGalton), { onLanded: setFallen });
  useEffect(() => { if (state === 'on') { setFallen([]); scene.current?.drop(p); } }, [state]);
  const drop = () => { setFallen([]); scene.current?.drop(p); };
  if (state === 'off') return <i className="lab-none" />; // lab.css closes the gap
  const mean = fallen.length ? fallen.reduce((a, x) => a + x, 0) / fallen.length : null;
  return (
    <>
      <div className="lab-canvas" ref={host} aria-hidden="true" />
      <div className="lab-galton">
        <label><span>Xác suất rẽ phải</span> <output>{dec(p.toFixed(1))}</output>
          <input type="range" min="0.2" max="0.8" step="0.1" value={p} onChange={(e) => setP(+e.target.value)} />
        </label>
        <button type="button" className="btn btn-ghost" onClick={drop}>Thả lại</button>
        <dl className="lab-sum">
          <div><dt>Đã rơi</dt><dd>{fallen.length}/{BALLS}</dd></div>
          <div><dt>Rẽ phải trung bình</dt><dd>{mean === null ? '–' : dec(mean.toFixed(2))}</dd></div>
          <div><dt>Theo lí thuyết</dt><dd>{dec(+(ROWS * p).toFixed(1))}</dd></div>
        </dl>
      </div>
    </>
  );
}

/** Show a scene ('cage' | 'galton') in `el`; returns a function that removes it. dec: number → text in the page's language. */
export function mount(el, name, { dec }) {
  const root = createRoot(el), View = name === 'cage' ? DrawCage : Galton;
  root.render(<View dec={dec} />);
  return () => root.unmount();
}
