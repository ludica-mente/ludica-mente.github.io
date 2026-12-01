import functools,hashlib,http.server,json,pathlib,socket,sys,threading
from playwright.sync_api import sync_playwright
root,logs=map(pathlib.Path,sys.argv[1:])
assert {n for _,n in socket.if_nameindex()}=={"lo"}
with socket.socket() as s:s.settimeout(1);assert s.connect_ex(("1.1.1.1",443))!=0
manifest=json.loads((root/"manifest.json").read_text())
for name,f in manifest.items():
 p=root/name;assert p.stat().st_size==f["bytes"] and hashlib.sha256(p.read_bytes()).hexdigest()==f["sha256"]
requests=[]
class Handler(http.server.SimpleHTTPRequestHandler):
 def do_GET(self):requests.append(self.path);super().do_GET()
 def log_message(self,*args):pass
with http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Handler,directory=str(root))) as server:
 threading.Thread(target=server.serve_forever,daemon=True).start()
 url=f"http://127.0.0.1:{server.server_port}/browser.html"
 with sync_playwright() as p:
  b=p.chromium.launch(args=["--disable-gpu","--disable-unsafe-webgpu"])
  ctx=b.new_context(service_workers="block");page=ctx.new_page();page.set_default_timeout(120000)
  page.goto(url);page.wait_for_function("window.fixtureReady===true");stage=page.evaluate("stage()")
  port=server.server_port;baseline=len(requests);server.shutdown();server.server_close()
  with socket.socket() as s:s.settimeout(1);assert s.connect_ex(("127.0.0.1",port))!=0
  ctx.set_offline(True);attempted=[];page.on("request",lambda req:attempted.append(req.url))
  rows=page.evaluate("runOffline()");assert len(rows)==stage["cases"]==220 and len(requests)==baseline and not attempted
  b.close()
ref=json.loads((logs/"reference.json").read_text());assert [x["id"] for x in ref]==[x["id"] for x in rows]
mismatches=[]
for a,z in zip(ref,rows):
 diffs=[k for k in a["tokens"] if a["tokens"][k]!=z["tokens"][k]]
 if diffs:mismatches.append({"id":a["id"],"fields":diffs})
result={**stage,"historicalMatches":204-sum(x["id"]<204 for x in mismatches),"edgeMatches":16-sum(x["id"]>=204 for x in mismatches),"exactMatches":220-len(mismatches),"mismatches":mismatches,"tokenParityPassed":not mismatches,"meanMs":sum(x["ms"] for x in rows)/len(rows),"serverStopped":True,"requestsAfterStaging":len(attempted),"namespace":"loopback-only"}
(logs/"browser-tokens.json").write_text(json.dumps(rows));(logs/"result.json").write_text(json.dumps(result,indent=2))
print("LUDI_TOKENIZER22_RESULT "+json.dumps(result),flush=True)
