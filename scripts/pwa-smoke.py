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
            # A regular browser remains an installation surface even after appinstalled.
            expect(page.locator('footer .offline-pack')).to_have_count(0)
            page.locator('.site-settings-entry').click()
            expect(page.locator('#portal-settings .app-network-settings')).to_have_count(0)
            page.locator('#portal-settings .settings-close').click()
            page.evaluate("window.dispatchEvent(new Event('appinstalled'))")
            expect(page.locator('.pwa-menu-entry')).to_have_accessible_name('Aplicativo instalado')
            page.locator('.pwa-menu-entry').click()
            page.locator('#portal-app-settings [data-pwa-install-action]').click()
            expect(page.locator('#portal-app-settings').get_by_text('Seu aplicativo já está instalado.',exact=False)).to_be_visible()
            page.locator('#portal-app-settings .settings-close').click()
            expect(page.locator('.offline-pack')).to_have_count(0)
            expect(page.locator('.app-network-settings')).to_have_count(0)
            expect(page.locator('footer').get_by_role('button',name='Atualizar aplicativo agora',exact=True)).to_have_count(0)
            unknown_context=browser.new_context()
            unknown=unknown_context.new_page()
            unknown.add_init_script("window.addEventListener('beforeinstallprompt', e=>e.stopImmediatePropagation(), {capture:true})")
            unknown.goto(base+'#inicio')
            expect(unknown.locator('.pwa-menu-entry')).to_have_accessible_name('Instalar app')
            unknown.locator('.pwa-menu-entry').click()
            unknown.locator('#portal-app-settings [data-pwa-install-action]').click()
            expect(unknown.locator('#portal-app-settings').get_by_text('Se o aplicativo já estiver instalado',exact=False)).to_be_visible()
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
            sp.locator('.ia-fab').click()
            expect(sp.locator('.chat-preview-thread textarea')).to_be_enabled()
            assert not sp.locator('.chat-preview-thread').get_by_text('Permitir consultas online nesta rede',exact=False).count()
            saver.close()
            # Simulate an installed app on reload, including all later offline/upgrade checks.
            page.add_init_script("Object.defineProperty(navigator,'standalone',{value:true,configurable:true})")
            page.reload()
            for width in (390,1280):
                page.set_viewport_size({'width':width,'height':844})
                menu=page.locator('nav.tabs .pwa-menu-entry')
                panel=page.locator('#portal-app-settings #pwa-install-panel')
                expect(menu).to_have_accessible_name('Meu aplicativo')
                expect(menu.locator('span')).to_be_visible()
                menu.click()
                expect(panel.get_by_role('heading',name='Aplicativo Ludicamente')).to_be_visible()
                expect(page.locator('footer #pwa-install-panel')).to_have_count(0)
                expect(panel.get_by_role('button',name='Instalar aplicativo',exact=True)).to_have_count(0)
                primary=panel.get_by_role('button',name='Ajuda do aplicativo',exact=True)
                assert primary.bounding_box()['height']>=52
                contrast=panel.evaluate("""el=>{const rgb=s=>s.match(/[\\d.]+/g).slice(0,3).map(Number);const lum=a=>a.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);const ratio=(x,y)=>(Math.max(x,y)+.05)/(Math.min(x,y)+.05);const c=getComputedStyle(el),p=getComputedStyle(el.querySelector('h3')),b=getComputedStyle(el.querySelector('[data-pwa-install-action]'));return [ratio(lum(rgb(p.color)),lum(rgb(c.backgroundColor))),ratio(lum(rgb(b.color)),lum(rgb(b.backgroundColor)))];}""")
                assert min(contrast)>=7, contrast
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
                primary.click()
                expect(panel.get_by_text('Seu aplicativo já está instalado.',exact=False)).to_be_visible()
                panel.get_by_role('button',name='Fechar instruções',exact=True).click()
                expect(panel.get_by_role('button',name='Atualizar aplicativo agora',exact=True)).to_be_visible()
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 2')
                settings.locator('.settings-close').click()
                expect(menu).to_be_focused()
                page.evaluate("window.scrollTo(0,0)")
            page.locator('.pwa-menu-entry').click()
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
            assert all(url.startswith(base) and ('/assets/' in url or url.rsplit('/', 1)[-1] in {'index.html','manifest.webmanifest','ludi-face.webp','pwa-icon.svg','pwa-icon-192.svg','pwa-maskable.svg','pwa-icon-192.png','pwa-icon-512.png','pwa-maskable-512.png','offline-pack.json','dino.svg','equipe-marcos.webp','equipe-thaynara.webp'}) for url in cached)
            assert not any('/api/' in url or '.pdf' in url for url in cached)
            page.evaluate("fetch('./private-test?secret=fixture').catch(() => {})")
            context.set_offline(True)
            page.reload(wait_until='domcontentloaded')
            page.locator('#root nav').wait_for(state='visible', timeout=15000)
            page.locator('.pwa-menu-entry').click()
            expect(page.locator('.offline-pack').get_by_role('button',name='Abrir offline',exact=True)).to_be_visible()
            page.locator('.offline-pack').get_by_role('button',name='Abrir offline',exact=True).click()
            expect(page.locator('.offline-view iframe')).to_have_attribute('src',__import__('re').compile(r'^blob:'))
            page.locator('.offline-view').get_by_role('button',name='Fechar',exact=True).click()
            page.locator('#portal-app-settings .settings-close').click()
            page.goto(base+'#crianca/jogos',wait_until='domcontentloaded')
            page.locator('main').wait_for(state='visible')
            page.wait_for_function("!document.querySelector('[data-loading=page]')")
            page.goto(base+'#inicio',wait_until='domcontentloaded')
            page.locator('.ia-fab').click()
            assistant=page.locator('.chat-preview-thread')
            assistant.locator('textarea').fill('rotina e bitcoin')
            assistant.get_by_role('button',name='Consultar acervo',exact=True).click()
            expect(assistant.get_by_text('Este conteúdo não faz parte do acervo do Ludicamente.',exact=True)).to_be_visible()
            assistant.locator('textarea').fill('rotina')
            assistant.get_by_role('button',name='Consultar acervo',exact=True).click()
            expect(assistant.get_by_role('button',name='Abrir material',exact=True)).to_be_visible()
            guide=page.get_by_label('Busca local com a Ludi')
            guide.get_by_role('searchbox',name='Assunto da pesquisa').fill('rotina')
            guide.get_by_role('button',name='Buscar materiais',exact=True).click()
            assert guide.locator('article').count()>0
            guide.locator('article button').first.click()
            assert not page.locator('.ai-preview-dialog').is_visible()
            assert page.evaluate("fetch('./private-test?secret=fixture').then(() => false, () => true)")
            # Upgrade a cached release in place, without uninstalling or closing the app.
            context.set_offline(False)
            # An unchanged content-hashed asset must be reused on an upgrade, not requested twice.
            before_upgrade=len(served_paths)
            worker=Path(temp)/'ludicamente'/'sw.js'
            html=Path(temp)/'ludicamente'/'index.html'
            html.write_text(html.read_text().replace('</head>','<meta name="ludi-update-test" content="new-version"/></head>'))
            worker.write_text(__import__('re').sub(r'const VERSION = "[^"]+";', 'const VERSION = "upgrade-test";', worker.read_text(), count=1))
            page.locator('.pwa-menu-entry').click()
            settings=page.locator('#portal-app-settings')
            settings.get_by_role('button',name='Atualizar aplicativo agora',exact=True).click()
            expect(page.locator('meta[name="ludi-update-test"]')).to_have_count(1,timeout=45000)
            # Verify actual HTTP traffic at the origin, not just browser fetch events.
            assert not [path for path in served_paths[before_upgrade:] if re.search(r'/assets/[^/]+-[\w-]{6,}\.(js|css|webp|png|svg|woff2?|jpg|jpeg|mp3|ogg|wav)
            assert page.evaluate("""async()=>{const n=(await caches.keys()).find(n=>n==='ludicamente-pwa:/ludicamente/:upgrade-test');if(!n)return false;const keys=await (await caches.open(n)).keys();return keys.some(r=>/\\/assets\\/index-.*\\.js$/.test(r.url))&&keys.some(r=>/\\/assets\\/index-.*\\.css$/.test(r.url));}""")
            page.locator('.pwa-menu-entry').click()
            expect(page.locator('#portal-app-settings .offline-pack').get_by_role('switch',name='Usar Wi-Fi automaticamente')).to_be_checked()
            expect(page.locator('#portal-app-settings .offline-pack').get_by_role('switch',name='Permitir dados móveis')).not_to_be_checked()
            expect(page.locator('#portal-app-settings .offline-pack').get_by_role('button',name='Abrir offline',exact=True)).to_be_visible()
            browser.close()
            print('PWA: manifesto, elegibilidade Chromium, escopo, cache permitido e recarga offline OK.')
    finally:
        server.shutdown()
,path)], served_paths[before_upgrade:]
            # All fingerprinted JS/CSS still available in the updated cache, including offline routes.
            assert page.evaluate("""async()=>{const n=(await caches.keys()).find(n=>n==='ludicamente-pwa:/ludicamente/:upgrade-test');if(!n)return false;const keys=await (await caches.open(n)).keys();return keys.some(r=>/\\/assets\\/index-.*\\.js$/.test(r.url))&&keys.some(r=>/\\/assets\\/index-.*\\.css$/.test(r.url));}""")
            page.locator('.pwa-menu-entry').click()
            expect(page.locator('#portal-app-settings .offline-pack').get_by_role('switch',name='Usar Wi-Fi automaticamente')).to_be_checked()
            expect(page.locator('#portal-app-settings .offline-pack').get_by_role('switch',name='Permitir dados móveis')).not_to_be_checked()
            expect(page.locator('#portal-app-settings .offline-pack').get_by_role('button',name='Abrir offline',exact=True)).to_be_visible()
            browser.close()
            print('PWA: manifesto, elegibilidade Chromium, escopo, cache permitido e recarga offline OK.')
    finally:
        server.shutdown()
