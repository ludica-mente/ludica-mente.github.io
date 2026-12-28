"""Authentication gate regression, isolated fixture build; no real backend calls."""
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
import os, subprocess, tempfile, threading, json
from playwright.sync_api import sync_playwright, expect

with tempfile.TemporaryDirectory() as temp:
    root=Path(temp)/'site'
    env={**os.environ,'VITE_LUDI_SUPABASE_URL':'https://fixture.supabase.co','VITE_LUDI_SUPABASE_PUBLISHABLE_KEY':'sb_publishable_fixture'}
    subprocess.run(['bun','x','vite','build','--outDir',str(root),'--emptyOutDir'],env=env,check=True)
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    base=f'http://127.0.0.1:{server.server_port}/'
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch(headless=True)
            for viewport in [{'width':1280,'height':800},{'width':390,'height':844}]:
                context=browser.new_context(viewport=viewport,service_workers='block')
                state={'mode':'mfa','attempts':0,'enrolled':False,'pending':True,'deleted':0,'status_calls':0,'user_calls':0,'logout_calls':0,'actions':[],'groups':[],'providers':[]}
                def intercept(route):
                    req=route.request
                    if req.url.startswith(base):
                        route.continue_()
                        return
                    if not req.url.startswith('https://fixture.supabase.co/'):
                        route.abort()
                        return
                    headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'apikey,authorization,content-type','Access-Control-Allow-Methods':'GET,POST,DELETE,OPTIONS'}
                    if req.method=='OPTIONS':
                        route.fulfill(status=204,headers=headers)
                        return
                    if '/auth/v1/token?' in req.url:
                        data={'access_token':'fixture-session-token','expires_in':3600}
                    elif '/auth/v1/user' in req.url:
                        state['user_calls']+=1
                        data={'factors':[{'id':'11111111-1111-1111-1111-111111111111','factor_type':'totp','status':'verified' if state['enrolled'] else 'unverified','friendly_name':'Ludicamente'}] if state['enrolled'] or state['pending'] else []}
                    elif req.method=='DELETE' and req.url.endswith('/auth/v1/factors/11111111-1111-1111-1111-111111111111'):
                        assert state['pending'] and not state['enrolled']
                        state['pending']=False
                        state['deleted']+=1
                        data={'id':'11111111-1111-1111-1111-111111111111'}
                    elif req.url.endswith('/auth/v1/factors'):
                        assert req.post_data_json == {'factor_type':'totp','friendly_name':'Ludicamente','issuer':'Ludicamente'}
                        assert not state['pending'] and not state['enrolled']
                        state['pending']=True
                        data={'id':'11111111-1111-1111-1111-111111111111','totp':{'secret':'FIXTUREONLYNOTREAL','qr_code':('data:image/svg+xml;utf-8,' if viewport['width']==390 else '<?xml version="1.0"?>\n<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd">\n')+'<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect width="32" height="32" fill="black"/></svg>'}}
                    elif req.url.endswith('/challenge'):
                        data={'id':'fixture-challenge'}
                    elif req.url.endswith('/verify'):
                        state['mode']='admin'
                        state['enrolled']=True
                        state['pending']=False
                        data={'access_token':'fixture-mfa-token','expires_in':3600}
                    elif '/auth/v1/logout' in req.url:
                        state['logout_calls']+=1
                        data={}
                    elif '/functions/v1/ludi-api' in req.url:
                        body=req.post_data_json or {}
                        action=body.get('action')
                        state['actions'].append(action)
                        if action=='status':
                            state['status_calls']+=1
                            data={'admin':state['mode']=='admin','mfaRequired':state['mode']=='mfa','roles':['editorial'] if state['mode']=='delegated' else [],'eligible':False,'aiEnabled':False}
                        elif action=='providers':
                            data={'data':{'providers':state['providers'],'groups':state['groups']}}
                        elif action=='test_provider_key':
                            assert body['family']=='groq' and body['model']=='openai/gpt-oss-20b' and body['secret']=='gsk_fixture-key-not-real'
                            data={'data':{'status':'valid','keyValid':True,'modelAvailable':True,'zeroChargeVerified':False,'activationAllowed':False}}
                        elif action=='create_group':
                            assert body['label']=='Fixture group'
                            group={'id':'22222222-2222-2222-2222-222222222222','label':body['label'],'caps':body['caps'],'enabled':False}
                            state['groups'].append(group);data={'data':{'id':group['id']}}
                        elif action=='create_provider':
                            assert body['secret']=='fixture-import-key'
                            assert body['provider']['groupId']==state['groups'][0]['id']
                            assert 'enabled' not in body['provider']
                            provider={'id':'33333333-3333-3333-3333-333333333333','provider':body['provider'],'revision':1,'enabled':False,'revoked':False,'credentialStored':True}
                            state['providers'].append(provider);data={'data':{'id':provider['id']}}
                        elif action=='monitor':
                            data={'data':{}}
                        else:
                            data={'data':[]}
                    else:
                        route.fulfill(status=404,headers=headers,json={})
                        return
                    route.fulfill(status=200,headers=headers,json=data)
                context.route('**/*',intercept)
                page=context.new_page()
                page.clock.install()
                page.goto(base+'#admin')
                gate=page.locator('.admin-login')
                expect(gate).to_be_visible()
                expect(gate.locator('input[name=email]')).to_have_count(3) # login + hidden recovery forms
                email=gate.locator('input[name=email]').first
                password=gate.locator('input[name=password]').first
                expect(email).to_be_visible()
                expect(password).to_be_visible()
                for field in [email,password]:
                    assert field.evaluate("el=>{const s=getComputedStyle(el);return parseFloat(s.borderTopWidth)>=2&&s.backgroundColor!=='rgba(0, 0, 0, 0)'&&el.getBoundingClientRect().height>=44;}")
                def closed():
                    expect(page.locator('.admin-preview-menu,.admin-preview-metrics,.admin-connected,.admin-module-screen,.admin-provider-dialog')).to_have_count(0)
                closed()
                email.fill('fixture@example.invalid')
                password.fill('fixture-only-password')
                gate.get_by_role('button',name='Entrar',exact=True).click()
                expect(gate.get_by_role('heading',name='Confirmação de dois fatores')).to_be_visible()
                closed()
                gate.get_by_role('button',name='Configurar aplicativo autenticador').click()
                qr=gate.locator('.admin-totp-qr')
                expect(qr).to_be_visible()
                assert state['deleted']==1
                assert state['user_calls']==2, state['user_calls'] # prefetch + fresh enrollment check
                assert state['status_calls']==1, state['status_calls']
                qr.evaluate("el=>el.decode()")
                assert qr.evaluate("el=>el.src.startsWith('data:image/svg+xml') && el.naturalWidth>0")
                expect(gate.get_by_text('FIXTUREONLYNOTREAL',exact=True)).not_to_be_visible()
                gate.get_by_text('Inserir chave manualmente',exact=True).click()
                expect(gate.get_by_text('FIXTUREONLYNOTREAL',exact=True)).to_be_visible()
                closed()
                gate.locator('input[name=code]').fill('123456')
                gate.get_by_role('button',name='Confirmar segundo fator').click()
                expect(page.locator('.admin-preview')).to_be_visible()
                expect(gate).to_have_count(0)
                expect(page.locator('input[autocomplete=current-password]')).to_have_count(0)
                menu=page.get_by_role('navigation',name='Menu administrativo')
                expect(menu).to_be_visible()
                if viewport['width']>=1024:
                    expect(menu.get_by_role('heading',name='Administração',exact=True)).to_be_visible()
                    expect(menu.get_by_role('heading',name='Espaço de trabalho',exact=True)).to_be_visible()
                    assert page.locator('.admin-preview-layout').evaluate("e=>Math.abs(e.getBoundingClientRect().height-(innerHeight-168))<2")
                    assert page.locator('.ludi-console-sidebar').evaluate("e=>Math.abs(e.getBoundingClientRect().width-228)<2")
                    assert page.locator('.admin-preview-body').evaluate("e=>getComputedStyle(e).overflowY==='auto'")
                else:
                    assert menu.evaluate("e=>getComputedStyle(e).overflowX==='auto'")
                assert page.locator('.ludi-console-topbar').evaluate("e=>getComputedStyle(e).position==='sticky'")
                assert menu.locator('[data-admin-section]').count()==11
                expect(menu.get_by_role('button',name='API e webhooks',exact=True)).to_have_count(0)
                assert page.locator('.ludi-console').count()==1
                assert page.locator('main.lud-admin-main').evaluate("e=>getComputedStyle(e).backgroundImage.includes('radial-gradient')")
                if viewport['width']>1100:
                    page.get_by_role('button',name='Recolher menu').click()
                    expect(page.locator('.admin-preview-layout')).to_have_attribute('data-collapsed','true')
                    page.get_by_role('button',name='Expandir menu').click()
                    expect(page.locator('.admin-preview-layout')).to_have_attribute('data-collapsed','false')
                menu.get_by_role('button',name='Visão geral',exact=True).click()
                expect(page.locator('.ludi-console-chart')).to_be_visible()
                assert page.locator('.ludi-console-chart').evaluate("e=>getComputedStyle(e).backgroundColor==='rgba(255, 255, 255, 0.035)'&&getComputedStyle(e).backgroundImage==='none'")
                expect(page.locator('.ludi-console-reference-grid>article')).to_have_count(4)
                assert page.locator('.admin-preview-layout').evaluate("e=>e.getBoundingClientRect().height>500")
                assert page.locator('.ludi-console-chart').evaluate("e=>{const panel=e.closest('.admin-preview-layout').getBoundingClientRect(),card=e.getBoundingClientRect();return card.top>=panel.top&&card.bottom<=panel.bottom+1}")
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
                expect(page.get_by_role('heading',name='Estado da administração')).to_be_visible()
                # The overview uses local static counts only; no new API call.
                assert 'providers' not in state['actions']
                if os.environ.get('LUDI_ADMIN_SCREENSHOTS'):
                    page.evaluate("window.scrollTo(0,0);document.querySelector('.admin-preview-menu').scrollTop=0;document.querySelector('.admin-preview-body').scrollTop=0")
                    page.screenshot(path=os.path.join(os.environ['LUDI_ADMIN_SCREENSHOTS'],f"admin-overview-{viewport['width']}.png"),full_page=True)
                menu.get_by_role('button',name='Ludi e integrações',exact=True).click()
                page.get_by_role('button',name='API e webhooks',exact=True).click()
                expect(page.locator('.admin-active-pane')).to_have_attribute('data-active-pane','api-webhooks')
                expect(page.get_by_role('button',name='Cadastrar webhook',exact=True)).to_be_disabled()
                expect(page.get_by_role('button',name='Emitir chave externa',exact=True)).to_be_disabled()
                expect(page.get_by_text('Nenhum gerenciamento de webhooks está habilitado',exact=False)).to_be_visible()
                assert 'providers' not in state['actions'],state['actions']
                if os.environ.get('LUDI_ADMIN_SCREENSHOTS'):
                    page.evaluate("window.scrollTo(0,0);document.querySelector('.admin-preview-menu').scrollTop=0;document.querySelector('.admin-preview-body').scrollTop=0")
                    page.screenshot(path=os.path.join(os.environ['LUDI_ADMIN_SCREENSHOTS'],f"admin-api-{viewport['width']}.png"),full_page=True)
                page.get_by_role('searchbox',name='Buscar no painel').fill('diagnostico')
                page.locator('.ludi-console-search-results').get_by_role('button',name='Diagnóstico e problemas').click()
                expect(page.locator('#admin-preview-section')).to_contain_text('Diagnóstico e problemas')
                if not menu.is_visible(): page.get_by_role('button',name='Voltar aos módulos',exact=True).click()
                # A pending navigation frame must not steal focus from the next interaction.
                # On desktop the menu stays mounted; simulate the two rapid actions in one tick.
                if viewport['width']>1100:
                    page.evaluate("""async()=>{const nav=document.querySelector('.admin-preview-menu');
                      const input=document.querySelector('.ludi-console-search input[type=search]');
                      const button=nav.querySelector('[data-admin-section=\"10\"]');
                      button.focus();button.click();input.focus();
                      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
                      if(document.activeElement!==input)throw Error('Navigation stole focus from search');}""")
                page.get_by_role('searchbox',name='Buscar no painel').fill('diagnostico')
                expect(page.locator('.ludi-console-search-results').get_by_role('button',name='Diagnóstico e problemas',exact=True)).to_be_visible()
                search=page.get_by_role('searchbox',name='Buscar no painel')
                # Exercise real keyboard clearing across Chromium versions; an empty
                # fill can leave React's controlled search value unchanged.
                search.press('Control+a')
                search.press('Backspace')
                expect(search).to_have_value('')
                expect(menu.get_by_role('button',name='Biblioteca e conteúdos',exact=True)).to_be_visible()
                menu.get_by_role('button',name='Biblioteca e conteúdos',exact=True).click()
                expect(page.locator('#admin-preview-section')).to_have_text('Biblioteca e conteúdos')
                expect(page.locator('.admin-module-folders')).to_be_visible()
                expect(page.locator('.admin-module-screen')).to_be_visible()
                expect(page.locator('.admin-connected')).to_have_count(0)
                assert state['status_calls']==2, state['status_calls'] # login + MFA, no per-module status calls
                assert 'providers' not in state['actions'], state['actions']
                # Explicitly test the guide, accessible via overview action on mobile too.
                menu.get_by_role('button',name='Visão geral',exact=True).click()
                page.get_by_role('button',name='Abrir guia de uso').click()
                expect(page.locator('.admin-active-pane')).to_have_attribute('data-active-pane','guide')
                # Exercise all sections and each working pane on both viewport sizes.
                titles=['Visão geral','Biblioteca e conteúdos','Brincar e vida em família','Equipe e atendimento','Ludi e integrações','Usuários e segurança','Indicadores e histórico','Projetos e parcerias','Formações e participantes','Atualizações e manutenção','Diagnóstico e problemas']
                for idx,title in enumerate(titles):
                    if not menu.is_visible():
                        page.get_by_role('button',name='Voltar aos módulos',exact=True).click()
                    button=menu.locator(f'[data-admin-section="{idx}"]')
                    expect(button).to_be_visible()
                    assert button.evaluate("e=>getComputedStyle(e.querySelector('.admin-nav-label')).overflowWrap==='normal'")
                    button.click()
                    expect(page.locator('#admin-preview-section')).to_contain_text(title)
                    pane=page.locator('.admin-active-pane')
                    expect(pane).to_be_visible()
                    expect(pane).to_have_count(1)
                    expect(page.get_by_role('heading',name='Administração conectada',exact=True)).to_have_count(0)
                    expect(page.locator('.admin-provider-dialog')).to_have_count(0)
                    choices=page.locator('[data-admin-pane]')
                    for n in range(choices.count()):
                        choice=choices.nth(n)
                        target=choice.get_attribute('data-admin-pane')
                        choice.click()
                        expect(pane).to_have_attribute('data-active-pane',target)
                        assert pane.locator('.admin-module-screen,.admin-connected,.admin-operations-screen,.video-admin').count()<=1
                        if target.startswith('record:'):
                            expect(pane.get_by_role('button',name='Salvar rascunho')).to_be_enabled()
                        elif target=='videos':
                            expect(pane.get_by_role('button',name='Salvar link como rascunho')).to_be_enabled()
                        elif target=='providers':
                            expect(pane.get_by_role('button',name='Cadastrar grupo')).to_be_enabled()
                            pane.get_by_role('button',name='Preencher grupo piloto Groq').click()
                            expect(pane.locator('input[name=label]').first).to_have_value('GroqCloud - Piloto gratuito')
                            expect(pane.locator('input[name=minuteRequests]').first).to_have_value('1')
                            pane.get_by_role('button',name='Preencher provedor piloto Groq').click()
                            expect(pane.locator('select[name=family]')).to_have_value('groq')
                            expect(pane.locator('input[name=model]')).to_have_value('openai/gpt-oss-20b')
                            expect(pane.locator('input[name=secret]')).to_have_value('')
                            assert 'create_group' not in state['actions'] and 'create_provider' not in state['actions']
                            quick=pane.locator('.admin-preset-card').first
                            expect(quick.get_by_text('openai/gpt-oss-20b',exact=True)).to_be_visible()
                            quick.locator('input[type=password]').fill('gsk_fixture-key-not-real')
                            quick.get_by_role('button',name='Testar chave').click()
                            expect(quick.get_by_text('Chave reconhecida e modelo disponível.',exact=False)).to_be_visible()
                            assert 'create_group' not in state['actions'] and 'create_provider' not in state['actions']
                            assert 'gsk_fixture-key-not-real' not in quick.inner_text()
                            quick.locator('input[type=password]').fill('')
                            upload=pane.locator('input[type=file]').first
                            payload={'schema':'alfa-omega.ai-provider-import','version':1,'providers':[{'family':'groq','label':'Fixture provider','model':'fixture-model','group':'Fixture group','caps':{'minuteRequests':1,'minuteTokens':8000,'dailyRequests':10,'dailyTokens':80000,'monthlyRequests':100,'monthlyTokens':800000},'maxConcurrent':1,'maxOutputTokens':512,'priority':100,'apiKey':'fixture-import-key'}]}
                            upload.set_input_files({'name':'providers.json','mimeType':'application/json','buffer':json.dumps(payload).encode()})
                            expect(pane.get_by_text('Chave preenchida',exact=True)).to_be_visible()
                            assert 'fixture-import-key' not in pane.inner_text()
                            assert 'create_group' not in state['actions']
                            page.once('dialog',lambda d:d.accept())
                            pane.get_by_role('button',name='Cadastrar rascunhos selecionados').click()
                            expect(pane.get_by_text('1 cadastrada(s), 0 já existente(s), 0 falha(s).',exact=False)).to_be_visible()
                            assert len(state['groups'])==1 and len(state['providers'])==1
                            upload.set_input_files({'name':'providers.json','mimeType':'application/json','buffer':json.dumps(payload).encode()})
                            page.once('dialog',lambda d:d.accept())
                            pane.get_by_role('button',name='Cadastrar rascunhos selecionados').click()
                            expect(pane.get_by_text('0 cadastrada(s), 1 já existente(s), 0 falha(s).',exact=False)).to_be_visible()
                            assert len(state['groups'])==1 and len(state['providers'])==1

                        elif target=='content-gaps':
                            expect(pane.get_by_role('heading',name='Lacunas e solicitações de conteúdo')).to_be_visible()
                            expect(pane.get_by_role('button',name='Atualizar fila')).to_be_enabled()
                        elif target=='texts':
                            expect(pane.get_by_role('button',name='Salvar para revisão')).to_be_enabled()
                assert state['status_calls']==2,state['status_calls']
                page.get_by_role('button',name='Sair da sessão',exact=True).click()
                expect(gate).to_be_visible()
                closed()
                # Delegated editorial account must not expose the new API pane
                # or owner-only controls, even in the redesigned navigation.
                state['mode']='delegated'
                gate.locator('input[name=email]').first.fill('fixture@example.invalid')
                gate.locator('input[name=password]').first.fill('fixture-only-password')
                gate.get_by_role('button',name='Entrar',exact=True).click()
                expect(page.locator('.ludi-console')).to_be_visible()
                expect(page.get_by_role('navigation',name='Menu administrativo').get_by_role('button',name='Biblioteca e conteúdos',exact=True)).to_be_visible()
                expect(page.get_by_role('button',name='API e webhooks',exact=True)).to_have_count(0)
                expect(page.locator('[data-admin-section="4"]')).to_have_count(0)
                expect(page.locator('.admin-connected')).to_have_count(0)
                page.get_by_role('button',name='Sair da sessão',exact=True).click()
                expect(gate).to_be_visible()
                closed()
                state['mode']='denied'
                gate.locator('input[name=email]').first.fill('fixture@example.invalid')
                gate.locator('input[name=password]').first.fill('fixture-only-password')
                gate.get_by_role('button',name='Entrar',exact=True).click()
                expect(gate.get_by_role('status')).to_contain_text('não possui autorização administrativa')
                closed()
                # Common account stays signed in beyond 30 minutes; admin lease does not apply.
                page.clock.fast_forward(1860000)
                expect(gate.get_by_role('status')).to_contain_text('não possui autorização administrativa')
                gate.get_by_role('button',name='Sair da sessão',exact=True).click()
                expect(gate.get_by_role('button',name='Entrar',exact=True)).to_be_visible()
                state['mode']='admin'
                gate.locator('input[name=email]').first.fill('fixture@example.invalid')
                gate.locator('input[name=password]').first.fill('fixture-only-password')
                gate.get_by_role('button',name='Entrar',exact=True).click()
                expect(page.locator('.ludi-console')).to_be_visible()
                # An explicit new-version reload must warn of the required re-login.
                if viewport['width']>=1024:
                    prompts=[]
                    def dismiss_update(dialog):
                        prompts.append(dialog.message);dialog.dismiss()
                    page.once('dialog',dismiss_update)
                    page.get_by_role('button',name='Atualizar página',exact=True).click()
                    assert prompts and 'entrar novamente' in prompts[0]
                    expect(page.locator('.ludi-console')).to_be_visible()
                page.clock.fast_forward(900000);page.keyboard.press('Shift')
                page.clock.fast_forward(1798000);expect(page.locator('.ludi-console')).to_be_visible()
                before=state['logout_calls'];page.clock.fast_forward(3000)
                expect(gate.get_by_role('button',name='Entrar',exact=True)).to_be_visible();closed()
                page.wait_for_timeout(100);assert state['logout_calls']==before+1
                # Losing network must not preserve local access beyond the idle deadline.
                gate.locator('input[name=email]').first.fill('fixture@example.invalid')
                gate.locator('input[name=password]').first.fill('fixture-only-password')
                gate.get_by_role('button',name='Entrar',exact=True).click()
                expect(page.locator('.ludi-console')).to_be_visible()
                context.set_offline(True)
                page.clock.fast_forward(1801000)
                expect(gate.get_by_role('button',name='Entrar',exact=True)).to_be_visible();closed()
                context.set_offline(False)
                page.reload()
                expect(gate.get_by_role('button',name='Entrar',exact=True)).to_be_visible()
                closed()
                assert state['deleted']==1
                context.close()
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
print('Admin: bloqueio anônimo, MFA, autorização, logout, recarga e campos visíveis verificados em desktop e celular.')
