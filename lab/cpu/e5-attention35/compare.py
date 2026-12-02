import json,pathlib,sys,numpy as np
logs=pathlib.Path(sys.argv[1]);read=lambda n:json.loads((logs/n).read_text())
spec=read("trace-spec.json");native=read("native-trace.json");web=read("web-trace.json")
assert [r["id"] for r in native["rows"]]==[r["id"] for r in web["rows"]]==spec["probes"]
def diff(a,b):
 assert a["shape"]==b["shape"] and a["length"]==b["length"] and len(a["sample"])==len(b["sample"])
 assert len(a["sample"])==a["length"] and len(b["sample"])==b["length"]
 x=np.asarray(a["sample"],dtype=np.float64);y=np.asarray(b["sample"],dtype=np.float64)
 delta=np.abs(x-y);scale=max(1e-12,float(np.max(np.abs(x))),float(np.max(np.abs(y))))
 return {"maxAbs":float(delta.max()),"relativeToMax":float(delta.max()/scale),"different":int(np.count_nonzero(x!=y)),"sampled":len(x),"extremaEqual":a["min"]==b["min"] and a["max"]==b["max"]}
out=[]
for n in spec["selected"]+[{"node":-1,"kind":"final","output":"last_hidden_state","dtype":"FLOAT"}]:
 name=n["output"];d=[diff(a["outputs"][name],b["outputs"][name]) for a,b in zip(native["rows"],web["rows"])]
 out.append({**n,"maxAbs":max(x["maxAbs"] for x in d),"relativeToMax":max(x["relativeToMax"] for x in d),"different":sum(x["different"] for x in d),"sampled":sum(x["sampled"] for x in d),"allExtremaEqual":all(x["extremaEqual"] for x in d)})
effects={}
for label,data in [("native",native),("web",web)]:
 assert [r["id"] for r in data["baseline"]]==spec["probes"]
 d=[diff(a["outputs"]["last_hidden_state"],b["output"]) for a,b in zip(data["rows"],data["baseline"])]
 effects[label]=max(x["maxAbs"] for x in d)
base=[diff(a["output"],b["output"]) for a,b in zip(native["baseline"],web["baseline"])]
integer=[x for x in out if x["dtype"] in ("UINT8","INT8","INT32")]
summary={"skipped":spec["skipped"],"probes":len(spec["probes"]),"outputs":len(out),"integerOutputs":len(integer),"integerOutputsWithSampleDifferences":sum(x["different"]>0 for x in integer),"firstCapturedDivergence":next((x for x in out if x["different"]>0),None),"firstCapturedIntegerDivergence":next((x for x in integer if x["different"]>0),None),"instrumentationEffectMaxAbs":effects,"originalFinalMaxAbs":max(x["maxAbs"] for x in base),"traceFinalMaxAbs":out[-1]["maxAbs"],"globalParityReevaluated":False,"qualityPassed":False,"diagnosticOnly":True}
(logs/"trace-result.json").write_text(json.dumps({"summary":summary,"outputs":out},indent=2))
print("LUDI_ATTN35_RESULT "+json.dumps(summary),flush=True)
