// Headless Chrome over the DevTools protocol, and a server for public/ whose /api/ai is answered by the test.
// No browser library: Chrome is already on GitHub's runners and on our computers. CHROME=/path/to/chrome overrides.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** Wait until fn() is truthy; the last value it gave is in the error. */
export async function until(fn, what, ms = 10_000) {
  let v; const end = Date.now() + ms;
  do { v = await fn(); if (v) return v; await sleep(60); } while (Date.now() < end);
  throw new Error(`waited ${ms / 1000}s for ${what}`);
}

const ROOT = fileURLToPath(new URL('../../public', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };

/** api(task, payload) → { status?, body }. down: paths that fail, to play a lost connection. */
export async function serve(api) {
  const s = { down: new Set(), calls: [] };
  const srv = createServer(async (req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (path.startsWith('/api/')) {
      let raw = ''; for await (const c of req) raw += c;
      const { task, payload } = JSON.parse(raw || '{}'); s.calls.push({ task, payload });
      const { status = 200, body } = api(task, payload) || { status: 503, body: { error: 'AI tắt trong bài kiểm tra' } };
      res.writeHead(status, { 'content-type': 'application/json' }); return res.end(JSON.stringify(body));
    }
    const file = normalize(join(ROOT, path.endsWith('/') ? `${path}index.html` : path));
    if (s.down.has(path) || !file.startsWith(ROOT + sep)) { res.writeHead(503); return res.end(); }
    try { const body = await readFile(file); res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache' }); res.end(body); } catch { res.writeHead(404); res.end(); }
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  return Object.assign(s, { url: `http://localhost:${srv.address().port}`, close: () => { srv.closeAllConnections(); srv.close(); } });
}

const CHROME = [process.env.CHROME, '/usr/bin/google-chrome', '/usr/bin/chromium', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((p) => p && existsSync(p));

export async function launch() {
  if (!CHROME) throw new Error('Chrome not found: set CHROME to its path');
  const dir = mkdtempSync(join(tmpdir(), 'xstk-chrome-'));
  // CI machines have no user namespaces for Chrome's sandbox; only our own pages are opened there.
  const proc = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--mute-audio', '--hide-scrollbars', '--enable-unsafe-swiftshader', ...(process.env.CI ? ['--no-sandbox'] : []), 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const ws = new WebSocket(await new Promise((ok, no) => { let out = ''; proc.stderr.on('data', (d) => { out += d; const m = out.match(/ws:\/\/\S+/); if (m) ok(m[0]); }); proc.on('exit', () => no(new Error(`Chrome stopped: ${out.slice(-400)}`))); setTimeout(() => no(new Error('Chrome did not start')), 30_000).unref(); }));
  await new Promise((r) => { ws.onopen = r; });
  let id = 0; const wait = new Map(), heard = new Set();
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (!m.id) return heard.forEach((f) => f(m)); const [ok, no] = wait.get(m.id); wait.delete(m.id); m.error ? no(new Error(m.error.message)) : ok(m.result); };
  const send = (method, params = {}, sessionId) => new Promise((ok, no) => { wait.set(++id, [ok, no]); ws.send(JSON.stringify({ id, method, params, sessionId })); });

  /** A fresh profile (nothing stored but `store`) at one screen size. */
  async function page(url, { w = 1280, h = 800, store = {}, cdn } = {}) {
    const { browserContextId } = await send('Target.createBrowserContext'), { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true }), s = (m, p) => send(m, p, sessionId), errors = [];
    heard.add((m) => {
      if (m.sessionId !== sessionId) return;
      if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
      if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error' && m.params.entry.url?.startsWith(url) && !m.params.entry.url.includes('/api/')) errors.push(`${m.params.entry.text} ${m.params.entry.url}`);
    });
    await Promise.all([s('Page.enable'), s('Runtime.enable'), s('Log.enable'), s('Network.enable'), s('Emulation.setFocusEmulationEnabled', { enabled: true }),
      s('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 }), s('Emulation.setTouchEmulationEnabled', { enabled: w < 700 }),
      s('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }),
      s('Network.setBlockedURLs', { urls: ['*://fonts.googleapis.com/*', '*://fonts.gstatic.com/*', ...(cdn ? [] : ['*://cdn.jsdelivr.net/*'])] })]); // the result must not hang on another site
    if (cdn) { // cdn(url) → the source of a stand-in library, or nothing: refused
      heard.add(async (m) => {
        if (m.sessionId !== sessionId || m.method !== 'Fetch.requestPaused') return;
        const { requestId, request } = m.params, code = await cdn(request.url);
        await (code ? s('Fetch.fulfillRequest', { requestId, responseCode: 200, responseHeaders: [{ name: 'content-type', value: 'text/javascript' }, { name: 'access-control-allow-origin', value: '*' }], body: Buffer.from(code).toString('base64') })
          : s('Fetch.failRequest', { requestId, errorReason: 'BlockedByClient' })).catch(() => { /* the page is gone */ });
      });
      await s('Fetch.enable', { patterns: [{ urlPattern: '*://cdn.jsdelivr.net/*' }] });
    }
    await s('Page.addScriptToEvaluateOnNewDocument', { source: `if(!sessionStorage.seeded){sessionStorage.seeded=1;for(const [k,v] of Object.entries(${JSON.stringify(store)}))localStorage.setItem(k,v)}` });
    const p = {
      errors, s,
      eval: async (f, ...a) => { const r = await s('Runtime.evaluate', { expression: `(${f})(...${JSON.stringify(a)})`, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; },
      open: async (hash = '') => { await s('Page.navigate', { url: `${url}/${hash}` }); await until(() => p.eval(() => !!document.querySelector('.pane:not([hidden])') && document.body.classList.contains('vc-ready')).catch(() => false), `the page ${hash || 'home'}`, 30_000); await p.eval(() => document.fonts.ready.then(() => true)); }, // a font that arrives moves the buttons; 30 s: without a graphics card the painted plant holds the page up
      go: async (route) => { await p.eval((r) => { location.hash = r; }, route); await until(() => p.eval((r) => document.body.dataset.page === r.split('?')[0], route), `page ${route}`); },
      text: (sel = 'main') => p.eval((q) => [...document.querySelectorAll(q)].filter((e) => e.checkVisibility()).map((e) => e.innerText).join('\n'), sel),
      /** A real click in the middle of the first visible match (optionally by its text); fails when something else is on top. */
      click: async (sel, text) => {
        const at = await until(() => p.eval((q, t) => { const e = [...document.querySelectorAll(q)].find((x) => x.checkVisibility() && !x.disabled && (!t || x.innerText.trim() === t)); if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, top = document.elementFromPoint(x, y); return { x, y, over: e.contains(top) ? '' : top?.outerHTML.slice(0, 120) || 'nothing' }; }, sel, text), `${sel} ${text || ''}`);
        if (at.over) throw new Error(`${sel} ${text || ''} is covered by ${at.over}`);
        for (const type of ['mousePressed', 'mouseReleased']) await s('Input.dispatchMouseEvent', { type, x: at.x, y: at.y, button: 'left', clickCount: 1 });
      },
      close: () => send('Target.disposeBrowserContext', { browserContextId }),
    };
    return p;
  }
  return { page, close: async () => { await send('Browser.close').catch(() => {}); await new Promise((r) => (proc.exitCode === null ? proc.on('exit', r) : r())); try { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* Windows still holds a file: the system cleans its temp folder */ } } };
}
