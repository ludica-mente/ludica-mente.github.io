import json,pathlib,sys,numpy as np
logs=pathlib.Path(sys.argv[1]);read=lambda n:json.loads((logs/n).read_text())
n=read("native-ln30.json");w=read("web-ln30.json")["rows"];c=read("native-replay-ln30.json");p=read("round29-reference.json")
spec=read("ops30.json")["ops"];assert len(n)==9 and [r["id"] for r in n]==[r["id"] for r in w]==[r["id"] for r in c]==[r["id"] for r in p]
def arr(x):return np.asarray(x["values"],dtype=np.float32).reshape(x["shape"])
def diff(x,y):
    a,b=arr(x),arr(y);assert a.shape==b.shape
    d=np.abs(a.astype(np.float64)-b.astype(np.float64))
    return {"different":int(np.count_nonzero(d)),"total":d.size,"maxAbs":float(d.max())}
def pack(x):return {"shape":list(x.shape),"values":x.ravel().tolist()}
def means(x):
    # Controlled candidates with fixed input and explicit order; no model promotion.
    a=arr(x);seq=np.zeros(a.shape[:-1],dtype=np.float32)
    for i in range(a.shape[-1]):seq=np.add(seq,a[...,i],dtype=np.float32)
    return {"sequential32":pack((seq/np.float32(a.shape[-1]))[...,None]),"numpy32":pack(a.mean(axis=-1,keepdims=True,dtype=np.float32)),"float64":pack(a.mean(axis=-1,keepdims=True,dtype=np.float64).astype(np.float32))}
rows=[]
for a,b,r,prior in zip(n,w,c,p):
    result={}
    for s in spec:
        k=s["key"];at=a["trace"][k];bt=b["trace"][k]
        pairs={"trace":(at,bt),"nativeOwn":(at,a["own"][k]),"webOwn":(bt,b["own"][k]),"sameNativeInputs":(a["own"][k],b["onNative"][k]),"sameWebInputs":(r["replay"][k],b["own"][k])}
        if s["op"]=="ReduceMean":
            for label,row in (("native",a),("web",b)):
                inp=row["input"] if k=="ReduceMean" else row["trace"]["Pow"]
                for cand,v in means(inp).items():pairs[label+"_"+cand]=(row["trace"][k],v)
        result[k]={key:diff(*pair) for key,pair in pairs.items()}
    rows.append({"id":a["id"],"ops":result,"round29Native":diff(a["trace"]["Add_1"],prior["native"]),"round29Web":diff(b["trace"]["Add_1"],prior["web"])})
def agg(items):return {"different":sum(x["different"] for x in items),"total":sum(x["total"] for x in items),"maxAbs":max(x["maxAbs"] for x in items)}
totals={s["key"]:{k:agg([r["ops"][s["key"]][k] for r in rows]) for k in rows[0]["ops"][s["key"]]} for s in spec}
summary={"probes":9,"ops":totals,"firstTraceDifference":next((s["key"] for s in spec if totals[s["key"]]["trace"]["different"]),None),"firstSameInputDifference":next((s["key"] for s in spec if totals[s["key"]]["sameNativeInputs"]["different"] or totals[s["key"]]["sameWebInputs"]["different"]),None),"round29Native":agg([r["round29Native"] for r in rows]),"round29Web":agg([r["round29Web"] for r in rows]),"qualityPassed":False,"globalParityReevaluated":False,"diagnosticOnly":True}
(logs/"ln30-result.json").write_text(json.dumps({"summary":summary,"rows":rows},indent=2))
print("LUDI_LN30_RESULT "+json.dumps(summary),flush=True)
