import json,pathlib,sys,numpy as np
logs=pathlib.Path(sys.argv[1]);read=lambda n:json.loads((logs/n).read_text())
n=read("native-kernel.json");w=read("web-kernel.json")["rows"];cross=read("native-replay-web.json")
assert [r["id"] for r in n]==[r["id"] for r in w]==[r["id"] for r in cross] and len(n)==9
def diff(a,b):
 assert a["shape"]==b["shape"] and len(a["values"])==len(b["values"])
 x=np.asarray(a["values"],dtype=np.float64);y=np.asarray(b["values"],dtype=np.float64);d=np.abs(x-y)
 return {"different":int(np.count_nonzero(d)),"total":len(d),"maxAbs":float(d.max())}
rows=[]
for a,b,c in zip(n,w,cross):
 pairs={"source":(a["source"],b["source"]),"quantizedA":(a["a"],b["a"]),"scale":(a["scale"],b["scale"]),"zeroPoint":(a["az"],b["az"]),"fullGraph":(a["y"],b["y"]),"nativeGraphVsExact":(a["y"],a["exact"]),"webGraphVsExact":(b["y"],c["exact"]),"nativeKernelNativeInput":(a["kernel"],a["exact"]),"webKernelNativeInput":(b["kernelOnNative"],a["exact"]),"nativeKernelWebInput":(c["kernel"],c["exact"]),"webKernelWebInput":(b["kernel"],c["exact"]),"exactOnDifferentInputs":(a["exact"],c["exact"])}
 rows.append({"id":a["id"],**{k:diff(*v) for k,v in pairs.items()}})
totals={k:{"different":sum(r[k]["different"] for r in rows),"total":sum(r[k]["total"] for r in rows),"maxAbs":max(r[k]["maxAbs"] for r in rows)} for k in rows[0] if k!="id"}
kernels=["nativeKernelNativeInput","webKernelNativeInput","nativeKernelWebInput","webKernelWebInput"]
summary={"probes":len(rows),"allIsolatedKernelsExact":all(totals[k]["different"]==0 for k in kernels),"bothGraphOutputsExactForOwnInputs":totals["nativeGraphVsExact"]["different"]==totals["webGraphVsExact"]["different"]==0,"totals":totals,"qualityPassed":False,"diagnosticOnly":True}
(logs/"kernel-result.json").write_text(json.dumps({"summary":summary,"rows":rows},indent=2))
print("LUDI_KERNEL28_RESULT "+json.dumps(summary),flush=True)
