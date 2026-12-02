import hashlib,json,pathlib,socket,sys,time
import numpy as np,onnxruntime as ort
root,logs=map(pathlib.Path,sys.argv[1:3])
assert {n for _,n in socket.if_nameindex()}=={"lo"}
with socket.socket() as s:s.settimeout(1);assert s.connect_ex(("1.1.1.1",443))!=0
manifest=json.loads((root/"manifest.json").read_text());spec=json.loads((root/"candidate31.json").read_text())
for name in ["inputs30.json","candidate31.json"]+[s["file"] for s in spec]:
    p=root/name
    with p.open("rb") as f:assert p.stat().st_size==manifest[name]["bytes"] and hashlib.file_digest(f,"sha256").hexdigest()==manifest[name]["sha256"]
o=ort.SessionOptions();o.intra_op_num_threads=1;o.inter_op_num_threads=1;o.execution_mode=ort.ExecutionMode.ORT_SEQUENTIAL;o.graph_optimization_level=ort.GraphOptimizationLevel.ORT_DISABLE_ALL
fixtures=json.loads((root/"inputs30.json").read_text());rows=[{"id":f["id"],"variants":{}} for f in fixtures];errors={}
for item in spec:
    key=item["name"]
    try:
        s=ort.InferenceSession(str(root/item["file"]),sess_options=o,providers=["CPUExecutionProvider"])
        assert s.get_providers()==["CPUExecutionProvider"]
        for f,row in zip(fixtures,rows):
            inp=np.asarray(f["input"]["values"],dtype=np.float32).reshape(f["input"]["shape"])
            t=time.perf_counter();v=s.run(None,{s.get_inputs()[0].name:inp})[0];ms=(time.perf_counter()-t)*1000
            assert v.dtype==np.float32 and np.isfinite(v).all() and v.shape==inp.shape
            row["variants"][key]={"shape":list(v.shape),"values":v.ravel().tolist(),"ms":ms}
    except Exception as e:
        errors[key]=str(e)[:1200]
        for row in rows:row["variants"].pop(key,None)
assert "original" not in errors,errors
(logs/"native-det31.json").write_text(json.dumps({"rows":rows,"errors":errors}))
print("LUDI_DET31_NATIVE "+json.dumps({"probes":len(rows),"errors":errors}),flush=True)
