// npm run build:lab → bundles the 3D lab (React + three.js) into public/lab/. The result is committed, so the deploy
// needs no build step; tests/lab.test.mjs fails when it is older than the sources.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = new URL('./', import.meta.url), out = new URL('../public/lab/', import.meta.url);
/** One hash for all sources (line endings aside) and the exact library versions. */
export function sourceHash() {
  const read = (f, base = here) => readFileSync(new URL(f, base), 'utf8').replace(/\r\n/g, '\n');
  const { react, three, esbuild } = JSON.parse(read('../package.json')).devDependencies;
  const files = readdirSync(here).filter((f) => /\.jsx?$/.test(f)).sort();
  return createHash('sha256').update([react, three, esbuild, ...files.map((f) => f + read(f))].join('\0')).digest('hex').slice(0, 16);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { build } = await import('esbuild');
  rmSync(out, { recursive: true, force: true });
  const r = await build({
    entryPoints: [fileURLToPath(new URL('lab.jsx', here))], outdir: fileURLToPath(out), bundle: true, splitting: true, format: 'esm', minify: true,
    target: 'es2022', jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' }, chunkNames: '[name]-[hash]', legalComments: 'eof', metafile: true,
  });
  writeFileSync(new URL('source.txt', out), `${sourceHash()}\n`);
  for (const [f, o] of Object.entries(r.metafile.outputs)) console.log(f, Math.round(o.bytes / 1024), 'KB');
}
