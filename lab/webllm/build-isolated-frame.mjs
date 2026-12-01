// Lab build only. Generates a release-controlled digest for a single self-contained worker.
import {readFileSync,writeFileSync,mkdirSync,copyFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
const out='isolated-dist';mkdirSync(out,{recursive:true});
const names=readdirSync('offline-dist');
if(names.length!==1||names[0]!=='offline-worker.js')throw Error('worker must be a single bundle');
const b=readFileSync('offline-dist/offline-worker.js');
if(b.length<1_000_000||b.length>8*1024*1024)throw Error('optional worker size or missing runtime');
const expected={bytes:b.length,sha256:createHash('sha256').update(b).digest('hex')};
writeFileSync(out+'/worker-digest.mjs','export const WORKER_DIGEST=Object.freeze('+JSON.stringify(expected)+');\n');
copyFileSync('offline-dist/offline-worker.js',out+'/offline-worker.js');
for(const name of ['isolated-frame.html','isolated-frame.mjs','offline-controller.mjs','isolated-host.html','isolated-host.mjs','runtime-store.mjs'])copyFileSync(name,out+'/'+name);
console.log('LUDI_ISOLATED_BUNDLE '+JSON.stringify(expected));

const shell=['isolated-frame.html','isolated-frame.mjs','offline-controller.mjs','isolated-host.html','isolated-host.mjs','runtime-store.mjs','worker-digest.mjs'];
const sh=createHash('sha256');let total=0;
for(const name of shell){const bytes=readFileSync(out+'/'+name);total+=bytes.length;sh.update(name).update(bytes);}
const template=readFileSync('lab-shell-sw.template.js','utf8');sh.update(template);
if(total+Buffer.byteLength(template)>128*1024)throw Error('lab shell budget');
writeFileSync(out+'/lab-shell-sw.js','const SHELL_VERSION='+JSON.stringify(sh.digest('hex'))+';\nconst SHELL_FILES='+JSON.stringify(shell)+';\n'+template);
console.log('LUDI_LAB_SHELL '+JSON.stringify({bytes:total+Buffer.byteLength(template),files:shell.length}));
