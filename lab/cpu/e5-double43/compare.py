import hashlib,json,pathlib,sys,math,numpy as np
logs,prior=map(pathlib.Path,sys.argv[1:]);read=lambda p:json.loads(p.read_text())
spec=read(logs/"trace43-spec.json");n=read(logs/"native-trace.json");w=read(logs/"web-trace.json");c=read(logs/"native-replay43.json")
assert [r["id"] for r in n["rows"]]==[r["id"] for r in w["rows"]]==[r["id"] for r in c]==spec["probes"]
archiveN={r["id"]:r["hiddenSHA"] for r in read(prior/"native-allsoft64.json")};archiveW={r["id"]:r["hiddenSHA"] for r in read(prior/"web-allsoft64.json")}
bn={r["id"]:r["sha"] for r in n["baseline"]};bw={r["id"]:r["sha"] for r in w["baseline"]}
def arr(x):
 a=np.asarray(x["values"],dtype=x["dtype"]).reshape(x["shape"])
 assert a.size==x["length"] and np.isfinite(a).all() and hashlib.sha256(a.tobytes()).hexdigest()==x["sha"]
 return a
def diff(a,b):
 assert a.shape==b.shape and a.dtype==b.dtype
 d=np.abs(a.astype(np.float64)-b.astype(np.float64));u=np.uint64 if a.dtype==np.float64 else np.uint32
 return {"different":int(np.count_nonzero(d)),"bitDifferent":int(np.count_nonzero(a.view(u)!=b.view(u))),"total":a.size,"maxAbs":float(d.max(initial=0))}
def agg(ds):return {**{k:sum(x[k] for x in ds) for k in ("different","bitDifferent","total")},"maxAbs":max(x["maxAbs"] for x in ds)}
def reference(key,inputs):
 if key=="mean":
  x=inputs[0];return np.asarray([math.fsum(row)/len(row) for row in x.reshape(-1,x.shape[-1])],np.float64).reshape(*x.shape[:-1],1)
 a,b=inputs;out=np.empty((*a.shape[:-1],b.shape[-1]),np.float64)
 for idx in np.ndindex(out.shape):
  batch=idx[:-2];i,j=idx[-2:];out[idx]=math.fsum(float(a[batch+(i,k)])*float(b[batch+(k,j)]) for k in range(a.shape[-1]))
 return out
rows=[];metrics={}
for a,b,cpu in zip(n["rows"],w["rows"],c):
 i=a["id"];assert a["outputs"]["last_hidden_state"]["sha"]==bn[i] and b["outputs"]["last_hidden_state"]["sha"]==bw[i]
 r={"id":i,"nativeMatchesR41":bn[i]==archiveN[i],"webMatchesR41":bw[i]==archiveW[i],"ops":{}}
 for k,d in spec["ops"].items():
  A=[arr(a["outputs"][x]) for x in d["inputs"]];B=[arr(b["outputs"][x]) for x in d["inputs"]]
  pairs={f"input{j}":(x,y) for j,(x,y) in enumerate(zip(A,B))}
  for name,suffix in [(d["output"],"64"),(d["rounded"],"32")]:
   x,y=arr(a["outputs"][name]),arr(b["outputs"][name]);ownN,ownW=arr(a["own"][k][name]),arr(b["own"][k][name]);crossN,crossW=arr(cpu["cross"][k][name]),arr(b["cross"][k][name])
   pairs.update({f"graph{suffix}":(x,y),f"nativeOwn{suffix}":(x,ownN),f"webOwn{suffix}":(y,ownW),f"sameNative{suffix}":(ownN,crossW),f"sameWeb{suffix}":(crossN,ownW),f"nativeRef{suffix}":(ownN,reference(k,A).astype(x.dtype)),f"webRef{suffix}":(ownW,reference(k,B).astype(y.dtype))})
  stats={label:diff(*v) for label,v in pairs.items()};r["ops"][k]=stats
  for label,v in stats.items():metrics.setdefault(k,{}).setdefault(label,[]).append(v)
 rows.append(r)
summary={"probes":spec["probes"],"rows":rows,"operators":{k:{label:agg(ds) for label,ds in vals.items()} for k,vals in metrics.items()},"qualityPassed":False,"globalParityReevaluated":False}
tokens=read(logs/"tokens.json");ids=[r["id"] for r in tokens];idx=[i for i,r in enumerate(tokens) if r["text"].startswith("query: ")];docs=[i for i,r in enumerate(tokens) if r["text"].startswith("passage: ")];assert len(idx)==132 and len(docs)==72
weights=np.frombuffer((logs/"intent-head.f32").read_bytes(),dtype="<f4");assert hashlib.sha256(weights.tobytes()).hexdigest()=="0791b292bf1ae13820d18713c4ac146943a8401b15439ee8f9fcc49a37ae3cc4"
W,B=weights[:1920].reshape(384,5),weights[1920:];labels=["educational","clinical","outside","unclear","manipulation"]
def array(r):
 assert [x["id"] for x in r]==ids
 a=np.array([x["vector"] for x in r],np.float64);assert a.shape==(204,384) and np.isfinite(a).all();return a
def dec(z):
 p=np.exp(z-z.max(1,keepdims=True));p/=p.sum(1,keepdims=True);o=np.argsort(-p,axis=1)
 return [labels[x[0]] if p[i,x[0]]>=.72 and p[i,x[0]]-p[i,x[1]]>=.45 else "unclear" for i,x in enumerate(o)]
def measure(a,v):
 cos=(a*v).sum(1)/np.linalg.norm(a,axis=1)/np.linalg.norm(v,axis=1);z=a@W+B;vz=v@W+B;d,e=dec(z),dec(vz)
 mismatches=[{"id":ids[i],"reference":d[i],"actual":e[i]} for i in idx if d[i]!=e[i]]
 r={"minCosine":float(cos.min()),"maxLogitAbs":float(np.abs(z-vz).max()),"maxSimilarityAbs":float(np.abs(a[idx]@a[docs].T-v[idx]@v[docs].T).max()),"intentMatches":132-len(mismatches),"mismatches":mismatches,"belowCosine":int((cos<.999).sum()),"aboveLogit":int((np.abs(z-vz).max(1)>.10).sum())}
 r["parityPassed"]=r["minCosine"]>=.999 and r["maxLogitAbs"]<=.10 and r["maxSimilarityAbs"]<=.01 and not mismatches
 return r

historic=array(read(prior/"native-vectors.json"))
summary["optimization"]={k:{"vsArchived":measure(historic,array(read(logs/("native43-"+k+".json")))),"exactVectors":bool(np.array_equal(historic,array(read(logs/("native43-"+k+".json")))))} for k in ("basic","extended","all")}
summary["graphNodes"]={k:v["nodes"] for k,v in read(logs/"optimization43.json").items()}
(logs/"double43-result.json").write_text(json.dumps(summary,indent=2));print("LUDI_DBL43_RESULT "+json.dumps({k:v for k,v in summary.items() if k!="rows"}),flush=True)
