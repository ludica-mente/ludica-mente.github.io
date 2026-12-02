import hashlib,json,pathlib,socket,sys,time,platform
import numpy as np,onnxruntime as ort
root,logs=map(pathlib.Path,sys.argv[1:3])
assert sys.byteorder=="little" and {n for _,n in socket.if_nameindex()}=={"lo"}
with socket.socket() as s:s.settimeout(1);assert s.connect_ex(("1.1.1.1",443))!=0
manifest=json.loads((root/"manifest.json").read_text())
for name in ("trace43.onnx","model-allsoft64.onnx","model.onnx","mean.onnx","matmul.onnx","probes.json","trace43-spec.json","tokens.json"):
 p=root/name
 with p.open("rb") as f:assert p.stat().st_size==manifest[name]["bytes"] and hashlib.file_digest(f,"sha256").hexdigest()==manifest[name]["sha256"]
spec=json.loads((root/"trace43-spec.json").read_text());fixtures=json.loads((root/"probes.json").read_text());tokens=json.loads((root/"tokens.json").read_text())
def session(name,level=ort.GraphOptimizationLevel.ORT_DISABLE_ALL):
 o=ort.SessionOptions();o.intra_op_num_threads=1;o.inter_op_num_threads=1;o.execution_mode=ort.ExecutionMode.ORT_SEQUENTIAL;o.graph_optimization_level=level
 s=ort.InferenceSession(str(root/name),sess_options=o,providers=["CPUExecutionProvider"]);assert s.get_providers()==["CPUExecutionProvider"];return s
def pack(a):
 flat=a.reshape(-1);assert np.isfinite(flat).all() and flat.size<=1000000
 return {"shape":list(a.shape),"dtype":str(a.dtype),"length":int(flat.size),"sha":hashlib.sha256(np.ascontiguousarray(a).tobytes()).hexdigest()}
def feed(s,f):return {i.name:np.array([f["tokens"][i.name]],dtype=np.int64) for i in s.get_inputs()}

def full(a):
 p=pack(a);p["values"]=a.ravel().tolist();return p
def unpack(p):return np.asarray(p["values"],dtype=np.float64).reshape(p["shape"])
ops=spec["ops"];sessions={k:session(k+".onnx") for k in ops}
def replay(row):
 result={}
 for k,d in ops.items():
  vals=sessions[k].run([d["output"],d["rounded"]],{x:unpack(row["outputs"][x]) for x in d["inputs"]})
  result[k]={n:full(v) for n,v in zip([d["output"],d["rounded"]],vals)}
 return result
if len(sys.argv)>3:
 assert sys.argv[3]=="replay"
 rows=json.loads((logs/"web-trace.json").read_text())["rows"]
 (logs/"native-replay43.json").write_text(json.dumps([{"id":r["id"],"cross":replay(r)} for r in rows]))
 print("LUDI_DBL43_REPLAY "+json.dumps({"probes":len(rows)}),flush=True);sys.exit()
names=list(dict.fromkeys([x for d in ops.values() for x in d["inputs"]+[d["output"],d["rounded"]]]))+["last_hidden_state"]
s=session("trace43.onnx");rows=[]
for f in fixtures:
 out=s.run(names,feed(s,f));row={"id":f["id"],"outputs":{n:(pack(v) if n=="last_hidden_state" else full(v)) for n,v in zip(names,out)}};row["own"]=replay(row);rows.append(row)
del s,out
s=session("model-allsoft64.onnx");baseline=[{"id":f["id"],"sha":pack(s.run(["last_hidden_state"],feed(s,f))[0])["sha"]} for f in fixtures];del s
(logs/"native-trace.json").write_text(json.dumps({"rows":rows,"baseline":baseline}))
p=root/"native-inputs43.json";p.write_text(json.dumps([{"id":r["id"],"outputs":{x:r["outputs"][x] for d in ops.values() for x in d["inputs"]}} for r in rows]));manifest[p.name]={"bytes":p.stat().st_size,"sha256":hashlib.sha256(p.read_bytes()).hexdigest()}
(root/"manifest.json").write_text(json.dumps(manifest));(logs/"browser-manifest.json").write_text(json.dumps(manifest,indent=2))
# Save optimized graphs temporarily; record hashes, operator histograms, and changed node names.
import onnx,collections
original=onnx.load(str(root/"model.onnx"));inventory={}
def describe(m):
 return dict(collections.Counter((n.domain or "ai.onnx")+"::"+n.op_type for n in m.graph.node))
inventory["disabled"]={"nodes":len(original.graph.node),"operators":describe(original)}
for key,level in [("basic",ort.GraphOptimizationLevel.ORT_ENABLE_BASIC),("extended",ort.GraphOptimizationLevel.ORT_ENABLE_EXTENDED),("all",ort.GraphOptimizationLevel.ORT_ENABLE_ALL)]:
 o=ort.SessionOptions();o.intra_op_num_threads=1;o.inter_op_num_threads=1;o.execution_mode=ort.ExecutionMode.ORT_SEQUENTIAL;o.graph_optimization_level=level
 path=root/("optimized-"+key+".onnx");o.optimized_model_filepath=str(path)
 s=ort.InferenceSession(str(root/"model.onnx"),sess_options=o,providers=["CPUExecutionProvider"]);res=[]
 for f in tokens:
  h=s.run(["last_hidden_state"],feed(s,f))[0];mask=np.array(f["tokens"]["attention_mask"],np.float32);v=(h[0]*mask[:,None]).sum(0)/mask.sum();v/=np.linalg.norm(v)
  assert v.shape==(384,) and np.isfinite(v).all()
  res.append({"id":f["id"],"vector":v.tolist(),"hiddenSHA":pack(h)["sha"]})
 (logs/("native43-"+key+".json")).write_text(json.dumps(res));del s
 opt=onnx.load(str(path));old={n.name for n in original.graph.node};new={n.name for n in opt.graph.node}
 inventory[key]={"nodes":len(opt.graph.node),"operators":describe(opt),"removedNames":sorted(old-new),"addedNames":sorted(new-old),"sha256":hashlib.sha256(path.read_bytes()).hexdigest()};del opt;path.unlink()
(logs/"optimization43.json").write_text(json.dumps(inventory,indent=2))
print("LUDI_DBL43_NATIVE "+json.dumps({"probes":len(rows),"historicalRuns":3*len(tokens),"nodes":{k:v["nodes"] for k,v in inventory.items()}}),flush=True)
