"""Build a PRIVATE release staging directory from reviewed manifest + operator metadata.
Never commits, deploys, modifies public/ or changes the current site.
"""
import argparse, hashlib, json, re, shutil
from pathlib import Path
REPO=Path(__file__).resolve().parent.parent
UUID=re.compile(r'[0-9a-f-]{36}',re.I)
SLUG=re.compile(r'[a-z0-9][a-z0-9-]{0,99}')
def stage(manifest_path,metadata_path,inputs,output):
    manifest=json.loads(Path(manifest_path).read_text())
    metadata=json.loads(Path(metadata_path).read_text())
    if not isinstance(manifest,list) or not isinstance(metadata,list) or not 1<=len(manifest)<=200 or len(metadata)!=len(manifest):
        raise ValueError('Manifest and metadata mismatch')
    by_id={x['id']:x for x in manifest}
    if len(by_id)!=len(manifest):raise ValueError('Duplicate manifest id')
    out=Path(output).resolve();inputs=Path(inputs).resolve()
    if out.exists() or out==REPO or REPO in out.parents or inputs==out:raise ValueError('New private directory outside Git required')
    staged=[];used=set();records=[]
    for row in metadata:
        fid=row['fileId'];slug=row['id'];m=by_id.pop(fid,None)
        if not m or not UUID.fullmatch(fid) or not SLUG.fullmatch(slug) or slug in used:raise ValueError('Unknown or duplicate file')
        if row.get('publicationAuthorized') is not True or row.get('rights')!='authorized' or row.get('status')!='approved':raise ValueError('Explicit release authorization missing')
        if not all(isinstance(row.get(k),str) and 0<len(row[k].strip())<=500 for k in ('title','author','source','area','audience','language','version')):raise ValueError('Incomplete catalog metadata')
        if not isinstance(row.get('pages'),int) or not 1<=row['pages']<=5000 or not isinstance(row.get('tags'),list) or len(row['tags'])>30 or not all(isinstance(x,str) and 0<len(x)<=80 for x in row['tags']):raise ValueError('Invalid catalog metadata')
        source=inputs/(fid+'.pdf')
        if source.is_symlink() or not source.is_file() or source.stat().st_size!=m['bytes'] or not 16<=m['bytes']<=5*1024*1024:raise ValueError('Invalid PDF file')
        data=source.read_bytes()
        if not data.startswith(b'%PDF-') or hashlib.sha256(data).hexdigest()!=m['sha256']:raise ValueError('PDF SHA-256 mismatch')
        used.add(slug);staged.append((slug,data))
        records.append({k:row[k] for k in ('id','title','author','source','area','audience','language','version','pages','tags','status','rights')}|{'asset':'materiais/'+slug+'.pdf'})
    out.mkdir(mode=0o700);(out/'materiais').mkdir(mode=0o700)
    for slug,data in staged:(out/'materiais'/(slug+'.pdf')).write_bytes(data)
    (out/'pdfCatalog.approved.json').write_text(json.dumps(records,ensure_ascii=False,indent=2)+'\n')
    (out/'SHA256SUMS').write_text(''.join(hashlib.sha256(data).hexdigest()+'  materiais/'+slug+'.pdf\n' for slug,data in staged))
    (out/'README.txt').write_text('PACOTE PRIVADO. Revisar novamente o manifesto, direitos, parecer, identidade visual, área e acessibilidade antes de promover ao catálogo estático. Nenhum arquivo publicado automaticamente.\n')
    return len(records)
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('manifest');p.add_argument('metadata');p.add_argument('inputs');p.add_argument('output');a=p.parse_args()
    print(f'{stage(a.manifest,a.metadata,a.inputs,a.output)} arquivo(s) preparados privadamente. Nenhuma publicação realizada.')
