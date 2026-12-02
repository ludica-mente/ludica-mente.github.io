import hashlib,json,pathlib,sys,base64,numpy as np
logs,prior=map(pathlib.Path,sys.argv[1:]);read=lambda p:json.loads(p.read_text())
pins={"native-allsoft64.json":"23f8a8e4d742ccd777f6d091b39ffa5db90d190a9543285188843e660cebe3fd","web-allsoft64.json":"244744ed46ab6cfa534efe24bcb5045bd2e4addd0bf7b9fac515743301ae1b09","native-original.json":"ef99e45c162ec87337a9f654ec7dc7553467779b5946bfed7388d896b9eadd09","native-vectors.json":"fa2013fc1768b2c168ef6a9f62828bab1b72649981227f3b3d3ce4f10fcee022","tokens.json":"6c4e30cddd877ddcd487f11b98f57780274fe238340df8e49fe473e3fa0fb810"}
for f,h in pins.items():assert hashlib.sha256((prior/f).read_bytes()).hexdigest()==h
for f in ("tokens.json","native-vectors.json"):assert (prior/f).read_bytes()==(logs/f).read_bytes()
spec=read(logs/"spec47.json");probes=spec["probes"]
archiveN={r["id"]:r["hiddenSHA"] for r in read(prior/"native-allsoft64.json")}
archiveW={r["id"]:r["hiddenSHA"] for r in read(prior/"web-allsoft64.json")}
def arr(p):
 raw=base64.b64decode(p["b64"],validate=True);assert hashlib.sha256(raw).hexdigest()==p["sha"]
 a=np.frombuffer(raw,dtype=np.float32).reshape(p["shape"]);assert a.size==p["length"] and np.isfinite(a).all();return a
def diff(a,b):
 d=np.abs(a.astype(np.float64)-b.astype(np.float64));return {"different":int(np.count_nonzero(d)),"total":a.size,"maxAbs":float(d.max(initial=0)),"bitDifferent":int(np.count_nonzero(a.view(np.uint32)!=b.view(np.uint32)))}
results={};base=None
for variant in spec["variants"]:
 level=variant["name"];n=read(logs/("native-"+level+".json"));w=read(logs/("web-"+level+".json"))
 assert [r["id"] for r in n["rows"]]==[r["id"] for r in w["rows"]]==[r["id"] for r in n["plain"]]==[r["id"] for r in w["plain"]]==probes
 rows=[]
 for j,(a,b) in enumerate(zip(n["rows"],w["rows"])):
  i=a["id"];x,y=a["outputs"],b["outputs"]
  assert x["last_hidden_state"]["sha"]==n["plain"][j]["sha"] and y["last_hidden_state"]["sha"]==w["plain"][j]["sha"],("instrumentation",level,i)
  h,k=arr(x["last_hidden_state"]),arr(y["last_hidden_state"])
  r={"id":i,"nativeMatchesR41":x["last_hidden_state"]["sha"]==archiveN[i],"webMatchesR41":y["last_hidden_state"]["sha"]==archiveW[i],"finalEqual":x["last_hidden_state"]["sha"]==y["last_hidden_state"]["sha"],"finalDiff":diff(h,k),"ops":{key:{"inputEqual":x[d["input"]]["sha"]==y[d["input"]]["sha"],"outputEqual":x[d["output"]]["sha"]==y[d["output"]]["sha"],"nativeReference":a["ref"][key]} for key,d in spec["ops"].items()}}
  if base:r["nativeDrift"]=diff(h,arr(base[0]["rows"][j]["outputs"]["last_hidden_state"]));r["webDrift"]=diff(k,arr(base[1]["rows"][j]["outputs"]["last_hidden_state"]))
  rows.append(r)
 if level=="baseline":base=(n,w)
 results[level]={"rows":rows,"finalMatches":sum(r["finalEqual"] for r in rows),"nativeMatchesR41":sum(r["nativeMatchesR41"] for r in rows),"webMatchesR41":sum(r["webMatchesR41"] for r in rows),"sameInputDifferentOutput":sum(v["inputEqual"] and not v["outputEqual"] for r in rows for v in r["ops"].values()),"layers":{k:{"inputMatches":sum(r["ops"][k]["inputEqual"] for r in rows),"outputMatches":sum(r["ops"][k]["outputEqual"] for r in rows),"refDifferent":sum(r["ops"][k]["nativeReference"]["different"] for r in rows),"refMaxAbs":max(r["ops"][k]["nativeReference"]["maxAbs"] for r in rows)} for k in spec["ops"]},"maxFinalAbs":max(r["finalDiff"]["maxAbs"] for r in rows)}
summary={"variants":results,"grid":read(logs/"poly47-grid.json"),"qualityPassed":False,"globalParityReevaluated":False}
(logs/"erf47-result.json").write_text(json.dumps(summary,indent=2))
print("LUDI_ERF47_RESULT "+json.dumps({**summary,"variants":{k:{**{x:y for x,y in v.items() if x!="rows"},"rows":[{x:y for x,y in r.items() if x!="ops"} for r in v["rows"]]} for k,v in results.items()}}),flush=True)
