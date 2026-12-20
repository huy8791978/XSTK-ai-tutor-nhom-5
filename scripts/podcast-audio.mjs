// Turns every podcast part (public/v2/js/studio/podcast.js) into an MP3 with Gemini TTS, for the Âm nhạc player.
// Run by .github/workflows/podcast.yml with GEMINI_API_KEY; needs ffmpeg. Incremental: a part whose file exists is
// skipped, files of parts that no longer exist are deleted, and a run that hits the daily quota stops and leaves the
// rest for the next run. manifest.json lists the parts that have audio; the player reads it and falls back to the
// browser voice for the others.
import { existsSync, mkdirSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { PODCAST, partId } from '../public/v2/js/studio/podcast.js';
import { buildTts, ttsAudio } from '../worker/tts.js';
import { modelList, TTS_MODELS } from '../worker/models.js';

const DIR = fileURLToPath(new URL('../public/v2/podcast/audio/', import.meta.url));
const KEY = process.env.GEMINI_API_KEY;
if (!KEY) { console.error('GEMINI_API_KEY is not set.'); process.exit(1); }
const MODELS = modelList(process.env.GEMINI_TTS_MODELS, TTS_MODELS);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** One part → an MP3 file, trying each TTS model in turn. False when every model refused (usually the daily quota). */
async function speak(text, lang, out) {
  const body = buildTts({ text, lang, gender: 'female' });
  for (const model of MODELS) {
    for (let attempt = 0; attempt < 3; attempt++) {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
        method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': KEY }, body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      const audio = res.ok ? ttsAudio(data) : null;
      if (audio) {
        const rate = Number(/rate=(\d+)/.exec(audio.mime)?.[1] || 24000);
        // Gemini returns raw 16-bit mono PCM; 48 kbit/s MP3 keeps a spoken minute near 360 KB.
        execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 's16le', '-ar', String(rate), '-ac', '1', '-i', 'pipe:0',
          '-codec:a', 'libmp3lame', '-b:a', '48k', out], { input: Buffer.from(audio.data, 'base64') });
        return true;
      }
      const msg = String(data?.error?.message || res.status);
      console.warn(`  ${model}: ${msg.slice(0, 200)}`);
      if (res.status === 429 && /minute/i.test(msg) && attempt < 2) { await sleep(65_000); continue; } // per-minute limit: wait it out
      break; // daily quota, model unavailable or no audio: try the next model
    }
  }
  return false;
}

mkdirSync(DIR, { recursive: true });
const want = [];
for (const [lang, eps] of Object.entries(PODCAST)) eps.forEach((e, i) => e.parts.forEach((text, j) => want.push({ id: partId(lang, i, j, text), lang, text })));
const keep = new Set(want.map((w) => `${w.id}.mp3`));
for (const f of readdirSync(DIR)) if (f.endsWith('.mp3') && !keep.has(f)) { unlinkSync(join(DIR, f)); console.log(`removed ${f}`); }

let made = 0, stopped = false;
for (const w of want) {
  const out = join(DIR, `${w.id}.mp3`);
  if (existsSync(out)) continue;
  console.log(`speaking ${w.id}`);
  if (await speak(w.text, w.lang, out)) { made++; await sleep(7_000); } // stay under the per-minute limit
  else { console.warn('Every TTS model refused; the rest waits for the next run.'); stopped = true; break; }
}
const ready = want.filter((w) => existsSync(join(DIR, `${w.id}.mp3`))).map((w) => w.id);
writeFileSync(join(DIR, 'manifest.json'), `${JSON.stringify(ready)}\n`);
console.log(`made ${made}, ready ${ready.length}/${want.length}${stopped ? ' (stopped early)' : ''}`);
