import {createHash} from 'node:crypto';
import {existsSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {PDF_CATALOG} from '../src/data/pdfCatalog';
import {approvedPdfRecords,isPdfHeader,MAX_PDF_BYTES} from '../src/utils/pdfLibrary';
import {OFFLINE_MEDIA,approvedOfflineMedia} from '../src/data/offlineMedia';
import {isPackEntry,type PackEntry} from '../src/utils/offlinePack';
const dist=process.argv[2]||'dist';
const records=[...approvedPdfRecords(PDF_CATALOG).map(p=>({path:p.asset,title:p.title,kind:'pdf' as const})),...approvedOfflineMedia(OFFLINE_MEDIA).map(p=>({path:p.asset,title:p.title,kind:p.kind}))];
const paths=new Set<string>();const mime:Record<string,string>={pdf:'application/pdf',mp3:'audio/mpeg',ogg:'audio/ogg',wav:'audio/wav',mp4:'video/mp4',webm:'video/webm'};
const entries:PackEntry[]=records.map(r=>{
 if(paths.has(r.path))throw Error('Duplicate offline path: '+r.path);paths.add(r.path);
 const data=readFileSync(join(dist,r.path));
 if(r.kind==='pdf'&&(!isPdfHeader(data)||data.length>MAX_PDF_BYTES))throw Error('Invalid PDF: '+r.path);
 const entry={...r,bytes:data.length,sha256:createHash('sha256').update(data).digest('hex'),mime:mime[r.path.split('.').pop()!]};
 if(!isPackEntry(entry))throw Error('Invalid offline entry: '+r.path);return entry;
});
for(const folder of ['materiais','midia'])if(existsSync(join(dist,folder)))for(const item of readdirSync(join(dist,folder),{withFileTypes:true})){
 if(!item.isFile()||!paths.has(folder+'/'+item.name))throw Error('Public file without approved catalogue entry: '+folder+'/'+item.name);
}
writeFileSync(join(dist,'offline-pack.json'),JSON.stringify({version:1,entries}));
console.log('Offline pack:',entries.length,'authorized resources');
