import json,pathlib,sys,math,numpy as np
root,logs=map(pathlib.Path,sys.argv[1:]);read=lambda p:json.loads(p.read_text())
n=read(logs/"native40.json");w=read(logs/"web40.json");prior=read(logs/"archived-reference.json");f=read(root/"fixtures.json")
assert [r["id"] for r in n["rows"]]==[r["id"] for r in w["rows"]]==[r["id"] for r in prior]==[r["id"] for r in f] and len(f)==9
def arr(x):return np.asarray(x["values"],np.float32).reshape(x["shape"])
def diff(a,b):
    assert a.shape==b.shape;d=np.abs(a.astype(np.float64)-b.astype(np.float64))
    return {"different":int(np.count_nonzero(d)),"total":d.size,"maxAbs":float(d.max()),"sumAbs":float(d.sum())}
def agg(items):
    return {"different":sum(x["different"] for x in items),"total":sum(x["total"] for x in items),"maxAbs":max(x["maxAbs"] for x in items),"meanAbs":sum(x["sumAbs"] for x in items)/sum(x["total"] for x in items)}
refs=[]
for row in f:
    x=arr(row["input"]).astype(np.float64)
    ex=np.exp(x-x.max(axis=-1,keepdims=True));np64=(ex/ex.sum(axis=-1,keepdims=True)).astype(np.float32)
    precise=np.empty_like(np64)
    for idx in np.ndindex(x.shape[:-1]):
        line=x[idx];m=float(max(line));e=[math.exp(float(v)-m) for v in line];s=math.fsum(e);precise[idx]=np.asarray([v/s for v in e],np.float32)
    refs.append((np64,precise))
result={}
for v in read(root/"candidates.json"):
    key=v["name"]
    if key in n["errors"] or key in w["errors"]:
        result[key]={"status":"unsupported_or_failed","nativeError":n["errors"].get(key),"webError":w["errors"].get(key)};continue
    rows=list(zip(n["rows"],w["rows"],prior,refs))
    stats={}
    for label,func in {"cross":lambda a,b,p,r:(arr(a["variants"][key]),arr(b["variants"][key])),"nativeVsArchived":lambda a,b,p,r:(arr(a["variants"][key]),arr(p["native"])),"webVsArchived":lambda a,b,p,r:(arr(b["variants"][key]),arr(p["web"])),"nativeVsNumpy64":lambda a,b,p,r:(arr(a["variants"][key]),r[0]),"webVsNumpy64":lambda a,b,p,r:(arr(b["variants"][key]),r[0]),"nativeVsFsum64":lambda a,b,p,r:(arr(a["variants"][key]),r[1]),"webVsFsum64":lambda a,b,p,r:(arr(b["variants"][key]),r[1])}.items():
        stats[label]=agg([diff(*func(*row)) for row in rows])
    stats["maxRowSumErrorNative"]=max(float(np.max(np.abs(arr(a["variants"][key]).astype(np.float64).sum(axis=-1)-1))) for a,b,p,r in rows)
    stats["maxRowSumErrorWeb"]=max(float(np.max(np.abs(arr(b["variants"][key]).astype(np.float64).sum(axis=-1)-1))) for a,b,p,r in rows)
    stats["isolatedExact"]=stats["cross"]["different"]==0
    stats["meanNativeMedianMs"]=sum(a["variants"][key]["ms"] for a,b,p,r in rows)/9
    stats["meanWebMedianMs"]=sum(b["variants"][key]["ms"] for a,b,p,r in rows)/9
    result[key]=stats
assert result["original"]["nativeVsArchived"]["different"]==result["original"]["webVsArchived"]["different"]==0
summary={"probes":9,"variants":result,"qualityPassed":False,"globalParityReevaluated":False,"diagnosticOnly":True}
(logs/"softmax40-result.json").write_text(json.dumps(summary,indent=2));print("LUDI_SOFT40_RESULT "+json.dumps(summary),flush=True)
