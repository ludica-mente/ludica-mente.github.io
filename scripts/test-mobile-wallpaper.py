"""Isolated wallpaper regression, including touch viewports and scroll stability."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import base64, os, shutil
css=Path('src/index.css').read_text().replace('@import "tailwindcss";','')
assets={}
for name in ('lud-home-background','lud-home-background-mobile'):
    assets[name]='data:image/webp;base64,'+base64.b64encode(Path(f'src/assets/{name}.webp').read_bytes()).decode()
    css=css.replace(f'./assets/{name}.webp',assets[name])
with sync_playwright() as p:
    binary=None if os.environ.get('CI') else shutil.which('chromium')
    browser=p.chromium.launch(executable_path=binary) if binary else p.chromium.launch()
    for width,height,mobile in [(320,900,True),(390,844,True),(844,390,True),(1280,800,False)]:
        for theme in ('light','dark'):
            for shell,extra in [('lud-home-page',''),('lud-inner-shell','')]:
                page=browser.new_page(viewport={'width':width,'height':height},is_mobile=mobile,has_touch=mobile)
                page.set_content(f'<html data-theme="{theme}" data-contrast="normal" data-reading-mode="false"><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>{css}\nbody{{margin:0}} .wall-test{{height:300vh;position:relative}}</style></head><body><div class="{shell} wall-test"></div></body></html>')
                loc=page.locator('.wall-test')
                def snapshot():
                    return loc.evaluate("el=>{let s=getComputedStyle(el,'::before');return {position:s.position,top:s.top,width:s.width,height:s.height,size:s.backgroundSize,mask:s.maskImage,image:s.backgroundImage,pointer:s.pointerEvents,display:s.display}}")
                a=snapshot();portrait=(mobile or width<=760) and height>=width
                assert a['position']=='fixed' and a['top']=='0px' and a['size']=='cover' and a['mask']=='none' and a['pointer']=='none', (width,theme,shell,a['position'],a['size'],a['mask'])
                assert a['width']==f'{width}px' and float(a['height'][:-2])>=height
                assert assets['lud-home-background-mobile' if portrait else 'lud-home-background'] in a['image']
                page.evaluate('window.scrollTo(0,600)');page.wait_for_function('scrollY>400')
                assert snapshot()==a, (width,theme,shell,'wallpaper changed on scroll')
                page.evaluate("document.documentElement.dataset.contrast='high'")
                assert loc.evaluate("el=>getComputedStyle(el,'::before').content")=='none'
                page.evaluate("document.documentElement.dataset.contrast='normal'")
                page.emulate_media(media='print');assert snapshot()['display']=='none'
                page.close(); print('Wallpaper OK',width,height,theme,shell,flush=True)
    browser.close()
