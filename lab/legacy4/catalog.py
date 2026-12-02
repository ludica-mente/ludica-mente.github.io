import functools,hashlib,http.server,json,os,pathlib,re,signal,socket,subprocess,sys,threading,time
dist,root,logs=map(pathlib.Path,sys.argv[1:4]);engine,major=sys.argv[4:];assert engine=="firefox" and {n for _,n in socket.if_nameindex()}=={"lo"}
with socket.socket() as s:s.settimeout(1);assert s.connect_ex(("1.1.1.1",443))!=0
exe=json.loads((logs/"acquisition.json").read_text())["executable"];v=subprocess.run([exe,"--version"],capture_output=True,text=True,timeout=15).stdout.strip();assert re.search(r"\b"+major+r"\.",v)
files={p.name:p.read_bytes() for p in (dist/"legacy4-catalog").iterdir() if p.is_file() and p.name!="expected.js"}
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
   o=json.loads(self.rfile.read(n));o["serverPhase"]=phase;events.append(o);go=False
   if o.get("event")=="home" and step==0:step=1;go=True
   elif o.get("event")=="reading" and step==1:step=2
   elif o.get("event")=="home" and step==2:step=3
   b=json.dumps({"phase":phase,"step":step,"goReading":go}).encode()
  self.send_response(200);self.send_header("Content-Type","application/json");self.end_headers();self.wfile.write(b)
profile=root/"offline-profile";profile.mkdir(exist_ok=True)
(profile/"user.js").write_text('user_pref("app.update.enabled", false);\nuser_pref("browser.shell.checkDefaultBrowser", false);\nuser_pref("browser.startup.homepage_override.mstone", "ignore");\n')
result={"shutdownMode":"normal-keyboard-quit","version":v,"isolated":True,"fixtureOnly":False,"scope":"real-static-public-reading-catalog","originalIndexSHA":hashlib.sha256((dist/"index.html").read_bytes()).hexdigest(),"phases":{}}
def run():
 global step
 before=len(events);g=len(gets);step=0
 with (logs/(phase+".stderr")).open("wb") as f:
  proc=subprocess.Popen([exe,"-no-remote","-profile",str(profile),url],stdout=f,stderr=f,start_new_session=True)
  try:
   until=time.monotonic()+180
   while time.monotonic()<until and step<3 and proc.poll() is None:
    if any(x.get("event")=="error" for x in events[before:]):break
    time.sleep(.2)
   subprocess.run(["import","-window","root",str(logs/(phase+".png"))],timeout=15,check=False)
   ev=events[before:];homes=[x for x in ev if x.get("event")=="home"];rd=[x for x in ev if x.get("event")=="reading"]
   result["phases"][phase]={"events":ev,"gets":gets[g:],"complete":step==3,"checks":len(homes)==2 and len(rd)==1 and all(x.get("anchor") and x.get("focus") and x.get("search") and x.get("filter") and x.get("allReadable")==x.get("total")==x.get("catalogCount") and x.get("total",0)>0 and x.get("controlled") and not x.get("overflow") for x in homes) and rd[0].get("reading") and rd[0].get("controlled") and rd[0].get("saved")=="persistent-value" and homes[-1].get("savedBefore")=="persistent-value" and (phase=="online" or homes[0].get("savedBefore")=="persistent-value")}
  finally:
   normal=False
   if proc.poll() is None:
    # Give the storage backend time to checkpoint, then request normal application quit.
    time.sleep(8)
    try:
     wins=subprocess.check_output(["xdotool","search","--onlyvisible","--pid",str(proc.pid)],text=True,timeout=5).split()
     if not wins:raise RuntimeError("no browser window")
     subprocess.run(["xdotool","windowfocus","--sync",wins[-1]],check=True,timeout=5)
     subprocess.run(["xdotool","key","--clearmodifiers","ctrl+q"],check=True,timeout=5)
     proc.wait(timeout=20);normal=proc.returncode==0
    except Exception as e:result["phases"][phase]["quitError"]=repr(e)
    if proc.poll() is None:
     os.killpg(proc.pid,signal.SIGTERM)
     try:proc.wait(timeout=5)
     except subprocess.TimeoutExpired:os.killpg(proc.pid,signal.SIGKILL);proc.wait(timeout=5)
   result["phases"][phase]["normalQuitConfirmed"]=normal
   result["phases"][phase]["exitCode"]=proc.returncode
with http.server.ThreadingHTTPServer(("127.0.0.1",0),H) as server:
 threading.Thread(target=server.serve_forever,daemon=True).start();url="http://127.0.0.1:"+str(server.server_port)+"/fallback.html"
 run();phase="offline";run();server.shutdown()
result["offlineContentGETs"]=sum(1 for x in result["phases"]["offline"]["gets"] if x["path"].lstrip("/") in files and x["path"]!="/sw.js");result["passed"]=all(p["complete"] and p["checks"] and p["normalQuitConfirmed"] for p in result["phases"].values()) and result["offlineContentGETs"]==0
(logs/"offline-result.json").write_text(json.dumps(result,indent=2));print("LUDI_LEGACY4_CATALOG_RESULT "+json.dumps(result),flush=True)
if not result["passed"]:sys.exit(2)
