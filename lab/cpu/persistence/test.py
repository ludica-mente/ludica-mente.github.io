"""Cold restart: persistent Chromium profile, same origin, no new file input or network."""
import functools,http.server,json,pathlib,socket,sys,tempfile,threading,time
from playwright.sync_api import sync_playwright
root,model=map(lambda p:pathlib.Path(p).resolve(),sys.argv[1:])
assert {name for _,name in socket.if_nameindex()}=={'lo'},socket.if_nameindex()
assert socket.socket().connect_ex(('1.1.1.1',443))!=0
print('LUDI_CPU_NETWORK_NAMESPACE loopback-only',flush=True)
requests=[]
class Handler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        requests.append(self.path)
        super().do_GET()
    def log_message(self,*args):pass
def must_fail(page,expression,needle):
    try:page.evaluate(expression)
    except Exception as e:
        assert needle in str(e),str(e)
    else:raise AssertionError("expected failure: "+needle)
with tempfile.TemporaryDirectory() as profile, http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Handler,directory=str(root))) as server:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    url=f"http://127.0.0.1:{server.server_port}/browser.html"
    args=["--disable-gpu","--disable-unsafe-webgpu"]
    try:
        with sync_playwright() as p:
            ctx=p.chromium.launch_persistent_context(profile,args=args,service_workers="allow")
            page=ctx.pages[0]
            page.goto(url);page.wait_for_function("window.fixtureReady===true")
            page.locator("#model").set_input_files(str(model))
            must_fail(page,"installModel(false)","explicit consent required")
            staged=page.evaluate("installModel(true)")
            assert staged["chunks"]==7
            info=page.evaluate("fixtureInfo")
            ctx.close()
            baseline=len(requests)
            port=server.server_port
            server.shutdown();server.server_close()
            with socket.socket() as probe:
                probe.settimeout(1)
                assert probe.connect_ex(("127.0.0.1",port))!=0,"server still listening"
            print("LUDI_CPU_SERVER_STOPPED",flush=True)
            # A new Chromium process, same on-disk profile; offline from launch.
            ctx=p.chromium.launch_persistent_context(profile,args=args,service_workers="allow",offline=True)
            page=ctx.pages[0]
            page.on("console",lambda msg:print("BROWSER "+msg.type+" "+msg.text[:800],flush=True) if msg.type in ("warning","error") else None)
            page.goto(url);page.wait_for_function("window.fixtureReady===true")
            assert page.evaluate("navigator.onLine===false && !!navigator.serviceWorker.controller")
            assert page.locator("#model").evaluate("e=>e.files.length")==0
            result=page.evaluate("runOffline()")
            # Tamper on purpose, verify rejection before engine load.
            page.evaluate("async a=>{const c=await caches.open(a.cacheName);await c.put(a.chunk0,new Response(new Uint8Array([1,2,3])));}",info)
            must_fail(page,"runOffline()","chunk integrity")
            assert page.evaluate("removeModel()")
            must_fail(page,"runOffline()","model absent")
            ctx.close()
            assert len(requests)==baseline,requests[baseline:]
            print("LUDI_CPU_COLD_RESTART "+json.dumps({**staged,**result,"consentRequired":True,"reopenedOffline":True,"fileInputEmpty":True,"corruptionBlocked":True,"removalBlocked":True,"serverStopped":True,"networkNamespace":"loopback-only","serverRequestsAfterRestart":len(requests)-baseline},ensure_ascii=False),flush=True)
    finally:server.shutdown()
