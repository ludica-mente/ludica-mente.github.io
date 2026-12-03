"""Exercise the public launch routes, keyboard focus and compact header against dist."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import os
from playwright.sync_api import sync_playwright, expect


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


assert Path("dist/index.html").is_file(), "Compile the public draft first."
with ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory="dist")) as server:
    Thread(target=server.serve_forever, daemon=True).start()
    origin=f"http://127.0.0.1:{server.server_port}/"
    with sync_playwright() as engine:
        browser=engine.chromium.launch(executable_path=os.getenv("CHROMIUM_EXECUTABLE") or None)
        for width,font,language in ((1280,16,"pt-BR"),(390,16,"en"),(320,32,"pt-BR"),(360,32,"es")):
            ctx=browser.new_context(viewport={"width":width,"height":844}, reduced_motion="reduce",service_workers="block")
            # No third-party media, authentication or analytics during this test.
            external=[]
            def intercept(route):
                if route.request.url.startswith(origin):
                    route.continue_()
                else:
                    external.append(route.request.url)
                    route.abort()
            ctx.route("**/*",intercept)
            ctx.add_init_script(f'localStorage.setItem("ludicamente.fs","{font}");localStorage.setItem("ludicamente.locale","{language}");window.addEventListener("beforeinstallprompt",e=>e.stopImmediatePropagation(),{{capture:true}})')
            page=ctx.new_page()
            errors=[]
            page.on("pageerror",lambda err:errors.append(str(err)))
            page.goto(origin+"#inicio")
            capture=os.getenv("LUDI_SCREENSHOT_DIR")
            if capture and language=="pt-BR":
                page.screenshot(path=str(Path(capture)/f"ludicamente-home-{width}.png"),animations="disabled")
            nav=page.locator(".launch-nav")
            expect(nav.locator(".launch-destinations a")).to_have_count(4)
            expect(page.locator(".editorial-path-grid button")).to_have_count(3)
            expect(page.locator(".ia-fab, .ai-preview-dialog")).to_have_count(0)
            assert nav.bounding_box()["height"] < (130 if font==16 else 320), (width,font,nav.bounding_box())
            for tab in ("aprender","crianca","familia","sobre"):
                nav.locator(f'a[href="#{tab}"]').click()
                expect(page).to_have_url(origin+"#"+tab)
                expect(page.locator("[data-loading=page]")).to_have_count(0)
                expect(page.locator("main h1").first).to_be_visible()
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+2"),(width,font,tab)
            if language=="pt-BR":
                nav.locator('a[href="#crianca"]').click()
                page.get_by_role("group",name="Nesta página").get_by_role("button",name="Fazer uma pausa").press("Enter")
                expect(page.locator("#child-regulation")).to_be_focused()
                nav.locator('a[href="#familia"]').click()
                page.get_by_role("group",name="Nesta página").get_by_role("button",name="Acompanhar o dia a dia da família").click()
                expect(page.locator("#family-journey")).to_be_focused()
                nav.locator('a[href="#sobre"]').click()
                page.get_by_role("group",name="Nesta página").get_by_role("button",name="Conhecer a equipe").click()
                expect(page.locator("#team-heading")).to_be_focused()
                nav.locator('a[href="#aprender"]').click()
                page.get_by_role("group",name="Nesta página").get_by_role("button",name="Buscar por tema ou formato").click()
                expect(page.locator("#learn-filters")).to_be_focused()
                learning=page.get_by_role("searchbox",name="Buscar em Aprender")
                learning.fill("pequenos")
                expect(page.get_by_role("button",name="Abrir PDF",exact=True)).to_have_count(2)
                page.get_by_role("group",name="Filtrar por tipo").get_by_role("button",name="PDF",exact=True).click()
                expect(learning).to_have_value("pequenos")
                expect(page.get_by_role("button",name="Abrir PDF",exact=True)).to_have_count(2)
                learning.fill("")
                expect(page.get_by_role("button",name="Abrir PDF",exact=True)).to_have_count(33)
                material=page.locator("article.card").filter(has=page.get_by_role("heading",name="Pequenos Exploradores",exact=True))
                material.get_by_role("button",name="Abrir PDF",exact=True).click()
                expect(page.locator('[aria-label="Leitor PDF"]').get_by_role("heading",name="Pequenos Exploradores",exact=True)).to_be_visible()
            search_button=nav.locator(".quick-search")
            search_button.click()
            dialog=page.locator(".search-dialog")
            field=dialog.get_by_role("searchbox")
            expect(field).to_be_focused()
            field.fill("autismo")
            expect(dialog.locator(".search-result").first).to_be_visible()
            page.keyboard.press("Escape")
            expect(search_button).to_be_focused()
            nav.locator('a[href="#aprender"]').click()
            search_button.click()
            expect(field).to_have_value("autismo")
            dialog.locator(".search-reset").click()
            expect(field).to_have_value("")
            expect(field).to_be_focused()
            page.keyboard.press("Escape")
            expect(search_button).to_be_focused()
            settings_button=nav.locator(".site-settings-entry")
            settings_button.click()
            settings=page.locator("#portal-settings")
            if language=="pt-BR":
                expect(settings.get_by_role("heading",name="Leitura e aparência")).to_be_visible()
                expect(settings.get_by_role("heading",name="Idioma e som")).to_be_visible()
            app_entry=settings.locator(".pwa-menu-entry")
            expect(app_entry).to_be_visible()
            app_entry.click()
            expect(page.locator("#portal-app-settings")).to_be_visible()
            if language=="pt-BR":
                expect(page.locator(".pwa-install-benefits")).to_contain_text("Instalar não baixa todos os PDFs")
            expect(page.locator("#portal-app-settings [data-pwa-install-action]")).to_have_text({"pt-BR":"Ver como instalar","en":"See how to install","es":"Ver cómo instalar"}[language])
            page.keyboard.press("Escape")
            expect(app_entry).to_be_focused()
            page.keyboard.press("Escape")
            expect(settings_button).to_be_focused()
            assert not errors,(width,font,errors)
            assert not any("youtube" in x for x in external),(width,font,external)
            print(f"Public UX: {width}px, {font}px text, {language}: ok")
            ctx.close()
        browser.close()
    server.shutdown()
