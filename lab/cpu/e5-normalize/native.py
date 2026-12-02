import hashlib,json,pathlib,socket,sys
import numpy as np,onnxruntime as ort
from onnx.reference import ReferenceEvaluator
root,logs=map(pathlib.Path,sys.argv[1:3]);phase=sys.argv[3]
assert {n for _,n in socket.if_nameindex()}=={"lo"}
with socket.socket() as s:s.settimeout(1);assert s.connect_ex(("1.1.1.1",443))!=0
manifest=json.loads((root/"manifest.json").read_text())
for name in ("trace29.onnx","norm29.onnx","quant29.onnx","probes.json","norm-spec.json"):
    p=root/name
    with p.open("rb") as f:assert p.stat().st_size==manifest[name]["bytes"] and hashlib.file_digest(f,"sha256").hexdigest()==manifest[name]["sha256"]
names=json.loads((root/"norm-spec.json").read_text())["names"]
o=ort.SessionOptions();o.intra_op_num_threads=1;o.inter_op_num_threads=1;o.execution_mode=ort.ExecutionMode.ORT_SEQUENTIAL;o.graph_optimization_level=ort.GraphOptimizationLevel.ORT_DISABLE_ALL
def session(n):
    s=ort.InferenceSession(str(root/n),sess_options=o,providers=["CPUExecutionProvider"]);assert s.get_providers()==["CPUExecutionProvider"];return s
def pack(a):
    assert np.isfinite(a).all() and a.size<=128*384
    return {"shape":list(a.shape),"dtype":str(a.dtype),"values":a.reshape(-1).tolist()}
def unpack(a):return np.asarray(a["values"],dtype=a["dtype"]).reshape(a["shape"])
norm=session("norm29.onnx");quant=session("quant29.onnx")
refnorm=ReferenceEvaluator(str(root/"norm29.onnx"))
def replay(row):
    x=unpack(row["input"]);y=unpack(row["source"])
    normout=norm.run([names["source"]],{names["input"]:x})[0]
    reference=refnorm.run([names["source"]],{names["input"]:x})[0]
    keys=["a","scale","az"]
    vals=quant.run([names[k] for k in keys],{names["source"]:y})
    return {"id":row["id"],"norm":pack(normout),"normReference":pack(reference),"quant":dict(zip(keys,map(pack,vals)))}
if phase=="capture":
    t=session("trace29.onnx");rows=[]
    for f in json.loads((root/"probes.json").read_text()):
        feed={i.name:np.array([f["tokens"][i.name]],dtype=np.int64) for i in t.get_inputs()}
        keys=["input","source","a","scale","az"]
        out=t.run([names[k] for k in keys],feed)
        row={"id":f["id"],**dict(zip(keys,map(pack,out)))}
        rows.append({**row,**replay(row)})
    (logs/"native-norm.json").write_text(json.dumps(rows))
    # Only actual frozen inputs, not reference answers, are sent to WASM.
    p=root/"native-floats.json";p.write_text(json.dumps([{k:r[k] for k in ("id","input","source")} for r in rows]))
    manifest[p.name]={"bytes":p.stat().st_size,"sha256":hashlib.sha256(p.read_bytes()).hexdigest()}
    (root/"manifest.json").write_text(json.dumps(manifest));(logs/"browser-manifest.json").write_text(json.dumps(manifest,indent=2))
    print("LUDI_NORM29_CAPTURE "+json.dumps({"probes":len(rows),"operandSHA":manifest[p.name]["sha256"]}),flush=True)
elif phase=="replay":
    rows=json.loads((logs/"web-norm.json").read_text())["rows"]
    (logs/"native-replay-norm.json").write_text(json.dumps([replay(r) for r in rows]))
    print("LUDI_NORM29_REPLAY "+json.dumps({"probes":len(rows)}),flush=True)
else:raise ValueError(phase)
