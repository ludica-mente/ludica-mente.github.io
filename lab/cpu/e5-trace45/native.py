import hashlib,json,pathlib,socket,sys,time,platform
import numpy as np,onnxruntime as ort
root,logs=map(pathlib.Path,sys.argv[1:3])
assert sys.byteorder=="little" and {n for _,n in socket.if_nameindex()}=={"lo"}
with socket.socket() as s:s.settimeout(1);assert s.connect_ex(("1.1.1.1",443))!=0
manifest=json.loads((root/"manifest.json").read_text())
for name in ("trace.onnx","model-allsoft64.onnx","model.onnx","probes.json","trace-spec.json","tokens.json"):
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
# Compare trace final output to the uninstrumented graph.
s=session("model-allsoft64.onnx")
baseline=[{"id":f["id"],"sha":pack(s.run(["last_hidden_state"],feed(s,f))[0])["sha"]} for f in fixtures]
(logs/"native-trace.json").write_text(json.dumps({"rows":rows,"baseline":baseline}))
import onnxruntime.capi.onnxruntime_pybind11_state as ort_binary
binary=pathlib.Path(ort_binary.__file__)
(logs/"native-environment45.json").write_text(json.dumps({"platform":platform.platform(),"ort":ort.__version__,"numpy":np.__version__,"cpuinfo":pathlib.Path("/proc/cpuinfo").read_text().split("\n\n")[0],"ortBinarySha256":hashlib.sha256(binary.read_bytes()).hexdigest()},indent=2))
print("LUDI_TRACE45_NATIVE "+json.dumps({"probes":len(rows),"outputs":len(names)}),flush=True)
