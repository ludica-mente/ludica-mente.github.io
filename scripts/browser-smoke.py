"""Run only against the real, locally built dist. No external backend calls or publication."""
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
import shutil, tempfile, threading
from playwright.sync_api import sync_playwright, expect

pages = 'desenvolvimento-infantil autismo tdah saude-emocional parentalidade inclusao ambiente-escolar biblioteca-digital formacao-familiar atividades-praticas rede-de-apoio perguntas-frequentes area-das-familias area-administrativa indicadores'.split()
tools = 'prancha timer historias rotina emocoes respirar sons jogos mitos brincadeiras imprimir'.split()
family = 'jornada trilhas direitos agenda checklist duvidas glossario quiz mensagem contato'.split()
blocked_family = {'agenda','checklist','mensagem','contato'}
blocked_pages = {'area-das-familias','area-administrativa','indicadores'}
assert Path('dist/index.html').is_file(), 'Execute o build Vite antes do teste de navegador.'
with tempfile.TemporaryDirectory() as temp:
    shutil.copytree('dist', Path(temp)/'ludicamente')
    server = ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=temp))
    thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
    base=f'http://127.0.0.1:{server.server_port}/ludicamente/'
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch(headless=True)
            for viewport in [{'width':1280,'height':800},{'width':390,'height':844}]:
                context=browser.new_context(viewport=viewport)
                errors=[]; forbidden=[]; bad_status=[]
                page=context.new_page()
                def intercept(route):
                    req=route.request
                    if req.url.startswith(base) and req.method in ('GET','HEAD') and '/api/' not in req.url:
                        route.continue_()
                    else:
                        if req.resource_type in ('fetch','xhr') or req.method not in ('GET','HEAD'): forbidden.append(req.url)
                        route.abort()
                context.route('**/*',intercept)
                page.on('pageerror',lambda err:errors.append(str(err)))
                page.on('response',lambda r: bad_status.append((r.status,r.url)) if r.url.startswith(base) and r.status>=400 else None)
                def go(hash):
                    page.goto(base+hash);expect(page.locator('main')).to_be_visible();expect(page.locator('[data-loading=page]')).to_have_count(0);expect(page.get_by_text('Ops! Algo saiu do previsto')).to_have_count(0)
                    expect(page.locator('main section, main h1, main h2').first).to_be_visible()
                def open_settings():
                    page.locator('.quick-settings').click();expect(page.locator('#portal-settings')).to_be_visible()
                def close_settings():
                    page.locator('.settings-close').click();expect(page.locator('#portal-settings')).not_to_be_visible()
                for h in ['#inicio','#paginas','#aprender','#crianca','#familia','#sobre','#admin','#inexistente']:
                    go(h)
                go('#admin');expect(page.locator('.admin-preview')).to_be_visible()
                page.get_by_role('button',name='Ludi e integrações',exact=True).click()
                page.get_by_role('button',name='Visualizar cadastro de API',exact=True).click()
                expect(page.get_by_role('dialog',name='Cadastro de provedor de IA')).to_be_visible()
                expect(page.get_by_role('button',name='Salvar provedor',exact=True)).to_be_disabled()
                page.get_by_role('button',name='Fechar cadastro',exact=True).click()
                expect(page.locator('.admin-provider-dialog')).not_to_be_visible()
                for item in pages:
                    go('#paginas/'+item)
                    if item in blocked_pages: expect(page.get_by_role('heading',name='Em preparação',exact=True)).to_be_visible()
                for item in tools:
                    go('#crianca/'+item)
                    if item in {'prancha','timer','historias','emocoes','sons','jogos'}:
                        volume=page.locator('.volume-control');expect(volume).to_be_visible()
                        expect(volume.locator('output')).to_have_text('50%')
                        volume.get_by_role('button',name='Diminuir volume').click()
                        expect(volume.locator('output')).to_have_text('40%')
                        volume.get_by_role('button',name='Aumentar volume').click()
                        expect(volume.locator('output')).to_have_text('50%')
                go('#crianca/sons');volume=page.locator('.volume-control')
                for _ in range(5): volume.get_by_role('button',name='Diminuir volume').click()
                expect(volume.locator('output')).to_have_text('0%')
                expect(volume.get_by_role('button',name='Diminuir volume')).to_be_disabled()
                expect(page.locator('main input[type=range]')).to_have_value('0')
                page.reload();expect(page.locator('.volume-control output')).to_have_text('0%')
                go('#conteudo/artigo/crise');expect(page.locator('.volume-control output')).to_have_text('0%')
                for _ in range(5): page.locator('.volume-control').get_by_role('button',name='Aumentar volume').click()
                expect(page.locator('.volume-control output')).to_have_text('50%')
                for item in family:
                    go('#familia/'+item)
                    if item in blocked_family: expect(page.get_by_role('heading',name='Recurso em preparação',exact=True)).to_be_visible()
                go('#inicio')
                expect(page.locator('header.top')).to_have_count(0)
                expect(page.locator('.lud-brand')).to_be_visible()
                expect(page.locator('.lud-brand svg')).to_be_visible()
                expect(page.locator('.brand-ludi-face')).to_have_attribute('href',__import__('re').compile(r'ludi-face\.webp$'))
                expect(page.locator('footer .footer-ludi-face')).to_have_count(1)
                expect(page.locator('link[rel=icon]')).to_have_attribute('href',__import__('re').compile(r'ludi-face\.webp$'))
                page.wait_for_function("()=>{const image=document.querySelector('footer .footer-ludi-face');return image.complete && image.naturalWidth>0}")
                expect(page.locator('nav.tabs .tab')).to_have_count(5)
                expect(page.locator('nav.tabs .tab .n-longo')).to_have_text(['Início','Descobrir','Brincar juntos','Vida em família','Nossa equipe'])
                expect(page.locator('.quick-font output')).to_have_text('100%')
                initial_font=page.locator('.lud-hero h1').evaluate('el=>parseFloat(getComputedStyle(el).fontSize)')
                page.locator('.quick-font button').last.click();expect(page.locator('.quick-font output')).to_have_text('106%')
                assert page.locator('.lud-hero h1').evaluate('el=>parseFloat(getComputedStyle(el).fontSize)')>initial_font
                page.locator('.quick-font button').first.click();expect(page.locator('.quick-font output')).to_have_text('100%')
                expect(page.get_by_role('button',name='Diminuir fonte',exact=True)).to_be_visible();expect(page.get_by_role('button',name='Aumentar fonte',exact=True)).to_be_visible()
                open_settings()
                expect(page.locator('#portal-theme')).to_be_visible();expect(page.locator('#portal-language')).to_be_visible();expect(page.locator('#portal-voice')).to_be_visible()
                # Real pointer dismissal, not a synthetic click on the dialog node.
                settings=page.locator('#portal-settings');gear=page.locator('.quick-settings')
                settings.locator('.preferences-heading h2').click();expect(settings).to_be_visible()
                page.mouse.click(2,2);expect(settings).not_to_be_visible();expect(gear).to_be_focused()
                open_settings()
                rect=settings.locator('.preferences-heading h2').bounding_box()
                page.mouse.move(rect['x']+5,rect['y']+5);page.mouse.down();page.mouse.move(2,2,steps=5);page.mouse.up()
                expect(settings).to_be_visible()
                transparency=settings.locator('#portal-transparency')
                expect(transparency).to_have_value('50')
                transparency.focus();transparency.press('End');expect(transparency).to_have_value('100')
                expect(settings.locator('.transparency-value')).to_have_text('100%')
                assert page.locator('html').evaluate("el=>el.style.getPropertyValue('--portal-transparency')")=='1'
                page.reload();open_settings();expect(transparency).to_have_value('100')
                page.get_by_role('button',name='Restaurar aparência padrão').click();expect(transparency).to_have_value('50')
                assert page.locator('footer .back-to-top svg path').get_attribute('d')==page.locator('.quick-top svg path').get_attribute('d')
                # The approved compact header labels are Tema and Contraste alto.
                theme=page.get_by_label('Tema',exact=True)
                expect(theme).to_have_attribute('id','portal-theme')
                initial_hero=page.locator('.lud-hero').evaluate('el=>getComputedStyle(el).backgroundColor')
                theme.select_option('dark');expect(page.locator('html')).to_have_attribute('data-theme','dark')
                assert page.locator('.lud-hero').evaluate('el=>getComputedStyle(el).backgroundColor')!=initial_hero
                expect(page.get_by_role('button',name='Tela cheia do portal',exact=True)).to_be_visible()
                page.get_by_label('Modo leitura',exact=True).check();expect(page.locator('.lud-home-page')).to_have_class('page lud-home-page lud-reading-home')
                page.get_by_label('Modo leitura',exact=True).uncheck();expect(page.locator('.lud-home-page')).to_have_class('page lud-home-page')
                page.reload();open_settings();expect(theme).to_have_value('dark');expect(page.locator('html')).to_have_attribute('data-theme','dark')
                close_settings()
                for h in ['#paginas','#aprender','#crianca/prancha','#familia','#conteudo/artigo/crise']:
                    go(h);expect(page.locator('html')).to_have_attribute('data-theme','dark')
                go('#inicio');open_settings();theme.select_option('light');expect(page.locator('html')).to_have_attribute('data-theme','light')
                page.emulate_media(color_scheme='dark');theme.select_option('system');expect(page.locator('html')).to_have_attribute('data-theme','dark')
                page.emulate_media(color_scheme='light');expect(page.locator('html')).to_have_attribute('data-theme','light')
                language=page.locator('#portal-language')
                language.select_option('en');expect(page.locator('html')).to_have_attribute('lang','en')
                close_settings()
                expect(page.get_by_role('link',name='Home',exact=True)).to_be_visible()
                expect(page.get_by_text('Translation in progress.',exact=False)).to_be_visible()
                page.reload();open_settings();expect(language).to_have_value('en');close_settings()
                go('#paginas');expect(page.get_by_role('heading',name='What shall we understand today?')).to_be_visible()
                expect(page.locator('.guidance-card')).to_have_count(8)
                open_settings();language.select_option('es');expect(page.locator('html')).to_have_attribute('lang','es');close_settings()
                expect(page.get_by_text('Traducción en curso.',exact=False)).to_be_visible()
                expect(page.get_by_role('heading',name='¿Qué vamos a entender hoy?')).to_be_visible()
                open_settings();language.select_option('pt-BR');expect(page.locator('html')).to_have_attribute('lang','pt-BR')
                page.get_by_label('Contraste alto',exact=True).check();expect(page.locator('html')).to_have_attribute('data-contrast','high')
                page.get_by_label('Reduzir movimentos',exact=True).check();expect(page.locator('html')).to_have_attribute('data-reduce-motion','true')
                # The device option is not lost when another voice is selected.
                voice=page.locator('#portal-voice')
                voice.select_option('device');expect(voice).to_have_value('device')
                voice.select_option('masculina');expect(voice).to_have_value('masculina')
                voice.select_option('device');expect(voice).to_have_value('device')
                close_settings()
                page.reload();open_settings();expect(voice).to_have_value('device');close_settings()
                go('#orientacoes/autismo');expect(page.locator('.breadcrumbs')).to_contain_text('Autismo')
                go('#inicio');open_settings();expect(page.locator('#portal-theme')).to_be_visible();expect(page.locator('#portal-language')).to_be_visible();close_settings();expect(page.get_by_role('button',name='Aumentar fonte',exact=True)).to_be_visible()
                expect(page.locator('.lud-path')).to_have_count(4)
                expect(page.locator('.lud-mascot-button img')).to_be_visible()
                tip=page.locator('#lud-tip')
                expect(tip).to_be_visible();expect(tip).to_have_text('Oi, eu sou a Ludi! Toque em mim para descobrir novas dicas.')
                lud=page.locator('.lud-mascot-button');expect(lud).to_have_attribute('aria-describedby','lud-tip')
                lud.click();expect(tip).to_have_text('Vamos conhecer os materiais educativos?')
                page.reload();expect(tip).to_have_text('Oi, eu sou a Ludi! Toque em mim para descobrir novas dicas.');lud.click();expect(tip).to_have_text('Vamos conhecer os materiais educativos?')
                lud.focus();page.keyboard.press('Enter');expect(tip).to_have_text('Cada criança tem seu tempo de crescer.')
                for _ in range(3): lud.click()
                expect(tip).to_have_text('Oi, eu sou a Ludi! Toque em mim para descobrir novas dicas.')
                page.wait_for_function("document.querySelector('.lud-mascot-button img').naturalWidth > 0")
                page.locator('.lud-search').click();expect(page.get_by_role('searchbox')).to_be_visible()
                search=page.locator('.search-dialog');expect(search.locator('h2')).to_have_text('Oi, eu sou a Ludi!')
                expect(search.get_by_role('button',name='Crises e emoções')).to_be_visible()
                search.get_by_role('button',name='Crises e emoções').click();expect(search.get_by_role('searchbox')).to_have_value('crise')
                expect(search.get_by_text('Sugestões do acervo local · IA em preparação.',exact=True)).to_be_visible()
                expect(search.locator('.search-results a[href*="conteudo/artigo/crise"]').first).to_be_visible()
                search.locator('.search-results a[href*="conteudo/artigo/crise"]').first.click();expect(page.locator('.search-dialog')).to_have_count(0);expect(page.get_by_role('dialog')).to_be_visible()
                page.keyboard.press('Escape');expect(page).to_have_url(base+'#inicio')
                page.locator('.lud-search').click();expect(page.get_by_role('searchbox')).to_be_visible()
                page.get_by_role('button',name='Fechar busca',exact=True).click();expect(page).to_have_url(base+'#inicio')
                page.locator('.quick-search').click();expect(page.get_by_role('dialog')).to_be_visible()
                page.locator('.folha input[type=search]').click();expect(page.get_by_role('dialog')).to_be_visible()
                page.mouse.click(2,2);expect(page.get_by_role('dialog')).to_have_count(0);expect(page).to_have_url(base+'#inicio');expect(page.locator('.quick-search')).to_be_focused()
                page.locator('.ia-fab').click();ai=page.locator('.ai-preview-dialog');expect(ai).to_be_visible()
                ai.locator('h2').click();expect(ai).to_be_visible();expect(ai.locator('textarea')).to_be_disabled();expect(ai.get_by_role('button',name='Enviar')).to_be_disabled()
                page.mouse.click(2,2);expect(ai).not_to_be_visible();expect(page.locator('.ia-fab')).to_be_focused()

                for idx,target in enumerate(['hoje-titulo','novidades-titulo','comecar-titulo','estudos-titulo']):
                    page.locator('.lud-path').nth(idx).click();expect(page.locator('#'+target)).to_be_focused();expect(page).to_have_url(base+'#inicio')
                page.locator('nav.tabs .tab').first.click();expect(tip).to_have_text('Oi, eu sou a Ludi! Toque em mim para descobrir novas dicas.');go('#inicio')
                expect(page.get_by_role('heading',name='Novidades')).to_be_visible()
                news=page.locator('section[aria-labelledby="novidades-titulo"]')
                cards=news.locator('article.card')
                expect(cards).to_have_count(6)
                for i in range(6):
                    for action in ['Abrir','Baixar','Imprimir']:
                        expect(cards.nth(i).get_by_role('button',name=action,exact=True)).to_be_visible()
                first=cards.first
                news_title=first.locator('h3').inner_text()
                first.get_by_role('button',name='Favorito: '+news_title,exact=True).click()
                expect(first.get_by_role('button',name='Favorito: '+news_title,exact=True)).to_have_attribute('aria-pressed','true')
                first.get_by_role('button',name='Abrir',exact=True).click()
                expect(page.get_by_role('dialog',name=news_title,exact=True)).to_be_visible()
                page.get_by_role('button',name='Modo leitura',exact=True).click();expect(page.locator('.folha')).to_have_class('folha reading-mode')
                page.keyboard.press('Escape')
                expect(page).to_have_url(base+'#inicio')
                expect(first.get_by_role('button',name='Abrir',exact=True)).to_be_focused()
                first.get_by_role('button',name='Abrir',exact=True).click();expect(page.get_by_role('dialog',name=news_title,exact=True)).to_be_visible()
                page.mouse.click(2,2);expect(page.get_by_role('dialog')).to_have_count(0);expect(page).to_have_url(base+'#inicio');expect(first.get_by_role('button',name='Abrir',exact=True)).to_be_focused()
                with page.expect_download() as news_download:
                    first.get_by_role('button',name='Baixar',exact=True).click()
                assert news_download.value.suggested_filename.endswith('.txt')
                assert news_title in Path(news_download.value.path()).read_text(encoding='utf-8')
                page.evaluate("""() => { const original = window.open.bind(window); window.open = (...args) => {const w = original(...args); if(w) w.print = () => {w.document.documentElement.dataset.printRequested = 'true';}; return w;}; }""")
                with page.expect_popup() as news_popup:
                    first.get_by_role('button',name='Imprimir',exact=True).click()
                preview=news_popup.value
                expect(preview.locator('h1')).to_have_text(news_title)
                expect(preview.locator('article')).to_be_visible()
                expect(preview.locator('html')).to_have_attribute('data-print-requested','true')
                preview.close()
                go('#crianca/prancha')
                # SVG decorations are aria-hidden: use the actual accessible names,
                # not the obsolete emoji-prefixed labels. Keep selection and persistence checks.
                voice_group=page.get_by_role('group',name='Voz da prancha',exact=True)
                device=voice_group.get_by_role('button',name='Voz do dispositivo',exact=True)
                female=voice_group.get_by_role('button',name='Feminina',exact=True)
                male=voice_group.get_by_role('button',name='Masculina',exact=True)
                expect(voice_group.get_by_role('button')).to_have_count(3)
                expect(device).to_have_attribute('aria-pressed','true')
                expect(female).to_be_visible();expect(male).to_be_visible()
                for button in (device,female,male):
                    expect(button.locator('svg[aria-hidden="true"]')).to_have_count(1)
                female.click();expect(female).to_have_attribute('aria-pressed','true');expect(device).to_have_attribute('aria-pressed','false')
                male.click();expect(male).to_have_attribute('aria-pressed','true');expect(female).to_have_attribute('aria-pressed','false')
                page.reload();expect(male).to_have_attribute('aria-pressed','true')
                expect(page.get_by_label('Outras vozes em português')).to_be_visible()
                open_settings();expect(voice).to_have_value('masculina');voice.select_option('device');close_settings()
                expect(device).to_have_attribute('aria-pressed','true');expect(male).to_have_attribute('aria-pressed','false')
                page.get_by_role('button',name='⛶ Tela cheia',exact=True).click();expect(page.locator('html')).to_have_attribute('data-tool-expanded','true')
                page.keyboard.press('Escape');expect(page.locator('html')).not_to_have_attribute('data-tool-expanded','true')
                go('#aprender');expect(page.locator('.favorites')).to_have_count(0);page.locator('.learning-sidebar').get_by_role('link',name='Favoritos',exact=True).click();expect(page).to_have_url(base+'#aprender/favoritos');expect(page.locator('.favorites')).to_contain_text(news_title)
                page.reload();expect(page.locator('.favorites')).to_contain_text(news_title)
                # Actual playback uses the user's audio device; inspect both clips in unit tests.
                go('#inicio');page.locator('nav.tabs').get_by_role('link',name='Descobrir',exact=True).click();expect(page).to_have_url(base+'#aprender')
                sidebar=page.locator('.learning-sidebar');expect(sidebar).to_be_visible()
                expect(page.locator('.learning-content .banner h1')).to_have_text('Biblioteca digital')
                sidebar.get_by_role('link',name='Orientações',exact=True).click();expect(page).to_have_url(base+'#paginas')
                expect(page.locator('nav.tabs .tab[aria-current=page]')).to_have_attribute('href','#aprender')
                expect(page.locator('.guidance-card')).to_have_count(8)
                page.go_back();expect(page).to_have_url(base+'#aprender');page.go_forward();expect(page).to_have_url(base+'#paginas')
                sidebar.get_by_role('link',name='Pesquisar no catálogo',exact=True).click();expect(page).to_have_url(base+'#paginas/biblioteca-digital')
                expect(page.get_by_text('Tipo de material',exact=True)).to_be_visible()
                go('#familia');page.locator('.family-about').get_by_role('link',name='Nossa equipe').click();expect(page).to_have_url(base+'#sobre')
                expect(page.locator('nav.tabs .tab[aria-current=page]')).to_have_attribute('href','#sobre')
                expect(page.locator('.responsible-profile')).to_have_count(2)
                expect(page.locator('.team-photo')).to_have_count(2)
                for photo in page.locator('.team-photo').all():
                    photo.scroll_into_view_if_needed();expect(photo).to_be_visible()
                    page.wait_for_function('(el)=>el.complete && el.naturalWidth>0',arg=photo.element_handle())
                expect(page.get_by_role('heading',name='Meu encontro com o Ludicamente')).to_be_visible()
                expect(page.get_by_role('heading',name='Marcos Lucas Pereira')).to_be_visible()
                expect(page.get_by_role('heading',name='Thaynara Paula do Amaral')).to_be_visible()
                expect(page.locator('.contact-reserved')).to_have_count(2)
                profile_contact=page.locator('[aria-labelledby="psychologist-heading"] .contact-reserved')
                service_contact=page.locator('.widget .contact-reserved')
                for contact in (profile_contact,service_contact):
                    expect(contact).to_be_visible()
                    expect(contact.get_by_role('link',name='(093) 99141-9095',exact=True)).to_have_attribute('href','tel:+5593991419095')
                    expect(contact.get_by_role('link',name='psic.thaynara@outlook.com',exact=True)).to_have_attribute('href','mailto:psic.thaynara@outlook.com')
                expect(service_contact).to_contain_text('Sala Multissensorial')
                expect(page.get_by_role('heading',name='Uma mensagem da Thaynara',exact=True)).to_be_visible()
                expect(page.locator('[aria-labelledby="thaynara-message-title"]')).to_contain_text('Nada sobre eles sem eles')
                go('#responsaveis');expect(page.locator('.responsible-profile')).to_have_count(2)
                go('#crianca');expect(page.locator('.child-hub .inner-panel')).to_have_count(3);expect(page.locator('.child-hub .fcard')).to_have_count(11)
                go('#familia');expect(page.locator('.family-hub .inner-panel')).to_have_count(3);expect(page.locator('.family-hub .fcard')).to_have_count(10)
                go('#sobre')
                expect(page.locator('footer').get_by_role('link',name='Nossa equipe')).to_be_visible()
                for scope in (page.locator('main'),page.locator('footer')):
                    instagram=scope.get_by_role('link',name='Instagram oficial: @ludiicamente',exact=True)
                    expect(instagram).to_be_visible()
                    expect(instagram).to_have_attribute('href','https://www.instagram.com/ludiicamente/')
                    expect(instagram).to_have_attribute('target','_blank')
                    expect(instagram).to_have_attribute('rel','noopener noreferrer')
                go('#paginas')
                page.get_by_role('button',name='Buscar no portal',exact=True).click();expect(page.get_by_role('dialog')).to_be_visible()
                page.get_by_role('searchbox').fill('zzzz-sem-resultado-ludicamente');expect(page.get_by_text('Nenhum resultado encontrado',exact=False)).to_be_visible()
                page.get_by_role('button',name='Fechar busca',exact=True).click();expect(page).to_have_url(base+'#paginas');expect(page.get_by_role('dialog')).to_have_count(0)
                go('#conteudo/artigo/crise');expect(page.get_by_role('dialog')).to_be_visible();page.reload();expect(page.get_by_role('dialog')).to_be_visible()
                expect(page.get_by_role('dialog').get_by_role('button',name='Imprimir')).to_be_visible()
                go('#aprender/baixar')
                card=page.locator('main .card').filter(has=page.get_by_role('button',name='Imprimir',exact=True)).first
                expect(card.get_by_role('button',name='Abrir',exact=True)).to_be_visible()
                with page.expect_download() as download_info:
                    card.get_by_role('button',name='Baixar',exact=True).click()
                assert download_info.value.suggested_filename.endswith('.txt')
                # Instrument the new preview window to avoid the native print dialog in headless Chromium.
                page.evaluate("""() => { const original = window.open.bind(window); window.open = (...args) => {const w = original(...args); if(w) w.print = () => {w.document.documentElement.dataset.printRequested = 'true';}; return w;}; }""")
                with page.expect_popup() as popup_info:
                    card.get_by_role('button',name='Imprimir',exact=True).click()
                popup=popup_info.value
                expect(popup.locator('article')).to_be_visible()
                expect(popup.locator('html')).to_have_attribute('data-print-requested','true')
                expect(popup.get_by_role('button',name='Imprimir / Salvar em PDF')).to_be_visible()
                assert popup.locator('nav').count()==0
                popup.emulate_media(media='print')
                expect(popup.get_by_role('button',name='Imprimir / Salvar em PDF')).not_to_be_visible()
                popup.close()
                go('#paginas/biblioteca-digital')
                expect(page.locator('main .card').filter(has=page.get_by_role('button',name='Imprimir',exact=True)).first).to_be_visible()
                # Valid JSON of the wrong shape must not crash the application.
                page.evaluate("localStorage.setItem('ludicamente.lidos','null');localStorage.setItem('ludicamente.metas','{}');localStorage.setItem('ludicamente.rotina','[null]')")
                go('#familia/jornada');go('#crianca/rotina')
                # Empty is a valid saved routine, not corrupt storage.
                page.evaluate("localStorage.setItem('ludicamente.rotina','[]')");page.reload()
                expect(page.locator('main .routine-toggle')).to_have_count(0)
                expect(page.locator('main .widget').first).to_be_visible()
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 2'), 'horizontal overflow'
                assert not errors, errors
                assert not bad_status, bad_status
                assert not forbidden, forbidden
                print('Smoke test OK:',viewport)
                context.close()
            browser.close()
    finally: server.shutdown();server.server_close();thread.join()
