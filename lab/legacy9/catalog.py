import functools,hashlib,http.server,json,os,pathlib,re,signal,socket,socketserver,subprocess,sys,threading,time
dist=pathlib.Path("/inputs/dist");root=pathlib.Path("/home/ludi");logs=pathlib.Path("/evidence")
assert os.getuid()==10001 and set(os.listdir("/sys/class/net"))=={"lo"}
assert os.uname().release=="4.4.0-210-generic",os.uname().release
with socket.socket() as s:s.settimeout(1);assert s.connect_ex(("1.1.1.1",443))!=0
bid=pathlib.Path("/inputs/browser-id").read_text().strip();ram=int(pathlib.Path("/inputs/ram-mib").read_text())
expected={"chromium53":"53.0.2785.0","firefox49":"49.0.2","firefox50":"50.1.0","firefox52":"52.0.2"}[bid]
exe="/inputs/browser/chrome-linux/chrome" if bid=="chromium53" else "/inputs/browser/firefox/firefox"
v=subprocess.check_output([exe,"--version"],stderr=subprocess.STDOUT,universal_newlines=True,timeout=15).strip()
assert expected in v,v
def meminfo():
 return {a.split(":")[0]:int(a.split()[1]) for a in pathlib.Path("/proc/meminfo").read_text().splitlines() if len(a.split())>=2 and a.split()[1].isdigit()}
bootmem=meminfo()
assert bootmem["SwapTotal"]==0
assert 0<bootmem["MemTotal"]<=ram*1024 and bootmem["MemTotal"]>=ram*1024*.8

