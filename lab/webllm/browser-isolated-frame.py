from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright
import json
root=Path('isolated-dist').resolve()
served=[]
class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        served.append(self.path)
        super().do_GET()
    def end_headers(self):
        # Simulate static hosting: no custom CSP HTTP header.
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
        foreign=[]
        def route_handler(route):
            if route.request.url.startswith(base): route.continue_()
            else:
                foreign.append(route.request.url)
                route.abort()
        context.route('**/*',route_handler)
        page.goto(base+'isolated-host.html')
        page.wait_for_function('typeof window.openIsolatedFixture === "function"')
        assert page.evaluate('openIsolatedFixture({corrupt:true}).then(x=>x.status)')=='invalid-bundle'
        assert page.evaluate('document.querySelectorAll("iframe").length')==0
        assert page.evaluate('openIsolatedFixture().then(x=>{window.fixture=x;return x.status})')=='ready'
        before=len(served)
        # Runtime import must succeed in a complete bundled Blob worker while online and offline.
        assert page.evaluate('fixture.send("inspect-runtime").then(x=>x.status)')=='runtime-ready'
        assert page.evaluate('fixture.send("load",{modelId:"unapproved"}).then(x=>x.status)')=='unapproved'
        assert page.evaluate('fixture.send("select",{topic:"anything",docs:[]}).then(x=>x.status)')=='unsupported'
        context.set_offline(True)
        assert page.evaluate('fixture.send("inspect-runtime").then(x=>x.status)')=='runtime-ready'
        assert page.evaluate('fixture.close().then(x=>x.status)')=='closed'
        assert page.evaluate('document.querySelectorAll("iframe").length')==0
        assert len(served)==before, served[before:]
        assert not foreign, foreign
        print('LUDI_FULL_STATIC_WORKER '+json.dumps({'runtimeImportOnline':True,'runtimeImportOffline':True,'corruptBundleBlocked':True,'unapprovedModelBlocked':True,'freeSelectionBlocked':True,'networkRequestsAfterStaging':0,'frameRemoved':True}))
        context.close()
        browser.close()
finally:
    server.shutdown()
