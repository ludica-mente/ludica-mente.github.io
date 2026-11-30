"""Regression matrix for the actual Vite build. AX-tree inspection is not screen-reader certification."""
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
import json, threading, shutil, tempfile
from playwright.sync_api import sync_playwright, expect
from glass_checks import check_home_glass, check_home_solid

ROUTES = ['inicio','paginas','aprender','aprender/favoritos','crianca','familia','sobre','admin'] + [
    'paginas/'+x for x in 'desenvolvimento-infantil autismo tdah saude-emocional parentalidade inclusao ambiente-escolar biblioteca-digital formacao-familiar atividades-praticas rede-de-apoio perguntas-frequentes area-das-familias area-administrativa indicadores'.split()
] + ['crianca/'+x for x in 'prancha timer historias rotina emocoes respirar sons jogos mitos brincadeiras imprimir'.split()] + [
    'familia/'+x for x in 'jornada trilhas direitos agenda checklist duvidas glossario quiz mensagem contato'.split()
] + ['conteudo/artigo/crise','busca','busca?from=%23inicio','busca?from=%23aprender','conteudo/artigo/crise?from=%23inicio']
ROUTES.extend(['paginas/biblioteca-digital/videos','aprender/assistir'])
SCENARIOS = [(320,32,'light','pt-BR'),(390,16,'dark','en'),(1280,16,'light','es')]
assert Path('dist/index.html').is_file(), 'Build Vite necessário.'
class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args): pass
with tempfile.TemporaryDirectory() as temp:
    shutil.copytree('dist', Path(temp)/'ludicamente')
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(QuietHandler,directory=temp));thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
    base=f'http://127.0.0.1:{server.server_port}/ludicamente/'
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch(headless=True)
            count=0
            for width,font,theme,locale in SCENARIOS:
                context=browser.new_context(viewport={'width':width,'height':900})
                context.add_init_script('''(() => { const prefs = %s; for(const [key,value] of Object.entries(prefs)) localStorage.setItem(key,value); })()''' % json.dumps({'ludicamente.fs':str(font),'ludicamente.theme':theme,'ludicamente.locale':locale,'ludicamente.contrast':'false','ludicamente.readingMode':'false','ludicamente.reduceMotion':'false','ludicamente.transparency':'50'}))
                context.route('**/*',lambda route: route.continue_() if route.request.url.startswith(base) and route.request.method in ('GET','HEAD') else route.abort())
                page=context.new_page();errors=[];bad=[]
                page.on('pageerror',lambda e:errors.append(str(e)));page.on('response',lambda r:bad.append((r.status,r.url)) if r.url.startswith(base) and r.status>=400 else None)
                cdp=context.new_cdp_session(page)
                for route in ROUTES:
                    page.goto(base+'#'+route);expect(page.locator('main')).to_be_visible();page.wait_for_timeout(100);expect(page.locator('[data-loading=page]')).to_have_count(0);expect(page.get_by_text('Ops! Algo saiu do previsto')).to_have_count(0)
                    expect(page.locator('html')).to_have_attribute('lang',locale)
                    expect(page.locator('html')).to_have_attribute('data-theme',theme)
                    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 2'), (width,font,theme,locale,route,'horizontal overflow')
                    # Overlays retain their background route. Direct search defaults to Home;
                    # direct article links default to Aprender. Assert both the expected layout
                    # and its actual width, rather than applying the old 1100px cap to Home.
                    home_background = route in ('inicio', 'busca', 'busca?from=%23inicio', 'conteudo/artigo/crise?from=%23inicio')
                    main = page.locator('main')
                    actual_width = main.bounding_box()['width']
                    expect(page.locator('main.lud-home-main' if home_background else 'main.lud-inner-main')).to_have_count(1)
                    if home_background:
                        assert abs(actual_width-width)<=2, (route, 'full-width Home background', actual_width, width)
                    else:
                        assert actual_width<=min(width+1,1360.5), (route, 'inner page width', actual_width, width)
                        shell=page.locator('.lud-inner-shell')
                        assert shell.evaluate("el=>{const s=getComputedStyle(el,'::before');return s.position==='fixed' && s.pointerEvents==='none' && s.backgroundImage.includes('lud-home-background');}"), (route,'internal wallpaper')
                        assert shell.evaluate("el=>{const s=getComputedStyle(el,'::before');return s.backgroundSize==='cover' && s.maskImage==='none' && s.backgroundImage.includes('lud-home-background-mobile')===(innerWidth<=760 && innerHeight>=innerWidth);}"), (route,'responsive internal artwork')
                        if route=='admin':
                            expect(page.locator('main [role=status]')).to_be_visible()
                            expect(page.locator('main input[type=search]')).to_have_count(1)
                            expect(page.locator('main input:not([type=search]), main textarea, main form')).to_have_count(0)
                            # Only the local module filter is allowed; the credentials form remains disabled.
                            expect(page.locator('fieldset.admin-provider-fields[disabled]')).to_have_count(1)
                            assert page.locator('.admin-provider-fields input:not(:disabled), .admin-provider-fields select:not(:disabled), .admin-provider-fields textarea:not(:disabled)').count() == 0
                            expect(page.get_by_role('button',name='Salvar provedor',exact=True,include_hidden=True)).to_be_disabled()
                            page.evaluate("document.documentElement.dataset.readingMode='true'")
                            assert shell.evaluate("el=>getComputedStyle(el,'::before').content")=='none'
                            page.evaluate("document.documentElement.dataset.readingMode='false'")
                            page.evaluate("document.documentElement.dataset.contrast='high'")
                            assert shell.evaluate("el=>getComputedStyle(el,'::before').content")=='none'
                            page.evaluate("document.documentElement.dataset.contrast='normal'")
                    if route=='inicio':
                        foot=page.locator('footer')
                        assert foot.evaluate("el=>getComputedStyle(el).position==='relative' && Number(getComputedStyle(el).zIndex)>0 && getComputedStyle(el).opacity==='1'"), 'opaque footer above wallpaper'
                        assert foot.locator('p').first.evaluate("el=>parseFloat(getComputedStyle(el).fontSize)>=parseFloat(getComputedStyle(document.documentElement).fontSize)*1.125-.1"), 'footer type size'

                    if route.startswith(('busca', 'conteudo/')):
                        expect(page.get_by_role('dialog')).to_be_visible()
                        if route.startswith('busca'):
                            expect(page.get_by_role('searchbox')).to_be_visible()
                    if route=='inicio':
                        expect(page.locator('.lud-brand svg')).to_be_visible()
                        expect(page.locator('.lud-path')).to_have_count(4)
                        home=page.locator('.lud-home-page')
                        wall=home.evaluate("el=>({position:getComputedStyle(el,'::before').position,pointer:getComputedStyle(el,'::before').pointerEvents,bg:getComputedStyle(el,'::before').backgroundImage})")
                        assert wall['position']=='fixed' and wall['pointer']=='none' and 'lud-home-background' in wall['bg'], 'Home wallpaper'
                        assert ('lud-home-background-mobile' in wall['bg'])==(width<=760 and page.evaluate('innerHeight>=innerWidth')), 'responsive Home artwork'
                        assert home.evaluate("el=>{const s=getComputedStyle(el,'::before');return s.width===innerWidth+'px' && s.height===innerHeight+'px' && s.backgroundSize==='cover' && s.maskImage==='none';}"), 'full viewport family background'
                        expect(page.locator('html')).to_have_attribute('data-reading-mode','false')
                        check_home_glass(page)
                        # Check the real style at both slider endpoints.
                        page.evaluate("document.documentElement.style.setProperty('--portal-transparency','0')")
                        check_home_glass(page,8)
                        page.evaluate("document.documentElement.style.setProperty('--portal-transparency','1')")
                        check_home_glass(page,4)
                        page.evaluate("document.documentElement.style.setProperty('--portal-transparency','.5')")
                        check_home_glass(page)
                        page.evaluate("document.documentElement.dataset.contrast='high'")
                        assert home.evaluate("el=>getComputedStyle(el,'::before').content")=='none', 'high contrast fallback'
                        check_home_solid(page)
                        page.evaluate("document.documentElement.dataset.contrast='normal'")
                        assert page.locator('.lud-path').evaluate_all("els=>els.every(e=>e.scrollHeight<=e.clientHeight+2 && e.scrollWidth<=e.clientWidth+2)"), 'card clipping'
                        expect(page.locator('nav.tabs')).to_have_count(1)
                        tip=page.locator('#lud-tip');expect(tip).to_be_visible()
                        invite={'pt-BR':'Oi, eu sou a Ludi! Toque em mim para descobrir novas dicas.','en':'Hi, I’m Ludi! Tap me to discover new tips!','es':'¡Hola, soy Ludi! ¡Tócame para descubrir nuevos consejos!'}[locale]
                        expect(tip).to_have_text(invite)
                        assert tip.bounding_box()['width']<=width, (route,locale,'tip overflow')
                        assert page.locator('.lud-welcome').evaluate('el=>Math.abs(el.getBoundingClientRect().width-innerWidth)<=2 && getComputedStyle(el).borderTopWidth==="0px"'), 'full-width hero'
                        if width==1280 and font==16:
                            assert page.locator('.lud-mascot-button img').evaluate('el=>el.getBoundingClientRect().width>=innerWidth-2'), 'continuous scene'
                    if theme=='dark' and route in ('inicio','crianca/prancha'):
                        checks=page.evaluate(r"""(route)=>{
                          const rgb=s=>s.match(/\d+(?:\.\d+)?/g).slice(0,3).map(Number);
                          const lum=s=>rgb(s).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0);
                          const sels=['footer','#portal-voice','#portal-voice option',...(route==='crianca/prancha'?['#board-device-voice','#board-device-voice option']:[])];
                          return sels.map(sel=>{const c=getComputedStyle(document.querySelector(sel));const a=lum(c.color),b=lum(c.backgroundColor);return {sel,contrast:(Math.max(a,b)+.05)/(Math.min(a,b)+.05),background:b};});
                        }""",route)
                        assert all(c['contrast']>=7 and c['background']<.15 for c in checks), checks
                    ax=cdp.send('Accessibility.getFullAXTree')['nodes']
                    unnamed=[n['role']['value'] for n in ax if not n.get('ignored') and n.get('role',{}).get('value') in ['button','textbox','searchbox','combobox','slider','checkbox','link'] and not n.get('name',{}).get('value')]
                    assert not unnamed,(route,locale,unnamed)
                    if route=='inicio':
                        nav=page.locator('nav.tabs');expect(page.locator('header.top')).to_have_count(0)
                        expect(nav.locator('a.tab')).to_have_count(5)
                        expect(nav.locator('.pwa-menu-entry')).to_be_visible()
                        expect(page.locator('footer #pwa-install-panel')).to_have_count(0)
                        expect(page.locator('#portal-app-settings #pwa-install-panel')).to_have_count(1)
                        expect(nav.locator('.quick-font')).to_have_count(0)
                        expect(nav.locator('a.tab .e svg:visible')).to_have_count(5)
                        assert nav.locator('.quick-controls').evaluate("el=>parseFloat(getComputedStyle(el).borderInlineStartWidth)>0 || parseFloat(getComputedStyle(el).borderTopWidth)>0"), 'navigation separator'
                        expect(page.locator('footer .back-to-top')).to_have_count(1)
                        if theme=='dark':
                            assert page.locator('.lud-mascot-button img').evaluate("el=>!getComputedStyle(el).filter.includes('brightness')"), 'Ludi must retain brightness'
                        assert page.locator('.home-section-icon svg').count()>=4, 'unified section icons'

                        panels=page.locator('.lud-home-page > .home-panel')
                        ids=panels.evaluate_all("els=>els.map(el=>el.getAttribute('aria-labelledby'))")
                        assert [i for i in ids if i!='encontros-titulo']==['discover-title','comecar-titulo','hoje-titulo','semana-titulo','novidades-titulo','estudos-titulo','orientacoes-titulo','atividade-titulo','projeto-titulo'],ids
                        assert panels.evaluate_all("els=>els.every(el=>!!el.querySelector('h2#'+el.getAttribute('aria-labelledby')))"), 'labelled home sections'
                        assert page.locator('.home-panel .sub').first.evaluate('el=>parseFloat(getComputedStyle(el).fontSize)>=parseFloat(getComputedStyle(document.documentElement).fontSize)*1.125-.1'), 'lower home readable text'


                        settings=page.locator('#portal-settings');gear=page.locator('.site-settings-entry')
                        expect(settings).not_to_be_visible();gear.click();expect(settings).to_be_visible()
                        expect(settings.locator('.settings-close')).to_be_focused()
                        for selector in ('#portal-theme','#portal-language','#portal-voice','#portal-brightness','#portal-volume','.quick-font output'):
                            expect(settings.locator(selector)).to_be_visible()
                        rect=settings.bounding_box();assert rect['x']>=-1 and rect['x']+rect['width']<=width+1,rect
                        assert settings.evaluate('el=>el.scrollWidth<=el.clientWidth+2'),(width,font,locale,'settings overflow')
                        expect(settings.locator('#portal-voice option[value=device]')).to_have_count(1)
                        page.keyboard.press('Escape');expect(settings).not_to_be_visible();expect(gear).to_be_focused()
                        page.evaluate('window.scrollTo({top:0,behavior:"instant"})')
                        if font==16:assert nav.locator('.quick-controls button').evaluate_all('(els)=>els.filter(e=>e.getClientRects().length).every(e=>e.getBoundingClientRect().height>=44)')
                        expect(nav.locator('.ia-top-btn')).to_have_count(0)
                        expect(page.locator('.hero button:disabled')).to_have_count(0)
                        fab=page.locator('.ia-fab');expect(fab).to_be_visible()
                        assert fab.bounding_box()['height']>=44
                        if width==1280 and font==16:
                            initial_height=nav.bounding_box()['height']
                            assert nav.evaluate("el=>getComputedStyle(el,'::before').content")=='none', 'single nav paint layer'
                            assert initial_height<=90, ('compact header',initial_height)
                            assert page.locator('.lud-search').evaluate('el=>Number(getComputedStyle(el).fontWeight)===500')
                            expect(page.locator('.lud-arrow svg')).to_be_visible()
                            # Intermediate scroll positions must not switch immediately to an opaque bar.
                            for y,progress in [(90,.25),(180,.5),(360,1)]:
                                page.evaluate('(y)=>window.scrollTo({top:y,behavior:"instant"})',y)
                                page.wait_for_function('(p)=>Math.abs(Number(document.documentElement.style.getPropertyValue("--nav-scroll-progress"))-p)<.02',arg=progress)
                                page.wait_for_timeout(220)
                                opacity=float(nav.evaluate("el=>getComputedStyle(el,'::after').opacity"))
                                assert abs(opacity-(.98-progress*.24))<.03,(y,opacity)
                                assert abs(nav.bounding_box()['height']-initial_height)<1, 'header layout jump'
                            page.evaluate("document.documentElement.dataset.reduceMotion='true';window.scrollTo({top:90,behavior:'instant'})")
                            page.wait_for_function('document.documentElement.dataset.navScrolled==="true"')
                            assert float(nav.evaluate("el=>getComputedStyle(el,'::after').opacity"))>=.99, 'reduced-motion fallback'
                            assert nav.evaluate("el=>getComputedStyle(el).backdropFilter")=='none'
                            page.evaluate("document.documentElement.dataset.reduceMotion='false'")
                        page.evaluate('window.scrollTo({top:900,behavior:"instant"})');page.wait_for_timeout(200)
                        pinned=page.evaluate("""()=>({scrollY,headerPinned:document.documentElement.dataset.headerPinned,navPinned:document.documentElement.dataset.navPinned,navTop:document.querySelector('nav.tabs').getBoundingClientRect().top})""")
                        assert pinned['scrollY']>0,pinned
                        if width==1280:
                            assert pinned['headerPinned']=='false' and abs(pinned['navTop'])<=1,pinned
                            assert page.locator('nav.tabs').bounding_box()['height']<=90,pinned
                            # Validate the approved glass effect and the opaque high-contrast fallback.
                            expect(page.locator('html')).to_have_attribute('data-nav-scrolled','true')
                            nav=page.locator('nav.tabs')
                            assert nav.evaluate("el=>getComputedStyle(el).backdropFilter")!='none'
                            page.evaluate("document.documentElement.dataset.contrast='high'")
                            assert nav.evaluate("el=>getComputedStyle(el).backdropFilter")=='none'
                            page.evaluate("document.documentElement.dataset.contrast='normal'")
                            quick=page.locator('.quick-controls button')
                            expect(quick).to_have_count(2)
                            expect(nav.locator('.quick-search')).to_be_visible()
                            expect(nav.locator('.quick-top')).to_be_visible()
                            expect(nav.locator('.site-settings-entry')).to_be_visible()
                            expect(nav.locator('.pwa-menu-entry')).to_be_visible()
                            expect(nav.locator('.quick-font,.quick-settings')).to_have_count(0)
                            gear.click();expect(settings).to_be_visible();page.keyboard.press('Escape');expect(gear).to_be_focused()
                            page.locator('.quick-top').click();page.wait_for_function('scrollY<=2');expect(nav.locator('.tab[aria-current=page]')).to_be_focused()
                            page.evaluate('window.scrollTo({top:900,behavior:"instant"})')
                        if pinned['navPinned']=='true' and pinned['headerPinned']=='false':assert abs(pinned['navTop'])<=1,pinned
                        fab.click();dialog=page.locator('.ai-preview-dialog');expect(dialog).to_be_visible();expect(dialog.locator('.chat-close')).to_be_focused();expect(dialog.locator('textarea')).to_be_disabled()
                        page.keyboard.press('Escape');expect(dialog).not_to_be_visible();expect(fab).to_be_focused()
                        page.evaluate('window.scrollTo({top:0,behavior:"instant"})')
                        print('Sticky header, floating AI and dialog OK:',width,font,locale)

                    if route in ('aprender','aprender/favoritos','paginas','paginas/autismo','paginas/biblioteca-digital','paginas/biblioteca-digital/videos','aprender/assistir'):
                        expect(page.locator('nav.tabs .tab[aria-current=page]')).to_have_attribute('href','#aprender')
                        expect(page.locator('.learning-sidebar')).to_be_visible()
                        sidebar=page.locator('.learning-sidebar');assert sidebar.bounding_box()['width'] <= width
                        expect(sidebar.locator('a')).to_have_count(5)
                        assert sidebar.locator('a').evaluate_all("els=>els.map(e=>e.getAttribute('href'))")==['#aprender','#aprender/favoritos','#paginas','#paginas/biblioteca-digital','#paginas/biblioteca-digital/videos']
                        if route in ('paginas/biblioteca-digital/videos','aprender/assistir'):
                            expect(sidebar.locator('a[aria-current=page]')).to_have_attribute('href','#paginas/biblioteca-digital/videos')
                        if width>=1280 and font==16:
                            assert sidebar.bounding_box()['height']<=130, ('compact discovery menu',sidebar.bounding_box())
                            assert sidebar.locator('a').evaluate_all('els=>els.every(e=>Math.abs(e.getBoundingClientRect().top-els[0].getBoundingClientRect().top)<1)'), 'discovery horizontal row'
                        assert page.locator('.learning-sidebar').evaluate("el=>getComputedStyle(el).backdropFilter==='blur(6px)'"), 'learning glass'
                        if route=='aprender':
                            picker=page.locator('.learn-hub .library-view-picker')
                            expect(picker).to_be_visible()
                            expect(picker.get_by_role('button')).to_have_count(2)
                            expect(picker.locator('svg[data-icon=book]')).to_be_visible()
                            expect(picker.locator('svg[data-icon=video]')).to_be_visible()
                            assert picker.evaluate("el=>el.scrollWidth<=el.clientWidth+2"), 'collection picker reflow'
                        if route=='aprender/favoritos':
                            expect(page.locator('.favorites')).to_be_visible()
                            expect(page.locator('.library-grid')).to_have_count(0)
                        if route=='aprender' and width==1280:
                            nav=page.locator('nav.tabs')
                            page.evaluate('window.scrollTo({top:360,behavior:"instant"})')
                            page.wait_for_function('Number(document.documentElement.style.getPropertyValue("--nav-scroll-progress"))>=.98')
                            assert abs(float(nav.evaluate("el=>getComputedStyle(el,'::after').opacity"))-.74)<.03
                            assert nav.evaluate("el=>getComputedStyle(el).backdropFilter")!='none'
                            page.evaluate("document.documentElement.dataset.reduceMotion='true'")
                            assert nav.evaluate("el=>getComputedStyle(el).backdropFilter")=='none'
                            assert float(nav.evaluate("el=>getComputedStyle(el,'::after').opacity"))>=.99
                            page.evaluate("document.documentElement.dataset.reduceMotion='false';window.scrollTo({top:0,behavior:'instant'})")
                    # Theme chrome must never render legacy emoji directly.
                    if route.startswith('paginas/') and page.locator('.pages-nav').count():
                        import re
                        for chrome in page.locator('.voltar-bar .meta-inline, .pages-nav .chip').all():
                            assert not re.search(r'[\U0001F300-\U0001FAFF]',chrome.inner_text()), (route,locale,chrome.inner_text())
                            expect(chrome.locator('svg.portal-icon').first).to_be_visible()
                    assert not errors,(route,theme,locale,width,'page errors',errors)
                    assert not bad,(route,theme,locale,width,'HTTP errors',bad)
                    count+=1
                # Verify actual localized controls and language-dependent game answers.
                # Decorative SVGs are aria-hidden; accessible names contain only the localized label.
                cases={
                    'pt-BR':('Letras','Banana','B','Gato','G','Próxima pergunta','Muito bem!','Tipo de material','Todas as áreas','Todas as categorias'),
                    'en':('Letters','Banana','B','Cat','C','Next question','Well done!','Material type','All areas','All categories'),
                    'es':('Letras','Plátano','P','Gato','G','Siguiente pregunta','¡Muy bien!','Tipo de material','Todas las áreas','Todas las categorías'),
                }
                game,first,letter,second,second_letter,next_btn,feedback,library,area,faq=cases[locale]
                page.goto(base+'#crianca/jogos');page.reload()
                page.get_by_role('button',name=game,exact=True).click()
                expect(page.locator('main h4')).to_contain_text(first)
                page.get_by_role('button',name=letter,exact=True).click()
                expect(page.locator('main [role=status]').filter(has_text=feedback)).to_be_visible()
                page.get_by_role('button',name=next_btn,exact=True).click()
                expect(page.locator('main h4')).to_contain_text(second)
                page.get_by_role('button',name=second_letter,exact=True).click()
                expect(page.locator('main [role=status]').filter(has_text=feedback)).to_be_visible()
                page.goto(base+'#paginas/biblioteca-digital')
                expect(page.get_by_text(library,exact=True)).to_be_visible()
                expect(page.get_by_role('button',name=area,exact=True)).to_be_visible()
                page.goto(base+'#paginas/perguntas-frequentes')
                expect(page.get_by_role('button',name=faq,exact=True)).to_be_visible()
                print('Localized controls and letter-game answers OK:',locale)
                assert not errors,errors;assert not bad,bad
                print('Route/AX/reflow matrix OK:',width,font,theme,locale,len(ROUTES));context.close()
            browser.close();print('Total checks:',count)
    finally: server.shutdown();server.server_close();thread.join()
