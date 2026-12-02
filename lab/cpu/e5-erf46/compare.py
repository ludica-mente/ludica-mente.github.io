import hashlib,json,pathlib,sys,base64,math,numpy as np
logs,prior=map(pathlib.Path,sys.argv[1:]);read=lambda p:json.loads(p.read_text())
pins={"native-allsoft64.json":"23f8a8e4d742ccd777f6d091b39ffa5db90d190a9543285188843e660cebe3fd","web-allsoft64.json":"244744ed46ab6cfa534efe24bcb5045bd2e4addd0bf7b9fac515743301ae1b09","native-original.json":"ef99e45c162ec87337a9f654ec7dc7553467779b5946bfed7388d896b9eadd09","native-vectors.json":"fa2013fc1768b2c168ef6a9f62828bab1b72649981227f3b3d3ce4f10fcee022","tokens.json":"6c4e30cddd877ddcd487f11b98f57780274fe238340df8e49fe473e3fa0fb810"}
for f,h in pins.items():assert hashlib.sha256((prior/f).read_bytes()).hexdigest()==h
for f in ("tokens.json","native-vectors.json"):assert (prior/f).read_bytes()==(logs/f).read_bytes()
spec=read(logs/"trace46-spec.json")
n,w,c=read(logs/"native-trace.json"),read(logs/"web-trace.json"),read(logs/"native-replay46.json")
assert [r["id"] for r in n["rows"]]==[r["id"] for r in w["rows"]]==[r["id"] for r in c]==spec["probes"]
archiveN={r["id"]:r["hiddenSHA"] for r in read(prior/"native-allsoft64.json")}
archiveW={r["id"]:r["hiddenSHA"] for r in read(prior/"web-allsoft64.json")}
bn={r["id"]:r["sha"] for r in n["baseline"]};bw={r["id"]:r["sha"] for r in w["baseline"]}
def arr(p):
 raw=base64.b64decode(p["b64"],validate=True)
 assert hashlib.sha256(raw).hexdigest()==p["sha"] and p["dtype"]=="float32"
 a=np.frombuffer(raw,dtype=np.float32).reshape(p["shape"])
 assert a.size==p["length"] and np.isfinite(a).all()
 return a
def ordered(a):
 bits=a.view(np.uint32).astype(np.int64)
 return np.where(bits>=0x80000000,0xffffffff-bits,bits+0x80000000)
def diff(a,b):
 assert a.shape==b.shape and a.dtype==b.dtype==np.float32
 d=np.abs(a.astype(np.float64)-b.astype(np.float64));u=np.abs(ordered(a)-ordered(b))
 return {"total":a.size,"different":int(np.count_nonzero(d)),"bitDifferent":int(np.count_nonzero(a.view(np.uint32)!=b.view(np.uint32))),"signedZero":int(np.count_nonzero((a==0)&(b==0)&(np.signbit(a)!=np.signbit(b)))),"maxAbs":float(d.max(initial=0)),"maxULP":int(u.max(initial=0)),"over1ULP":int(np.count_nonzero(u>1))}
def agg(ds):
 return {k:(max(x[k] for x in ds) if k in ("maxAbs","maxULP") else sum(x[k] for x in ds)) for k in ds[0]}
def ref(a):
 return np.fromiter((math.erf(float(x)) for x in a.flat),dtype=np.float64,count=a.size).astype(np.float32).reshape(a.shape)
rows=[];metrics={}
for a,b,cpu in zip(n["rows"],w["rows"],c):
 i=a["id"]
 assert a["outputs"]["last_hidden_state"]["sha"]==bn[i] and b["outputs"]["last_hidden_state"]["sha"]==bw[i],("instrumentation changed",i)
 r={"id":i,"nativeMatchesR41":bn[i]==archiveN[i],"webMatchesR41":bw[i]==archiveW[i],"finalEqual":bn[i]==bw[i],"ops":{}}
 for k,d in spec["ops"].items():
  inp=d["inputs"][0];out=d["outputs"][0]
  A=arr(a["outputs"][inp]);B=arr(b["outputs"][inp])
  x=arr(a["outputs"][out]);y=arr(b["outputs"][out])
  ownN=arr(a["own"][k][out]);ownW=arr(b["own"][k][out])
  crossN=arr(cpu["cross"][k][out]);crossW=arr(b["cross"][k][out])
  R,S=ref(A),ref(B)
  pairs={"input":(A,B),"graph":(x,y),"nativeOwn":(x,ownN),"webOwn":(y,ownW),"sameNative":(ownN,crossW),"sameWeb":(crossN,ownW),"nativeRef":(ownN,R),"webRef":(ownW,S),"nativeCrossRef":(crossN,S),"webCrossRef":(crossW,R)}
  stats={label:diff(*v) for label,v in pairs.items()};r["ops"][k]=stats
  for label,v in stats.items():metrics.setdefault(k,{}).setdefault(label,[]).append(v)
 rows.append(r)
operators={k:{label:agg(ds) for label,ds in vals.items()} for k,vals in metrics.items()}
summary={"probes":spec["probes"],"operators":operators,"aggregate":{label:agg([v[label] for v in operators.values()]) for label in next(iter(operators.values()))},"baseline":[{k:v for k,v in r.items() if k!="ops"} for r in rows],"qualityPassed":False,"globalParityReevaluated":False}
(logs/"erf46-result.json").write_text(json.dumps({**summary,"rows":rows},indent=2))
print("LUDI_ERF46_RESULT "+json.dumps(summary),flush=True)
