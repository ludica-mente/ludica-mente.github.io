import hashlib,json,pathlib,socket,sys,time,platform
import numpy as np,onnxruntime as ort
root,logs=map(pathlib.Path,sys.argv[1:3])
assert sys.byteorder=="little" and {n for _,n in socket.if_nameindex()}=={"lo"}
with socket.socket() as s:s.settimeout(1);assert s.connect_ex(("1.1.1.1",443))!=0
manifest=json.loads((root/"manifest.json").read_text())
for name in ("trace.onnx","model-allsoft64.onnx","model-original.onnx","probes.json","trace-spec.json","tokens.json"):
 p=root/name
 with p.open("rb") as f:assert p.stat().st_size==manifest[name]["bytes"] and hashlib.file_digest(f,"sha256").hexdigest()==manifest[name]["sha256"]
spec=json.loads((root/"trace-spec.json").read_text());fixtures=json.loads((root/"probes.json").read_text());tokens=json.loads((root/"tokens.json").read_text())
def session(name,level=ort.GraphOptimizationLevel.ORT_DISABLE_ALL):
 o=ort.SessionOptions();o.intra_op_num_threads=1;o.inter_op_num_threads=1;o.execution_mode=ort.ExecutionMode.ORT_SEQUENTIAL;o.graph_optimization_level=level
 s=ort.InferenceSession(str(root/name),sess_options=o,providers=["CPUExecutionProvider"]);assert s.get_providers()==["CPUExecutionProvider"];return s
def pack(a):
 flat=a.reshape(-1);assert np.isfinite(flat).all() and flat.size<=1000000
 return {"shape":list(a.shape),"dtype":str(a.dtype),"length":int(flat.size),"sha":hashlib.sha256(np.ascontiguousarray(a).tobytes()).hexdigest()}
def feed(s,f):return {i.name:np.array([f["tokens"][i.name]],dtype=np.int64) for i in s.get_inputs()}
names=[x["output"] for x in spec["selected"]]+["last_hidden_state"]
s=session("trace.onnx");rows=[]
for f in fixtures:
 out=s.run(names,feed(s,f));rows.append({"id":f["id"],"outputs":{n:pack(v) for n,v in zip(names,out)}})
del s,out
# Re-run all 204 entries in original CPU with both optimizer levels, and candidate CPU.
for key,model,level in [("original-disabled","model-original.onnx",ort.GraphOptimizationLevel.ORT_DISABLE_ALL),("original-all","model-original.onnx",ort.GraphOptimizationLevel.ORT_ENABLE_ALL),("allsoft64","model-allsoft64.onnx",ort.GraphOptimizationLevel.ORT_DISABLE_ALL)]:
 s=session(model,level);res=[]
 for f in tokens:
  h=s.run(["last_hidden_state"],feed(s,f))[0];mask=np.array(f["tokens"]["attention_mask"],np.float32);v=(h[0]*mask[:,None]).sum(0)/mask.sum();v/=np.linalg.norm(v)
  assert v.shape==(384,) and np.isfinite(v).all()
  res.append({"id":f["id"],"vector":v.tolist(),"hiddenSHA":pack(h)["sha"]})
 (logs/("native42-"+key+".json")).write_text(json.dumps(res));del s
 if key=="allsoft64":baseline=[{"id":r["id"],"sha":r["hiddenSHA"]} for r in res if r["id"] in spec["probes"]]
(logs/"native-trace.json").write_text(json.dumps({"rows":rows,"baseline":baseline}))
(logs/"native-environment.json").write_text(json.dumps({"platform":platform.platform(),"ort":ort.__version__,"numpy":np.__version__,"cpuinfo":pathlib.Path("/proc/cpuinfo").read_text().split("\n\n")[0]},indent=2))
print("LUDI_RES42_NATIVE "+json.dumps({"probes":len(rows),"outputs":len(names),"historicalRuns":3*len(tokens)}),flush=True)
