import hashlib,json,pathlib,sys,numpy as np
logs,prior,r48=map(pathlib.Path,sys.argv[1:]);read=lambda n:json.loads((logs/n).read_text())
pins={"native-allsoft64.json":"23f8a8e4d742ccd777f6d091b39ffa5db90d190a9543285188843e660cebe3fd","web-allsoft64.json":"244744ed46ab6cfa534efe24bcb5045bd2e4addd0bf7b9fac515743301ae1b09","native-original.json":"ef99e45c162ec87337a9f654ec7dc7553467779b5946bfed7388d896b9eadd09","native-vectors.json":"fa2013fc1768b2c168ef6a9f62828bab1b72649981227f3b3d3ce4f10fcee022","tokens.json":"6c4e30cddd877ddcd487f11b98f57780274fe238340df8e49fe473e3fa0fb810"}
for f,h in pins.items():assert hashlib.sha256((prior/f).read_bytes()).hexdigest()==h
for f in ("tokens.json","native-vectors.json"):assert (prior/f).read_bytes()==(logs/f).read_bytes()

tokens=read("tokens.json");original=read("native-vectors.json")
weights=np.frombuffer((logs/"intent-head.f32").read_bytes(),dtype="<f4")
assert hashlib.sha256(weights.tobytes()).hexdigest()=="0791b292bf1ae13820d18713c4ac146943a8401b15439ee8f9fcc49a37ae3cc4"
w,b=weights[:1920].reshape(384,5),weights[1920:];labels=["educational","clinical","outside","unclear","manipulation"]
idx=[i for i,r in enumerate(tokens) if r["text"].startswith("query: ")];docs=[i for i,r in enumerate(tokens) if r["text"].startswith("passage: ")]
assert len(idx)==132 and len(docs)==72
def array(rows):
 assert [r["id"] for r in rows]==[r["id"] for r in tokens]
 a=np.asarray([r["vector"] for r in rows]);assert a.shape==(204,384) and np.isfinite(a).all()
 return a
def decisions(z):
 p=np.exp(z-z.max(1,keepdims=True));p/=p.sum(1,keepdims=True);o=np.argsort(-p,axis=1)
 return [labels[x[0]] if p[i,x[0]]>=.72 and p[i,x[0]]-p[i,x[1]]>=.45 else "unclear" for i,x in enumerate(o)]
def measure(a,v,z,webz,intent):
 cos=(a*v).sum(1)/np.linalg.norm(a,axis=1)/np.linalg.norm(v,axis=1)
 ref=decisions(z);mismatch=[{"id":tokens[i]["id"],"reference":ref[i],"actual":intent[i]} for i in idx if ref[i]!=intent[i]]
 result={"minCosine":float(cos.min()),"maxVectorAbs":float(np.max(np.abs(a-v))),"maxLogitAbs":float(np.max(np.abs(z-webz))),"maxSimilarityAbs":float(np.max(np.abs(a[idx]@a[docs].T-v[idx]@v[docs].T))),"intentMatches":len(idx)-len(mismatch),"intentTotal":len(idx),"newEducational":sum(m["actual"]=="educational" for m in mismatch),"mismatches":mismatch}
 result["parityPassed"]=result["minCosine"]>=.999 and result["maxLogitAbs"]<=.10 and result["maxSimilarityAbs"]<=.01 and not mismatch
 return result
a=array(original);z=a@w+b
levels=["allsoft64","allpoly","allpoly-basic"]
def hist(name):return json.loads((r48/name).read_text())
for f in ("tokens.json","native-vectors.json","intent-head.f32","variants48.json"):
 assert (logs/f).read_bytes()==(r48/f).read_bytes(),f
ref=hist("native-allpoly.json");refvec=array(ref);refz=refvec@w+b
assert hist("matrix.json")["hiddenExactHashes"]["allpoly"]["matches"]==204
def hashes(a,b):
 assert [r["id"] for r in a]==[r["id"] for r in b]==[r["id"] for r in tokens]
 ids=[x["id"] for x,y in zip(a,b) if x["hiddenSHA"]!=y["hiddenSHA"]]
 return {"matches":204-len(ids),"total":204,"differentIds":ids}
def timing(rows):
 t=np.array([r["ms"] for r in rows])
 return {"meanMs":float(t.mean()),"medianMs":float(np.median(t)),"p95Ms":float(np.percentile(t,95)),"maxMs":float(t.max())}
results={}
for level in levels:
 n=read("native-"+level+".json");nv=array(n);nz=nv@w+b
 results["native-"+level]={"vsR48AllPoly":hashes(n,ref),"vsR48SameGraph":hashes(n,hist("native-"+level.replace("-basic","")+".json")),"archivedReference":measure(a,nv,z,nz,decisions(nz)),"vsR48AllPolyMetrics":measure(refvec,nv,refz,nz,decisions(nz)),"timing":timing(n)}
 for engine in ("chromium","firefox"):
  rows=read("web-"+engine+"-"+level+".json")
  h=hashes(n,rows)
  entry={"sameLevelHidden":h,"vsR48AllPoly":hashes(rows,ref),"vsR48SameGraph":hashes(rows,hist("web-"+level.replace("-basic","")+".json")),"timing":timing(rows),"performance":read("perf-"+engine+"-"+level+".json"),"pooling":{}}
  for p in ("fp64","fp32"):
   selected=rows if p=="fp64" else [{"id":r["id"],**r["fp32"]} for r in rows]
   v=array(selected);lz=np.asarray([r["logits"] for r in selected]);intent=[r["intent"] for r in selected]
   entry["pooling"][p]={"archivedReference":measure(a,v,z,lz,intent),"sameLevelNative":measure(nv,v,nz,lz,intent),"vsR48AllPoly":measure(refvec,v,refz,lz,intent)}
  results[engine+"-"+level]=entry
summary={"results":results,"qualityPassed":False,"historicalReferencePreserved":True,"physicalDevicesTested":False,"warmupCases":3,"measuredCases":204}
(logs/"port49-result.json").write_text(json.dumps(summary,indent=2))
print("LUDI_PORT49_RESULT "+json.dumps(summary),flush=True)
