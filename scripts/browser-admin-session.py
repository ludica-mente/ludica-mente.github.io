"""Admin session LAB: same-origin reload/deploy + idle checks, entirely mocked API."""
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
import os,subprocess,tempfile,threading,json,time,base64
from playwright.sync_api import sync_playwright,expect
def enc(obj):return base64.urlsafe_b64encode(json.dumps(obj).encode()).decode().rstrip('=')
with tempfile.TemporaryDirectory() as temp:
 root=Path(temp)/'site'
 env={**os.environ,'VITE_LUDI_SUPABASE_URL':'https://fixture.supabase.co','VITE_LUDI_SUPABASE_PUBLISHABLE_KEY':'sb_publishable_fixture','VITE_LUDI_ADMIN_TAB_SESSION':'true'}
 subprocess.run(['node','node_modules/vite/bin/vite.js','build','--outDir',str(root),'--emptyOutDir'],env=env,check=True)
 SimpleHTTPRequestHandler.log_message=lambda *a:None
 server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
 threading.Thread(target=server.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{server.server_port}/'
 try:
  with sync_playwright() as p:
   browser=p.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,args=['--no-sandbox'])
   for viewport in [{'width':1280,'height':800},{'width':390,'height':844}]:
    context=browser.new_context(viewport=viewport,service_workers='block')
    state={'gate':True,'admin':True,'valid':True,'login_calls':0,'touch':0,'end':0,'logout':0,'token':None}
    def intercept(route):
     req=route.request
     if req.url.startswith(base):route.continue_();return
     if not req.url.startswith('https://fixture.supabase.co/'):route.abort();return
     headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'apikey,authorization,content-type','Access-Control-Allow-Methods':'GET,POST,DELETE,OPTIONS'}
     if req.method=='OPTIONS':route.fulfill(status=204,headers=headers);return
     if '/auth/v1/token?' in req.url:
      now=int(time.time());token=enc({'alg':'HS256'})+'.'+enc({'aal':'aal2','exp':now+3600,'iat':now,'role':'authenticated','sub':'11111111-1111-4111-8111-111111111111','session_id':'22222222-2222-4222-8222-222222222222'})+'.syntheticSignature'
      state['token']=token;state['login_calls']+=1;data={'access_token':token,'refresh_token':'NEVER_SAVE_FIXTURE_REFRESH','expires_in':3600}
     elif '/auth/v1/user' in req.url:data={'factors':[]}
     elif '/auth/v1/logout' in req.url:state['logout']+=1;data={}
     elif '/functions/v1/ludi-api' in req.url:
      body=req.post_data_json or {};a=body.get('action')
      if not state['valid']:
       route.fulfill(status=401,headers=headers,json={'error':'authentication'});return
      if a=='status':data={'admin':state['admin'],'mfaRequired':False,'adminSessionGate':state['gate'] and state['admin'],'roles':[],'eligible':not state['admin'],'aiEnabled':False}
      elif a=='session_touch':state['touch']+=1;data={'data':{'ok':True}}
      elif a=='session_end':state['end']+=1;data={'data':{'ok':True}}
      elif a=='providers':data={'data':{'providers':[],'groups':[]}}
      elif a=='monitor':data={'data':{}}
      else:data={'data':[]}
     else:route.fulfill(status=404,headers=headers,json={});return
     route.fulfill(status=200,headers=headers,json=data)
    context.route('**/*',intercept);page=context.new_page();page.goto(base+'#admin')
    gate=page.locator('.admin-login')
    def login():
     expect(gate.locator('input[name=email]').first).to_be_visible(timeout=10000)
     gate.locator('input[name=email]').first.fill('fixture@example.invalid');gate.locator('input[name=password]').first.fill('fixture-only-password')
     gate.get_by_role('button',name='Entrar',exact=True).click()
     expect(gate).to_have_count(0,timeout=10000)
    def has_envelope():return page.evaluate("Object.keys(sessionStorage).some(k=>k.startsWith('ludi-admin-tab-v1:'))")
    login();assert has_envelope()
    raw=page.evaluate("Object.values(sessionStorage).join(' ')")
    assert state['token'] not in raw and 'NEVER_SAVE_FIXTURE_REFRESH' not in raw and 'fixture-only-password' not in raw
    assert page.evaluate("Object.values(localStorage).join(' ')").find(state['token'])<0
    # Same-origin shell update (deployment simulation) followed by manual reload.
    index=root/'index.html';index.write_text(index.read_text().replace('</head>','<meta name="session-lab-version" content="next"> </head>',1))
    page.reload();expect(gate).to_have_count(0,timeout=10000);assert state['login_calls']==1;assert page.locator('meta[name=session-lab-version]').count()>=1
    # Human activity in admin resets deadline, but passive reload does not.
    page.clock.install()
    page.clock.fast_forward(900000);touch_before=state['touch'];page.keyboard.press('Shift');page.wait_for_timeout(100);assert state['touch']>touch_before
    # Controlled clock advance; no subsequent user action resets inactivity.
    # Advance 29m58s after the last trusted event; timer alone must not renew.
    page.clock.fast_forward(1798000);expect(gate).to_have_count(0)
    page.clock.fast_forward(2000);expect(gate.locator('input[name=email]').first).to_be_visible(timeout=10000);assert not has_envelope()
    # Return to normal clock for fresh synthetic Auth tokens.
    context.close()
    # Retry invalid restored server session in fresh browser context.
    context=browser.new_context(viewport=viewport,service_workers='block');context.route('**/*',intercept);page=context.new_page();page.goto(base+'#admin');gate=page.locator('.admin-login');login();assert has_envelope()
    state['valid']=False;page.reload();expect(gate.locator('input[name=email]').first).to_be_visible(timeout=10000);assert not has_envelope()
    state['valid']=True;login();assert has_envelope()
    page.get_by_role('button',name='Sair da sessão',exact=True).click();expect(gate.locator('input[name=email]').first).to_be_visible(timeout=10000);assert not has_envelope()
    page.reload();expect(gate.locator('input[name=email]').first).to_be_visible(timeout=10000)
    state['gate']=False;login();assert not has_envelope();page.clock.install();page.clock.fast_forward(1860000);expect(gate).to_have_count(0);assert not has_envelope();page.reload();expect(gate.locator('input[name=email]').first).to_be_visible(timeout=10000)
    # An ordinary account is not admitted to admin, but its authenticated session keeps its legacy expiry.
    context.close();context=browser.new_context(viewport=viewport,service_workers='block');context.route('**/*',intercept);page=context.new_page();page.goto(base+'#admin');gate=page.locator('.admin-login');state['admin']=False;state['gate']=True
    gate.locator('input[name=email]').first.fill('ordinary@example.invalid');gate.locator('input[name=password]').first.fill('fixture-only-password');gate.get_by_role('button',name='Entrar',exact=True).click()
    expect(page.get_by_role('button',name='Sair da sessão',exact=True)).to_be_visible(timeout=10000);assert not has_envelope();before=state['touch'];page.clock.install();page.clock.fast_forward(1860000);expect(page.get_by_role('button',name='Sair da sessão',exact=True)).to_be_visible();assert state['touch']==before;assert not has_envelope()
    page.get_by_role('button',name='Sair da sessão',exact=True).click();expect(gate.locator('input[name=email]').first).to_be_visible(timeout=10000)
    print(json.dumps({'viewport':viewport,'reload_deploy':True,'idle':True,'invalid':True,'logout':True,'gate_disabled_memory_only':True,'ordinary_31min':True,'touch_calls':state['touch'],'end_calls':state['end'],'logout_calls':state['logout'],'real_api_calls':0}),flush=True)
    context.close()
   browser.close()
 finally:server.shutdown()
