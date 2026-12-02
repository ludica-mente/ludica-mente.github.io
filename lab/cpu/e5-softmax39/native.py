import hashlib,json,pathlib,socket,sys,time
import numpy as np,onnxruntime as ort
root,logs=map(pathlib.Path,sys.argv[1:3])
assert {n for _,n in socket.if_nameindex()}=={"lo"}
with socket.socket() as s:s.settimeout(1);assert s.connect_ex(("1.1.1.1",443))!=0
manifest=json.loads((root/"manifest.json").read_text())
for name in ["trace.onnx","model-allattn64.onnx","softmax39.onnx","probes.json","trace-spec.json"]:
 p=root/name
 with p.open("rb") as f:assert p.stat().st_size==manifest[name]["bytes"] and hashlib.file_digest(f,"sha256").hexdigest()==manifest[name]["sha256"]
spec=json.loads((root/"trace-spec.json").read_text());fixtures=json.loads((root/"probes.json").read_text())
o=ort.SessionOptions();o.intra_op_num_threads=1;o.inter_op_num_threads=1;o.execution_mode=ort.ExecutionMode.ORT_SEQUENTIAL;o.graph_optimization_level=ort.GraphOptimizationLevel.ORT_DISABLE_ALL
def session(name):
 s=ort.InferenceSession(str(root/name),sess_options=o,providers=["CPUExecutionProvider"]);assert s.get_providers()==["CPUExecutionProvider"];return s
def sample(a):
 flat=a.reshape(-1);assert flat.size and np.isfinite(flat).all()
 assert flat.size<=1000000, flat.size
 idx=np.arange(flat.size,dtype=np.int64)
 return {"shape":list(a.shape),"length":int(flat.size),"sample":flat[idx].tolist(),"min":float(flat.min()),"max":float(flat.max())}
sm=session("softmax39.onnx");soft=spec["softmax"]
def replay(a):
 x=np.asarray(a["sample"],np.float32).reshape(a["shape"])
 return sample(sm.run([soft["output"]],{soft["input"]:x})[0])
if len(sys.argv)>3 and sys.argv[3]=="replay":
 rows=json.loads((logs/"web-trace.json").read_text())["rows"]
 (logs/"native-replay39.json").write_text(json.dumps([{"id":r["id"],"isolated":replay(r["outputs"][soft["input"]])} for r in rows]))
 print("LUDI_SOFT39_REPLAY "+json.dumps({"probes":len(rows)}),flush=True)
 sys.exit(0)
names=[x["output"] for x in spec["selected"]]+["last_hidden_state"]
s=session("trace.onnx");rows=[]
for f in fixtures:
 feed={i.name:np.array([f["tokens"][i.name]],dtype=np.int64) for i in s.get_inputs()}
 out=s.run(names,feed);rows.append({"id":f["id"],"outputs":{n:sample(v) for n,v in zip(names,out)}})
for r in rows:r["isolated"]=replay(r["outputs"][soft["input"]])
p=root/"native-soft39.json";p.write_text(json.dumps([{"id":r["id"],"input":r["outputs"][soft["input"]]} for r in rows]))
manifest[p.name]={"bytes":p.stat().st_size,"sha256":hashlib.sha256(p.read_bytes()).hexdigest()}
(root/"manifest.json").write_text(json.dumps(manifest));(logs/"browser-manifest.json").write_text(json.dumps(manifest,indent=2))
del s,sm
# Check effect of exposing internal values, against original model in same environment.
s=session("model-allattn64.onnx");baseline=[]
for f in fixtures:
 feed={i.name:np.array([f["tokens"][i.name]],dtype=np.int64) for i in s.get_inputs()}
 baseline.append({"id":f["id"],"output":sample(s.run(["last_hidden_state"],feed)[0])})
(logs/"native-trace.json").write_text(json.dumps({"rows":rows,"baseline":baseline}))
print("LUDI_SOFT39_NATIVE "+json.dumps({"probes":len(rows),"outputs":len(names),"runtime":ort.__version__}),flush=True)
