import functools,hashlib,http.server,json,pathlib,socket,sys,threading,time
from playwright.sync_api import sync_playwright
root,logs=map(pathlib.Path,sys.argv[1:])
assert {name for _,name in socket.if_nameindex()}=={"lo"}
with socket.socket() as s:
    s.settimeout(1);assert s.connect_ex(("1.1.1.1",443))!=0
manifest=json.loads((root/"manifest.json").read_text())
for name,f in manifest.items():
    p=root/name
    assert p.stat().st_size==f["bytes"]
    with p.open("rb") as b:assert hashlib.file_digest(b,"sha256").hexdigest()==f["sha256"]
requests=[]
class Handler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        requests.append(self.path);super().do_GET()
    def end_headers(self):
        self.send_header("Content-Security-Policy","default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'; worker-src 'self' blob:; object-src 'none'; base-uri 'none'")
        super().end_headers()
    def log_message(self,*args):pass
# Sample sum of Chromium process PSS (Linux /proc), not device-wide memory or exact peak.
def memory():
    total=0;count=0
    for p in pathlib.Path("/proc").glob("[0-9]*"):
        try:
            exe=(p/"exe").resolve(strict=True).name
            if exe not in ("chrome","chrome-headless-shell","chromium","chromium-browser"):continue
            line=next(x for x in (p/"smaps_rollup").read_text().splitlines() if x.startswith("Pss:"))
            total+=int(line.split()[1]);count+=1
        except (OSError,StopIteration,ValueError):pass
    return total,count
samples=[];stop=threading.Event()
def sample():
    while not stop.is_set():
        samples.append(memory());stop.wait(.2)
with http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Handler,directory=str(root))) as server:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    url=f"http://127.0.0.1:{server.server_port}/browser.html"
    with sync_playwright() as p:
        browser=p.chromium.launch(args=["--disable-gpu","--disable-unsafe-webgpu"])
        ctx=browser.new_context(service_workers="block");page=ctx.new_page()
        page.on("console",lambda msg:print("BROWSER "+msg.type+" "+msg.text[:1000],flush=True) if msg.type in ("error","warning") or msg.text.startswith("WORKER_PHASE") else None)
        page.on("pageerror",lambda err:print("PAGE_ERROR "+str(err),flush=True))
        page.set_default_timeout(120000)
        thread=threading.Thread(target=sample,daemon=True);thread.start()
        try:
            page.goto(url);page.wait_for_function("window.fixtureReady===true")
            loaded=page.evaluate("stage()")
            print("LUDI_WORKER24_LOAD "+json.dumps(loaded),flush=True)
            baseline=len(requests);port=server.server_port
            server.shutdown();server.server_close()
            with socket.socket() as probe:
                probe.settimeout(1);assert probe.connect_ex(("127.0.0.1",port))!=0
            ctx.set_offline(True)
            attempted=[]
            page.on("request",lambda req:attempted.append(req.url))
            result=page.evaluate("runOffline()");rows=result["rows"]
            assert len(rows)==loaded["cases"]==72 and len(result["intent"])==60 and len(result["records"])==204 and result["sessionAssertions"]==11 and len(requests)==baseline
            assert not attempted,attempted
            (logs/"browser-integrated.json").write_text(json.dumps(result))
            cancellation=page.evaluate("cancelTests()")
            assert cancellation["assertions"]==6 and cancellation["terminated"] and cancellation["lateMessages"]==0 and not attempted
            (logs/"cancel-result.json").write_text(json.dumps(cancellation,indent=2))
            print("LUDI_WORKER24_CANCEL "+json.dumps(cancellation),flush=True)
            page.evaluate("closeSession()")
            print("LUDI_WORKER24_RUN "+json.dumps({"cases":len(rows),"embeddings":len(result["records"]),"intentCases":len(result["intent"]),"sessionAssertions":result["sessionAssertions"],"totalMs":result["totalMs"],"meanMs":sum(r["ms"] for r in rows)/len(rows),"maxMs":max(r["ms"] for r in rows),"peakSamplePssKiB":max(x[0] for x in samples),"maxChromiumProcesses":max(x[1] for x in samples),"serverStopped":True,"requestsAfterStaging":len(attempted),"namespace":"loopback-only","pretokenized":False}),flush=True)
        finally:
            (logs/"worker-requests.json").write_text(json.dumps(requests))
            stop.set();thread.join(timeout=2);browser.close()
