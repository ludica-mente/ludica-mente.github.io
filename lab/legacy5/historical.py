# Python 3.5 compatible, historical kernel in isolated VM.
import http.server,socketserver,json,os,re,subprocess,sys,time,threading,signal
assert os.getuid()!=0
assert set(os.listdir('/sys/class/net'))=={'lo'}
EXE='/inputs/browser/chrome-linux/chrome';reports=[];requests=[]
version=subprocess.check_output([EXE,'--version'],stderr=subprocess.STDOUT,timeout=15).decode().strip()
assert '53.0.2785.0' in version,version
probe="""(function(){window.addEventListener('load',function(){setTimeout(function(){var root=document.getElementById('root'),o={ua:navigator.userAgent,title:document.title,control:!!document.getElementById('control'),catalog:!!document.getElementById('catalog'),catalogCount:document.querySelectorAll('#catalog li').length,rootChildren:root?root.children.length:null,wasm:typeof WebAssembly==='object',modules:!!window.__module};var x=new XMLHttpRequest();x.open('POST','/__result',true);x.setRequestHeader('Content-Type','application/json');x.send(JSON.stringify(o));},1000);});})();"""
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_POST(self):
  if self.path!='/__result':self.send_error(404);return
  n=int(self.headers.get('Content-Length','0'));assert n<100000;reports.append(json.loads(self.rfile.read(n).decode()));self.send_response(204);self.end_headers()
 def do_GET(self):
  requests.append(self.path)
  if self.path in ('/control','/','/catalog'):
   if self.path=='/control':s='<html><head><title>Controle</title></head><body><h1 id="control">Controle HTML</h1></body></html>'
   elif self.path=='/catalog':s=open('/inputs/catalog/fallback.html',encoding='utf8').read().replace('<script src="/fixture.js"></script>','')
   else:s=open('/inputs/dist/index.html',encoding='utf8').read()
   s=s.replace('</head>','<script>'+probe+'</script><script type="module">window.__module=true;</script></head>');b=s.encode('utf8')
   self.send_response(200);self.send_header('Content-Type','text/html; charset=utf-8');self.end_headers();self.wfile.write(b);return
  return http.server.SimpleHTTPRequestHandler.do_GET(self)
class S(socketserver.ThreadingMixIn,http.server.HTTPServer):daemon_threads=True
os.chdir('/inputs/dist');server=S(('127.0.0.1',0),H);threading.Thread(target=server.serve_forever,daemon=True).start()
result={'version':version,'historicalUserspace':'Ubuntu 16.04','guestKernel':os.uname().release,'sandboxDisableFlags':False,'network':'none','environment':'qemu-guest','phases':{}}
try:
 for mode,path in [('control','/control'),('app','/'),('catalog','/catalog')]:
  start=len(reports);q=len(requests)
  with open('/evidence/'+mode+'.stderr','wb') as f:
   proc=subprocess.Popen([EXE,'--user-data-dir=/tmp/profile-'+mode,'--no-first-run','--no-default-browser-check','--disable-background-networking','--disable-component-update','--disable-sync','--disable-gpu','--window-size=1280,900','http://127.0.0.1:'+str(server.server_port)+path],stdout=f,stderr=f,start_new_session=True)
   try:
    end=time.monotonic()+90
    while time.monotonic()<end and len(reports)==start and proc.poll() is None:time.sleep(.25)
    subprocess.call(['import','-window','root','/evidence/'+mode+'.png'],timeout=15)
    result['phases'][mode]={'observed':len(reports)>start,'reports':reports[start:],'requests':requests[q:],'exitCode':proc.poll()}
   finally:
    if proc.poll() is None:
     os.killpg(proc.pid,signal.SIGTERM)
     try:proc.wait(timeout=5)
     except subprocess.TimeoutExpired:os.killpg(proc.pid,signal.SIGKILL);proc.wait()
finally:
 server.shutdown();open('/evidence/historical-result.json','w').write(json.dumps(result,indent=2));print('LUDI_LEGACY4_HISTORICAL '+json.dumps(result))
if not result['phases'].get('control',{}).get('observed'):sys.exit(2)
