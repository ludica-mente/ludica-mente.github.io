import json,pathlib,sys,numpy as np
logs=pathlib.Path(sys.argv[1]);read=lambda n:json.loads((logs/n).read_text())
n=read("native-norm.json");w=read("web-norm.json")["rows"];c=read("native-replay-norm.json")
assert [r["id"] for r in n]==[r["id"] for r in w]==[r["id"] for r in c] and len(n)==9
def arr(a):return np.asarray(a["values"],dtype=a["dtype"]).reshape(a["shape"])
def diff(a,b):
    x,y=arr(a),arr(b);assert x.shape==y.shape and x.dtype==y.dtype
    d=np.abs(x.astype(np.float64)-y.astype(np.float64))
    return {"different":int(np.count_nonzero(d)),"total":d.size,"maxAbs":float(d.max())}
def pack(a):return {"shape":list(a.shape),"dtype":str(a.dtype),"values":a.reshape(-1).tolist()}
def quant_ref(s,dtype):
    x=arr(s).astype(dtype);lo=np.minimum(x.min(),dtype(0));hi=np.maximum(x.max(),dtype(0))
    scale=(hi-lo)/dtype(255)
    if scale==0:scale=dtype(1)
    zp=np.uint8(np.clip(np.rint(-lo/scale),0,255));a=np.clip(np.rint(x/scale)+dtype(zp),0,255).astype(np.uint8)
    return {"a":pack(a),"scale":pack(np.asarray(scale,dtype=np.float32)),"az":pack(np.asarray(zp))}
rows=[]
for a,b,r in zip(n,w,c):
    pairs={"upstream":(a["input"],b["input"]),"quantInput":(a["source"],b["source"])}
    for k in ("a","scale","az"):
        pairs.update({f"full_{k}":(a[k],b[k]),f"nativeOwn_{k}":(a[k],a["quant"][k]),f"webOwn_{k}":(b[k],b["quant"][k]),f"sameNative_{k}":(a["quant"][k],b["onNative"]["quant"][k]),f"sameWeb_{k}":(r["quant"][k],b["quant"][k])})
        for label,dtype in (("f32",np.float32),("f64",np.float64)):
            pairs[f"nativeRef_{label}_{k}"]=(a["quant"][k],quant_ref(a["source"],dtype)[k])
            pairs[f"webRef_{label}_{k}"]=(b["quant"][k],quant_ref(b["source"],dtype)[k])
    extrema={label:{"min":float(arr(row["source"]).min()),"max":float(arr(row["source"]).max()),"scale":float(arr(row["scale"]))} for label,row in (("native",a),("web",b))}
    rows.append({"id":a["id"],"metrics":{k:diff(*v) for k,v in pairs.items()},"extrema":extrema})
totals={k:{"different":sum(r["metrics"][k]["different"] for r in rows),"total":sum(r["metrics"][k]["total"] for r in rows),"maxAbs":max(r["metrics"][k]["maxAbs"] for r in rows)} for k in rows[0]["metrics"]}
summary={"probes":len(rows),"totals":totals,"qualityPassed":False,"globalParityReevaluated":False,"diagnosticOnly":True}
(logs/"quant34-result.json").write_text(json.dumps({"summary":summary,"rows":rows},indent=2))
print("LUDI_QUANT34_RESULT "+json.dumps(summary),flush=True)
