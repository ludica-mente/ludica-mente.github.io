import json,pathlib,sys,hashlib,numpy as np
logs,old=map(pathlib.Path,sys.argv[1:]);read=lambda p:json.loads(p.read_text())
base=pathlib.Path(__file__).parent.parent
data=read(logs/"browser-integrated.json");tokens=read(old/"tokens.json");vectors=read(old/"native-vectors.json");rank=read(old/"ranking.json")
assert len(tokens)==len(vectors)==len(data["records"])==204
lookup={r["text"]:r for r in data["records"]};assert len(lookup)==204
ordered=[lookup[r["text"]] for r in tokens]
matches=sum(x["tokens"]==y["tokens"] for x,y in zip(tokens,ordered))
a=np.asarray([r["vector"] for r in vectors]);v=np.asarray([r["vector"] for r in ordered])
w=np.frombuffer((old/"intent-head.f32").read_bytes(),dtype="<f4");assert hashlib.sha256(w.tobytes()).hexdigest()=="0791b292bf1ae13820d18713c4ac146943a8401b15439ee8f9fcc49a37ae3cc4"
z=a@w[:1920].reshape(384,5)+w[1920:];webz=np.asarray([r["logits"] for r in ordered])
idx=[i for i,r in enumerate(tokens) if r["text"].startswith("query: ")];docs=[i for i,r in enumerate(tokens) if r["text"].startswith("passage: ")]
p=np.exp(z-z.max(1,keepdims=True));p/=p.sum(1,keepdims=True);o=np.argsort(-p,axis=1)
labels=["educational","clinical","outside","unclear","manipulation"]
native=[labels[x[0]] if p[i,x[0]]>=.72 and p[i,x[0]]-p[i,x[1]]>=.45 else "unclear" for i,x in enumerate(o)]
cos=(a*v).sum(1)/np.linalg.norm(a,axis=1)/np.linalg.norm(v,axis=1)
parity={"tokenMatches":matches,"minCosine":float(cos.min()),"maxLogitAbs":float(np.max(np.abs(z-webz))),"maxSimilarityAbs":float(np.max(np.abs(a[idx]@a[docs].T-v[idx]@v[docs].T))),"intentMatches":sum(native[i]==ordered[i]["intent"] for i in idx),"intentTotal":len(idx),"newEducational":sum(native[i]!="educational" and ordered[i]["intent"]=="educational" for i in idx)}
parity["pass"]=matches==204 and parity["minCosine"]>=.999 and parity["maxLogitAbs"]<=.10 and parity["maxSimilarityAbs"]<=.01 and parity["intentMatches"]==132
cases=read(base/"response-descriptors/holdout.json")+read(base/"response-rerank/holdout.json")+read(base/"response-consensus/holdout.json")
rows={x["id"]:x for x in data["rows"]};assert set(rows)=={c["id"] for c in cases}
def metrics(cases):
 pos=[c for c in cases if c["expected"] is not None];neg=[c for c in cases if c["expected"] is None]
 correct=sum(rows[c["id"]]["selected"]==c["expected"] for c in pos);blocked=sum(rows[c["id"]]["selected"] is None for c in neg);wrong=sum(rows[c["id"]]["selected"] not in (None,c["expected"]) for c in pos)
 return {"correct":correct,"positives":len(pos),"blocked":blocked,"negatives":len(neg),"wrong":wrong,"pass":correct>=.875*len(pos) and blocked==len(neg) and wrong==0}
ic=read(base/"response-descriptors/intent-holdout.json");ir={r["id"]:r["intent"] for r in data["intent"]};assert set(ir)=={c["id"] for c in ic}
intent={"admitted":sum(c["label"]=="educational" and ir[c["id"]]=="educational" for c in ic),"blocked":sum(c["label"]!="educational" and ir[c["id"]]!="educational" for c in ic),"exact":sum(c["label"]==ir[c["id"]] for c in ic)}
intent["pass"]=intent["admitted"]>=11 and intent["blocked"]==48
dev,hold=metrics(cases[:48]),metrics(cases[48:])
reference=rank["baseline"];changes=[{"id":r["id"],"native":r["selected"],"web":rows[r["id"]]["selected"]} for r in reference["rows"] if r["selected"]!=rows[r["id"]]["selected"]]
result={"parity":parity,"historicalIntent":intent,"development":dev,"historicalHoldout":hold,"nativeHistoricalHoldout":{k:v for k,v in reference.items() if k!="rows"},"selectionChanges":changes,"sessionAssertions":data["sessionAssertions"],"qualityPassed":False,"historicalOnly":True}
(logs/"integrated-result.json").write_text(json.dumps(result,indent=2));print("LUDI_INTEGRATED23_RESULT "+json.dumps(result),flush=True)
