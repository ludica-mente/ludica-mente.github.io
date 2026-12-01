"""Browser-only CPU proof; local HTTP stages code/WASM, file input stages pinned GGUF."""
import contextlib, functools, hashlib, http.server, json, pathlib, sys, threading
from playwright.sync_api import sync_playwright
root=pathlib.Path(sys.argv[1]).resolve()
model=pathlib.Path(sys.argv[2]).resolve()
manifest=json.loads(pathlib.Path(sys.argv[3]).read_text())
wasm=root/"vendor/single-thread/wllama.wasm"
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
assert digest(model)==manifest["sha256"] and model.stat().st_size<=manifest["maxBytes"]
assert model.stat().st_size==manifest["expectedBytes"]
runtime_hash=digest(wasm)
requests=[]
class Handler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        requests.append(self.path)
        super().do_GET()
    def log_message(self,*args):pass
with http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Handler,directory=str(root))) as server:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch(args=["--disable-gpu","--disable-unsafe-webgpu"])
            context=browser.new_context(service_workers="block")
            page=context.new_page()
            page.on('console',lambda msg: print('BROWSER '+msg.type+' '+msg.text[:1500],flush=True))
            page.on('pageerror',lambda err: print('BROWSER_ERROR '+str(err),flush=True))
            page.set_default_timeout(180000)
            page.goto(f"http://127.0.0.1:{server.server_port}/browser.html")
            page.wait_for_function("window.fixtureReady === true")
            page.locator("#model").set_input_files(str(model))
            staged=page.evaluate("a=>stage(...a)",[runtime_hash,manifest["sha256"],model.stat().st_size])
            # No HTTP after staging; offline browser plus a route guard. Blob URLs remain local.
            blocked=[]
            def guard(route):
                blocked.append(route.request.url);route.abort()
            context.route("http://**/*",guard)
            context.route("https://**/*",guard)
            context.set_offline(True)
            baseline=len(requests)
            assert page.evaluate("navigator.onLine") is False
            try:
                result=page.evaluate("infer()")
            finally:
                print('LUDI_BROWSER_NETWORK '+json.dumps({'requestsAfterStaging':len(requests)-baseline,'blockedAttempts':blocked}),flush=True)
            assert len(requests)==baseline and not blocked,(requests[baseline:],blocked)
            assert not result["multithread"]
            print("LUDI_PTBR_QUALITY "+json.dumps({"model":manifest["model"],"runtimeSha256":runtime_hash,**staged,**result,"requestsAfterStaging":len(requests)-baseline,"blockedAttempts":len(blocked),"browserOffline":True},ensure_ascii=False),flush=True)
            context.close();browser.close()
    finally:server.shutdown()
