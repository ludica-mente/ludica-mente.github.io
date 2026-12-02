import json,pathlib,sys,numpy as np
logs=pathlib.Path(sys.argv[1]);read=lambda n:json.loads((logs/n).read_text())
n=read("native-det31.json");w=read("web-det31.json");prior=read("round29-reference.json")
assert [r["id"] for r in n["rows"]]==[r["id"] for r in w["rows"]]==[r["id"] for r in prior] and len(prior)==9
def diff(a,b):
    x,y=np.asarray(a["values"],dtype=np.float32),np.asarray(b["values"],dtype=np.float32)
    assert a["shape"]==b["shape"] and x.shape==y.shape
    d=np.abs(x.astype(np.float64)-y.astype(np.float64))
    return {"different":int(np.count_nonzero(d)),"total":len(d),"maxAbs":float(d.max())}
def agg(items):return {"different":sum(x["different"] for x in items),"total":sum(x["total"] for x in items),"maxAbs":max(x["maxAbs"] for x in items)}
summary={}
for s in read("candidate31.json"):
    key=s["name"]
    if key in n["errors"] or key in w["errors"]:
        summary[key]={"status":"unsupported_or_failed","nativeError":n["errors"].get(key),"webError":w["errors"].get(key)};continue
    pairs=list(zip(n["rows"],w["rows"],prior))
    stats={"cross":agg([diff(a["variants"][key],b["variants"][key]) for a,b,p in pairs]),"vsOriginalNative":agg([diff(a["variants"][key],p["native"]) for a,b,p in pairs]),"vsOriginalWeb":agg([diff(b["variants"][key],p["web"]) for a,b,p in pairs]),"meanNativeMs":sum(a["variants"][key]["ms"] for a,b,p in pairs)/9,"meanWebMs":sum(b["variants"][key]["ms"] for a,b,p in pairs)/9}
    stats["isolatedExact"]=stats["cross"]["different"]==0;summary[key]=stats
assert summary["original"]["vsOriginalNative"]["different"]==summary["original"]["vsOriginalWeb"]["different"]==0
result={"probes":9,"variants":summary,"qualityPassed":False,"globalParityReevaluated":False,"diagnosticOnly":True}
(logs/"det31-result.json").write_text(json.dumps(result,indent=2));print("LUDI_DET31_RESULT "+json.dumps(result),flush=True)
