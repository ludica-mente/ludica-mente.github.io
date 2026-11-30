"""Isolated CSS/browser fixture. Does not test the built React portal or certify WCAG."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from glass_checks import check_home_glass, check_home_solid
import shutil
import os
import re
import base64
import subprocess
# Exercise the same compiled event handler used by React, not a fixture-only imitation.
dismiss_js=subprocess.check_output(["node", "--experimental-strip-types", "--input-type=module", "-e", "import {createBackdropDismiss} from './src/utils/dialogDismiss.ts'; console.log(createBackdropDismiss.toString())"],text=True)
css=Path('src/index.css').read_text().replace('@import "tailwindcss";','')
css=css.replace('./assets/lud-home-background.webp','data:image/webp;base64,'+base64.b64encode(Path('src/assets/lud-home-background.webp').read_bytes()).decode('ascii'))
css=css.replace('./assets/lud-home-background-mobile.webp','data:image/webp;base64,'+base64.b64encode(Path('src/assets/lud-home-background-mobile.webp').read_bytes()).decode('ascii'))
card='''<article class="card guidance-card" style="background:var(--lav-l)"><span class="ico">🧭</span><h2>Comunicação e linguagem</h2><p>Apoio à expressão e à comunicação alternativa.</p><div class="btns"><button class="btn ghost sm">Prancha de comunicação →</button><button class="btn ghost sm">Ver orientações →</button></div></article>'''
art=re.search(r'export const LUD_HERO = "([^"]+)"',Path('src/data/ludArt.ts').read_text()).group(1)
scene=re.search(r'export const LUD_SCENE = "([^"]+)"',Path('src/data/ludArt.ts').read_text()).group(1)
welcome=f'''<div class="lud-welcome"><div class="hero lud-hero"><div class="lud-hero-copy"><h1><span>Grande ajuda,</span><span>pequenas garras.</span></h1><p>Conhecimento, cuidado e aprendizagem para crescer em família.</p><button class="lud-search"><span>Oi, eu sou a Ludi! O que você gostaria de encontrar hoje?</span><span class="lud-arrow"><svg viewBox="0 0 24 24" fill="none"><path class="lud-arrow-outline" d="M4 12h15m-7-7 7 7-7 7"/><path d="M4 12h15m-7-7 7 7-7 7"/></svg></span></button></div><div class="lud-hero-visual"><button class="lud-mascot-button" aria-label="Interagir com Ludi"><picture><source media="(max-width: 760px)" srcset="{art}"><img src="{scene}" width="1672" height="595" alt=""></picture></button><p class="lud-hello">Oi, eu sou a Ludi! Toque em mim para descobrir novas dicas.</p></div></div><div class="lud-paths">{''.join(f'<button class="lud-path"><span class="lud-path-icon">+</span><strong>{x}</strong><span>Conhecimento, cuidado e aprendizagem.</span></button>' for x in ['Para usar hoje','Novidades','Por onde começar?','Estudos e guias de referência'])}</div></div>'''
face="data:image/webp;base64,"+base64.b64encode(Path("public/ludi-face.webp").read_bytes()).decode("ascii")
brand=re.search(r'<svg className="lud-wordmark-vector".*?</svg>',Path("src/App.tsx").read_text()).group(0).replace("className=", "class=").replace("fillRule=", "fill-rule=").replace('href={`${import.meta.env.BASE_URL}ludi-face.webp`}',f'href="{face}"')
nav=''.join(f'<a href="#" class="tab"><span class="e">🧭</span><span class="n-longo">{s}</span><span class="n-curto">{s}</span></a>' for s in ['Início','Aprender','Brincar juntos','Vida em família','Nossa equipe']).replace('href="#" class="tab"><span class="e">🧭</span><span class="n-longo">Nossa equipe', 'href="#sobre" class="tab"><span class="e">🧭</span><span class="n-longo">Nossa equipe')
html=f'''<html lang="pt-BR"><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>{css}</style></head><body><dialog class="preferences-dialog" aria-label="Configurações"><div class="preferences-heading"><h2>Configurações</h2><button class="settings-close">×</button></div><div class="settings-grid"><div><div class="quick-font"><button>A−</button><output class="header-font-value">100%</output><button>A+</button></div></div><div><label for="theme">Aparência</label><select id="theme"><option>Sistema</option><option>Claro</option><option>Escuro</option></select></div><div><label for="lang">Idioma</label><select id="lang"><option>Português (Brasil)</option><option>English</option><option>Español</option></select></div><div class="transparency-setting"><label for="portal-transparency">Transparência dos cartões</label><output class="transparency-value">50%</output><input id="portal-transparency" type="range" min="0" max="100" step="5" value="50"><div class="transparency-ends"><span>Mais sólidos</span><span>Mais fundo</span></div></div><div class="settings-toggles"><label><input type="checkbox">Reduzir movimentos</label><label><input type="checkbox">Alto contraste</label><label><input type="checkbox">Modo leitura</label></div><div><label for="voice">Voz da prancha (português)</label><select id="voice"><option>Feminina</option><option>Masculina</option><option>Voz do dispositivo</option></select><button class="btn ghost sm">Mais vozes na prancha</button></div><div><button class="btn ghost">Restaurar aparência padrão</button></div></div></dialog><nav class="tabs lud-navigation lud-home-navigation"><div class="wrap"><a class="lud-brand" href="#inicio">{brand}</a>{nav}<button class="tab site-settings-entry"><svg class="portal-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/></svg><span>Configurações do site</span></button><button class="tab pwa-menu-entry"><svg class="portal-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="3" width="12" height="18"/></svg><span>Instalar app</span></button><div class="quick-controls"><button class="quick-search"><svg class="portal-icon" width="21" height="21" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="M15 15l5 5"/></svg><span>Buscar</span></button><button class="quick-top">↑</button></div></div></nav><main class="wrap lud-home-main"><section class="page lud-home-page">{welcome}<section class="secao home-panel" aria-labelledby="fixture-title"><h2 id="fixture-title">Para usar hoje</h2><p class="sub">Ferramentas para as famílias.</p><div class="grid">{card*3}</div></section><section class="secao home-panel home-about-panel"><h2>Sobre o Ludicamente</h2><button type="button" class="conhecer"><span class="mini">Ludi</span><span>Conheça o projeto</span><span>→</span></button></section><div class="learning-layout"><nav class="learning-sidebar"><h2>Aprender</h2><a href="#aprender">Biblioteca digital</a><a href="#aprender/favoritos">Favoritos</a><a href="#paginas">Orientações</a><a href="#paginas/biblioteca-digital">Pesquisar no catálogo</a></nav><div class="learning-content"><div class="banner" style="background:var(--lav-l)"><span class="big">🧭</span><div><h1>O que vamos entender hoje?</h1><p>Encontre orientações para cada etapa do desenvolvimento.</p></div></div><div class="guidance-grid">{card*8}</div></div></div></section></main><button class="ia-fab" type="button"><span>✦</span><span>Converse com a Ludi</span></button></body></html>'''
with sync_playwright() as p:
    # Use the pinned Playwright browser in CI.
    binary=None if os.environ.get('CI') else shutil.which('chromium')
    browser=p.chromium.launch(executable_path=binary) if binary else p.chromium.launch()
    for theme in ('light','dark'):
        for contrast in ('normal','high'):
            for width,font in [(1280,16),(390,16),(320,16),(390,32),(320,32),(1880,16)]:
                page=browser.new_page(viewport={'width':width,'height':760 if width==1880 else 900})
                page.set_content(html)
                page.add_script_tag(content=dismiss_js)
                page.evaluate('''([theme,contrast,font])=>{document.documentElement.dataset.theme=theme;document.documentElement.dataset.contrast=contrast;document.documentElement.style.setProperty('--fs',font+'px');document.documentElement.style.setProperty('--lud-font-scale',String(font/16));document.querySelector("main").dataset.largeText=String(font>=20);}''',[theme,contrast,font])
                page.evaluate('''()=>{const gear=document.querySelector('.site-settings-entry'), dialog=document.querySelector('.preferences-dialog');gear.onclick=()=>dialog.showModal();dialog.querySelector('.settings-close').onclick=()=>dialog.close();const h=createBackdropDismiss(()=>dialog.close());dialog.addEventListener('pointerdown',h.onPointerDown);dialog.addEventListener('pointercancel',h.onPointerCancel);dialog.addEventListener('click',h.onClick);gear.focus();gear.click();}''')
                result=page.evaluate('''()=>({scroll:document.documentElement.scrollWidth,viewport:innerWidth,minTarget:Math.min(...Array.from(document.querySelectorAll('.tab, .guidance-card button, select, .quick-controls button, .lud-welcome button')).map(el=>el.getBoundingClientRect().height)),overflow:[...document.querySelectorAll('main *,header *,nav *')].filter(el=>el.getBoundingClientRect().right>innerWidth+2).map(e=>[e.tagName,e.className,e.textContent.slice(0,30),e.getBoundingClientRect().right]).slice(0,5)})''')
                assert result['scroll']<=width+2,(theme,contrast,width,font,result)
                assert result['minTarget']>=44,(theme,contrast,width,font,result)

                panel=page.locator('.home-panel').first
                assert panel.locator('h2').first.evaluate('el=>parseFloat(getComputedStyle(el).fontSize) >= parseFloat(getComputedStyle(document.documentElement).fontSize)*1.65-.1'), 'larger section titles'
                assert panel.locator('.sub').evaluate('el=>parseFloat(getComputedStyle(el).fontSize) >= parseFloat(getComputedStyle(document.documentElement).fontSize)*1.125-.1'), 'larger text'
                if width<=760:assert panel.locator('.grid').evaluate("el=>getComputedStyle(el).gridTemplateColumns.split(' ').length===1"), 'single mobile column'
                if contrast=='normal':
                    # Conservative contrast using the worst possible wallpaper pixel, composited over its opaque page background.
                    ratio=panel.evaluate(r"""el=>{const rgb=s=>s.match(/[\d.]+/g).map(Number);const style=getComputedStyle(el);const fg=rgb(style.color).slice(0,3);const bg=rgb(style.backgroundColor);const a=bg[3]??1;const worst=document.documentElement.dataset.theme==='light'?0:255;const home=el.closest(".lud-home-page");const opacity=Number(getComputedStyle(home,"::before").opacity);const pageBg=rgb(getComputedStyle(home).backgroundColor);if((pageBg[3]??1)!==1)throw Error("Opaque page base required");const base=pageBg.slice(0,3).map(v=>v*(1-opacity)+worst*opacity);const mix=bg.slice(0,3).map((v,i)=>v*a+base[i]*(1-a));const lum=c=>c.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);const x=lum(fg),y=lum(mix);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);} """)
                    assert ratio>=7, ('section contrast',theme,ratio)
                    assert panel.evaluate("el=>getComputedStyle(el).backdropFilter==='blur(6px)'"), 'Home panel glass'
                    # Test the actual CSS endpoints, including the most transparent option.
                    endpoints=panel.evaluate(r"""el=>{const root=document.documentElement;const rgb=s=>s.match(/[\d.]+/g).map(Number);const lum=c=>c.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);const worst=root.dataset.theme==='light'?0:255;const blend=(b,base)=>{const a=b[3]??1;return b.slice(0,3).map((v,i)=>v*a+base[i]*(1-a));};const contrast=(f,b,base)=>{const mix=blend(b,base);const x=lum(f.slice(0,3)),y=lum(mix);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};const result=[0,1].map(v=>{root.style.setProperty('--portal-transparency',String(v));const style=getComputedStyle(el),card=getComputedStyle(el.querySelector('.card'));const stops=card.backgroundImage.match(/rgba?\([^)]*\)/g).map(rgb);const home=el.closest('.lud-home-page');const wall=Number(getComputedStyle(home,'::before').opacity);const bg=rgb(getComputedStyle(home).backgroundColor);if((bg[3]??1)!==1)throw Error('Opaque page base required');const base=blend([worst,worst,worst,wall],bg);return {wall,panel:contrast(rgb(style.color),rgb(style.backgroundColor),base),card:Math.min(...stops.map(b=>contrast(rgb(card.color),b,blend(rgb(style.backgroundColor),base)))),text:card.color,alpha:rgb(style.backgroundColor)[3]??1,cardAlpha:stops[0][3]??1};});root.style.removeProperty('--portal-transparency');return result;}""")
                    assert endpoints[1]['wall']>endpoints[0]['wall'] and endpoints[1]['alpha']<endpoints[0]['alpha'],endpoints
                    assert abs(endpoints[0]['cardAlpha']-(.76 if theme=='light' else .78))<.01 and abs(endpoints[1]['cardAlpha']-(.48 if theme=='light' else .50))<.01, endpoints
                    assert endpoints[0]['text']==endpoints[1]['text'] and min(x[k] for x in endpoints for k in ('panel','card'))>=7,(theme,endpoints)


                if theme=='dark':
                    # Match the full audit, including selected options.
                    checks=page.locator('#voice').evaluate(r"""el=>{const lum=s=>s.match(/\d+(?:\.\d+)?/g).slice(0,3).map(Number).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0);return [el,...el.options].map(e=>{const c=getComputedStyle(e),a=lum(c.color),b=lum(c.backgroundColor);return {text:e.textContent,contrast:(Math.max(a,b)+.05)/(Math.min(a,b)+.05),background:b};});}""")
                    assert all(c['contrast']>=7 and c['background']<.15 for c in checks), checks
                if theme=='dark' and contrast=='normal':
                    # Compare composited surfaces over the opaque page base.
                    hierarchy=panel.evaluate(r"""el=>{const rgb=s=>s.match(/[\d.]+/g).map(Number);const lum=c=>c.slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);const blend=(c,b)=>c.slice(0,3).map((v,i)=>v*(c[3]??1)+b[i]*(1-(c[3]??1)));const section=blend(rgb(getComputedStyle(el).backgroundColor),rgb(getComputedStyle(el.closest('.lud-home-page')).backgroundColor));const card=getComputedStyle(el.querySelector('.card'));const stops=card.backgroundImage.match(/rgba?\([^)]*\)/g).map(rgb);return {section:lum(section),card:Math.min(...stops.map(c=>lum(blend(c,section))))};}""")
                    assert hierarchy['card']>hierarchy['section'],hierarchy

                for selector in ('#theme','#lang','#voice','#portal-transparency'):
                    control=page.locator(selector)
                    assert control.is_visible(),(selector,theme,contrast,width,font)
                    rect=control.bounding_box()
                    assert rect and rect['x']>=0 and rect['x']+rect['width']<=width+2,(selector,rect,width,font)
                assert page.locator('.preferences-dialog').evaluate('el=>el.scrollWidth<=el.clientWidth+2'),(theme,contrast,width,font,'dialog overflow')
                assert page.locator('.settings-close').evaluate('el=>document.activeElement===el'), 'dialog initial focus'
                page.keyboard.press('Escape');assert not page.locator('.preferences-dialog').is_visible(), 'Escape closes modal'
                assert page.locator('.site-settings-entry').evaluate('el=>document.activeElement===el'), 'focus restoration'
                gear=page.locator('.site-settings-entry');settings=page.locator('.preferences-dialog')
                gear.click();assert settings.is_visible()
                r=settings.bounding_box();assert r['x']>=10 and r['y']>=10, ('backdrop margin',r)
                settings.locator('h2').click();assert settings.is_visible(), 'inside click'
                r=settings.locator('h2').bounding_box()
                page.mouse.move(r['x']+5,r['y']+5);page.mouse.down();page.mouse.move(2,2,steps=4);page.mouse.up()
                assert settings.is_visible(), 'drag from inside'
                if os.environ.get('LUD_PREF_CAPTURE') and contrast=='normal' and font==16 and width in (1280,390):
                    page.screenshot(path=f'/mnt/data/Ludicamente-V0.5.14-settings-{theme}-{width}.png',animations='disabled')
                page.mouse.click(2,2);assert not settings.is_visible(), 'outside click closes'
                assert gear.evaluate('el=>document.activeElement===el'), 'backdrop focus restoration'

                assert page.locator('.lud-mascot-button img').evaluate('el=>el.complete && el.naturalWidth>0'), 'Ludi artwork must load'
                assert page.locator('.lud-path').count()==4
                home=page.locator('.lud-home-page')
                wall=home.evaluate("el=>({content:getComputedStyle(el,'::before').content,position:getComputedStyle(el,'::before').position,opacity:Number(getComputedStyle(el,'::before').opacity),pointer:getComputedStyle(el,'::before').pointerEvents,background:getComputedStyle(el,'::before').backgroundImage})")
                if contrast=='normal':
                    assert wall['position']=='fixed' and wall['pointer']=='none' and 'data:image/webp' in wall['background'] and 0<wall['opacity']<=.56, 'fixed decorative backdrop'
                    assert home.evaluate("el=>{const s=getComputedStyle(el,'::before');return s.width===innerWidth+'px' && s.height===innerHeight+'px' && s.backgroundSize==='cover' && s.maskImage==='none';}"), 'full viewport family background'
                    check_home_glass(page)
                    assert page.locator('.secao .card').first.evaluate("el=>getComputedStyle(el).backdropFilter==='none' && getComputedStyle(el).backgroundColor==='rgba(0, 0, 0, 0)'"), 'single-layer glass card'
                    home.evaluate("el=>el.classList.add('lud-reading-home')")
                    check_home_solid(page)
                    assert home.evaluate("el=>getComputedStyle(el,'::before').content")=='none', 'reading mode hides wallpaper'
                    home.evaluate("el=>el.classList.remove('lud-reading-home')")
                    page.emulate_media(media='print')
                    assert home.evaluate("el=>getComputedStyle(el,'::before').display")=='none', 'print hides wallpaper'
                    check_home_solid(page)
                    page.emulate_media(media='screen')
                else:
                    assert wall['content']=='none', 'high contrast hides wallpaper'
                    check_home_solid(page)
                assert page.locator('.lud-hello').is_visible(), 'initial tip visible'
                bubble=page.locator('.lud-hello').bounding_box()
                assert bubble and bubble['x']>=-1 and bubble['x']+bubble['width']<=width+1, (width,font,bubble)
                hero_check=page.evaluate("""()=>{const lum=s=>s.match(/\\d+(?:\\.\\d+)?/g).slice(0,3).map(Number).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0);const cr=(a,b)=>(Math.max(a,b)+.05)/(Math.min(a,b)+.05);return [['.lud-hero h1','.lud-welcome'],['.lud-hero-copy p','.lud-welcome'],['.lud-path strong','.lud-path'],['.lud-arrow','.lud-arrow']].map(([a,b])=>{const c=getComputedStyle(document.querySelector(a));const outline=parseFloat(c.webkitTextStrokeWidth)>0?c.webkitTextStrokeColor:null;return cr(lum(c.color),lum(outline||getComputedStyle(document.querySelector(b)).backgroundColor));});}""")
                assert min(hero_check)>=7,(theme,contrast,width,font,hero_check)
                assert page.locator('.lud-brand svg').is_visible()
                if contrast=='normal':
                    quick=page.locator('.quick-controls')
                    assert quick.evaluate("el=>parseFloat(getComputedStyle(el).borderInlineStartWidth)>0 || parseFloat(getComputedStyle(el).borderTopWidth)>0"), 'navigation separator'
                    assert page.locator('.tab').first.evaluate("el=>getComputedStyle(el).color")=='rgb(216, 248, 201)', 'pale green menu labels'
                    if theme=='dark':
                        assert page.locator('.lud-mascot-button img').evaluate("el=>!getComputedStyle(el).filter.includes('brightness')"), 'Ludi must retain brightness'
                    if theme=='light' and width>=761:
                        assert page.locator('.lud-mascot-button img').evaluate("el=>getComputedStyle(el).maskImage.includes('39%')"), 'light scene seam fade'
                    if theme=='dark' and width>=761:
                        assert page.locator('.lud-mascot-button img').evaluate("el=>getComputedStyle(el).maskImage.includes('radial-gradient')"), 'organic artwork mask'

                assert page.locator('.lud-welcome').evaluate('el=>Math.abs(el.getBoundingClientRect().width-innerWidth)<=2 && getComputedStyle(el).borderTopWidth==="0px"'), 'full-width borderless hero'
                if width==1280 and font==16 and contrast=='normal':
                    assert page.locator('.lud-mascot-button img').evaluate('el=>el.getBoundingClientRect().width>=innerWidth-2'), 'continuous scene'
                if width==1280 and font==16 and contrast=='normal':
                    nav=page.locator('nav.tabs')
                    assert nav.bounding_box()['height']<=90, (theme,contrast,width,font,'compact header',nav.bounding_box())
                    # Different CI fonts and translated labels must not force a second row.
                    for labels, family in [(['Início','Aprender','Brincar juntos','Vida em família','Nossa equipe'],'Arial, sans-serif'),(['Home','Learn','With your child','For families','Team'],'DejaVu Sans, sans-serif'),(['Inicio','Aprender','Con los niños','Para la familia','Responsables'],'DejaVu Sans, sans-serif')]:
                        details=nav.evaluate("""(el,[labels,family])=>{const tabs=[...el.querySelectorAll('a.tab')];const spans=tabs.flatMap(t=>[...t.querySelectorAll('.n-longo,.n-curto')]);const old=spans.map(s=>s.textContent);const controls=[...el.querySelectorAll('.tab,.quick-controls button,.header-font-value')];const styles=controls.map(e=>e.style.fontFamily);controls.forEach(e=>e.style.fontFamily=family);tabs.forEach((t,i)=>t.querySelectorAll('.n-longo,.n-curto').forEach(s=>s.textContent=labels[i]));const rects=[...el.querySelectorAll('.tab'),el.querySelector('.quick-controls')].map(e=>e.getBoundingClientRect());const out={height:el.getBoundingClientRect().height,rows:new Set(rects.map(r=>Math.round(r.y+r.height/2))).size,overflow:el.scrollWidth>innerWidth+2};spans.forEach((s,i)=>s.textContent=old[i]);controls.forEach((e,i)=>e.style.fontFamily=styles[i]);return out;}""",[labels,family])
                        assert details['height']<=90 and details['rows']==1 and not details['overflow'], (labels,family,details)
                    assert page.locator('.lud-search').evaluate('el=>Number(getComputedStyle(el).fontWeight)===500')
                    assert page.locator('.lud-arrow svg').is_visible()
                    page.evaluate("document.documentElement.style.setProperty('--nav-scroll-progress','0.25');document.documentElement.dataset.navScrolled='true'")
                    page.wait_for_timeout(220)
                    assert abs(float(nav.evaluate("el=>getComputedStyle(el,'::after').opacity"))-.92)<.03, 'gradual glass opacity'
                    assert nav.evaluate("el=>getComputedStyle(el,'::before').content")=='none', 'one surface'
                    page.evaluate("document.documentElement.style.setProperty('--nav-scroll-progress','1')")
                    page.wait_for_timeout(220)
                    assert abs(float(nav.evaluate("el=>getComputedStyle(el,'::after').opacity"))-.74)<.03
                    # Regression: turning on reduced motion must remove blur synchronously.
                    assert nav.evaluate("el=>getComputedStyle(el).backdropFilter")!='none', 'normal glass'
                    page.evaluate("document.documentElement.dataset.reduceMotion='true'")
                    assert nav.evaluate("el=>getComputedStyle(el).backdropFilter")=='none', 'immediate reduced-motion filter'
                    assert float(nav.evaluate("el=>getComputedStyle(el,'::after').opacity"))>=.99, 'opaque reduced-motion fallback'
                    page.evaluate("document.documentElement.dataset.reduceMotion='false'")
                    assert nav.evaluate("el=>getComputedStyle(el).backdropFilter")!='none', 'glass restored'
                    page.emulate_media(reduced_motion='reduce')
                    assert nav.evaluate("el=>getComputedStyle(el).backdropFilter")=='none', 'system reduced-motion filter'
                    page.emulate_media(reduced_motion='no-preference')
                    assert nav.evaluate("el=>getComputedStyle(el).backdropFilter")!='none', 'system glass restored'
                    page.evaluate("document.documentElement.style.setProperty('--nav-scroll-progress','0');delete document.documentElement.dataset.navScrolled")
                    page.wait_for_timeout(220)
                assert page.locator('.lud-path').evaluate_all("els=>els.every(e=>e.scrollHeight<=e.clientHeight+2 && e.scrollWidth<=e.clientWidth+2)"), (width,font,'card clipping')
                fab=page.locator('.ia-fab').bounding_box();assert fab and fab['x']>=0 and fab['x']+fab['width']<=width+1 and fab['height']>=44,(width,font,'AI launcher',fab)
                if contrast=='normal' and width==1880:
                    assert page.locator('.lud-path').last.bounding_box()['y']+page.locator('.lud-path').last.bounding_box()['height']<=760, 'cards fit a wide, low desktop'
                if contrast=='normal' and width==1280 and font==16:
                    title=page.locator('.lud-hero h1');old=float(title.evaluate("el=>parseFloat(getComputedStyle(el).fontSize)"))
                    page.evaluate("document.documentElement.style.setProperty('--fs','18px');document.documentElement.style.setProperty('--lud-font-scale','1.125')")
                    assert float(title.evaluate("el=>parseFloat(getComputedStyle(el).fontSize)"))>old, 'hero font control'
                    page.evaluate("document.documentElement.style.setProperty('--fs','16px');document.documentElement.style.setProperty('--lud-font-scale','1')")
                    if theme=='dark':assert page.locator('.lud-mascot-button img').evaluate("el=>getComputedStyle(el).filter")!='none', 'dark art'
                    page.locator('.lud-home-page').evaluate("el=>el.classList.add('lud-reading-home')")
                    assert page.locator('.lud-paths').evaluate("el=>getComputedStyle(el).gridTemplateColumns.split(' ').length")==1, 'reading mode'
                    page.locator('.lud-home-page').evaluate("el=>el.classList.remove('lud-reading-home')")
                print('CSS fixture OK'   ,theme,contrast,width,font,result)
                if os.environ.get('LUD_CAPTURE') and contrast=='normal' and font==16 and width in (1280,390):
                    page.screenshot(path=f'/mnt/data/Ludicamente-V0.5.14-{theme}-{width}-previa.png',animations='disabled')
                # Internal routes and footer: real CSS, isolated fixture, no React build.
                page.evaluate("""()=>{document.querySelector('main').className='wrap lud-inner-main';document.querySelector('main').innerHTML='<section class="page inner-hub child-hub"><div class="banner"><h1>Com a criança</h1></div><section class="inner-panel"><h2>Comunicação e rotina</h2><div class="fgrade"><button class="fcard"><span class="ico">+</span><h3>Prancha de comunicação</h3><p>Conteúdo de apoio.</p></button><button class="fcard"><h3>Rotina visual</h3><p>Organize o dia.</p></button></div></section><section class="inner-panel"><h2>Os responsáveis pelo projeto</h2><div class="responsible-grid"><article class="card responsible-profile"><h3>Desenvolvedor</h3><dl><dt>Nome</dt><dd>A informar</dd></dl></article><article class="card responsible-profile"><h3>Psicóloga</h3><dl><dt>Registro profissional</dt><dd>A informar</dd></dl></article></div></section></section>';const shell=document.createElement('div');shell.className='lud-inner-shell';document.body.append(shell);shell.append(document.querySelector('main'));shell.insertAdjacentHTML('beforeend','<footer><div class="wrap"><div><h3>Ludicamente, Orientação Parental</h3><p>Conteúdos de Psicologia e Orientação Parental.</p><button class="btn light sm">Quem sou</button></div><div><h3>Atendimento e apoio</h3><p>Horários a confirmar</p></div><p class="peq">Este portal tem caráter educativo.</p><button class="btn ghost back-to-top">Voltar ao topo</button></div></footer>');}""")
                shell=page.locator('.lud-inner-shell');foot=page.locator('footer')
                page.evaluate("document.querySelector('nav.tabs').classList.remove('lud-home-navigation');document.querySelectorAll('nav.tabs .tab')[1].setAttribute('aria-current','page')")
                if contrast=='normal':
                    assert page.locator('nav.tabs .tab').first.evaluate("el=>getComputedStyle(el).color")=='rgb(216, 248, 201)', 'inner pale green label'
                    assert page.locator('nav.tabs .tab[aria-current=page]').evaluate("el=>getComputedStyle(el).color==='rgb(23, 58, 33)'&&getComputedStyle(el).backgroundColor==='rgb(216, 248, 201)'"), 'selected tab palette'
                    assert page.locator('.quick-search').evaluate("el=>getComputedStyle(el).color")=='rgb(216, 248, 201)', 'inner quick control palette'

                page.evaluate("""()=>{const main=document.querySelector('main');const menu=document.createElement('nav');menu.className='learning-sidebar';menu.innerHTML='<h2>Seu espaço de aprendizagem</h2>'+['Materiais e estudos','Favoritos','Orientações','Pesquisar no catálogo','Videoteca'].map(x=>'<a href="#"><span class="learning-nav-icon">+</span><span>'+x+'</span></a>').join('')+'<p>Explore materiais</p>';main.prepend(menu);}""")
                sidebar=page.locator('.learning-sidebar');assert sidebar.locator('a').count()==5
                assert sidebar.evaluate("el=>getComputedStyle(el).display==='grid' && el.scrollWidth<=el.clientWidth+2"), 'discovery menu reflow'
                assert sidebar.locator('a').evaluate_all('els=>els.every(e=>e.getBoundingClientRect().height>=44)'), 'discovery targets'
                if width>=1280 and font==16:
                    assert sidebar.bounding_box()['height']<=130, ('compact discovery menu',sidebar.bounding_box())
                    assert sidebar.locator('a').evaluate_all('els=>els.every(e=>Math.abs(e.getBoundingClientRect().top-els[0].getBoundingClientRect().top)<1)'), 'one desktop row'
                sidebar.evaluate('el=>el.remove()')
                assert page.locator('.inner-panel').count()==2
                assert page.locator('.responsible-profile').count()==2
                assert page.locator('.fcard').first.evaluate('el=>el.getBoundingClientRect().height>=44'), 'inner card target'
                assert page.locator('.fcard p').first.evaluate('el=>parseFloat(getComputedStyle(el).fontSize)>=parseFloat(getComputedStyle(document.documentElement).fontSize)*1.125-.1'), 'inner card readable text'
                if width<=760:assert page.locator('.fgrade').evaluate("el=>getComputedStyle(el).gridTemplateColumns.split(' ').length===1"), 'mobile inner grid'
                if width==1280 and font==16:assert page.locator('nav.tabs').bounding_box()['height']<=90, 'compact five-tab header'
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+2'), 'inner page and footer reflow'
                assert foot.locator('p').first.evaluate("el=>parseFloat(getComputedStyle(el).fontSize)>=parseFloat(getComputedStyle(document.documentElement).fontSize)*1.125-.1"), 'footer type size'
                assert foot.evaluate("el=>getComputedStyle(el).opacity==='1' && Number(getComputedStyle(el).zIndex)>0"), 'footer layering'
                assert foot.locator('button').evaluate_all('els=>els.every(el=>el.getBoundingClientRect().height>=44)'), 'footer targets'
                ratio=foot.evaluate(r"""el=>{const rgb=s=>s.match(/[\d.]+/g).map(Number);const lum=c=>c.slice(0,3).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0);const bg=rgb(getComputedStyle(el).backgroundColor);if((bg[3]??1)!==1)return 0;return Math.min(...[el,...el.querySelectorAll('h3,p,.btn.ghost')].map(x=>{const f=lum(rgb(getComputedStyle(x).color)),b=lum(bg);return (Math.max(f,b)+.05)/(Math.min(f,b)+.05);}));}""")
                assert ratio>=7,(theme,contrast,width,font,'footer contrast',ratio)
                if contrast=='normal':
                    assert page.locator('.inner-panel').first.evaluate("el=>getComputedStyle(el).backdropFilter==='blur(6px)'"), 'internal panel glass'
                    nav=page.locator('nav.tabs')
                    page.evaluate("document.documentElement.dataset.navScrolled='true';document.documentElement.style.setProperty('--nav-scroll-progress','1')")
                    assert abs(float(nav.evaluate("el=>getComputedStyle(el,'::after').opacity"))-.74)<.03, 'inner scroll glass'
                    assert nav.evaluate("el=>getComputedStyle(el).backdropFilter")=='blur(8px)', 'inner scroll blur'
                    page.evaluate("document.documentElement.dataset.reduceMotion='true'")
                    assert nav.evaluate("el=>getComputedStyle(el).backdropFilter")=='none'
                    assert float(nav.evaluate("el=>getComputedStyle(el,'::after').opacity"))>=.99
                    page.evaluate("document.documentElement.dataset.reduceMotion='false';document.documentElement.style.setProperty('--nav-scroll-progress','0');delete document.documentElement.dataset.navScrolled")
                    page.evaluate("document.documentElement.style.setProperty('--portal-transparency','1')")
                    assert page.locator('.inner-panel').first.evaluate("el=>getComputedStyle(el).backdropFilter==='blur(4px)'"), 'adjustable glass'
                    page.evaluate("document.documentElement.style.removeProperty('--portal-transparency')")
                    assert shell.evaluate("el=>{const s=getComputedStyle(el,'::before');return s.position==='fixed'&&s.pointerEvents==='none'&&s.backgroundImage.includes('data:image/webp')&&s.backgroundSize==='cover' && s.maskImage==='none';}"), 'internal wallpaper'
                    page.evaluate("document.documentElement.dataset.readingMode='true'")
                    assert page.locator('.inner-panel').first.evaluate("el=>getComputedStyle(el).backdropFilter==='none'"), 'reading glass fallback'
                    assert shell.evaluate("el=>getComputedStyle(el,'::before').content")=='none'
                    page.evaluate("document.documentElement.dataset.readingMode='false'")
                    page.emulate_media(media='print')
                    assert shell.evaluate("el=>getComputedStyle(el,'::before').display")=='none'
                    page.emulate_media(media='screen')
                else:assert shell.evaluate("el=>getComputedStyle(el,'::before').content")=='none'
                print('Internal wallpaper and footer OK',theme,contrast,width,font,round(ratio,2))
                # Search dialog fixture mirrors the new structure; actual navigation is exercised in browser-smoke.
                page.evaluate("""()=>{document.body.insertAdjacentHTML('beforeend',`<div class="modal search-overlay"><div class="folha search-dialog" role="dialog"><div class="search-heading"><div class="search-lud-avatar"></div><div class="search-heading-copy"><h2>Oi, eu sou a Ludi!</h2><p>O que você gostaria de encontrar hoje?</p></div><button class="search-close btn ghost">×</button></div><form class="search-form"><label class="search-field"><span>⌕</span><input type="search" aria-label="Campo de busca" placeholder="Ex.: crise, escola, TDAH…"></label><button class="btn search-submit">Buscar</button></form><section class="search-topics"><h3>Explore por tema</h3><div class="search-topic-grid"><button class="search-topic">Crises e emoções</button><button class="search-topic">Comunicação</button><button class="search-topic">TDAH / ADHD</button></div></section><section class="search-assistant"><h3>Sugestões da Ludi</h3><p>Sugestões do acervo local · IA em preparação.</p></section><section class="search-results"><h3>Resultados da busca</h3><div class="search-result-grid">${'<a class="search-result" href="#conteudo/artigo/crise"><span class="search-result-icon">+</span><span class="search-result-copy"><strong>Quando a emoção transborda</strong><span class="search-result-summary">Entenda a diferença e saiba o que fazer.</span></span><span class="search-result-arrow">→</span></a>'.repeat(4)}</div></section></div></div>`);}""")
                search=page.locator('.search-dialog')
                assert search.evaluate('el=>el.scrollWidth<=el.clientWidth+2'),(theme,contrast,width,font,'search dialog overflow')
                assert search.locator('.search-result-grid').evaluate("el=>getComputedStyle(el).gridTemplateColumns.split(' ').length===(innerWidth<=760?1:2)"), 'search result columns'
                assert search.locator('button,a,input').evaluate_all('els=>els.every(el=>el.getBoundingClientRect().height>=44)'), (theme,contrast,width,font,search.locator('button,a,input').evaluate_all('els=>els.map(el=>[el.className,el.getBoundingClientRect().height])'))
                print('Search dialog OK',theme,contrast,width,font)
                page.close()
    browser.close()
