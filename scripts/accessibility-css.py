"""Isolated CSS/browser fixture. Does not test the built React portal or certify WCAG."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import shutil
import os
css=Path('src/index.css').read_text().replace('@import "tailwindcss";','')
card='''<article class="card guidance-card" style="background:var(--lav-l)"><span class="ico">🧭</span><h2>Comunicação e linguagem</h2><p>Apoio à expressão e à comunicação alternativa.</p><div class="btns"><button class="btn ghost sm">Prancha de comunicação →</button><button class="btn ghost sm">Ver orientações →</button></div></article>'''
nav=''.join(f'<a href="#" class="tab"><span class="e">🧭</span><span class="n-longo">{s}</span><span class="n-curto">{s}</span></a>' for s in ['Início','Aprender','Com a criança','Para a família'])
html=f'''<html lang="pt-BR"><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>{css}</style></head><body><dialog class="preferences-dialog" aria-label="Configurações"><div class="preferences-heading"><h2>Configurações</h2><button class="settings-close">×</button></div><div class="settings-grid"><div><label for="theme">Aparência</label><select id="theme"><option>Sistema</option><option>Claro</option><option>Escuro</option></select></div><div><label for="lang">Idioma</label><select id="lang"><option>Português (Brasil)</option><option>English</option><option>Español</option></select></div><div class="settings-toggles"><label><input type="checkbox">Reduzir movimentos</label><label><input type="checkbox">Alto contraste</label><label><input type="checkbox">Modo leitura</label></div><div><label for="voice">Voz da prancha (português)</label><select id="voice"><option>Feminina</option><option>Masculina</option><option>Voz do dispositivo</option></select><button class="btn ghost sm">Mais vozes na prancha</button></div><div><button class="btn ghost">Restaurar aparência padrão</button></div></div></dialog><nav class="tabs"><div class="wrap">{nav}<div class="quick-controls"><button class="quick-search">Buscar</button><div class="quick-font"><button>A−</button><output class="header-font-value">100%</output><button>A+</button></div><button>☾</button><button>↑</button><button class="quick-settings">⚙</button></div></div></nav><main class="wrap"><div class="learning-layout"><nav class="learning-sidebar"><h2>Aprender</h2><a href="#aprender">Biblioteca digital</a><a href="#paginas">Orientações</a><a href="#paginas/biblioteca-digital">Pesquisar no catálogo</a></nav><div class="learning-content"><div class="banner" style="background:var(--lav-l)"><span class="big">🧭</span><div><h1>O que vamos entender hoje?</h1><p>Encontre orientações para cada etapa do desenvolvimento.</p></div></div><div class="guidance-grid">{card*8}</div></div></div></main></body></html>'''
with sync_playwright() as p:
    # Use the pinned Playwright browser in CI.
    binary=None if os.environ.get('CI') else shutil.which('chromium')
    browser=p.chromium.launch(executable_path=binary) if binary else p.chromium.launch()
    for theme in ('light','dark'):
        for contrast in ('normal','high'):
            for width,font in [(1280,16),(390,16),(320,16),(390,32),(320,32)]:
                page=browser.new_page(viewport={'width':width,'height':900})
                page.set_content(html)
                page.evaluate('''([theme,contrast,font])=>{document.documentElement.dataset.theme=theme;document.documentElement.dataset.contrast=contrast;document.documentElement.style.setProperty('--fs',font+'px');}''',[theme,contrast,font])
                page.evaluate('''()=>{const gear=document.querySelector('.quick-settings'), dialog=document.querySelector('.preferences-dialog');gear.onclick=()=>dialog.showModal();dialog.querySelector('.settings-close').onclick=()=>dialog.close();gear.focus();gear.click();}''')
                result=page.evaluate('''()=>({scroll:document.documentElement.scrollWidth,viewport:innerWidth,minTarget:Math.min(...Array.from(document.querySelectorAll('.tab, .guidance-card button, select, .quick-controls button')).map(el=>el.getBoundingClientRect().height)),overflow:[...document.querySelectorAll('main *,header *,nav *')].filter(el=>el.getBoundingClientRect().right>innerWidth+2).map(e=>[e.tagName,e.className,e.textContent.slice(0,30),e.getBoundingClientRect().right]).slice(0,5)})''')
                assert result['scroll']<=width+2,(theme,contrast,width,font,result)
                assert result['minTarget']>=44,(theme,contrast,width,font,result)
                for selector in ('#theme','#lang','#voice'):
                    control=page.locator(selector)
                    assert control.is_visible(),(selector,theme,contrast,width,font)
                    rect=control.bounding_box()
                    assert rect and rect['x']>=0 and rect['x']+rect['width']<=width+2,(selector,rect,width,font)
                assert page.locator('.preferences-dialog').evaluate('el=>el.scrollWidth<=el.clientWidth+2'),(theme,contrast,width,font,'dialog overflow')
                assert page.locator('.settings-close').evaluate('el=>document.activeElement===el'), 'dialog initial focus'
                page.keyboard.press('Escape');assert not page.locator('.preferences-dialog').is_visible(), 'Escape closes modal'
                assert page.locator('.quick-settings').evaluate('el=>document.activeElement===el'), 'focus restoration'
                print('CSS fixture OK',theme,contrast,width,font,result)
                page.close()
    browser.close()
