from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright, expect
import os
class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(QuietHandler,directory='dist'))
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,executable_path=os.getenv('CHROMIUM_EXECUTABLE') or None)
    for width,height in [(1280,900),(393,852)]:
        page=browser.new_page(viewport={'width':width,'height':height})
        page.route('**/*',lambda route:route.continue_() if route.request.url.startswith(url) else route.abort())
        resources=[]
        page.on('request',lambda r:resources.append(r.url))
        page.goto(url)
        trigger=page.get_by_role('button',name='Ver a família da Lud brincar')
        expect(trigger).to_be_visible()
        assert not any('LudFamilyScene' in u for u in resources)
        trigger.click()
        drawing=page.get_by_role('img',name='A família de dinossauros brinca com uma almofada de coração')
        expect(drawing).to_be_visible()
        assert drawing.locator('use').count()==3
        assert not drawing.locator('image').count()
        expect(page.get_by_role('button',name='Fechar a animação da família')).to_have_attribute('aria-expanded','true')
        page.get_by_role('button',name='Pausar',exact=True).click()
        heart=drawing.locator('.lud-scene-heart')
        assert heart.evaluate('e=>getComputedStyle(e).animationPlayState')=='paused'
        page.emulate_media(reduced_motion='reduce')
        assert heart.evaluate('e=>getComputedStyle(e).animationName')=='none'
        page.get_by_role('button',name='Fechar a animação da família').click()
        expect(drawing).to_have_count(0)
        assert not any('/audio/' in u or u.endswith('.mp4') for u in resources)
        print(f'Cenário dinossauros {width}: carregamento sob demanda, pausa, movimento reduzido e fechamento ok.')
        page.close()
    browser.close()
server.shutdown()
