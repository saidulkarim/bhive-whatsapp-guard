import { build } from 'esbuild';
import { copyFile, access, readFile } from 'node:fs/promises';

await build({ entryPoints: ['src/content/index.ts'], bundle: true, format: 'iife', platform: 'browser', target: 'chrome120', outfile: 'dist/content.js', minify: true });
await build({ entryPoints: ['src/background/service-worker.ts'], bundle: true, format: 'esm', platform: 'browser', target: 'chrome120', outfile: 'dist/background.js', minify: true });
await copyFile('src/content/privacy.css', 'dist/privacy.css');
const manifest = JSON.parse(await readFile('dist/manifest.json', 'utf8'));
const files = new Set(['manifest.json', 'index.html', manifest.action.default_popup, manifest.background.service_worker, ...manifest.content_scripts.flatMap(script => [...(script.js ?? []), ...(script.css ?? [])])]);
for (const icon of [...Object.values(manifest.icons ?? {}), ...Object.values(manifest.action.default_icon ?? {})]) files.add(icon);
await access("dist/icons/brand.svg");
for (const file of files) { await access(`dist/${file}`); console.log(`[VERIFIED] dist/${file}`); }
console.log('bHiVE WhatsApp Guard build completed.');
