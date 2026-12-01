import hashlib,json,pathlib,socket,sys
import numpy as np,onnx,onnxruntime as ort
from onnx import numpy_helper
root,logs=map(pathlib.Path,sys.argv[1:3]);phase=sys.argv[3]
assert {n for _,n in socket.if_nameindex()}=={"lo"}
with socket.socket() as s:s.settimeout(1);assert s.connect_ex(("1.1.1.1",443))!=0
manifest=json.loads((root/"manifest.json").read_text())
for name in ["trace.onnx","kernel.onnx","probes.json","kernel-spec.json"]:
 p=root/name
 with p.open("rb") as f:assert p.stat().st_size==manifest[name]["bytes"] and hashlib.file_digest(f,"sha256").hexdigest()==manifest[name]["sha256"]
spec=json.loads((root/"kernel-spec.json").read_text());names=spec["names"]
model=onnx.load(str(root/"kernel.onnx"));init={x.name:numpy_helper.to_array(x) for x in model.graph.initializer}
b,bz=init[names["b"]],init[names["bz"]]
assert hashlib.sha256(b.tobytes()).hexdigest()==spec["weightSHA"] and hashlib.sha256(bz.tobytes()).hexdigest()==spec["zeroSHA"]
o=ort.SessionOptions();o.intra_op_num_threads=1;o.inter_op_num_threads=1;o.execution_mode=ort.ExecutionMode.ORT_SEQUENTIAL;o.graph_optimization_level=ort.GraphOptimizationLevel.ORT_DISABLE_ALL
def session(name):
 s=ort.InferenceSession(str(root/name),sess_options=o,providers=["CPUExecutionProvider"]);assert s.get_providers()==["CPUExecutionProvider"];return s
def pack(a):
 assert np.isfinite(a).all() and a.size<=128*384
 return {"shape":list(a.shape),"dtype":str(a.dtype),"values":a.reshape(-1).tolist()}
def unpack(a):
 return np.array(a["values"],dtype=a["dtype"]).reshape(a["shape"])
def exact(a,az):
 assert a.dtype==np.uint8 and az.dtype==np.uint8
 v=np.matmul(a.astype(np.int64)-az.astype(np.int64),b.astype(np.int64)-bz.astype(np.int64))
 assert v.min()>=-2147483648 and v.max()<=2147483647
 return v.astype(np.int32)
s=session("kernel.onnx")
def replay(row):
 a,az=unpack(row["a"]),unpack(row["az"])
 y=s.run([names["y"]],{names["a"]:a,names["az"]:az})[0]
 return {"id":row["id"],"kernel":pack(y),"exact":pack(exact(a,az))}
if phase=="capture":
 t=session("trace.onnx");rows=[]
 for f in json.loads((root/"probes.json").read_text()):
  feed={i.name:np.array([f["tokens"][i.name]],dtype=np.int64) for i in t.get_inputs()}
  keys=["source","a","scale","az","y"]
  out=t.run([names[k] for k in keys],feed)
  row={"id":f["id"],**{k:pack(v) for k,v in zip(keys,out)}}
  rows.append({**row,**replay(row)})
 (logs/"native-kernel.json").write_text(json.dumps(rows))
 # Browser receives only frozen native A and zp, no expected outputs.
 p=root/"native-operands.json";p.write_text(json.dumps([{k:r[k] for k in ["id","a","az"]} for r in rows]))
 manifest[p.name]={"bytes":p.stat().st_size,"sha256":hashlib.sha256(p.read_bytes()).hexdigest()}
 (root/"manifest.json").write_text(json.dumps(manifest));(logs/"browser-manifest.json").write_text(json.dumps(manifest,indent=2))
 print("LUDI_KERNEL28_CAPTURE "+json.dumps({"probes":len(rows),"operandSha256":manifest[p.name]["sha256"]}),flush=True)
elif phase=="replay":
 rows=json.loads((logs/"web-kernel.json").read_text())["rows"]
 (logs/"native-replay-web.json").write_text(json.dumps([replay(r) for r in rows]))
 print("LUDI_KERNEL28_REPLAY "+json.dumps({"probes":len(rows)}),flush=True)
else:raise ValueError(phase)
