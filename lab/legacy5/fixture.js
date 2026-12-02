(function(){
var docs=window.catalogExpected,first=docs[0];
function post(o){return new Promise(function(resolve,reject){var x=new XMLHttpRequest();x.open('POST','/__report',true);x.setRequestHeader('Content-Type','application/json');x.onload=function(){if(x.status===200){try{resolve(JSON.parse(x.responseText));}catch(e){reject(e);}}else reject(Error('report '+x.status));};x.onerror=reject;x.send(JSON.stringify(o));});}
function fail(e){post({event:'error',message:String(e)});}
function norm(s){return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();}
function verifyAll(){var n=0;return docs.reduce(function(p,d){return p.then(function(){return fetch('/'+d.path).then(function(r){if(!r.ok)throw Error('missing '+d.key);return r.text();}).then(function(s){var t=new DOMParser().parseFromString(s,'text/html');if(t.querySelector('article').getAttribute('data-doc-id')!==d.key||t.getElementById('reading').textContent!==d.title||t.getElementById('summary').textContent!==d.summary||t.getElementById('body').textContent!==d.body)throw Error('content mismatch '+d.key);n++;});});},Promise.resolve()).then(function(){return n;});}
function layouts(){
 var largest=docs.slice().sort(function(a,b){return b.body.length-a.body.length;}).slice(0,3);
 var paths=['/fallback.html'].concat(largest.map(function(d){return '/'+d.path;}));
 var rows=[],start=performance.now();
 return paths.reduce(function(p,path){return p.then(function(){return fetch(path).then(function(r){if(!r.ok)throw Error('layout fetch');return r.text();}).then(function(html){
 html=html.replace(/<script[^>]*>[\s\S]*?<\/script>/gi,'');
 return [320,480,768,1280].reduce(function(q,w){return q.then(function(){return new Promise(function(resolve,reject){
 var frame=document.createElement('iframe'),done=false;frame.style.cssText='position:absolute;left:-2000px;top:0;border:0;width:'+w+'px;height:720px;';frame.setAttribute('sandbox','allow-same-origin');
 var timer=setTimeout(function(){if(!done){done=true;frame.parentNode.removeChild(frame);reject(Error('layout timeout'));}},5000);
 frame.onload=function(){if(done)return;try{var doc=frame.contentDocument;if(!doc||!doc.querySelector('main'))return;done=true;clearTimeout(timer);var de=doc.documentElement,b=doc.body;rows.push({path:path,width:w,actual:frame.contentWindow.innerWidth,scroll:Math.max(de.scrollWidth,b.scrollWidth),overflow:Math.max(de.scrollWidth,b.scrollWidth)>frame.contentWindow.innerWidth});frame.parentNode.removeChild(frame);resolve();}catch(e){done=true;clearTimeout(timer);reject(e);}};
 frame.srcdoc=html;document.body.appendChild(frame);
 });});},Promise.resolve());});});},Promise.resolve()).then(function(){return {cases:rows,ms:performance.now()-start,passed:rows.length===16&&rows.every(function(r){return r.actual===r.width&&!r.overflow;})};});
}
function run(state){var controlled=!!(navigator.serviceWorker&&navigator.serviceWorker.controller),saved=localStorage.getItem('legacy3-saved');
if(location.pathname==='/reading.html'){var a=document.querySelector('article');post({event:'reading',phase:state.phase,controlled:controlled,reading:a.getAttribute('data-doc-id')===first.key&&document.getElementById('reading').textContent===first.title&&document.getElementById('body').textContent===first.body,saved:saved}).then(function(){document.getElementById('back').click();}).catch(fail);return;}
var q=document.getElementById('q'),out=document.getElementById('found'),link=document.getElementById('anchor'),kind=document.getElementById('kind'),items=document.querySelectorAll('#catalog li');
function search(){var count=0;for(var i=0;i<items.length;i++){var e=items[i],match=(!kind.value||kind.value===e.getAttribute('data-kind'))&&e.getAttribute('data-search').indexOf(norm(q.value))>=0;e.style.display=match?'':'none';if(match)count++;}out.textContent=String(count);return count;}
document.getElementById('find').onclick=search;kind.onchange=search;
var searchStart=performance.now();q.value=first.title.toUpperCase();document.getElementById('find').click();var found=items[0].style.display!=='none';
kind.value=first.kind;q.value='';var count=search(),expected=docs.filter(function(d){return d.kind===first.kind;}).length;
kind.value='';q.value='';search();var searchMs=performance.now()-searchStart;link.focus();var focused=document.activeElement===link;link.click();
setTimeout(function(){var started=performance.now();verifyAll().then(function(n){var verifyMs=performance.now()-started;return layouts().then(function(layout){var o={event:'home',phase:state.phase,controlled:controlled,savedBefore:saved,anchor:location.hash==='#search',focus:focused,search:found,filter:count===expected,allReadable:n,verifyMs:verifyMs,searchMs:searchMs,layout:layout,total:docs.length,catalogCount:items.length,overflow:document.documentElement.scrollWidth>innerWidth};if(state.phase==='online'&&state.step===0){localStorage.setItem('legacy3-saved','persistent-value');o.savedAfter=localStorage.getItem('legacy3-saved');}post(o).then(function(next){if(next.goReading)document.getElementById('read-link').click();}).catch(fail);});}).catch(fail);},500);}
function ready(state){if(state.phase==='offline'||state.step>0){run(state);return;}if(!navigator.serviceWorker){fail('no service worker');return;}navigator.serviceWorker.register('/sw.js').then(function(){return navigator.serviceWorker.ready;}).then(function(){var n=0,t=setInterval(function(){if(navigator.serviceWorker.controller){clearInterval(t);run(state);}else if(++n>80){clearInterval(t);fail('no controller');}},250);}).catch(fail);}
post({event:'hello',path:location.pathname}).then(ready).catch(fail);
})();