(function(){
 var report={ua:navigator.userAgent,features:{},errors:[],stages:[]};
 function send(stage){report.stage=stage;try{var x=new XMLHttpRequest();x.open('POST','/__legacy_report',true);x.setRequestHeader('Content-Type','application/json');x.send(JSON.stringify(report));}catch(e){}}
 function test(name,fn){try{report.features[name]=!!fn();}catch(e){report.features[name]=false;}}
 window.addEventListener('error',function(e){report.errors.push({message:e.message||'resource error',source:e.filename||(e.target&&e.target.src)||'',line:e.lineno||0});},true);
 window.addEventListener('unhandledrejection',function(e){report.errors.push({message:String(e.reason)});});
 test('Promise',function(){return typeof Promise==='function';});
 test('fetch',function(){return typeof fetch==='function';});
 test('WebAssembly',function(){return typeof WebAssembly==='object';});
 test('BigInt',function(){return typeof BigInt==='function';});
 test('BigInt64Array',function(){return typeof BigInt64Array==='function';});
 test('SharedArrayBuffer',function(){return typeof SharedArrayBuffer==='function';});
 test('WebCrypto',function(){return window.crypto&&crypto.subtle;});
 test('Worker',function(){return typeof Worker==='function';});
 test('serviceWorker',function(){return 'serviceWorker' in navigator;});
 test('CacheStorage',function(){return 'caches' in window;});
 test('IndexedDB',function(){return !!window.indexedDB;});
 test('localStorage',function(){localStorage.setItem('__legacy','ok');var ok=localStorage.getItem('__legacy')==='ok';localStorage.removeItem('__legacy');return ok;});
 test('CSSGrid',function(){return window.CSS&&CSS.supports('display','grid');});
 test('CSSVariables',function(){return window.CSS&&CSS.supports('--test','1');});
 test('Flexbox',function(){return window.CSS&&CSS.supports('display','flex');});
 test('optionalChaining',function(){return new Function('return ({a:1})?.a')()===1;});
 test('asyncAwait',function(){return typeof new Function('return async function(){}')()==='function';});
 test('WASMbasic',function(){return typeof WebAssembly==='object'&&WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0]));});
 report.runtimeWasm='not_supported';
 if(report.features.WASMbasic){
  report.runtimeWasm='pending';var r=new XMLHttpRequest();r.open('GET','/__legacy_runtime.wasm',true);r.responseType='arraybuffer';r.onload=function(){try{report.runtimeWasm=WebAssembly.validate(r.response)?'binary_validated_not_inferred':'binary_rejected';}catch(e){report.runtimeWasm='error:'+String(e);}send('wasm');};r.onerror=function(){report.runtimeWasm='request_failed';send('wasm');};r.send();
 }
 function snapshot(){var root=document.getElementById('root');report.moduleExecuted=!!window.__legacyModule;report.rootChildren=root?root.children.length:0;report.rootTextLength=root?root.textContent.length:0;report.rootTextSample=root?root.textContent.slice(0,350):'';report.buttons=root?root.querySelectorAll('button').length:0;report.links=root?root.querySelectorAll('a').length:0;report.overflow=document.documentElement.scrollWidth>window.innerWidth;report.viewport=[window.innerWidth,window.innerHeight];report.serviceWorkerControlled=!!(navigator.serviceWorker&&navigator.serviceWorker.controller);report.title=document.title;}
 window.addEventListener('load',function(){snapshot();send('load');});
 setTimeout(function(){snapshot();send('settled');},12000);
 send('capabilities');
})();