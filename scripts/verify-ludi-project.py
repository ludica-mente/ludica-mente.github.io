"""Verify encrypted backup integrity without writing to any database or Storage."""
import argparse, hashlib, json, re, subprocess
from pathlib import Path

def verify(directory):
    root=Path(directory).resolve()
    expected={}
    for line in (root/'SHA256SUMS').read_text().splitlines():
        sha,name=line.split('  ',1)
        if not re.fullmatch(r'[0-9a-f]{64}',sha) or not re.fullmatch(r'(?:database\.dump|inventory\.json|object-\d{6})\.gpg',name) or name in expected:
            raise ValueError('Invalid manifest')
        expected[name]=sha
    if not {'database.dump.gpg','inventory.json.gpg'}<=expected.keys():
        raise ValueError('Incomplete manifest')
    if {p.name for p in root.glob('*.gpg')}!=expected.keys():
        raise ValueError('Unexpected/missing encrypted files')
    for name,sha in expected.items():
        path=root/name
        if path.is_symlink() or not path.is_file():
            raise ValueError('Unexpected filesystem object')
        with path.open('rb') as file:
            if hashlib.file_digest(file,'sha256').hexdigest()!=sha:
                raise ValueError('Ciphertext checksum mismatch')
    manifest=json.loads(subprocess.check_output(['gpg','--batch','--decrypt',str(root/'inventory.json.gpg')],stderr=subprocess.DEVNULL))
    if manifest['format']!=1 or manifest['bucket']!='ludi-private-materials':
        raise ValueError('Unsupported backup format')
    names={x['ciphertext'] for x in manifest['objects']}
    if len(names)!=len(manifest['objects']) or names!=expected.keys()-{'database.dump.gpg','inventory.json.gpg'}:
        raise ValueError('Object inventory mismatch')
    for row in manifest['objects']:
        data=subprocess.check_output(['gpg','--batch','--decrypt',str(root/row['ciphertext'])],stderr=subprocess.DEVNULL)
        if len(data)!=row['bytes'] or hashlib.sha256(data).hexdigest()!=row['sha256'] or not data.startswith(b'%PDF-'):
            raise ValueError('Plaintext integrity mismatch')
    dump=subprocess.Popen(['gpg','--batch','--decrypt',str(root/'database.dump.gpg')],stdout=subprocess.PIPE,stderr=subprocess.DEVNULL)
    try:
        result=subprocess.run(['pg_restore','--file=/dev/null'],stdin=dump.stdout,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        dump.stdout.close()
        if dump.wait() or result.returncode:
            raise ValueError('Database archive invalid')
    finally:
        if dump.poll() is None:
            dump.kill();dump.wait()
    print('Checksums, objetos decifrados e leitura integral do dump verificados. Sem restauração real.')

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('directory')
    try: verify(p.parse_args().directory)
    except Exception: raise SystemExit('Falha de verificação; não restaurar este conjunto.')
