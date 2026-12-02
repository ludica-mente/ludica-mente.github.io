"""Cross-runtime diagnostic; no quality gate or threshold changes."""
import json,pathlib,sys,numpy as np
logs=pathlib.Path(sys.argv[1]);read=lambda n:json.loads((logs/n).read_text())
n=read("native-norm.json");w=read("web-norm.json")["rows"];c=read("native-replay-norm.json")
assert [r["id"] for r in n]==[r["id"] for r in w]==[r["id"] for r in c] and len(n)==9
def arr(x):return np.asarray(x["values"],dtype=x["dtype"]).reshape(x["shape"])
def diff(a,b):
    x,y=arr(a),arr(b);assert x.shape==y.shape and x.dtype==y.dtype
    d=np.abs(x.astype(np.float64)-y.astype(np.float64))
    return {"different":int(np.count_nonzero(d)),"total":d.size,"maxAbs":float(d.max())}
def pack(a):return {"shape":list(a.shape),"dtype":str(a.dtype),"values":a.reshape(-1).tolist()}
# Explicit ONNX formula: include zero in min/max, nearest-even, saturate.
# Float64 and float32 intermediates are diagnostic reference candidates, not a promoted fix.
def quant_ref(source,dtype):
    x=arr(source).astype(dtype)
    lo=np.minimum(x.min(),dtype(0));hi=np.maximum(x.max(),dtype(0))
    scale=(hi-lo)/dtype(255)
    if scale==0:scale=dtype(1)
    zp=np.uint8(np.clip(np.rint(-lo/scale),0,255))
    a=np.clip(np.rint(x/scale)+dtype(zp),0,255).astype(np.uint8)
    return {"a":pack(a),"scale":pack(np.asarray(scale,dtype=np.float32)),"az":pack(np.asarray(zp))}
rows=[]
for a,b,r in zip(n,w,c):
    pairs={"fullNormInput":(a["input"],b["input"]),"fullNormOutput":(a["source"],b["source"]),"nativeNormOwnVsGraph":(a["norm"],a["source"]),"webNormOwnVsGraph":(b["norm"],b["source"]),"sameNativeInputNorm":(a["norm"],b["onNative"]["norm"]),"sameWebInputNorm":(r["norm"],b["norm"]),"nativeNormVsReference":(a["norm"],a["normReference"]),"webNormVsReference":(b["norm"],r["normReference"])}
    for k in ("a","scale","az"):
        pairs.update({f"fullQuant_{k}":(a[k],b[k]),f"nativeOwnGraph_{k}":(a[k],a["quant"][k]),f"webOwnGraph_{k}":(b[k],b["quant"][k]),f"sameNativeSource_{k}":(a["quant"][k],b["onNative"]["quant"][k]),f"sameWebSource_{k}":(r["quant"][k],b["quant"][k])})
        for label,dtype in (("f32",np.float32),("f64",np.float64)):
            pairs[f"nativeRef_{label}_{k}"]=(a["quant"][k],quant_ref(a["source"],dtype)[k])
            pairs[f"webRef_{label}_{k}"]=(b["quant"][k],quant_ref(b["source"],dtype)[k])
    x,y=arr(a["a"]),arr(b["a"]);idx=np.flatnonzero(x.ravel()!=y.ravel())
    details=[]
    for i in idx:
        item={"index":int(i)}
        for label,row in (("native",a),("web",b)):
            v=float(arr(row["source"]).ravel()[i]);scale=float(arr(row["scale"]));zp=int(arr(row["az"]));ratio=v/scale
            item[label]={"source":v,"scale":scale,"zeroPoint":zp,"quantized":int(arr(row["a"]).ravel()[i]),"ratio64":ratio,"distanceToHalf":abs(ratio-(np.floor(ratio)+.5))}
        details.append(item)
    rows.append({"id":a["id"],"metrics":{k:diff(*v) for k,v in pairs.items()},"boundaryDifferences":details})
totals={k:{"different":sum(r["metrics"][k]["different"] for r in rows),"total":sum(r["metrics"][k]["total"] for r in rows),"maxAbs":max(r["metrics"][k]["maxAbs"] for r in rows)} for k in rows[0]["metrics"]}
summary={"probes":len(rows),"totals":totals,"boundaryDifferences":[{"id":r["id"],"values":r["boundaryDifferences"]} for r in rows if r["boundaryDifferences"]],"qualityPassed":False,"diagnosticOnly":True,"globalParityReevaluated":False}
(logs/"norm-result.json").write_text(json.dumps({"summary":summary,"rows":rows},indent=2))
print("LUDI_NORM29_RESULT "+json.dumps(summary),flush=True)