manifest=(pathlib.Path("/inputs")/"catalog-manifest.json").read_bytes()
assert hashlib.sha256(manifest).hexdigest()=="ca4ff27a1135b4e0f5c928bdcb2d2e3170bae9359a8f46e131e81564e7acf21a"
m=json.loads(manifest.decode("utf-8"));assert m["included"]==97 and len(m["records"])==97
files={p.name:p.read_bytes() for p in pathlib.Path("/inputs/catalog").iterdir() if p.is_file() and p.name!="expected.js"}
for row in m["files"]:assert hashlib.sha256(files[row["path"].lstrip("/")]).hexdigest()==row["sha256"],row["path"]
assert "sw.js" in files
phase="online";step=0;events=[];gets=[];lock=threading.Lock()
class H(http.server.BaseHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_GET(self):
  gets.append({"phase":phase,"path":self.path})
  if phase=="offline" or self.path[1:] not in files:self.send_error(503 if phase=="offline" else 404);return
  b=files[self.path[1:]];self.send_response(200);self.send_header("Content-Type","application/javascript" if self.path.endswith(".js") else "text/html; charset=utf-8");self.send_header("Cache-Control","no-store");self.end_headers();self.wfile.write(b)
 def do_POST(self):
  global step
  if self.path!="/__report":self.send_error(404);return
  n=int(self.headers.get("Content-Length","0"));assert n<100000
  with lock:
   o=json.loads(self.rfile.read(n).decode("utf-8"));o["serverPhase"]=phase;events.append(o);go=False
   if o.get("event")=="home" and step==0:step=1;go=True
   elif o.get("event")=="reading" and step==1:step=2
   elif o.get("event")=="home" and step==2:step=3
   b=json.dumps({"phase":phase,"step":step,"goReading":go}).encode()
  self.send_response(200);self.send_header("Content-Type","application/json");self.end_headers();self.wfile.write(b)
profile=root/"offline-profile";profile.mkdir(exist_ok=True)
if bid!="chromium53":
 (profile/"user.js").write_text('user_pref("app.update.enabled", false);\nuser_pref("browser.shell.checkDefaultBrowser", false);\nuser_pref("browser.startup.homepage_override.mstone", "ignore");\n')

result={"shutdownMode":"normal-window-close","version":v,"browserId":bid,"ramRequestedMiB":ram,"guestMemTotalKiB":bootmem["MemTotal"],"swapTotalKiB":bootmem["SwapTotal"],"guestKernel":os.uname().release,"sandboxDisableFlags":False,"catalogManifestSHA":hashlib.sha256(manifest).hexdigest(),"isolated":True,"fixtureOnly":False,"scope":"real-static-public-reading-catalog","originalIndexSHA":hashlib.sha256((dist/"index.html").read_bytes()).hexdigest(),"phases":{}}
def sample_tree(pid):
 table={}
 for f in pathlib.Path("/proc").glob("[0-9]*/stat"):
  try:
   t=f.read_text();a=t[t.rfind(")")+2:].split();table[int(f.parent.name)]=(int(a[1]),int(a[11])+int(a[12]))
  except (OSError,ValueError,IndexError):pass
 members={pid}
 while True:
  nxt=members|{i for i,(pp,_) in table.items() if pp in members}
  if nxt==members:break
  members=nxt
 pss=0;rss=0;seen=0;ticks=0
 for i in members:
  ticks+=table.get(i,(0,0))[1]
  try:
   text=(pathlib.Path("/proc")/str(i)/"smaps").read_text()
   ps=re.findall(r"^Pss:\s+(\d+)",text,re.M);rs=re.findall(r"^Rss:\s+(\d+)",text,re.M)
   if ps and rs:pss+=sum(map(int,ps));rss+=sum(map(int,rs));seen+=1
  except (OSError,AttributeError,ValueError):pass
 mi=meminfo()
 return {"processes":len(members),"readable":seen,"pssKiB":pss,"rssKiB":rss,"cpuTicks":ticks,"guestAvailableKiB":mi.get("MemAvailable",mi.get("MemFree",0)),"guestFreeKiB":mi.get("MemFree",0)}
def gate(ev,require_saved):
 homes=[x for x in ev if x.get("event")=="home"];rd=[x for x in ev if x.get("event")=="reading"]
 return len(homes)==2 and len(rd)==1 and all(x.get("anchor") and x.get("focus") and x.get("search") and x.get("filter") and x.get("layout",{}).get("passed") and x.get("allReadable")==x.get("total")==x.get("catalogCount")==97 and x.get("controlled") and not x.get("overflow") for x in homes) and rd[0].get("reading") and rd[0].get("controlled") and rd[0].get("saved")=="persistent-value" and homes[-1].get("savedBefore")=="persistent-value" and (not require_saved or homes[0].get("savedBefore")=="persistent-value")
INTERVAL=300;OFFLINE_SECONDS=7200
result.update(passes=[],passed=False,offlineContinuousSec=0,continuousIdentityPreserved=False,normalQuitConfirmed=False,reopenQuitConfirmed=False,offlineContentGETs=0)
samples=[];t0=time.monotonic();offline_start=None
def identity(pid):
 s=(pathlib.Path("/proc")/str(pid)/"stat").read_text()
 return {"pid":pid,"startTicks":int(s[s.rfind(")")+2:].split()[19])}
def check_alive(proc,ident):
 assert proc.poll() is None,"browser exited"
 assert identity(proc.pid)==ident,"main browser identity changed"
def sample(proc,ident,stage):
 check_alive(proc,ident)
 s=sample_tree(proc.pid);s.update(elapsedSec=time.monotonic()-t0,offlineElapsedSec=None if offline_start is None else time.monotonic()-offline_start,stage=stage,phase=phase,mainPid=ident["pid"],mainStartTicks=ident["startTicks"])
 samples.append(s)
 with (logs/"samples.jsonl").open("a") as f:f.write(json.dumps(s)+"\n")
def checkpoint():
 result["gets"]=list(gets)
 result["offlineContentGETs"]=sum(1 for x in gets if x["phase"]=="offline" and x["path"].lstrip("/") in files and x["path"]!="/sw.js")
 p=logs/"offline-result.tmp";p.write_text(json.dumps(result,indent=2));p.rename(logs/"offline-result.json")
def action(proc,ident,keys):
 check_alive(proc,ident)
 wins=subprocess.check_output(["xdotool","search","--onlyvisible","--pid",str(proc.pid)],universal_newlines=True,timeout=5).split()
 if not wins:raise RuntimeError("no browser window")
 subprocess.run(["xdotool","windowactivate","--sync",wins[-1]],check=True,timeout=5)
 subprocess.run(["xdotool","key","--clearmodifiers",keys],check=True,timeout=5)
def workload(proc,ident,label,before,require_saved):
 start=time.monotonic();until=start+300
 while time.monotonic()<until and step<3:
  check_alive(proc,ident)
  if any(x.get("event")=="error" for x in events[before:]):break
  sample(proc,ident,label);time.sleep(.5)
 ev=events[before:];complete=step==3
 r={"label":label,"phase":phase,"atSec":start-t0,"durationSec":time.monotonic()-start,"complete":complete,"checks":bool(complete and gate(ev,require_saved)),"events":ev,"identity":ident}
 result["passes"].append(r);checkpoint()
 print("LUDI_LEGACY9_CHECKPOINT "+json.dumps({"label":label,"checks":r["checks"],"atSec":r["atSec"],"identity":ident}),flush=True)
 assert r["checks"],"workload failed: "+label
def reload_check(proc,ident,label):
 global step
 before=len(events);step=0
 action(proc,ident,"ctrl+r")
 workload(proc,ident,label,before,True)
def launch(f):
 args=[exe,"--user-data-dir="+str(profile),"--no-first-run","--no-default-browser-check","--disable-background-networking","--disable-component-update","--disable-sync","--disable-gpu","--window-size=1280,900",url] if bid=="chromium53" else [exe,"-no-remote","-profile",str(profile),url]
 return subprocess.Popen(args,stdout=f,stderr=f,start_new_session=True)
def quit_browser(proc,ident):
 normal=False
 if proc.poll() is None:
  time.sleep(8)
  try:action(proc,ident,"alt+F4");proc.wait(timeout=20);normal=proc.returncode==0
  except Exception as e:result.setdefault("quitErrors",[]).append(repr(e))
  if proc.poll() is None:
   os.killpg(proc.pid,signal.SIGTERM)
   try:proc.wait(timeout=5)
   except subprocess.TimeoutExpired:os.killpg(proc.pid,signal.SIGKILL);proc.wait(timeout=5)
 return normal,proc.returncode
class Server(socketserver.ThreadingMixIn,http.server.HTTPServer):daemon_threads=True
server=Server(("127.0.0.1",0),H)
try:
 threading.Thread(target=server.serve_forever,daemon=True).start();url="http://127.0.0.1:"+str(server.server_port)+"/fallback.html"
 with (logs/"continuous.stderr").open("wb") as f:
  before=len(events);proc=launch(f);ident=identity(proc.pid);result["continuousBrowserIdentity"]=ident
  try:
   workload(proc,ident,"online-warmup",before,False)
   phase="offline";offline_start=time.monotonic()
   for i in range(25):
    target=offline_start+i*INTERVAL
    while time.monotonic()<target:
     sample(proc,ident,"idle-%02d"%i);time.sleep(min(5,max(0,target-time.monotonic())))
    reload_check(proc,ident,"offline-%02d"%i)
    if i in (0,6,12,18,24):
     subprocess.run(["import","-window","root",str(logs/("offline-%02d.png"%i))],timeout=15,check=False)
   check_alive(proc,ident)
   result["offlineContinuousSec"]=time.monotonic()-offline_start
   result["continuousIdentityPreserved"]=True
  finally:
   result["normalQuitConfirmed"],result["continuousExitCode"]=quit_browser(proc,ident);checkpoint()
 assert result["normalQuitConfirmed"],"continuous quit failed"
 assert result["offlineContinuousSec"]>=OFFLINE_SECONDS
 # Separate post-test launch solely to confirm persisted offline state.
 with (logs/"reopen.stderr").open("wb") as f:
  before=len(events);step=0;proc=launch(f);reopen_ident=identity(proc.pid);result["reopenBrowserIdentity"]=reopen_ident
  try:workload(proc,reopen_ident,"offline-reopen",before,True)
  finally:result["reopenQuitConfirmed"],result["reopenExitCode"]=quit_browser(proc,reopen_ident);checkpoint()
except Exception as e:result["error"]=repr(e)
finally:
 server.shutdown();server.server_close()
 result["resources"]={"samples":len(samples),"samplesWithFullMemoryCoverage":sum(s["readable"]==s["processes"] for s in samples),"peakPssKiB":max([s["pssKiB"] for s in samples] or [0]),"peakRssKiB":max([s["rssKiB"] for s in samples] or [0]),"minGuestAvailableKiB":min([s["guestAvailableKiB"] for s in samples] or [0]),"maxObservedCpuTicksContinuous":max([s["cpuTicks"] for s in samples if s["stage"]!="offline-reopen"] or [0]),"clockTicksPerSecond":os.sysconf("SC_CLK_TCK"),"memorySource":"/proc/PID/smaps"}
 checkpoint()
 result["passed"]=len(result["passes"])==27 and all(r["checks"] and r["complete"] for r in result["passes"]) and result["offlineContinuousSec"]>=OFFLINE_SECONDS and result["continuousIdentityPreserved"] and result["normalQuitConfirmed"] and result["reopenQuitConfirmed"] and result["offlineContentGETs"]==0 and "error" not in result
 checkpoint()
 print("LUDI_LEGACY9_CATALOG_RESULT "+json.dumps({k:v for k,v in result.items() if k not in ("passes","gets")}),flush=True)
if not result["passed"]:sys.exit(2)
