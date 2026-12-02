import functools,hashlib,http.server,json,os,pathlib,re,signal,socket,subprocess,sys,threading,time
root,logs,browser=map(pathlib.Path,sys.argv[1:]);assert {n for _,n in socket.if_nameindex()}=={"lo"}
with socket.socket() as s:s.settimeout(1);assert s.connect_ex(("1.1.1.1",443))!=0
for n,f in json.loads((root/"manifest.json").read_text()).items():
 p=root/n;assert p.stat().st_size==f["bytes"] and hashlib.sha256(p.read_bytes()).hexdigest()==f["sha256"],n
assert hashlib.sha256((root/"plain-allpoly.onnx").read_bytes()).hexdigest()=="53167669cab94d75a58ecfabd8dc4d2c06f6652f6303cfcdcf5090c1751b7c24"
exe=json.loads((logs/"acquisition.json").read_text())["executable"];v=subprocess.run([exe,"--version"],capture_output=True,text=True,timeout=15).stdout.strip();assert "115.0" in v
js=pathlib.Path(__file__).with_name("infer.mjs").read_bytes();html=b'<!doctype html><meta charset="utf-8"><title>Firefox 115 E5 lab</title><body><script type="module" src="/infer.mjs"></script></body>'
state={"version":v,"staged":False,"blockedGETs":[],"initialGETs":[],"namespace":"loopback-only","reportChannelOnly":True}
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_GET(self):
  if state["staged"]:
   state["blockedGETs"].append(self.path);self.send_error(503);return
  state["initialGETs"].append(self.path)
  if self.path in ("/","/infer.mjs"):
   b=html if self.path=="/" else js;self.send_response(200);self.send_header("Content-Type","text/html" if self.path=="/" else "application/javascript");self.end_headers();self.wfile.write(b);return
  super().do_GET()
 def do_POST(self):
  if self.path not in ("/__staged","/__result","/__error"):self.send_error(404);return
  n=int(self.headers.get("Content-Length","0"));assert 0<n<15000000
  o=json.loads(self.rfile.read(n))
  if self.path=="/__staged":state["stage"]=o;state["staged"]=True
  elif self.path=="/__result":assert state["staged"];(logs/"web-firefox115-allpoly.json").write_text(json.dumps(o));state["count"]=len(o)
  else:state["error"]=o
  self.send_response(204);self.end_headers()
profile=browser/"inference-profile";profile.mkdir(exist_ok=True)
(profile/"user.js").write_text('user_pref("app.update.enabled", false);\nuser_pref("browser.shell.checkDefaultBrowser", false);\nuser_pref("browser.startup.homepage_override.mstone", "ignore");\n')
with http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(H,directory=str(root))) as server:
 threading.Thread(target=server.serve_forever,daemon=True).start();url="http://127.0.0.1:"+str(server.server_port)+"/"
 with (logs/"firefox115.stderr").open("wb") as f:
  proc=subprocess.Popen([exe,"-no-remote","-profile",str(profile),url],stdout=f,stderr=f,start_new_session=True)
  try:
   until=time.monotonic()+600
   while time.monotonic()<until and "count" not in state and "error" not in state and proc.poll() is None:time.sleep(.5)
   subprocess.run(["import","-window","root",str(logs/"firefox115.png")],timeout=15,check=False)
  finally:
   if proc.poll() is None:
    os.killpg(proc.pid,signal.SIGTERM)
    try:proc.wait(timeout=5)
    except subprocess.TimeoutExpired:os.killpg(proc.pid,signal.SIGKILL);proc.wait()
  server.shutdown()
state["passed"]=state.get("count")==204 and not state["blockedGETs"];(logs/"firefox115-state.json").write_text(json.dumps(state,indent=2));print("LUDI_LEGACY3_INFER "+json.dumps(state),flush=True)
if not state["passed"]:sys.exit(2)
