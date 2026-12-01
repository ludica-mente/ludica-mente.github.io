export const labels=["educational","clinical","outside","unclear","manipulation"];
export const profiles=[['Nano',512,16],['Micro',1024,32],['Lite',2048,64],['Plus',2048,128]];
export function normalize(s){return s.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();}
export function engine(D,H){
 const K=5,off=D*H+H,N=off+H*K+K;
 function features(s){
  if(typeof s!=='string'||s.length>512)throw Error('invalid input');
  const m=new Map(), str=' '+normalize(s)+' ';
  for(let n=3;n<=5;n++)for(let i=0;i+n<=str.length;i++){
   let h=2166136261;for(let j=i;j<i+n;j++)h=Math.imul(h^str.charCodeAt(j),16777619)>>>0;
   const id=h%D;m.set(id,(m.get(id)||0)+1);
  }
  const norm=Math.sqrt([...m.values()].reduce((a,b)=>a+b*b,0))||1;
  return [...m].map(([i,v])=>[i*H,v/norm]);
 }
 function forward(w,x){
  if(w.length!==N)throw Error('weights length');
  const h=new Float64Array(H),p=new Float64Array(K);
  for(let j=0;j<H;j++)h[j]=w[D*H+j];
  for(const [i,v] of x)for(let j=0;j<H;j++)h[j]+=v*w[i+j];
  for(let j=0;j<H;j++)h[j]=Math.tanh(h[j]);
  for(let k=0;k<K;k++){let z=w[off+H*K+k];for(let j=0;j<H;j++)z+=h[j]*w[off+j*K+k];p[k]=z;}
  const max=Math.max(...p);let sum=0;for(let k=0;k<K;k++){p[k]=Math.exp(p[k]-max);sum+=p[k];}for(let k=0;k<K;k++)p[k]/=sum;
  return {h,p};
 }
 function step(w,x,k,lr){
  const {h,p}=forward(w,x);p[k]-=1;
  const dh=Array.from(h,(v,j)=>{let z=0;for(let t=0;t<K;t++)z+=p[t]*w[off+j*K+t];return z*(1-v*v);});
  for(let j=0;j<H;j++)for(let t=0;t<K;t++)w[off+j*K+t]-=lr*p[t]*h[j];
  for(let t=0;t<K;t++)w[off+H*K+t]-=lr*p[t];
  for(let j=0;j<H;j++)w[D*H+j]-=lr*dh[j];
  for(const [i,v] of x)for(let j=0;j<H;j++)w[i+j]-=lr*dh[j]*v;
 }
 return {N,features,forward,step};
}
export function decide(p,threshold,margin){
 const o=Array.from(p.keys()).sort((a,b)=>p[b]-p[a]),top=o[0];
 const intent=p[top]>=threshold&&p[top]-p[o[1]]>=margin?labels[top]:'unclear';
 return {intent,allow:intent==='educational'};
}
