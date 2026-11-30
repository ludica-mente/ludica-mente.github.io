import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dist = process.argv[2] || 'dist';
execFileSync(process.env.PYTHON || 'python3',[fileURLToPath(new URL('./build-pwa-icons.py',import.meta.url)),dist],{stdio:'inherit'});
// SVG fallbacks use exactly the same raster framing as the manifest icons.
for (const [svg,png,size] of [['pwa-icon.svg','pwa-icon-512.png',512],['pwa-icon-192.svg','pwa-icon-192.png',192],['pwa-maskable.svg','pwa-maskable-512.png',512]]) {
  const data=readFileSync(join(dist,png)).toString('base64');
  writeFileSync(join(dist,svg),`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><image width="${size}" height="${size}" href="data:image/png;base64,${data}"/></svg>`);
}
const assets = readdirSync(join(dist, 'assets'), { withFileTypes: true })
  .filter(entry => entry.isFile() && /-[\w-]{6,}\.(?:js|css|webp|png|svg|woff2?|jpg|jpeg|mp3|ogg|wav)$/.test(entry.name))
  .map(entry => `assets/${entry.name}`).sort();
if (!assets.some(file => file.endsWith('.js')) || !assets.some(file => file.endsWith('.css'))) throw Error('Build PWA sem JS ou CSS');
const files = ['index.html', 'manifest.webmanifest', 'ludi-face.webp', 'pwa-icon.svg', 'pwa-icon-192.svg', 'pwa-maskable.svg', 'pwa-icon-192.png', 'pwa-icon-512.png', 'pwa-maskable-512.png', 'offline-pack.json', 'dino.svg', 'equipe-marcos.webp', 'equipe-thaynara.webp', ...assets];
const worker = readFileSync(new URL('./pwa-worker.js', import.meta.url), 'utf8');
const hash = createHash('sha256').update(worker);
for (const file of files) hash.update(file).update(readFileSync(join(dist, file)));
writeFileSync(join(dist, 'sw.js'), `const VERSION = ${JSON.stringify(hash.digest('hex').slice(0, 20))};\nconst FILES = ${JSON.stringify(files)};\n${worker}`);
console.log(`PWA: ${files.length} arquivos públicos preparados para cache.`);
