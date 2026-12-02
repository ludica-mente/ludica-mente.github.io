import hashlib,json,pathlib,socket,sys
import numpy as np,onnxruntime as ort
root,logs=map(pathlib.Path,sys.argv[1:3]);phase=sys.argv[3]
assert {n for _,n in socket.if_nameindex()}=={"lo"}
with socket.socket() as s:s.settimeout(1);assert s.connect_ex(("1.1.1.1",443))!=0
manifest=json.loads((root/"manifest.json").read_text())
spec=json.loads((root/"ops30.json").read_text());ops=spec["ops"];boundary=spec["boundary"]
for name in ["norm30.onnx","inputs30.json","ops30.json"]+[s["file"] for s in ops]:
    p=root/name
    with p.open("rb") as f:assert p.stat().st_size==manifest[name]["bytes"] and hashlib.file_digest(f,"sha256").hexdigest()==manifest[name]["sha256"]
o=ort.SessionOptions();o.intra_op_num_threads=1;o.inter_op_num_threads=1;o.execution_mode=ort.ExecutionMode.ORT_SEQUENTIAL;o.graph_optimization_level=ort.GraphOptimizationLevel.ORT_DISABLE_ALL
def session(n):
    s=ort.InferenceSession(str(root/n),sess_options=o,providers=["CPUExecutionProvider"]);assert s.get_providers()==["CPUExecutionProvider"];return s
def pack(a):
    assert a.dtype==np.float32 and np.isfinite(a).all() and a.size<=128*384
    return {"shape":list(a.shape),"dtype":str(a.dtype),"values":a.reshape(-1).tolist()}
def unpack(a):return np.asarray(a["values"],dtype=np.float32).reshape(a["shape"])
sessions=[session(s["file"]) for s in ops]
def replay(row):
    data={boundary:row["input"],**{s["output"]:row["trace"][s["key"]] for s in ops}}
    return {s["key"]:pack(sess.run([s["output"]],{k:unpack(data[k]) for k in s["inputs"]})[0]) for s,sess in zip(ops,sessions)}
if phase=="capture":
    t=session("norm30.onnx");rows=[]
    for f in json.loads((root/"inputs30.json").read_text()):
        out=t.run([s["output"] for s in ops],{boundary:unpack(f["input"])})
        row={**f,"trace":{s["key"]:pack(v) for s,v in zip(ops,out)}}
        rows.append({**row,"own":replay(row)})
    (logs/"native-ln30.json").write_text(json.dumps(rows))
    p=root/"native-intermediates.json";p.write_text(json.dumps([{k:r[k] for k in ("id","input","trace")} for r in rows]))
    manifest[p.name]={"bytes":p.stat().st_size,"sha256":hashlib.sha256(p.read_bytes()).hexdigest()}
    (root/"manifest.json").write_text(json.dumps(manifest));(logs/"browser-manifest.json").write_text(json.dumps(manifest,indent=2))
    print("LUDI_LN30_CAPTURE "+json.dumps({"probes":len(rows),"operandSHA":manifest[p.name]["sha256"]}),flush=True)
elif phase=="replay":
    rows=json.loads((logs/"web-ln30.json").read_text())["rows"]
    (logs/"native-replay-ln30.json").write_text(json.dumps([{"id":r["id"],"replay":replay(r)} for r in rows]))
else:raise ValueError(phase)
