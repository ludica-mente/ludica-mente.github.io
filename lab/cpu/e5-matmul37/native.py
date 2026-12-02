import hashlib,json,pathlib,socket,sys,time
import numpy as np,onnxruntime as ort
root,logs=map(pathlib.Path,sys.argv[1:]);assert {n for _,n in socket.if_nameindex()}=={"lo"}
with socket.socket() as s:s.settimeout(1);assert s.connect_ex(("1.1.1.1",443))!=0
manifest=json.loads((root/"manifest.json").read_text())
for name,f in manifest.items():
    p=root/name;assert p.stat().st_size==f["bytes"] and hashlib.sha256(p.read_bytes()).hexdigest()==f["sha256"]
fixtures=json.loads((root/"fixtures.json").read_text());spec=json.loads((root/"candidates.json").read_text())
rows=[{"id":f["id"],"variants":{}} for f in fixtures];errors={}
o=ort.SessionOptions();o.intra_op_num_threads=1;o.inter_op_num_threads=1;o.execution_mode=ort.ExecutionMode.ORT_SEQUENTIAL;o.graph_optimization_level=ort.GraphOptimizationLevel.ORT_DISABLE_ALL
def arr(x):return np.asarray(x["values"],np.float32).reshape(x["shape"])
for v in spec:
    key=v["name"]
    try:
        s=ort.InferenceSession(str(root/v["file"]),sess_options=o,providers=["CPUExecutionProvider"])
        for f,row in zip(fixtures,rows):
            a,b=arr(f["left"]),arr(f["right"]);feed={"A":a,"B":b}
            s.run(None,feed);times=[]
            for _ in range(5):
                t=time.perf_counter();y=s.run(None,feed)[0];times.append((time.perf_counter()-t)*1000)
            assert y.shape==(*a.shape[:-1],b.shape[-1]) and y.dtype==np.float32 and np.isfinite(y).all()
            row["variants"][key]={"shape":list(y.shape),"values":y.ravel().tolist(),"ms":float(np.median(times))}
    except Exception as e:
        errors[key]=str(e)[:1500]
        for row in rows:row["variants"].pop(key,None)
assert "original" not in errors,errors
(logs/"native37.json").write_text(json.dumps({"rows":rows,"errors":errors}));print("LUDI_MM37_NATIVE "+json.dumps({"probes":len(rows),"errors":errors}),flush=True)
