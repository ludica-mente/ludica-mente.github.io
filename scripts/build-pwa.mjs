import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dist = process.argv[2] || 'dist';
execFileSync(process.env.PYTHON || 'python3',[fileURLToPath(new URL('./build-pwa-icons.py',import.meta.url)),dist],{stdio:'inherit'});
const face = readFileSync(join(dist, 'ludi-face.webp')).toString('base64');
const icon = (size,maskable=false) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512"><defs><clipPath id="circle"><circle cx="256" cy="256" r="${maskable?166:246}"/></clipPath></defs>${maskable?'<rect width="512" height="512" fill="#D8F8C9"/>':''}<circle cx="256" cy="256" r="${maskable?166:246}" fill="#D8F8C9"/><image x="${maskable?90:10}" y="${maskable?90:10}" width="${maskable?332:492}" height="${maskable?332:492}" clip-path="url(#circle)" href="data:image/webp;base64,${face}"/></svg>`;
writeFileSync(join(dist,'pwa-icon.svg'),icon(512));
writeFileSync(join(dist,'pwa-icon-192.svg'),icon(192));
writeFileSync(join(dist,'pwa-maskable.svg'),icon(512,true));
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
