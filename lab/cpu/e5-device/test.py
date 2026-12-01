import functools,hashlib,http.server,json,pathlib,socket,sys,tempfile,threading,time
from playwright.sync_api import sync_playwright
root,logs=map(pathlib.Path,sys.argv[1:])
assert {n for _,n in socket.if_nameindex()}=={"lo"}
with socket.socket() as s:s.settimeout(1);assert s.connect_ex(("1.1.1.1",443))!=0
spec=json.loads((root/"install-spec.json").read_text())
for name,v in spec["assets"].items():
 p=root/name
 with p.open("rb") as f:assert p.stat().st_size==v["bytes"] and hashlib.file_digest(f,"sha256").hexdigest()==v["sha256"]
requests=[]
class Handler(http.server.SimpleHTTPRequestHandler):
 def do_GET(self):requests.append(self.path);super().do_GET()
 def log_message(self,*args):pass
def must_fail(page,expr,needle):
 try:page.evaluate(expr)
 except Exception as e:assert needle in str(e),str(e)
 else:raise AssertionError("expected "+needle)
with tempfile.TemporaryDirectory() as profile,http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Handler,directory=str(root))) as server:
 threading.Thread(target=server.serve_forever,daemon=True).start()
 base=f"http://127.0.0.1:{server.server_port}/"
 args=["--disable-gpu","--disable-unsafe-webgpu"]
 with sync_playwright() as p:
  ctx=p.chromium.launch_persistent_context(profile,args=args,service_workers="allow")
  page=ctx.pages[0];page.goto(base+"install.html");page.wait_for_function("window.fixtureReady===true")
  must_fail(page,"install(false)","explicit consent required")
  installed=page.evaluate("install(true)");assert installed["chunks"]==8
  print("LUDI_DEVICE26_INSTALL "+json.dumps(installed),flush=True)
  ctx.close();baseline=len(requests);port=server.server_port;server.shutdown();server.server_close()
  with socket.socket() as s:s.settimeout(1);assert s.connect_ex(("127.0.0.1",port))!=0
  ctx=p.chromium.launch_persistent_context(profile,args=args,service_workers="allow",offline=True)
  page=ctx.pages[0];page.on("console",lambda m:print("BROWSER "+m.type+" "+m.text[:1000],flush=True) if m.type in ("error","warning") or m.text.startswith("WORKER_PHASE") else None)
  page.goto(base+"browser.html");page.wait_for_function("window.fixtureReady===true")
  assert page.evaluate("navigator.onLine===false && !!navigator.serviceWorker.controller")
  hints=page.evaluate("deviceHints()")
  denied=[]
  for profile,options in [({"memory":1,"installed":True},{"mode":"local","lab":True,"consent":True}),({"memory":None,"installed":True},{"mode":"auto","lab":True,"consent":True}),({"memory":12,"installed":True},{"mode":"no-ai","lab":True,"consent":True}),({"memory":12,"installed":True},{"mode":"auto","lab":False,"consent":True}),({"memory":4,"installed":False},{"mode":"local","lab":True,"consent":True}),({"memory":4,"installed":True},{"mode":"local","lab":True,"consent":False})]:
   d=page.evaluate("a=>runAdaptive(a[0],a[1])",[profile,options]);assert d["plan"]["engine"]=="library" and d["starts"]==0 and d["value"]["localLibrary"];denied.append(d["plan"]["reason"])
  selected=page.evaluate("runAdaptive({memory:4,installed:true},{mode:'local',lab:true,consent:true})")
  assert selected["plan"]["engine"]=="e5-lab" and selected["starts"]==1 and selected["libraryCalls"]==6
  load=selected["value"]["load"];result=selected["value"]["result"];assert len(result["records"])==204 and len(result["rows"])==72 and len(result["intent"])==60 and result["sessionAssertions"]==11
  (logs/"browser-integrated.json").write_text(json.dumps(result))
  page.evaluate("closeSession()")
  # Tamper a cached model chunk; stage must reject after fresh navigation/worker.
  page.evaluate("async a=>{const c=await caches.open(a.name);await c.put(a.chunk0,new Response(new Uint8Array([1,2,3])));}",installed)
  page.reload();page.wait_for_function("window.fixtureReady===true")
  failed=page.evaluate("runAdaptive({memory:4,installed:true},{mode:'local',lab:true,consent:true})")
  assert failed["plan"]["reason"]=="engine-failed" and failed["value"]["localLibrary"] and failed["starts"]==1
  page.evaluate("closeSession()")
  assert page.evaluate("a=>caches.delete(a.name)",installed)
  # A newly requested shell may not load at all after cache removal.
  status=page.evaluate("async()=> (await fetch('./browser.html')).status");assert status==503
  ctx.close();assert len(requests)==baseline
  final={"deniedProfiles":denied,"fallbackOnCorruption":True,"actualHints":hints,"simulatedMemoryGiB":4,"consentRequired":True,"reopenedOffline":True,"serverStopped":True,"serverRequestsAfterRestart":len(requests)-baseline,"corruptionBlocked":True,"removalBlocked":True,"chunks":installed["chunks"],"bytes":installed["bytes"],"installMs":installed["ms"],"stageMs":load["stageMs"],"sessionMs":load["sessionMs"],"embeddings":204,"intentCases":60,"recoveryCases":72,"sessionAssertions":11,"totalMs":result["totalMs"]}
  (logs/"cold-result.json").write_text(json.dumps(final,indent=2));print("LUDI_DEVICE26_RESULT "+json.dumps(final),flush=True)
