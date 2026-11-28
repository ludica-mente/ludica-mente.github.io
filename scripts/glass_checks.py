"""Shared regression assertions for the real Home button and the CSS fixture."""
from playwright.sync_api import expect

def _surface(page):
    return page.locator('.home-about-panel'), page.locator('.home-about-panel .conhecer')

def _diagnostics(panel, button):
    return [e.evaluate("el=>{const s=getComputedStyle(el);return {element:el.className,blur:s.backdropFilter,bg:s.backgroundColor,image:s.backgroundImage,opacity:s.opacity,theme:document.documentElement.dataset.theme,contrast:document.documentElement.dataset.contrast,reading:document.documentElement.dataset.readingMode,systemReduced:matchMedia('(prefers-reduced-transparency:reduce)').matches}}") for e in (panel,button)]

def check_home_glass(page, blur=6):
    panel,button=_surface(page)
    try:
        expect(panel).to_have_css('backdrop-filter',f'blur({blur}px)')
        expect(button).to_have_css('backdrop-filter','none')
        expect(button).to_have_css('background-color','rgba(0, 0, 0, 0)')
        expect(button).to_have_css('opacity','1')
        # The card must still be translucent; absence of blur alone is insufficient.
        assert button.evaluate("el=>{const s=getComputedStyle(el);return s.backgroundImage.startsWith('linear-gradient(') && s.backgroundImage.includes('rgba(')}"), 'translucent card gradient'
    except Exception as error:
        raise AssertionError(('Home glass regression',_diagnostics(panel,button))) from error

def check_home_solid(page):
    panel,button=_surface(page)
    for e in (panel,button):
        expect(e).to_have_css('backdrop-filter','none')
        expect(e).to_have_css('background-image','none')
        assert e.evaluate("el=>{const c=getComputedStyle(el).backgroundColor;return c.startsWith('rgb(')||(c.startsWith('rgba(')&&c.split(',').at(-1).trim()==='1)')}"), ('opaque fallback',_diagnostics(panel,button))
