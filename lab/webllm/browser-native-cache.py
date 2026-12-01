from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright
import json
root=Path('native-test-dist').resolve()
(root/'network-probe-worker.js').write_bytes(Path('network-probe-worker.js').read_bytes())
served=[]
# Static hosting variant: no custom CSP response header, only document meta policy and a blob worker.
(root/'static-isolation.html').write_text("""<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'none'; worker-src blob:; object-src 'none'; base-uri 'none'"><script src="./static-isolation.js"></script>""",encoding='utf-8')
(root/'static-isolation.js').write_text(Path('static-isolation.js').read_text(),encoding='utf-8')
(root/'index.html').write_text('<!doctype html><meta charset="utf-8"><script type="module" src="./native-cache-browser.js"></script>',encoding='utf-8')
class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        served.append(self.path)
        if self.path.startswith('/network-probe-forbidden'):
            self.send_response(200);self.end_headers();self.wfile.write(b'probe');return
        super().do_GET()
    def end_headers(self):
        if not self.path.startswith('/static-isolation'):
            self.send_header('Content-Security-Policy',"default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'none'; worker-src 'self'; object-src 'none'; base-uri 'none'")
        self.send_header('Cache-Control','no-store')
        super().end_headers()
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as p:
        browser=p.chromium.launch()
        context=browser.new_context(service_workers='block')
        page=context.new_page()
        base=f'http://127.0.0.1:{server.server_port}/'
        context.route('**/*',lambda route: route.continue_() if route.request.url.startswith(base) else route.abort())
        page.goto(base)
        page.wait_for_function('typeof window.runNativeCacheTest === "function"')
        probe=page.evaluate('window.runWorkerNetworkProbe()')
        assert probe['fetchBlocked'] and probe['cacheAddBlocked'], probe
        assert not any(x.startswith('/network-probe-forbidden') for x in served), served
        print('LUDI_WORKER_NETWORK '+json.dumps(probe))
        context.set_offline(True)
        result=page.evaluate('window.runNativeCacheTest()')
        assert result['status']=='PASS_NATIVE_CACHE_FIXTURE'
        assert result['downloads']==5 and result['cacheMissBlocked'] and result['corruptionBlocked']
        print('LUDI_NATIVE_CACHE '+json.dumps(result))
        context.set_offline(False)
        page.goto(base+'static-isolation.html')
        page.wait_for_function('typeof window.runStaticIsolation === "function"')
        static=page.evaluate('window.runStaticIsolation()')
        assert static['fetchBlocked'] and static['cacheAddBlocked'] and static['wasmWorks'], static
        assert not any(x.startswith('/network-probe-forbidden') for x in served), served
        print('LUDI_STATIC_ISOLATION '+json.dumps(static))
        context.close()
        browser.close()
finally:
    server.shutdown()
