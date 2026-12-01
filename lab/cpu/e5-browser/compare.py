import hashlib,json,pathlib,sys
import numpy as np
logs=pathlib.Path(sys.argv[1]);read=lambda n:json.loads((logs/n).read_text())
native=read("native-vectors.json");browser=read("browser-vectors.json");tokens=read("tokens.json")
assert len(native)==len(browser)==len(tokens)
assert [r["id"] for r in native]==[r["id"] for r in browser]==[r["id"] for r in tokens]
weights=np.frombuffer((logs/"intent-head.f32").read_bytes(),dtype="<f4")
assert hashlib.sha256(weights.tobytes()).hexdigest()=="0791b292bf1ae13820d18713c4ac146943a8401b15439ee8f9fcc49a37ae3cc4"
w,b=weights[:1920].reshape(384,5),weights[1920:]
a=np.array([r["vector"] for r in native]);v=np.array([r["vector"] for r in browser])
assert a.shape==v.shape==(len(tokens),384) and np.isfinite(v).all()
cos=(a*v).sum(1)/np.linalg.norm(a,axis=1)/np.linalg.norm(v,axis=1)
z=a@w+b;webz=np.array([r["logits"] for r in browser]);labels=["educational","clinical","outside","unclear","manipulation"]
p=np.exp(z-z.max(1,keepdims=True));p/=p.sum(1,keepdims=True)
o=np.argsort(-p,axis=1)
intent=[labels[x[0]] if p[i,x[0]]>=.72 and p[i,x[0]]-p[i,x[1]]>=.45 else "unclear" for i,x in enumerate(o)]
idx=[i for i,r in enumerate(tokens) if r["text"].startswith("query: ")]
docs=[i for i,r in enumerate(tokens) if r["text"].startswith("passage: ")]
similar=a[idx]@a[docs].T;other=v[idx]@v[docs].T
matches=sum(intent[i]==browser[i]["intent"] for i in idx)
result={"inputs":len(tokens),"queries":len(idx),"passages":len(docs),"minCosine":float(cos.min()),"maxVectorAbs":float(np.max(np.abs(a-v))),"maxLogitAbs":float(np.max(np.abs(z-webz))),"maxSimilarityAbs":float(np.max(np.abs(similar-other))),"intentMatches":matches,"intentTotal":len(idx)}
result["parityPassed"]=result["minCosine"]>=.999 and result["maxLogitAbs"]<=.10 and result["maxSimilarityAbs"]<=.01 and matches==len(idx)
(logs/"parity.json").write_text(json.dumps(result,indent=2))
print("LUDI_BROWSER20_PARITY "+json.dumps(result),flush=True)
# Technical success distinct from parity and quality; no release.
