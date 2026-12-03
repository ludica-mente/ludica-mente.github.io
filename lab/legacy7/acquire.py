import hashlib,json,pathlib,sys,urllib.request,subprocess
bid=sys.argv[1];root,logs=map(pathlib.Path,sys.argv[2:]);root.mkdir(exist_ok=True);logs.mkdir(exist_ok=True)
def download(url,p):
 with urllib.request.urlopen(url,timeout=120) as r,p.open("wb") as f:
  while True:
   b=r.read(1048576)
   if not b:break
   f.write(b)
if bid=="chromium53":
 url="https://storage.googleapis.com/chromium-browser-snapshots/Linux_x64/403380/chrome-linux.zip";p=root/"browser.zip";download(url,p)
 expected="898c9414f2606725121165e023a990a7118ddba56eefa6038d108d8534882080";assert hashlib.sha256(p.read_bytes()).hexdigest()==expected
 subprocess.run(["unzip","-q",str(p),"-d",str(root)],check=True)
else:
 version={"firefox49":"49.0.2","firefox50":"50.1.0","firefox52":"52.0.2"}[bid];base="https://archive.mozilla.org/pub/firefox/releases/"+version+"/";rel="linux-x86_64/en-US/firefox-"+version+".tar.bz2";url=base+rel;p=root/"browser.tar.bz2"
 with urllib.request.urlopen(base+"SHA512SUMS",timeout=60) as r:sums=r.read().decode()
 expected=next(l.split()[0] for l in sums.splitlines() if l.split()[-1]==rel)
 download(url,p);assert hashlib.sha512(p.read_bytes()).hexdigest()==expected
 subprocess.run(["tar","-xjf",str(p),"-C",str(root)],check=True)
(logs/"acquisition.json").write_text(json.dumps({"browserId":bid,"url":url,"sha256":hashlib.sha256(p.read_bytes()).hexdigest(),"vendorExpected":expected,"size":p.stat().st_size},indent=2));p.unlink()
