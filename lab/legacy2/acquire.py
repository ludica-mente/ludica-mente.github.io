"""Vendor archives only; no execution until network-isolated test."""
import hashlib,json,pathlib,sys,urllib.request,urllib.parse,re,subprocess,xml.etree.ElementTree as ET
engine,version=sys.argv[1:3];root,logs=map(pathlib.Path,sys.argv[3:]);root.mkdir(exist_ok=True);logs.mkdir(exist_ok=True);(root/"home").mkdir(exist_ok=True)
def get(url):
 with urllib.request.urlopen(url,timeout=45) as r:return r.read()
def js(url):return json.loads(get(url).decode().removeprefix(")]}'").strip())
def download(url,p):
 with urllib.request.urlopen(url,timeout=90) as r,p.open("wb") as f:
  while b:=r.read(1048576):f.write(b)
meta={"engine":engine,"requested":version}
try:
 if engine=="firefox":
  base="https://archive.mozilla.org/pub/firefox/releases/"+version+"/"
  rel="linux-x86_64/en-US/firefox-"+version+".tar.bz2"
  sums=get(base+"SHA512SUMS").decode();expected=next(l.split()[0] for l in sums.splitlines() if l.split()[-1]==rel)
  p=root/"browser.tar.bz2";download(base+rel,p);assert hashlib.sha512(p.read_bytes()).hexdigest()==expected
  meta.update(url=base+rel,sha512=expected,checksumSource=base+"SHA512SUMS")
  subprocess.run(["tar","-xjf",str(p),"-C",str(root)],check=True);exe=root/"firefox/firefox"
 else:
  # Chromium official historical snapshot lookup; nearby trunk revision is not the exact stable Chrome build.
  tag="https://chromium.googlesource.com/chromium/src/+/refs/tags/"+version
  pos=None
  for suffix in ("?format=JSON","%5E?format=JSON"):
   try:
    msg=js(tag+suffix)["message"]
    hits=re.findall(r"refs/heads/(?:master|main)@\{#(\d+)\}",msg)
    if hits:pos=int(hits[-1]);break
   except Exception:pass
  if pos is None:
   raw=js("https://chromiumdash.appspot.com/fetch_version?version="+version).get("chromium_main_branch_position")
   if raw is not None:pos=int(raw)
  if pos is None and version.startswith("53.0.2785."):
   # Official Cr-Branched-From in 53.0.2785.8 release commit.
   pos=403382;meta["positionSource"]="https://chromium.googlesource.com/chromium/src/+/c6d43518027ef223fe101efd8baa5a9b1bc979b4"
  if pos is None:raise RuntimeError("no historical commit position")
  base="https://storage.googleapis.com/chromium-browser-snapshots/"
  prefix="Linux_x64/"+str(pos)[:-3]
  url=base+"?"+urllib.parse.urlencode({"prefix":prefix,"delimiter":"/","max-keys":"1000"})
  xml=ET.fromstring(get(url));ns={"s":"http://doc.s3.amazonaws.com/2006-03-01"};positions=[]
  for x in xml.iter():
   if x.tag.endswith("Prefix") and x.text and re.fullmatch(r"Linux_x64/\d+/",x.text):positions.append(int(x.text.split("/")[1]))
  if not positions:positions=[pos,pos-1,pos+1,pos-2,pos+2]
  p=root/"browser.zip";errors=[]
  for rev in sorted(set(positions),key=lambda x:abs(x-pos))[:12]:
   url=base+f"Linux_x64/{rev}/chrome-linux.zip"
   try:download(url,p);break
   except Exception as e:errors.append(str(e))
  else:raise RuntimeError("no vendor snapshot near "+str(pos)+": "+str(errors))
  meta.update(url=url,basePosition=pos,snapshotRevision=rev,stableExact=False)
  subprocess.run(["unzip","-q",str(p),"-d",str(root)],check=True);exe=root/"chrome-linux/chrome"
 meta.update(sha256=hashlib.sha256(p.read_bytes()).hexdigest(),executable=str(exe),archiveBytes=p.stat().st_size)
 assert exe.is_file()
except Exception as e:
 meta.update(status="acquisition_blocked",error=repr(e))
 (logs/"acquisition.json").write_text(json.dumps(meta,indent=2));raise
(logs/"acquisition.json").write_text(json.dumps(meta,indent=2));print(json.dumps(meta))
