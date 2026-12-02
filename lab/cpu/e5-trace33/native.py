import hashlib,json,pathlib,socket,sys,time
import numpy as np,onnxruntime as ort
root,logs=map(pathlib.Path,sys.argv[1:])
assert {n for _,n in socket.if_nameindex()}=={"lo"}
with socket.socket() as s:s.settimeout(1);assert s.connect_ex(("1.1.1.1",443))!=0
manifest=json.loads((root/"manifest.json").read_text())
for name in ["trace.onnx","model-allnorm64.onnx","probes.json","trace-spec.json"]:
 p=root/name
 with p.open("rb") as f:assert p.stat().st_size==manifest[name]["bytes"] and hashlib.file_digest(f,"sha256").hexdigest()==manifest[name]["sha256"]
spec=json.loads((root/"trace-spec.json").read_text());fixtures=json.loads((root/"probes.json").read_text())
o=ort.SessionOptions();o.intra_op_num_threads=1;o.inter_op_num_threads=1;o.execution_mode=ort.ExecutionMode.ORT_SEQUENTIAL;o.graph_optimization_level=ort.GraphOptimizationLevel.ORT_DISABLE_ALL
def session(name):
 s=ort.InferenceSession(str(root/name),sess_options=o,providers=["CPUExecutionProvider"]);assert s.get_providers()==["CPUExecutionProvider"];return s
def sample(a):
 flat=a.reshape(-1);assert flat.size and np.isfinite(flat).all()
 idx=np.arange(min(flat.size,2048),dtype=np.int64)*(flat.size-1)//max(1,min(flat.size,2048)-1)
 return {"shape":list(a.shape),"length":int(flat.size),"sample":flat[idx].tolist(),"min":float(flat.min()),"max":float(flat.max())}
names=[x["output"] for x in spec["selected"]]+["last_hidden_state"]
s=session("trace.onnx");rows=[]
for f in fixtures:
 feed={i.name:np.array([f["tokens"][i.name]],dtype=np.int64) for i in s.get_inputs()}
 out=s.run(names,feed);rows.append({"id":f["id"],"outputs":{n:sample(v) for n,v in zip(names,out)}})
del s
# Check effect of exposing internal values, against original model in same environment.
s=session("model-allnorm64.onnx");baseline=[]
for f in fixtures:
 feed={i.name:np.array([f["tokens"][i.name]],dtype=np.int64) for i in s.get_inputs()}
 baseline.append({"id":f["id"],"output":sample(s.run(["last_hidden_state"],feed)[0])})
(logs/"native-trace.json").write_text(json.dumps({"rows":rows,"baseline":baseline}))
print("LUDI_TRACE33_NATIVE "+json.dumps({"probes":len(rows),"outputs":len(names),"runtime":ort.__version__}),flush=True)
