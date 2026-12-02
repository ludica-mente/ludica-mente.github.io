import hashlib,json,pathlib,sys,numpy as np
logs=pathlib.Path(sys.argv[1]);read=lambda n:json.loads((logs/n).read_text())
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
levels=["original","allattn64","firstsoft64","allsoft64"]
native={level:array(read("native-"+level+".json")) for level in levels}
results=[];nativeDrift={};candidateDrift={};hiddenMatches={}
for level,n in native.items():
 nz=n@w+b;nativeDrift[level]=measure(a,n,z,nz,decisions(nz))
for level,n in native.items():
 nz=n@w+b;ref=native["original"];rz=ref@w+b;candidateDrift[level]=measure(ref,n,rz,nz,decisions(nz))
for level in levels:
 rows=read("web-"+level+".json")
 nr=read("native-"+level+".json")
 assert all(len(r["hiddenSHA"])==64 for r in nr+rows)
 hiddenMatches[level]={"matches":sum(a["hiddenSHA"]==b["hiddenSHA"] for a,b in zip(nr,rows)),"total":len(rows),"differentIds":[a["id"] for a,b in zip(nr,rows) if a["hiddenSHA"]!=b["hiddenSHA"]]}
 for precision in ["fp64","fp32"]:
  selected=rows if precision=="fp64" else [{"id":r["id"],**r["fp32"]} for r in rows]
  v=array(selected);logits=np.asarray([r["logits"] for r in selected]);intent=[r["intent"] for r in selected]
  assert np.isfinite(logits).all()
  against=measure(a,v,z,logits,intent)
  same=measure(native[level],v,native[level]@w+b,logits,intent)
  results.append({"level":level,"pooling":precision,"archivedReference":against,"sameLevelNative":same})
summary={"hiddenExactHashes":hiddenMatches,"nativeDrift":nativeDrift,"candidateDriftVsContemporaryOriginal":candidateDrift,"comparisons":results,"archivedReferencePasses":sum(r["archivedReference"]["parityPassed"] for r in results),"sameLevelPasses":sum(r["sameLevelNative"]["parityPassed"] for r in results),"qualityPassed":False,"diagnosticHistoricalCases":True}
(logs/"matrix.json").write_text(json.dumps(summary,indent=2))
print("LUDI_FULL41_MATRIX "+json.dumps(summary),flush=True)
