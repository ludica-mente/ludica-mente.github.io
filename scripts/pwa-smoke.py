"""Test service-worker behavior against dist (or an explicit fixture directory)."""
import sys, threading, tempfile, shutil
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright

source = Path(sys.argv[1] if len(sys.argv) > 1 else 'dist')
assert (source / 'sw.js').is_file(), 'Run the PWA build first.'
with tempfile.TemporaryDirectory() as temp:
    shutil.copytree(source, Path(temp) / 'ludicamente')
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=temp))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f'http://127.0.0.1:{server.server_port}/ludicamente/'
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=__import__('os').environ.get('CHROMIUM_EXECUTABLE') or None)
            context = browser.new_context()
            page = context.new_page()
            page.goto(base + '#inicio')
            page.wait_for_function('!!navigator.serviceWorker.controller', timeout=30000)
            manifest = page.evaluate("fetch('./manifest.webmanifest').then(r => r.json())")
            assert manifest['display'] == 'standalone' and manifest['scope'] == './'
            cdp = context.new_cdp_session(page)
            errors = cdp.send('Page.getInstallabilityErrors')['installabilityErrors']
            assert not errors, errors
            cached = page.evaluate('''async () => {
                const name = (await caches.keys()).find(n => n.startsWith('ludicamente-pwa:'));
                return (await (await caches.open(name)).keys()).map(r => r.url);
            }''')
            assert any(url.endswith('/index.html') for url in cached)
            assert all(url.startswith(base) and ('/assets/' in url or url.rsplit('/', 1)[-1] in {'index.html','manifest.webmanifest','ludi-face.webp','pwa-icon.svg','dino.svg','equipe-marcos.webp','equipe-thaynara.webp'}) for url in cached)
            assert not any('/api/' in url or '.pdf' in url for url in cached)
            page.evaluate("fetch('./private-test?secret=fixture').catch(() => {})")
            context.set_offline(True)
            page.reload(wait_until='domcontentloaded')
            page.locator('#root nav').wait_for(state='visible', timeout=15000)
            assert page.evaluate("fetch('./private-test?secret=fixture').then(() => false, () => true)")
            browser.close()
            print('PWA: manifesto, elegibilidade Chromium, escopo, cache permitido e recarga offline OK.')
    finally:
        server.shutdown()
