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
        for width,font,language in ((1908,16,"pt-BR"),(1280,16,"pt-BR"),(390,16,"en"),(320,32,"pt-BR"),(360,32,"es")):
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
            if width==320 and font==32:
                # Older font stacks differ; DejaVu Sans reproduces the overflow in the old inline icon layout.
                stress=page.add_style_tag(content='.launch-destinations .tab { font-family: "DejaVu Sans", sans-serif !important; }')
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+2")
                for tab in nav.locator(".launch-destinations .tab").all():
                    assert tab.evaluate("e=>e.scrollWidth<=e.clientWidth+2"), tab.get_attribute("aria-label")
                stress.evaluate("e=>e.remove()")
            expect(nav.locator(".launch-destinations a")).to_have_count(5)
            expect(page.locator(".home-quick-cards button")).to_have_count(4)
            expect(page.locator(".ia-fab, .ai-preview-dialog")).to_have_count(0)
            assert nav.bounding_box()["height"] < (130 if font==16 else 320), (width,font,nav.bounding_box())
            expect(nav.locator('.launch-destinations a[href="#inicio"]')).to_have_attribute("aria-current","page")
            expect(page.locator(".home-family-extra")).to_have_count(0)
            install=nav.locator(".launch-install-entry")
            install.click()
            expect(page.locator("#portal-app-settings")).to_be_visible()
            page.keyboard.press("Escape")
            expect(install).to_be_focused()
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
                expect(page.locator(".unified-learn-header h1")).to_have_text("Aprender")
                expect(page.locator(".learning-sidebar")).to_have_count(0)
                expect(page.locator("#learn-group-featured")).to_be_visible()
                expect(page.locator(".learn-result-group", has=page.locator("#learn-group-orientacoes")).locator("article")).to_have_count(4)
                page.get_by_role("button",name="Mostrar mais: Orientações",exact=True).click()
                expect(page.locator(".learn-result-group", has=page.locator("#learn-group-orientacoes")).locator("article")).to_have_count(8)
                learning=page.get_by_role("searchbox",name="Buscar em Aprender")
                filters=page.get_by_role("group",name="Filtrar por tipo")
                expect(filters.get_by_role("button")).to_have_count(9)
                favorite_button=page.locator(".learn-result-group",has=page.locator("#learn-group-ler")).get_by_role("button",name="Favorito:",exact=False).first
                favorite_name=favorite_button.get_attribute("aria-label")
                favorite_button.click()
                filters.get_by_role("button",name="Favoritos",exact=True).click()
                expect(page).to_have_url(origin+"#aprender")
                expect(page.get_by_role("button",name=favorite_name,exact=True)).to_have_attribute("aria-pressed","true")
                page.goto(origin+"#aprender/favoritos")
                page.reload()
                expect(page.get_by_role("button",name=favorite_name,exact=True)).to_have_attribute("aria-pressed","true")
                page.goto(origin+"#aprender")
                expect(filters.get_by_role("button",name="Todos",exact=True)).to_have_attribute("aria-pressed","true")
                learning.fill("Pequenos")
                expect(page.get_by_role("button",name="Abrir PDF",exact=True)).to_have_count(2)
                filters.get_by_role("button",name="Vídeos",exact=True).click()
                expect(page).to_have_url(origin+"#aprender")
                expect(learning).to_have_value("Pequenos")
                expect(page.get_by_text("Nenhum vídeo aprovado nesta seleção.",exact=True)).to_be_visible()
                expect(page.locator("iframe")).to_have_count(0)
                filters.get_by_role("button",name="Materiais para baixar (PDF)",exact=True).click()
                expect(page).to_have_url(origin+"#aprender")
                expect(learning).to_have_value("Pequenos")
                expect(page.get_by_role("button",name="Abrir PDF",exact=True)).to_have_count(2)
                topic=page.get_by_role("combobox",name="Área temática")
                topic.select_option("psicologia")
                expect(learning).to_have_value("Pequenos")
                expect(page).to_have_url(origin+"#aprender")
                topic.select_option("todos")
                learning.fill("")
                expect(page.get_by_role("button",name="Abrir PDF",exact=True)).to_have_count(6)
                expect(page.locator("#learn-group-pdf small")).to_have_text("33")
                more=page.get_by_role("button",name="Mostrar mais: Materiais para baixar (PDF)",exact=True)
                for _ in range(5):
                    more.click()
                expect(page.get_by_role("button",name="Abrir PDF",exact=True)).to_have_count(33)
                material=page.locator("article.card").filter(has=page.get_by_role("heading",name="Pequenos Exploradores",exact=True))
                cover=material.locator("img.learn-resource-cover")
                expect(cover).to_have_attribute("loading","lazy")
                cover.scroll_into_view_if_needed()
                page.wait_for_function("(e)=>e.complete && e.naturalWidth>0",arg=cover.element_handle())
                expect(material.get_by_role("link",name="Baixar",exact=True)).to_have_attribute("download","pequenos-exploradores.pdf")
                print_link=material.get_by_role("link",name="Abrir PDF para imprimir (nova aba)",exact=True)
                expect(print_link).to_have_attribute("target","_blank")
                expect(print_link).to_have_attribute("href","/materiais/pequenos-exploradores.pdf" if print_link.get_attribute("href").startswith("/") else "./materiais/pequenos-exploradores.pdf")
                pdf_favorite=material.get_by_role("button",name="Favorito: Pequenos Exploradores",exact=True)
                pdf_favorite.click()
                expect(pdf_favorite).to_have_attribute("aria-pressed","true")
                page.goto(origin+"#aprender/favoritos")
                page.reload()
                expect(pdf_favorite).to_have_attribute("aria-pressed","true")
                material.get_by_role("button",name="Abrir PDF",exact=True).click()
                expect(page.locator('[aria-label="Leitor PDF"]').get_by_role("heading",name="Pequenos Exploradores",exact=True)).to_be_visible()
                page.goto(origin+"#aprender")
                learning.fill("")
                filters.get_by_role("button",name="Livros",exact=True).click()
                books=[
                    ("O Cérebro da Criança","Ver na editora","https://www.nversoseditora.com/product-page/o-cerebro-da-crianca"),
                    ("Disciplina Sem Drama","Ver na editora","https://nversos.com.br/produtos/disciplina-sem-drama1/"),
                    ("Mundo Singular: Entenda o Autismo","Ver ficha","https://draanabeatriz.com.br/mundo-singular-entenda-o-autismo/"),
                    ("Mentes Inquietas: TDAH","Ver na livraria","https://abclivro.com.br/mentes-inquietas-globo"),
                    ("Menos Telas, Mais Brincadeiras","Consultar manual da SBP","https://www.sbp.com.br/fileadmin/user_upload/24604c-MO__MenosTelas__MaisSaude-Atualizacao.pdf"),
                ]
                for title,label,url in books:
                    book=page.locator(".learn-resource",has=page.get_by_role("heading",name=title,exact=False))
                    link=book.get_by_role("link",name=label,exact=False)
                    expect(link).not_to_be_visible()
                    book.get_by_text("Ver fonte da indicação",exact=True).click()
                    expect(link).to_be_visible()
                    expect(link).to_have_attribute("href",url)
                    expect(link).to_have_attribute("target","_blank")
                    expect(link).to_have_attribute("rel","noopener noreferrer")
                    expect(page).to_have_url(origin+"#aprender")
                expect(page.locator(".learn-resource",has=page.get_by_role("heading",name="A Criança e a Leitura",exact=False)).get_by_role("link")).to_have_count(0)
                assert not any(request==url for request in external for _,_,url in books)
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
