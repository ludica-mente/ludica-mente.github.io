"""Test service-worker behavior against dist (or an explicit fixture directory)."""
import sys, threading, tempfile, shutil, hashlib, json
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright, expect
from urllib.parse import urlsplit
import re

source = Path(sys.argv[1] if len(sys.argv) > 1 else 'dist')
assert (source / 'sw.js').is_file(), 'Run the PWA build first.'
with tempfile.TemporaryDirectory() as temp:
    shutil.copytree(source, Path(temp) / 'ludicamente')
    # A test-only file, never published to dist or to the educational catalogue.
    fixture=Path(temp)/'ludicamente'/'materiais'/'offline-test.pdf'
    fixture.parent.mkdir(exist_ok=True)
    payload=b'%PDF-1.4\n% Synthetic test fixture\n%%EOF\n'
    fixture.write_bytes(payload)
    pack=Path(temp)/'ludicamente'/'offline-pack.json'
    pack.write_text(json.dumps({'version':1,'entries':[{'path':'materiais/offline-test.pdf','title':'PDF de teste offline','kind':'pdf','bytes':len(payload),'sha256':hashlib.sha256(payload).hexdigest(),'mime':'application/pdf'}]}))
    root=Path(temp)/'ludicamente'
    worker=root/'sw.js'
    html=root/'index.html'
    def refresh_core_integrity():
        text=worker.read_text()
        files=json.loads(re.search(r'const FILES = (\[[^\n]+\]);',text).group(1))
        digests={file:{'bytes':(root/file).stat().st_size,'sha256':hashlib.sha256((root/file).read_bytes()).hexdigest()} for file in files}
        text=re.sub(r'const FILE_DIGESTS = [^\n]+;',lambda _: 'const FILE_DIGESTS = '+json.dumps(digests,separators=(',',':'))+';',text,count=1)
        worker.write_text(text)
    def rotate_fixture_asset(old,new):
        text=worker.read_text();files=json.loads(re.search(r'const FILES = (\[[^\n]+\]);',text).group(1))
        if old: files.remove(old)
        (root/new).write_text('// release-only synthetic resource: '+new)
        files.append(new)
        worker.write_text(re.sub(r'const FILES = [^\n]+;',lambda _: 'const FILES = '+json.dumps(files)+';',text,count=1))
        refresh_core_integrity()
    fixture_old='assets/fixture-old1234.js'
    fixture_new='assets/fixture-new1234.js'
    rotate_fixture_asset(None,fixture_old)
    served_paths=[]
    class RecordingHandler(SimpleHTTPRequestHandler):
        def do_GET(self):
            served_paths.append(urlsplit(self.path).path)
            super().do_GET()
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(RecordingHandler, directory=temp))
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
            # Raster icon checks, including transparent ordinary corners and opaque adaptive icon.
            from PIL import Image
            for icon in manifest['icons']:
                assert icon['type']=='image/png'
                img=Image.open(Path(temp)/'ludicamente'/icon['src']).convert('RGBA')
                size=int(icon['sizes'].split('x')[0])
                assert img.size==(size,size)
                expected_alpha=255 if icon['purpose']=='maskable' else 0
                assert all(img.getpixel(pt)[3]==expected_alpha for pt in [(0,0),(size-1,0),(0,size-1),(size-1,size-1)])
            # SVG fallbacks must use the same framing, not the old close-up.
            import base64
            for svg,png in [('pwa-icon.svg','pwa-icon-512.png'),('pwa-icon-192.svg','pwa-icon-192.png'),('pwa-maskable.svg','pwa-maskable-512.png')]:
                assert base64.b64encode((source/png).read_bytes()).decode() in (source/svg).read_text()
            def wait_active_release(tab, version, core_ready=None):
                # A version reply alone is not an activation/navigation barrier.
                tab.wait_for_function('''async ({version,coreReady})=>{
                    const c=navigator.serviceWorker.controller,r=await navigator.serviceWorker.getRegistration();
                    if(!c||!r||r.active!==c||c.state!=='activated'||r.installing||r.waiting)return false;
                    return new Promise(resolve=>{const ch=new MessageChannel();
                        const t=setTimeout(()=>{ch.port1.close();resolve(false)},1000);
                        ch.port1.onmessage=e=>{clearTimeout(t);ch.port1.close();resolve(e.data?.version===version&&(coreReady===null||e.data?.coreReady===coreReady))};
                        c.postMessage({type:'LUDI_VERSION_REQUEST'},[ch.port2]);
                    });
                }''',arg={'version':version,'coreReady':core_ready},timeout=30000)
            def open_app(tab):
                if not tab.locator('#portal-settings').is_visible():
                    tab.locator('.site-settings-entry').click()
                entry=tab.locator('#portal-settings .pwa-menu-entry')
                expect(entry).to_have_accessible_name('Aplicativo')
                entry.click()
                return entry

            # Ordinary browsers get the native button or explicit instructions, never a fake installation.
            expect(page.locator('footer .offline-pack')).to_have_count(0)
            page.locator('.site-settings-entry').click()
            expect(page.locator('#portal-settings .app-network-settings')).to_have_count(0)
            page.evaluate("window.dispatchEvent(new Event('appinstalled'))")
            entry=open_app(page)
            app=page.locator('#portal-app-settings')
            expect(app.get_by_role('button',name='Instalar aplicativo',exact=True)).to_have_count(0)
            app.get_by_role('button',name='Ver como instalar',exact=True).click()
            expect(app.get_by_text('Android',exact=True)).to_be_visible()
            app.locator('.settings-close').click()
            expect(entry).to_be_focused()
            page.locator('#portal-settings .settings-close').click()
            expect(page.locator('.offline-pack')).to_have_count(0)
            expect(page.locator('.app-network-settings')).to_have_count(0)
            unknown_context=browser.new_context()
            unknown=unknown_context.new_page()
            unknown.add_init_script("window.addEventListener('beforeinstallprompt', e=>e.stopImmediatePropagation(), {capture:true})")
            unknown.goto(base+'#inicio')
            open_app(unknown)
            panel=unknown.locator('#portal-app-settings #pwa-install-panel')
            expect(panel.get_by_role('button',name='Instalar aplicativo',exact=True)).to_have_count(0)
            expect(panel.get_by_role('button',name='Ver como instalar',exact=True)).to_be_visible()
            expect(unknown.locator('.offline-pack')).to_have_count(0)
            unknown_context.close()
            # Known data saver on first visit must not fetch the offline shell automatically.
            saver=browser.new_context()
            sp=saver.new_page()
            sp.add_init_script("Object.defineProperty(navigator,'connection',{value:Object.assign(new EventTarget(),{saveData:true,type:'cellular',effectiveType:'4g'}),configurable:true})")
            sp.goto(base+'#inicio')
            expect(sp.locator('main')).to_be_visible()
            sp.wait_for_load_state('load')
            assert sp.evaluate("async()=>!(await navigator.serviceWorker.getRegistration())")
            expect(sp.locator('.ia-fab, .ai-preview-dialog')).to_have_count(0)
            saver.close()
            # Simulate an installed app on reload, including all later offline/upgrade checks.
            page.add_init_script("Object.defineProperty(navigator,'standalone',{value:true,configurable:true})")
            page.reload()
            for width in (390,1280):
                page.set_viewport_size({'width':width,'height':844})
                menu=open_app(page)
                panel=page.locator('#portal-app-settings #pwa-install-panel')
                expect(panel.get_by_role('heading',name='Aplicativo Ludicamente')).to_be_visible()
                expect(page.locator('footer #pwa-install-panel')).to_have_count(0)
                expect(panel.get_by_role('button',name='Instalar aplicativo',exact=True)).to_have_count(0)
                expect(panel.get_by_role('button',name='Ver como instalar',exact=True)).to_have_count(0)
                settings=page.locator('#portal-app-settings')
                expect(settings).to_be_visible()
                wifi=settings.get_by_role('switch',name='Usar Wi-Fi automaticamente')
                mobile=settings.get_by_role('switch',name='Permitir dados móveis')
                expect(wifi).to_be_checked()
                expect(mobile).not_to_be_checked()
                mobile.check();expect(mobile).to_be_checked()
                mobile.uncheck();expect(mobile).not_to_be_checked()
                wifi.uncheck();expect(mobile).to_be_disabled()
                wifi.check();expect(mobile).to_be_enabled()
                expect(settings.get_by_role('button',name='Atualizar aplicativo agora',exact=True)).to_be_visible()
                expect(panel.get_by_role('button',name='Atualizar aplicativo agora',exact=True)).to_be_visible()
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 2')
                settings.locator('.settings-close').click()
                expect(menu).to_be_focused()
                page.evaluate("window.scrollTo(0,0)")
            open_app(page)
            pack_panel=page.locator('.offline-pack')
            expect(pack_panel.get_by_role('switch',name='Usar Wi-Fi automaticamente')).to_be_checked()
            expect(pack_panel.get_by_role('switch',name='Permitir dados móveis')).not_to_be_checked()
            page.on('dialog',lambda dialog:dialog.accept())
            # Confirm the automatic or manual path, never click a completed download.
            if pack_panel.get_by_role('button',name='Abrir offline',exact=True).count()==0:
                if pack_panel.get_by_role('button',name='Baixar tudo',exact=True).is_enabled():
                    pack_panel.get_by_role('button',name='Baixar tudo',exact=True).click()
            expect(pack_panel.get_by_role('button',name='Abrir offline',exact=True)).to_be_visible(timeout=20000)
            assert page.evaluate("""async()=>{const cache=await caches.open('ludicamente-offline-pack:v1:/ludicamente/');const keys=await cache.keys();return keys.length===1&&(await (await cache.match(keys[0])).text()).startsWith('%PDF-');}""")
            cached = page.evaluate('''async () => {
                const name = (await caches.keys()).find(n => n.startsWith('ludicamente-pwa:'));
                return (await (await caches.open(name)).keys()).map(r => r.url);
            }''')
            assert any(url.endswith('/index.html') for url in cached)
            assert all(url.startswith(base) and ('/assets/' in url or url.rsplit('/', 1)[-1] in {'index.html','manifest.webmanifest','ludi-face.webp','pwa-icon.svg','pwa-icon-192.svg','pwa-maskable.svg','pwa-icon-192.png','pwa-icon-512.png','pwa-maskable-512.png','offline-pack.json','dino.svg','equipe-marcos.webp','equipe-thaynara.webp','__ludi-core-complete__','__ludi-core-staging__'}) for url in cached)
            assert not any('/api/' in url or '.pdf' in url for url in cached)
            assert not any(url.endswith(('/pwa-icon.svg','/pwa-icon-192.svg','/pwa-maskable.svg')) for url in cached), 'Duplicate icon aliases must not consume offline cache'
            page.evaluate("fetch('./private-test?secret=fixture').catch(() => {})")
            context.set_offline(True)
            page.reload(wait_until='domcontentloaded')
            page.locator('#root nav').wait_for(state='visible', timeout=15000)
            open_app(page)
            expect(page.locator('.offline-pack').get_by_role('button',name='Abrir offline',exact=True)).to_be_visible()
            page.locator('.offline-pack').get_by_role('button',name='Abrir offline',exact=True).click()
            expect(page.locator('.offline-view iframe')).to_have_attribute('src',__import__('re').compile(r'^blob:'))
            page.locator('.offline-view').get_by_role('button',name='Fechar',exact=True).click()
            page.locator('#portal-app-settings .settings-close').click()
            page.locator('#portal-settings .settings-close').click()
            page.goto(base+'#crianca/jogos',wait_until='domcontentloaded')
            page.locator('main').wait_for(state='visible')
            page.wait_for_function("!document.querySelector('[data-loading=page]')")
            page.goto(base+'#inicio',wait_until='domcontentloaded')
            page.locator('.quick-search').click()
            search=page.locator('.search-dialog')
            search.get_by_role('searchbox').fill('rotina')
            expect(search.locator('.search-result').first).to_be_visible()
            page.keyboard.press('Escape')
            expect(search).not_to_be_visible()
            assert page.evaluate("fetch('./private-test?secret=fixture').then(() => false, () => true)")
            # Upgrade a cached release in place, without uninstalling or closing the app.
            context.set_offline(False)
            # An unchanged content-hashed asset must be reused on an upgrade, not requested twice.
            old_tab=context.new_page()
            old_tab.goto(base+'#familia/jornada',wait_until='domcontentloaded')
            old_tab.wait_for_function('!!navigator.serviceWorker.controller')
            old_tab.get_by_role('textbox',name='Nova meta').fill('Rascunho sintético sem dados pessoais')
            old_tab.evaluate("window.__draftPreserved='old release draft'")
            before_upgrade=len(served_paths)
            worker=Path(temp)/'ludicamente'/'sw.js'
            html=Path(temp)/'ludicamente'/'index.html'
            marker = '<svg data-ludi-update-test role="img" aria-label="Ícone da nova versão" width="24" height="24" style="position:fixed;right:0;bottom:0;pointer-events:none"><circle cx="12" cy="12" r="9" fill="#087f8c"/></svg>'
            html.write_text(re.sub(r'(name="ludi-release" content=")[^"]+(")',r'\g<1>upgrade-test\2',html.read_text().replace('</body>',marker+'</body>')))
            worker.write_text(__import__('re').sub(r'const VERSION = "[^"]+";', 'const VERSION = "upgrade-test";', worker.read_text(), count=1))
            rotate_fixture_asset(fixture_old,fixture_new)
            # The same ordinary tab must see the new public shell on reload,
            # even before explicit activation and without clearing saved data.
            page.reload(wait_until='domcontentloaded')
            expect(page.get_by_role('img',name='Ícone da nova versão')).to_be_visible()
            open_app(page)
            settings=page.locator('#portal-app-settings')
            settings.get_by_role('button',name='Atualizar aplicativo agora',exact=True).click()
            page.wait_for_function("""async()=>{const n='ludicamente-pwa:/ludicamente/:upgrade-test'; return await caches.has(n)&&!!await (await caches.open(n)).match(new URL('__ludi-core-complete__',location.href));}""",timeout=45000)
            wait_active_release(page,'upgrade-test',True)
            page.reload(wait_until='domcontentloaded')
            expect(page.get_by_role('img',name='Ícone da nova versão')).to_be_visible()
            page.wait_for_function("""async()=>{const names=await caches.keys();const n='ludicamente-pwa:/ludicamente/:upgrade-test';return names.includes(n)&&names.some(k=>k.startsWith('ludicamente-pwa:/ludicamente/:')&&k!==n);}""",timeout=45000)
            # Verify actual HTTP traffic at the origin, not just browser fetch events.
            assert not [path for path in served_paths[before_upgrade:] if re.search(r'/assets/[^/]+-[\w-]{6,}\.(js|css|webp|png|svg|woff2?|jpg|jpeg|mp3|ogg|wav)\Z',path) and not path.endswith(fixture_new)], served_paths[before_upgrade:]
            assert old_tab.evaluate("window.__draftPreserved==='old release draft'")
            expect(old_tab.get_by_role('textbox',name='Nova meta')).to_have_value('Rascunho sintético sem dados pessoais')
            context.set_offline(True)
            assert old_tab.evaluate("async path=>(await (await fetch('./'+path)).text()).includes(path)",fixture_old)
            context.set_offline(False)
            old_tab.close()
            # All fingerprinted JS/CSS still available in the updated cache, including offline routes.
            page.wait_for_function("""async()=>{const n='ludicamente-pwa:/ludicamente/:upgrade-test';if(!(await caches.has(n)))return false;const keys=(await (await caches.open(n)).keys()).map(r=>new URL(r.url).pathname);return keys.some(p=>p.includes('/assets/index-')&&p.endsWith('.js'))&&keys.some(p=>p.includes('/assets/index-')&&p.endsWith('.css'));}""",timeout=15000)
            open_app(page)
            expect(page.locator('#portal-app-settings .offline-pack').get_by_role('switch',name='Usar Wi-Fi automaticamente')).to_be_checked()
            expect(page.locator('#portal-app-settings .offline-pack').get_by_role('switch',name='Permitir dados móveis')).not_to_be_checked()
            expect(page.locator('#portal-app-settings .offline-pack').get_by_role('button',name='Abrir offline',exact=True)).to_be_visible()
            context.set_offline(True)
            page.reload(wait_until='domcontentloaded')
            expect(page.get_by_role('img',name='Ícone da nova versão')).to_be_visible()
            expect(page.locator('#root nav')).to_be_visible()
            # Simulate a visitor still on the pre-migration offline bundle.
            # Manual resource mode must not block updating the worker itself.
            context.set_offline(False)
            await_fixture = """async()=>{const p=await caches.open('ludicamente-network-policy:/ludicamente/');await p.delete(new URL('shell-network-first-migration',location.href));await p.delete(new URL('manual-update',location.href));await p.put(new URL('network-policy',location.href),new Response('manual'));}"""
            page.evaluate(await_fixture)
            html.write_text(html.read_text().replace('Ícone da nova versão','Ícone da migração automática').replace('content="upgrade-test"','content="migration-test"'))
            worker.write_text(worker.read_text().replace('upgrade-test','migration-test',1))
            refresh_core_integrity()
            # Observe the app's automatic reload instead of racing it with F5.
            with page.expect_event('framenavigated',predicate=lambda frame:frame==page.main_frame,timeout=30000):
                page.evaluate("()=>{void navigator.serviceWorker.getRegistration().then(r=>r.update());}")
            page.wait_for_load_state('domcontentloaded')
            page.wait_for_function("""async()=>{const p=await caches.open('ludicamente-network-policy:/ludicamente/');return !!await p.match(new URL('shell-network-first-migration',location.href));}""",timeout=30000)
            wait_active_release(page,'migration-test',False)
            page.reload(wait_until='domcontentloaded')
            expect(page.get_by_role('img',name='Ícone da migração automática')).to_be_visible()
            assert page.evaluate("""async()=>await caches.has('ludicamente-pwa:/ludicamente/:upgrade-test')&&!await caches.has('ludicamente-pwa:/ludicamente/:migration-test')&&await caches.has('ludicamente-offline-pack:v1:/ludicamente/')""")
            context.set_offline(True)
            page.reload(wait_until='domcontentloaded')
            expect(page.get_by_role('img',name='Ícone da nova versão')).to_be_visible()
            expect(page.locator('#root nav')).to_be_visible()
            # Repeat an upgrade with the migration marker already present.
            # On the admin route a draft must not be lost to an automatic reload.
            context.set_offline(False)
            page.evaluate("localStorage.setItem('ludicamente.offline.mode','manual')")
            page.goto(base+'#admin',wait_until='domcontentloaded')
            page.evaluate("window.__draftPreserved='unsaved fixture'")
            html.write_text(html.read_text().replace('Ícone da migração automática','Ícone da segunda atualização').replace('content="migration-test"','content="repeat-update"'))
            worker.write_text(worker.read_text().replace('migration-test','repeat-update',1))
            refresh_core_integrity()
            page.evaluate("async()=>{const p=await caches.open('ludicamente-network-policy:/ludicamente/');await p.put(new URL('network-policy',location.href),new Response('manual'));await p.delete(new URL('manual-update',location.href));await (await navigator.serviceWorker.getRegistration()).update();}")
            wait_active_release(page,'repeat-update',False)
            assert page.evaluate("window.__draftPreserved==='unsaved fixture'")
            assert page.evaluate("async()=>!(await caches.has('ludicamente-pwa:/ludicamente/:repeat-update'))&&await caches.has('ludicamente-offline-pack:v1:/ludicamente/')")
            page.reload(wait_until='domcontentloaded')
            expect(page.get_by_role('img',name='Ícone da segunda atualização')).to_be_visible()
            # Explicitly permitted network completes the new offline bundle in-place.
            result=page.evaluate('''async()=>{const p=await caches.open('ludicamente-network-policy:/ludicamente/');await p.put(new URL('network-policy',location.href),new Response('any'));return new Promise(resolve=>{const c=new MessageChannel();c.port1.onmessage=e=>resolve(e.data.status);navigator.serviceWorker.controller.postMessage({type:'LUDI_COMPLETE_OFFLINE_UPDATE'},[c.port2])})}''')
            assert result=='updated',result
            context.set_offline(True)
            page.reload(wait_until='domcontentloaded')
            expect(page.get_by_role('img',name='Ícone da segunda atualização')).to_be_visible()
            assert page.evaluate("async()=>await caches.has('ludicamente-offline-pack:v1:/ludicamente/')")
            browser.close()
            print('PWA: manifesto, elegibilidade Chromium, escopo, cache permitido e recarga offline OK.')
    finally:
        server.shutdown()
