"""Verify Aprender media via fixture-only routes; never contact YouTube or Supabase."""
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright, expect

fixture_dir=Path(os.environ.get('LUDI_VIDEO_FIXTURE_DIST','.fixture-video-dist'))
assert fixture_dir.is_dir(), 'Build a separate dist with the fixture public config first.'
def fixture(id, kind, topic, status='approved', origin='curated'):
    return dict(id=id,kind=kind,youtube_id='abcdefghijk' if kind=='video' else 'PLtestdummy0001',
                topic=topic,origin=origin,title='Registo fictício '+id,channel='Canal fictício',
                description='Fixture sem conteúdo externo',status=status)
records=[fixture('avulso','video','rotina'),fixture('lista','playlist','rotina',origin='original'),
         fixture('oculto','video','rotina',status='draft'),fixture('outro','video','parentalidade')]
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass
with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=fixture_dir)) as server:
    Thread(target=server.serve_forever,daemon=True).start()
    base=f'http://127.0.0.1:{server.server_port}/'
    with sync_playwright() as engine:
        browser=engine.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE') or None)
        for width in (320,1280):
            c=browser.new_context(viewport=dict(width=width,height=850),service_workers='block')
            requests=[]
            def route(r):
                url=r.request.url
                if url.startswith(base): return r.continue_()
                if url=='https://fixture.supabase.co/functions/v1/ludi-api?catalog=videos':
                    return r.fulfill(status=200,headers={'access-control-allow-origin':'*','access-control-allow-headers':'apikey,content-type'},json={'data':records})
                if url.startswith('https://www.youtube-nocookie.com/embed/'):
                    requests.append(url);return r.fulfill(status=200,content_type='text/html',body='<title>Fixture do player</title>')
                return r.abort()
            c.route('**/*',route)
            page=c.new_page();page.goto(base+'#aprender')
            page.get_by_role('button',name='Vídeos',exact=True).click()
            page.get_by_role('searchbox',name='Buscar em Aprender').fill('Fixture sem conteúdo externo')
            topic=page.get_by_role('button',name='Rotina, sono e autonomia',exact=False)
            expect(topic).to_contain_text('2')
            expect(page.locator('.learn-resource iframe')).to_have_count(0)
            expect(page.get_by_text('Registo fictício avulso',exact=True)).to_have_count(0)
            topic.click()
            expect(page.locator('#learn-active-video-topic')).to_be_focused()
            expect(page).to_have_url(base+'#aprender')
            expect(page.get_by_text('Registo fictício avulso',exact=True)).to_be_visible()
            expect(page.get_by_text('Registo fictício lista',exact=True)).to_be_visible()
            expect(page.get_by_text('Registo fictício oculto',exact=True)).to_have_count(0)
            expect(page.get_by_text('Registo fictício outro',exact=True)).to_have_count(0)
            expect(page.locator('.learn-media-placeholder')).to_have_count(2)
            assert not requests
            page.get_by_role('button',name='Abrir playlist aqui').click()
            expect(page.locator('.learn-resource iframe')).to_have_attribute('src',r'https://www.youtube-nocookie.com/embed/videoseries?list=PLtestdummy0001&autoplay=0')
            page.wait_for_function("document.querySelector('iframe')!==null")
            expect(page.get_by_role('button',name='Fechar vídeo')).to_be_visible()
            page.get_by_role('button',name='Fechar vídeo').click()
            expect(page.get_by_role('button',name='Abrir playlist aqui')).to_be_focused()
            page.get_by_role('button',name='Voltar aos temas').click()
            expect(topic).to_be_focused()
            expect(page.locator('.learn-resource iframe')).to_have_count(0)
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
            print('Aprender video fixtures OK:',width)
            c.close()
