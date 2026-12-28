import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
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
const files = ['index.html', 'manifest.webmanifest', 'ludi-face.webp', 'pwa-icon-192.png', 'pwa-icon-512.png', 'pwa-maskable-512.png', 'offline-pack.json', 'dino.svg', 'equipe-marcos.webp', 'equipe-thaynara.webp', ...assets];
// SVG compatibility aliases remain published but are not needed by the current HTML or manifest.
// Mandatory shared web/PWA budgets; no models, optional PDFs or videos in the application shell.
const sizes=files.map(file=>({file,bytes:readFileSync(join(dist,file)).length}));
const sum=sizes.reduce((n,r)=>n+r.bytes,0);
const gzipTotal=assets.filter(x=>/\.(js|css)$/.test(x)).reduce((n,x)=>n+gzipSync(readFileSync(join(dist,x))).length,0);
const js=assets.find(x=>/\/index-[\w-]+\.js$/.test(x));const css=assets.find(x=>/\/index-[\w-]+\.css$/.test(x));
if(!js||!css)throw Error('Entradas JS/CSS não localizadas para orçamento');
const initialJS=gzipSync(readFileSync(join(dist,js))).length,initialCSS=gzipSync(readFileSync(join(dist,css))).length;
const report={initialJS,initialCSS,gzipTotal,coreBytes:sum,largest:sizes.sort((a,b)=>b.bytes-a.bytes).slice(0,5)};
console.log('LUDI_RESOURCE_BUDGET '+JSON.stringify(report));
if(initialJS>350*1024||initialCSS>40*1024||gzipTotal>680*1024||sum>3*1024*1024||sizes.some(x=>x.bytes>1024*1024))throw Error('Orçamento obrigatório de recursos excedido. Otimize antes de publicar.');
const worker = readFileSync(new URL('./pwa-worker.js', import.meta.url), 'utf8');
const entryPath=join(dist,'index.html');
const html=readFileSync(entryPath,'utf8').replace(/<meta name="ludi-release" content="[^"]*">/g,'');
const hash = createHash('sha256').update(worker);
for (const file of files) hash.update(file).update(file==='index.html'?html:readFileSync(join(dist,file)));
const version=hash.digest('hex').slice(0,20);
if(!html.includes('</head>'))throw Error('HTML sem cabeçalho de release');
writeFileSync(entryPath,html.replace('</head>',`<meta name="ludi-release" content="${version}"></head>`));
const digests=Object.fromEntries(files.map(file=>{const bytes=readFileSync(join(dist,file));return [file,{bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')}];}));
writeFileSync(join(dist, 'sw.js'), `const VERSION = ${JSON.stringify(version)};\nconst FILES = ${JSON.stringify(files)};\nconst FILE_DIGESTS = ${JSON.stringify(digests)};\n${worker}`);
console.log(`PWA: ${files.length} arquivos públicos preparados para cache.`);
