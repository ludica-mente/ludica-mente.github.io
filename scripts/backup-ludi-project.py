"""Operator-only backup of dedicated application database and known private bucket.

Run outside Git with a dedicated direct libpq connection, GPG public recipient and
the server Storage key in process environment. Does not perform hosted writes.
Require a maintenance window with Auth, uploads and other writers quiesced.
"""
import argparse, hashlib, json, os, re, subprocess, sys
from pathlib import Path
from urllib.request import Request, build_opener, HTTPRedirectHandler
from urllib.parse import quote

BUCKET = 'ludi-private-materials'
PATH_PATTERN = re.compile(r'[0-9a-f-]{36}/[0-9a-f-]{36}\.pdf', re.I)
REPO = Path(__file__).resolve().parent.parent
MAX_FILE = 5 * 1024 * 1024
MAX_OBJECTS = 20000

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        raise ValueError('Redirect denied')

def configuration(env):
    ref = env.get('LUDI_PROJECT_REF', '')
    if not re.fullmatch(r'[a-z0-9]{20}', ref) or ref == 'zgxurtuoqjzsuogmwrkg':
        raise ValueError('Dedicated Ludicamente project required')
    if env.get('PGHOST') != f'db.{ref}.supabase.co' or env.get('PGDATABASE') != 'postgres':
        raise ValueError('Use only the dedicated direct database hostname and postgres database')
    if any(env.get(k) for k in ('PGHOSTADDR','PGSERVICE','PGSERVICEFILE','PGOPTIONS')):
        raise ValueError('Ambiguous libpq configuration')
    if env.get('PGSSLMODE') != 'verify-full':
        raise ValueError('Require verified PostgreSQL TLS and trusted CA')
    key = env.get('LUDI_BACKUP_STORAGE_KEY', '')
    recipient = env.get('LUDI_BACKUP_RECIPIENT','')
    if not key or not re.fullmatch(r'[0-9A-Fa-f]{40}',recipient):
        raise ValueError('Private Storage key and GPG recipient fingerprint required')
    if env.get('LUDI_BACKUP_WRITERS_QUIESCED') != 'true':
        raise ValueError('Confirm that writers are quiesced')
    return ref,key,recipient

def subprocess_env(env):
    return {k:v for k,v in env.items() if k not in ('LUDI_BACKUP_STORAGE_KEY','LUDI_MASTER_KEY','SUPABASE_SERVICE_ROLE_KEY','LUDI_SERVER_KEY')}

def inventory(env):
    # Refuse unknown buckets instead of silently producing an incomplete backup.
    q = """select json_build_object('buckets',(select coalesce(json_agg(id order by id),'[]') from storage.buckets),'objects',(select coalesce(json_agg(x order by x.name),'[]') from (select o.name,o.updated_at,o.metadata->>'size' as bytes,f.sha256 from storage.objects o left join ludi_v085.private_files f on f.object_path=o.name where o.bucket_id='ludi-private-materials')x));"""
    data=json.loads(subprocess.check_output(['psql','-X','-A','-t','-v','ON_ERROR_STOP=1','-c',q],env=env,stderr=subprocess.DEVNULL))
    if data['buckets'] not in ([],[BUCKET]) or len(data['objects'])>MAX_OBJECTS:
        raise ValueError('Unexpected bucket or inventory size: review scope')
    names=set()
    for row in data['objects']:
        if not PATH_PATTERN.fullmatch(row['name']) or row['name'] in names:
            raise ValueError('Unexpected object path')
        names.add(row['name'])
        if not str(row['bytes']).isdigit() or not 16<=int(row['bytes'])<=MAX_FILE:
            raise ValueError('Unexpected object size')
        if row['sha256'] is not None and not re.fullmatch(r'[0-9a-f]{64}',row['sha256']):
            raise ValueError('Invalid registry hash')
    return data

def encrypt(data,path,recipient,env):
    subprocess.run(['gpg','--batch','--no-tty','--encrypt','--recipient',recipient,'--output',str(path)],input=data,check=True,env=env,stderr=subprocess.DEVNULL)

def digest(path):
    with path.open('rb') as source:
        return hashlib.file_digest(source,'sha256').hexdigest()

def run(output,env):
    ref,key,recipient=configuration(env)
    child_env=subprocess_env(env)
    output=Path(output).resolve()
    if output==REPO or REPO in output.parents or output.exists():
        raise ValueError('Use a new private directory outside Git')
    os.umask(0o077)
    output.mkdir(mode=0o700,parents=False)
    initial=inventory(child_env)
    # Full logical DB archive, including Auth and Storage metadata, not their blob bytes.
    dump=subprocess.Popen(['pg_dump','--format=custom','--no-owner','--no-privileges'],stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,env=child_env)
    try:
        result=subprocess.run(['gpg','--batch','--no-tty','--encrypt','--recipient',recipient,'--output',str(output/'database.dump.gpg')],stdin=dump.stdout,stderr=subprocess.DEVNULL,env=child_env)
        dump.stdout.close()
        if dump.wait() or result.returncode:
            raise ValueError('Encrypted database dump failed')
    finally:
        if dump.poll() is None:
            dump.kill();dump.wait()
    opener=build_opener(NoRedirect)
    headers={'apikey':key}
    if not key.startswith('sb_secret_'):
        headers['Authorization']='Bearer '+key
    manifest=[]
    for index,row in enumerate(initial['objects']):
        # Object bytes never touch plaintext disk. No external redirects.
        url=f'https://{ref}.supabase.co/storage/v1/object/authenticated/{BUCKET}/'+quote(row['name'],safe='/')
        with opener.open(Request(url,headers=headers),timeout=30) as response:
            data=response.read(MAX_FILE+1)
        sha=hashlib.sha256(data).hexdigest()
        if len(data)!=int(row['bytes']) or not data.startswith(b'%PDF-') or (row['sha256'] and sha!=row['sha256']):
            raise ValueError('Object integrity mismatch')
        name=f'object-{index:06d}.gpg'
        encrypt(data,output/name,recipient,child_env)
        manifest.append({'object':row['name'],'ciphertext':name,'bytes':len(data),'sha256':sha,'orphan':row['sha256'] is None})
    if inventory(child_env)!=initial:
        raise ValueError('Storage changed during backup; do not use as a consistent snapshot')
    encrypt(json.dumps({'format':1,'project':ref,'bucket':BUCKET,'objects':manifest},ensure_ascii=False).encode(),output/'inventory.json.gpg',recipient,child_env)
    with (output/'SHA256SUMS').open('x') as checksums:
        for path in sorted(output.glob('*.gpg')):
            checksums.write(f'{digest(path)}  {path.name}\n')
    print('Cópia lógica e objetos privados criptografados; SHA256SUMS gerado. Homologue a restauração em ambiente isolado.')

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output')
    args=parser.parse_args()
    try:
        run(args.output,os.environ)
    except Exception:
        sys.exit('Backup não concluído; mantenha a pasta parcial privada e não a trate como válida.')
