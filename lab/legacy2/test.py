"""Unmodified build served locally; only observation scripts injected into HTML response."""
import hashlib,http.server,json,os,pathlib,re,signal,socket,subprocess,sys,threading,time,functools
dist,root,logs=map(pathlib.Path,sys.argv[1:4]);engine,major=sys.argv[4:];assert {n for _,n in socket.if_nameindex()}=={"lo"}
with socket.socket() as s:s.settimeout(1);assert s.connect_ex(("1.1.1.1",443))!=0
meta=json.loads((logs/"acquisition.json").read_text());exe=meta["executable"];result={"engine":engine,"requestedMajor":major,"isolated":True,"originalIndexSHA":hashlib.sha256((dist/"index.html").read_bytes()).hexdigest(),"inferencePerformed":False}
reports=[];requests=[]
smoke=pathlib.Path(__file__).with_name("smoke.js").read_text()
fixtures={k:pathlib.Path(__file__).with_name(k+".html").read_text() for k in ("control","fallback")}
probe=pathlib.Path(__file__).with_name("probe.js").read_bytes()
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
 def do_POST(self):
  if self.path!="/__legacy_report":self.send_error(404);return
  n=int(self.headers.get("Content-Length","0"))
  if n>100000:self.send_error(413);return
  reports.append(json.loads(self.rfile.read(n)));self.send_response(204);self.end_headers()
 def do_GET(self):
  requests.append(self.path)
  if self.path in ("/__legacy_control","/__legacy_fallback"):
   k=self.path.split("_")[-1];b=fixtures[k].replace("</body>","<script>"+smoke+"</script></body>").encode()
   self.send_response(200);self.send_header("Content-Type","text/html; charset=utf-8");self.end_headers();self.wfile.write(b);return
  if self.path in ("/","/index.html"):
   original=(dist/"index.html").read_text()
   b=original.replace("<head>","<head><script src='/__legacy_probe.js'></script><script type='module' src='/__legacy_module.js'></script>",1).encode()
   self.send_response(200);self.send_header("Content-Type","text/html; charset=utf-8");self.end_headers();self.wfile.write(b);return
  if self.path in ("/__legacy_probe.js","/__legacy_module.js","/__legacy_runtime.wasm"):
   b=probe if self.path.endswith("probe.js") else b"window.__legacyModule=true;" if self.path.endswith("module.js") else (logs/"runtime.wasm").read_bytes()
   self.send_response(200);self.send_header("Content-Type","application/wasm" if self.path.endswith(".wasm") else "application/javascript");self.end_headers();self.wfile.write(b);return
  return super().do_GET()
proc=None
try:
 v=subprocess.run([exe,"--version"],capture_output=True,text=True,timeout=15)
 result["versionOutput"]=(v.stdout+v.stderr).strip()
 if not re.search(r"\b"+major+r"\.",result["versionOutput"]):raise RuntimeError("binary version not confirmed")
 with http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Handler,directory=str(dist))) as server:
  threading.Thread(target=server.serve_forever,daemon=True).start()
  base="http://127.0.0.1:"+str(server.server_port)
  result["phases"]={}
  for mode,path in (("control","/__legacy_control"),("app","/"),("fallback","/__legacy_fallback")):
   before=len(reports);reqBefore=len(requests);profile=root/("profile-"+mode);profile.mkdir(exist_ok=True)
   if engine=="firefox":
    (profile/"user.js").write_text('user_pref("app.update.enabled", false);\nuser_pref("browser.shell.checkDefaultBrowser", false);\nuser_pref("browser.startup.homepage_override.mstone", "ignore");\nuser_pref("datareporting.healthreport.uploadEnabled", false);\n')
    args=[exe,"-no-remote","-profile",str(profile),base+path]
   else:
    args=[exe,"--user-data-dir="+str(profile),"--no-first-run","--no-default-browser-check","--disable-background-networking","--disable-component-update","--disable-sync","--disable-gpu","--window-size=1280,900",base+path]
   with (logs/("browser-"+mode+".stderr")).open("wb") as f:
    proc=subprocess.Popen(args,stdout=f,stderr=f,start_new_session=True)
    until=time.monotonic()+65
    want="settled" if mode=="app" else "smoke"
    while time.monotonic()<until:
     if any(r.get("stage")==want for r in reports[before:]):break
     if proc.poll() is not None:break
     time.sleep(.5)
    subprocess.run(["import","-window","root",str(logs/("screen-"+mode+".png"))],timeout=15,check=False)
    result["phases"][mode]={"observed":any(r.get("stage")==want for r in reports[before:]),"exitCode":proc.poll(),"reports":reports[before:],"localRequests":requests[reqBefore:]}
    if proc.poll() is None:
     try:os.killpg(proc.pid,signal.SIGTERM);proc.wait(timeout=5)
     except Exception:
      try:os.killpg(proc.pid,signal.SIGKILL);proc.wait(timeout=5)
      except ProcessLookupError:pass
   proc=None
  result["status"]="observed" if result["phases"]["control"]["observed"] else "launch_or_probe_blocked"
  result["reports"]=reports;result["localRequests"]=requests
  server.shutdown()
except Exception as e:result.update(status="launch_or_probe_blocked",error=repr(e))
finally:
 if proc and proc.poll() is None:
  try:os.killpg(proc.pid,signal.SIGTERM);proc.wait(timeout=5)
  except Exception:
   try:os.killpg(proc.pid,signal.SIGKILL)
   except ProcessLookupError:pass
 (logs/"result.json").write_text(json.dumps(result,indent=2));print("LUDI_LEGACY_RESULT "+json.dumps(result),flush=True)
 # An incompatibility is an observation, not a passed application test.
 if result["status"]!="observed":sys.exit(2)
