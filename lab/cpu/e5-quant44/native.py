import hashlib,json,pathlib,socket,sys,time,platform
import numpy as np,onnxruntime as ort
root,logs=map(pathlib.Path,sys.argv[1:3])
assert sys.byteorder=="little" and {n for _,n in socket.if_nameindex()}=={"lo"}
with socket.socket() as s:s.settimeout(1);assert s.connect_ex(("1.1.1.1",443))!=0
manifest=json.loads((root/"manifest.json").read_text())
for name in ("trace44.onnx","model-allsoft64.onnx","model.onnx","quant8.onnx","quant10.onnx","quant11.onnx","div11.onnx","probes.json","trace44-spec.json","tokens.json"):
 p=root/name
 with p.open("rb") as f:assert p.stat().st_size==manifest[name]["bytes"] and hashlib.file_digest(f,"sha256").hexdigest()==manifest[name]["sha256"]
spec=json.loads((root/"trace44-spec.json").read_text());fixtures=json.loads((root/"probes.json").read_text());tokens=json.loads((root/"tokens.json").read_text())
def session(name,level=ort.GraphOptimizationLevel.ORT_DISABLE_ALL):
 o=ort.SessionOptions();o.intra_op_num_threads=1;o.inter_op_num_threads=1;o.execution_mode=ort.ExecutionMode.ORT_SEQUENTIAL;o.graph_optimization_level=level
 s=ort.InferenceSession(str(root/name),sess_options=o,providers=["CPUExecutionProvider"]);assert s.get_providers()==["CPUExecutionProvider"];return s
def pack(a):
 flat=a.reshape(-1);assert np.isfinite(flat).all() and flat.size<=1000000
 return {"shape":list(a.shape),"dtype":str(a.dtype),"length":int(flat.size),"sha":hashlib.sha256(np.ascontiguousarray(a).tobytes()).hexdigest()}
def feed(s,f):return {i.name:np.array([f["tokens"][i.name]],dtype=np.int64) for i in s.get_inputs()}

def full(a):
 p=pack(a);p["values"]=a.ravel().tolist();return p
def unpack(p):return np.asarray(p["values"],dtype=p["dtype"]).reshape(p["shape"])
ops=spec["ops"];sessions={k:session(k+".onnx") for k in ops}
def replay(row):
 result={}
 for k,d in ops.items():
  vals=sessions[k].run(d["outputs"],{x:unpack(row["outputs"][x]) for x in d["inputs"]})
  result[k]={n:full(v) for n,v in zip(d["outputs"],vals)}
 return result
if len(sys.argv)>3:
 assert sys.argv[3]=="replay"
 rows=json.loads((logs/"web-trace.json").read_text())["rows"]
 (logs/"native-replay44.json").write_text(json.dumps([{"id":r["id"],"cross":replay(r)} for r in rows]))
 print("LUDI_Q44_REPLAY "+json.dumps({"probes":len(rows)}),flush=True);sys.exit()
names=list(dict.fromkeys([x for d in ops.values() for x in d["inputs"]+d["outputs"]]))+["last_hidden_state"]
s=session("trace44.onnx");rows=[]
for f in fixtures:
 out=s.run(names,feed(s,f));row={"id":f["id"],"outputs":{n:(pack(v) if n=="last_hidden_state" else full(v)) for n,v in zip(names,out)}};row["own"]=replay(row);rows.append(row)
del s,out
s=session("model-allsoft64.onnx");baseline=[{"id":f["id"],"sha":pack(s.run(["last_hidden_state"],feed(s,f))[0])["sha"]} for f in fixtures];del s
(logs/"native-trace.json").write_text(json.dumps({"rows":rows,"baseline":baseline}))
p=root/"native-inputs44.json";p.write_text(json.dumps([{"id":r["id"],"outputs":{x:r["outputs"][x] for d in ops.values() for x in d["inputs"]}} for r in rows]));manifest[p.name]={"bytes":p.stat().st_size,"sha256":hashlib.sha256(p.read_bytes()).hexdigest()}
(root/"manifest.json").write_text(json.dumps(manifest));(logs/"browser-manifest.json").write_text(json.dumps(manifest,indent=2))

# Record the environment needed to investigate historical reproducibility.
import onnxruntime.capi.onnxruntime_pybind11_state as ort_binary
cpu={}
for line in pathlib.Path("/proc/cpuinfo").read_text().split("\n\n")[0].splitlines():
 if ":" in line:
  k,v=map(str.strip,line.split(":",1))
  if k in ("vendor_id","model name","cpu family","model","stepping","flags"):cpu[k]=v
binary=pathlib.Path(ort_binary.__file__)
(logs/"native-environment44.json").write_text(json.dumps({"cpu":cpu,"platform":platform.platform(),"python":sys.version,"ort":ort.__version__,"numpy":np.__version__,"ortBinarySha256":hashlib.sha256(binary.read_bytes()).hexdigest(),"optimization":"disabled","threads":1},indent=2))
print("LUDI_Q44_NATIVE "+json.dumps({"probes":len(rows),"ops":list(ops)}),flush=True)
