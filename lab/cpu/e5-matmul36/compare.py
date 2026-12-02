import json,pathlib,sys,numpy as np,math
logs=pathlib.Path(sys.argv[1]);read=lambda n:json.loads((logs/n).read_text())
n=read("native-norm.json");w=read("web-norm.json")["rows"];c=read("native-replay-norm.json")
assert [r["id"] for r in n]==[r["id"] for r in w]==[r["id"] for r in c] and len(n)==9
def arr(a):return np.asarray(a["values"],dtype=a["dtype"]).reshape(a["shape"])
def pack(a):return {"shape":list(a.shape),"dtype":str(a.dtype),"values":a.reshape(-1).tolist()}
def diff(a,b):
    x,y=arr(a),arr(b);assert x.shape==y.shape and x.dtype==y.dtype
    d=np.abs(x.astype(np.float64)-y.astype(np.float64))
    return {"different":int(np.count_nonzero(d)),"total":d.size,"maxAbs":float(d.max())}
def refs(row):
    a,b=arr(row["left"]),arr(row["right"])
    assert a.ndim==b.ndim==4 and a.shape[:-2]==b.shape[:-2] and a.shape[-1]==b.shape[-2]
    seq=np.zeros((*a.shape[:-1],b.shape[-1]),np.float32)
    for k in range(a.shape[-1]):seq=np.add(seq,np.multiply(a[...,k,None],b[...,k,None,:],dtype=np.float32),dtype=np.float32)
    # Sum explicitly rounded float64 products using math.fsum, then round to float32.
    exact=np.empty_like(seq)
    for idx in np.ndindex(seq.shape):
        batch=idx[:-2];i,j=idx[-2:]
        exact[idx]=math.fsum(float(a[batch+(i,k)])*float(b[batch+(k,j)]) for k in range(a.shape[-1]))
    return {"sequential32":pack(seq),"fsum64":pack(exact)}
rows=[]
for a,b,r in zip(n,w,c):
    pairs={"left":(a["left"],b["left"]),"right":(a["right"],b["right"]),"full":(a["y"],b["y"]),"nativeOwn":(a["y"],a["isolated"]),"webOwn":(b["y"],b["isolated"]),"sameNative":(a["isolated"],b["onNative"]["isolated"]),"sameWeb":(r["isolated"],b["isolated"])}
    for label,src,other in (("native",a,b["onNative"]),("web",b,r)):
        for key,ref in refs(src).items():
            pairs[label+"Ref_"+key]=(src["isolated"],ref);pairs[label+"CrossRef_"+key]=(other["isolated"],ref)
    rows.append({"id":a["id"],"metrics":{k:diff(*v) for k,v in pairs.items()}})
totals={k:{"different":sum(r["metrics"][k]["different"] for r in rows),"total":sum(r["metrics"][k]["total"] for r in rows),"maxAbs":max(r["metrics"][k]["maxAbs"] for r in rows)} for k in rows[0]["metrics"]}
summary={"probes":len(rows),"totals":totals,"qualityPassed":False,"globalParityReevaluated":False,"diagnosticOnly":True}
(logs/"matmul36-result.json").write_text(json.dumps({"summary":summary,"rows":rows},indent=2));print("LUDI_MM36_RESULT "+json.dumps(summary),flush=True)
