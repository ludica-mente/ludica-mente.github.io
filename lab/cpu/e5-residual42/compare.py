import hashlib,json,pathlib,sys,numpy as np
logs,prior=map(pathlib.Path,sys.argv[1:]);read=lambda p:json.loads(p.read_text())
pins={"native-allsoft64.json":"23f8a8e4d742ccd777f6d091b39ffa5db90d190a9543285188843e660cebe3fd","web-allsoft64.json":"244744ed46ab6cfa534efe24bcb5045bd2e4addd0bf7b9fac515743301ae1b09","native-original.json":"ef99e45c162ec87337a9f654ec7dc7553467779b5946bfed7388d896b9eadd09","native-vectors.json":"fa2013fc1768b2c168ef6a9f62828bab1b72649981227f3b3d3ce4f10fcee022","tokens.json":"6c4e30cddd877ddcd487f11b98f57780274fe238340df8e49fe473e3fa0fb810"}
for f,h in pins.items():assert hashlib.sha256((prior/f).read_bytes()).hexdigest()==h
for f in ("tokens.json","native-vectors.json"):assert (prior/f).read_bytes()==(logs/f).read_bytes()
n,w=read(logs/"native-trace.json"),read(logs/"web-trace.json");spec=read(logs/"trace-spec.json")
assert [r["id"] for r in n["rows"]]==[r["id"] for r in w["rows"]]==spec["probes"]
archiveN={r["id"]:r["hiddenSHA"] for r in read(prior/"native-allsoft64.json")};archiveW={r["id"]:r["hiddenSHA"] for r in read(prior/"web-allsoft64.json")}
bn={r["id"]:r["sha"] for r in n["baseline"]};bw={r["id"]:r["sha"] for r in w["baseline"]}
rows=[]
for a,b in zip(n["rows"],w["rows"]):
 i=a["id"];x,y=a["outputs"],b["outputs"]
 assert set(x)==set(y)
 for k in x:assert x[k]["dtype"]==y[k]["dtype"] and x[k]["shape"]==y[k]["shape"] and x[k]["length"]==y[k]["length"],(i,k,x[k],y[k])
 assert x["last_hidden_state"]["sha"]==bn[i] and y["last_hidden_state"]["sha"]==bw[i],("instrumentation effect",i)
 diff=[t for t in spec["selected"] if x[t["output"]]["sha"]!=y[t["output"]]["sha"]]
 first=diff[0] if diff else None
 inputs={k:("equal" if x[k]["sha"]==y[k]["sha"] else "different") if k in x else "not traced" for k in (first["inputs"] if first else [])}
 rows.append({"id":i,"firstDivergence":first,"firstInputs":inputs,"differentOutputs":len(diff)+int(bn[i]!=bw[i]),"totalOutputs":len(x),"finalEqual":bn[i]==bw[i],"nativeMatchesR41":bn[i]==archiveN[i],"webMatchesR41":bw[i]==archiveW[i],"comparedElements":sum(t["length"] for t in x.values()),"diffNodes":[{"node":t["node"],"kind":t["kind"],"output":t["output"]} for t in diff]})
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
historic=array(read(prior/"native-vectors.json"));old=array(read(prior/"native-original.json"));current={k:read(logs/("native42-"+k+".json")) for k in ("original-disabled","original-all","allsoft64")}
comparisons={k:{"vsArchived":measure(historic,array(v)),"vsR41Original":measure(old,array(v))} for k,v in current.items()}
summary={"probes":spec["probes"],"rows":[{k:v for k,v in r.items() if k!="diffNodes"} for r in rows],"selected":len(spec["selected"])+1,"skipped":len(spec["skipped"]),"comparedElements":sum(r["comparedElements"] for r in rows),"nativeHistoricalComparisons":comparisons,"qualityPassed":False,"globalParityReevaluated":False}
(logs/"residual42-result.json").write_text(json.dumps({"summary":summary,"rows":rows},indent=2));print("LUDI_RES42_RESULT "+json.dumps(summary),flush=True)
