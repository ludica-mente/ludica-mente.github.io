"""Local-only browser triage for the current site fallback; deliberately no model."""
import argparse, functools, http.server, json, pathlib, threading, time
from playwright.sync_api import sync_playwright
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--dist',type=pathlib.Path,default=pathlib.Path('dist'))
parser.add_argument('--chromium',type=pathlib.Path)
parser.add_argument('--out',type=pathlib.Path,default=pathlib.Path('resultado-triagem.json'))
args=parser.parse_args()
site=args.dist.resolve()
assert (site/'index.html').is_file(), 'Build da versão alvo não encontrado'
chrome=args.chromium.resolve() if args.chromium else None
profiles=[('A-restrito',320,568,6,True),('B-intermediario',390,844,3,False),('C-atual',430,932,1,False)]
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
out={'baseline':'public release source 1fef503ab, locally built; lab registry checked at 4e5e5508',
     'mode':'deterministic site search; no model or inference','profiles':[]}
with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(site))) as srv:
    threading.Thread(target=srv.serve_forever,daemon=True).start()
    origin=f'http://127.0.0.1:{srv.server_port}/'
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=str(chrome) if chrome else None)
        out['chromium']=browser.version
        for label,w,h,cpu,disable_gpu in profiles:
            ctx=browser.new_context(viewport={'width':w,'height':h},is_mobile=True,has_touch=True,device_scale_factor=1,locale='pt-BR',reduced_motion='reduce')
            if disable_gpu:
                ctx.add_init_script("Object.defineProperty(Navigator.prototype,'gpu',{configurable:true,get:()=>undefined})")
            unexpected=[]
            def allow(route):
                if route.request.url.startswith(origin): route.continue_()
                else: unexpected.append(route.request.url);route.abort()
            ctx.route('**/*',allow)
            page=ctx.new_page(); cdp=ctx.new_cdp_session(page)
            cdp.send('Emulation.setCPUThrottlingRate',{'rate':cpu})
            cdp.send('Performance.enable')
            errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            t=time.perf_counter(); page.goto(origin+'#inicio'); page.locator('main').wait_for()
            start_ms=round((time.perf_counter()-t)*1000)
            cap=page.evaluate("""async()=>({secure:isSecureContext,gpuAPI:!!navigator.gpu,
                gpuAdapter:navigator.gpu?!!(await Promise.race([navigator.gpu.requestAdapter().catch(()=>null),new Promise(r=>setTimeout(()=>r(null),2000))])):false,
                wasm:typeof WebAssembly==='object',browserReportedMemoryGiB:navigator.deviceMemory??null})""")
            assert page.locator('.ia-fab,.ai-preview-dialog').count()==0
            samples=[]
            for phrase in ('autismo','rotina','brincar'):
                page.locator('.launch-nav .quick-search').click()
                field=page.locator('.search-dialog').get_by_role('searchbox')
                t=time.perf_counter();field.fill(phrase)
                page.locator('.search-result').first.wait_for()
                samples.append({'query':phrase,'ms':round((time.perf_counter()-t)*1000),'visible_results':page.locator('.search-result').count()})
                page.keyboard.press('Escape')
            active=page.evaluate("""async()=>{if(!('serviceWorker' in navigator))return false;let r=await Promise.race([navigator.serviceWorker.ready,new Promise(res=>setTimeout(()=>res(null),7000))]);return !!(r&&r.active)}""")
            offline=False
            if active:
                ctx.set_offline(True)
                page.reload(wait_until='domcontentloaded',timeout=12000)
                page.locator('.launch-nav .quick-search').click()
                page.locator('.search-dialog').get_by_role('searchbox').fill('autismo')
                page.locator('.search-result').first.wait_for()
                offline=True
            assert not errors,errors
            assert all(u.startswith('https://fonts.googleapis.com/css2?') for u in unexpected),unexpected
            metrics={x['name']:x['value'] for x in cdp.send('Performance.getMetrics')['metrics']}
            out['profiles'].append({'profile':label,'width':w,'height':h,'cpu_throttle':cpu,'gpu_api_disabled_by_test':disable_gpu,
             'start_ms':start_ms,'samples':samples,'offline_after_reload':offline,'blocked_external_font_attempts':len(unexpected),
             'js_heap_used_bytes':round(metrics['JSHeapUsedSize']) if 'JSHeapUsedSize'in metrics else None,
             'main_thread_task_seconds':round(metrics['TaskDuration'],3) if 'TaskDuration' in metrics else None,'capabilities':cap})
            ctx.close()
        browser.close()
args.out.write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(out,ensure_ascii=False))
