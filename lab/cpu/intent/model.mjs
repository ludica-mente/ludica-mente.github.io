// Lab-only learned MLP. No remote API, dependencies or free generation.
export const labels=['educational','clinical','outside','unclear','manipulation'];
export const D=512,H=16,K=labels.length,N=D*H+H+H*K+K;
export function normalize(s){return s.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();}
export function features(s){
 if(typeof s!=='string'||s.length>512)throw Error('invalid input');
 const x=new Float32Array(D), str=' '+normalize(s)+' ';
 for(let n=3;n<=5;n++)for(let i=0;i+n<=str.length;i++){
  let h=2166136261;for(let j=i;j<i+n;j++)h=Math.imul(h^str.charCodeAt(j),16777619)>>>0;
  x[h%D]+=1;
 }
 let norm=Math.sqrt(x.reduce((a,b)=>a+b*b,0));if(norm)for(let i=0;i<D;i++)x[i]/=norm;
 return x;
}
export function forward(w,x){
 if(w.length!==N)throw Error('weights length');
 const h=new Float32Array(H), p=new Float64Array(K), off=D*H+H;
 for(let j=0;j<H;j++){let z=w[D*H+j];for(let i=0;i<D;i++)z+=x[i]*w[i*H+j];h[j]=Math.tanh(z);}
 for(let k=0;k<K;k++){let z=w[off+H*K+k];for(let j=0;j<H;j++)z+=h[j]*w[off+j*K+k];p[k]=z;}
 const max=Math.max(...p);let sum=0;for(let k=0;k<K;k++){p[k]=Math.exp(p[k]-max);sum+=p[k];}for(let k=0;k<K;k++)p[k]/=sum;
 return {h,p};
}
export function classify(w,s){
 const {p}=forward(w,features(s)),order=Array.from(p.keys()).sort((a,b)=>p[b]-p[a]);
 const top=order[0],margin=p[top]-p[order[1]];
 // These scores are not calibrated probabilities. Uncertainty never admits automatically.
 const intent=p[top]>=.72&&margin>=.30?labels[top]:'unclear';
 return {intent,score:p[top],margin,allowRetrieval:intent==='educational'};
}
