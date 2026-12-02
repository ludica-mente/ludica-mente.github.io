import hashlib,json,pathlib,sys,numpy as np
logs,prior=map(pathlib.Path,sys.argv[1:]);read=lambda p:json.loads(p.read_text())
spec=read(logs/"trace44-spec.json");n=read(logs/"native-trace.json");w=read(logs/"web-trace.json");c=read(logs/"native-replay44.json")
assert [r["id"] for r in n["rows"]]==[r["id"] for r in w["rows"]]==[r["id"] for r in c]==spec["probes"]
archiveN={r["id"]:r["hiddenSHA"] for r in read(prior/"native-allsoft64.json")};archiveW={r["id"]:r["hiddenSHA"] for r in read(prior/"web-allsoft64.json")}
bn={r["id"]:r["sha"] for r in n["baseline"]};bw={r["id"]:r["sha"] for r in w["baseline"]}
def arr(x):
 a=np.asarray(x["values"],dtype=x["dtype"]).reshape(x["shape"])
 assert a.size==x["length"] and np.isfinite(a).all() and hashlib.sha256(a.tobytes()).hexdigest()==x["sha"]
 return a
def diff(a,b):
 assert a.shape==b.shape and a.dtype==b.dtype
 d=np.abs(a.astype(np.float64)-b.astype(np.float64))
 return {"different":int(np.count_nonzero(d)),"total":a.size,"maxAbs":float(d.max(initial=0))}
def agg(ds):return {**{k:sum(x[k] for x in ds) for k in ("different","total")},"maxAbs":max(x["maxAbs"] for x in ds)}
def ref(key,inputs):
 if key=="div11":return [np.divide(*inputs,dtype=np.float32)]
 x=inputs[0];mn=np.minimum(np.float32(0),x.min());mx=np.maximum(np.float32(0),x.max());s=np.float32((mx-mn)/np.float32(255))
 if s==0:s=np.float32(1)
 zp=np.uint8(np.clip(np.rint(np.float32(-mn/s)),0,255))
 q=np.clip(np.rint(x/s)+np.float32(zp),0,255).astype(np.uint8)
 return [q,np.asarray(s),np.asarray(zp)]
rows=[];metrics={}
for a,b,cpu in zip(n["rows"],w["rows"],c):
 i=a["id"];assert a["outputs"]["last_hidden_state"]["sha"]==bn[i] and b["outputs"]["last_hidden_state"]["sha"]==bw[i]
 r={"id":i,"nativeMatchesR41":bn[i]==archiveN[i],"webMatchesR41":bw[i]==archiveW[i],"ops":{}}
 for k,d in spec["ops"].items():
  A=[arr(a["outputs"][x]) for x in d["inputs"]];B=[arr(b["outputs"][x]) for x in d["inputs"]]
  pairs={f"input{j}":(x,y) for j,(x,y) in enumerate(zip(A,B))};R,S=ref(k,A),ref(k,B)
  for j,name in enumerate(d["outputs"]):
   x,y=arr(a["outputs"][name]),arr(b["outputs"][name]);ownN,ownW=arr(a["own"][k][name]),arr(b["own"][k][name]);crossN,crossW=arr(cpu["cross"][k][name]),arr(b["cross"][k][name])
   pairs.update({f"graph{j}":(x,y),f"nativeOwn{j}":(x,ownN),f"webOwn{j}":(y,ownW),f"sameNative{j}":(ownN,crossW),f"sameWeb{j}":(crossN,ownW),f"nativeRef{j}":(ownN,R[j]),f"webRef{j}":(ownW,S[j])})
  if k=="div11":
   # Compare the actual captured operands against both arithmetic forms.
   # These are hypotheses, not assertions about the runtime's implementation.
   def alternatives(v):
    x,y=v
    return (np.multiply(x,np.divide(np.float32(1),y,dtype=np.float32),dtype=np.float32),
            (x.astype(np.float64)/y.astype(np.float64)).astype(np.float32))
   recN,dblN=alternatives(A);recW,dblW=alternatives(B)
   pairs.update({"nativeVsReciprocal32":(ownN,recN),"webVsReciprocal32":(ownW,recW),
                 "nativeVsDirect64":(ownN,dblN),"webVsDirect64":(ownW,dblW),
                 "directVsReciprocalNative":(R[0],recN),"directVsReciprocalWeb":(S[0],recW)})
  stats={label:diff(*v) for label,v in pairs.items()};r["ops"][k]=stats
  for label,v in stats.items():metrics.setdefault(k,{}).setdefault(label,[]).append(v)
 rows.append(r)
summary={"probes":spec["probes"],"rows":rows,"operators":{k:{label:agg(ds) for label,ds in vals.items()} for k,vals in metrics.items()},"qualityPassed":False,"globalParityReevaluated":False}
(logs/"quant44-result.json").write_text(json.dumps(summary,indent=2));print("LUDI_Q44_RESULT "+json.dumps({k:v for k,v in summary.items() if k!="rows"}),flush=True)
