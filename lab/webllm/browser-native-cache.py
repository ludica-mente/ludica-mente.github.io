from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright
import json
root=Path('native-test-dist').resolve()
(root/'index.html').write_text('<!doctype html><meta charset="utf-8"><script type="module" src="./native-cache-browser.js"></script>',encoding='utf-8')
class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Content-Security-Policy',"default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'none'; object-src 'none'; base-uri 'none'")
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
        context.set_offline(True)
        result=page.evaluate('window.runNativeCacheTest()')
        assert result['status']=='PASS_NATIVE_CACHE_FIXTURE'
        assert result['downloads']==5 and result['cacheMissBlocked']
        print('LUDI_NATIVE_CACHE '+json.dumps(result))
        context.close()
        browser.close()
finally:
    server.shutdown()
