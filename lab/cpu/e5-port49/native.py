import hashlib,json,pathlib,platform,resource,socket,sys,time
import numpy as np,onnxruntime as ort
root,logs=map(pathlib.Path,sys.argv[1:3]);level=sys.argv[3]
assert {n for _,n in socket.if_nameindex()}=={"lo"}
with socket.socket() as s:
 s.settimeout(1);assert s.connect_ex(("1.1.1.1",443))!=0
variants=json.loads((root/"variants48.json").read_text());variant=next(x for x in variants if x["name"]==level.replace("-basic",""))
model=root/variant["file"]
with model.open("rb") as b:assert hashlib.file_digest(b,"sha256").hexdigest()==variant["sha256"]
tokens=json.loads((logs/"tokens.json").read_text())
assert len(tokens)==204
o=ort.SessionOptions();o.intra_op_num_threads=1;o.inter_op_num_threads=1;o.execution_mode=ort.ExecutionMode.ORT_SEQUENTIAL
o.graph_optimization_level=ort.GraphOptimizationLevel.ORT_ENABLE_BASIC if level.endswith("-basic") else ort.GraphOptimizationLevel.ORT_DISABLE_ALL
t=time.perf_counter();sess=ort.InferenceSession(str(model),sess_options=o,providers=["CPUExecutionProvider"]);load=(time.perf_counter()-t)*1000
assert sess.get_providers()==["CPUExecutionProvider"]
# Warmup three fixed cases, then one measured pass over all fixtures.
for f in tokens[:3]:sess.run(["last_hidden_state"],{x.name:np.array([f["tokens"][x.name]],dtype=np.int64) for x in sess.get_inputs()})
rows=[]
for f in tokens:
 t=time.perf_counter()
 feed={x.name:np.array([f["tokens"][x.name]],dtype=np.int64) for x in sess.get_inputs()}
 h=sess.run(["last_hidden_state"],feed)[0][0];mask=np.array(f["tokens"]["attention_mask"],dtype=np.float32)
 v=(h*mask[:,None]).sum(0)/mask.sum();v/=np.linalg.norm(v)
 assert v.shape==(384,) and np.isfinite(v).all()
 ms=(time.perf_counter()-t)*1000
 rows.append({"id":f["id"],"vector":v.tolist(),"ms":ms,"hiddenSHA":hashlib.sha256(np.ascontiguousarray(h,dtype="<f4").tobytes()).hexdigest()})
(logs/("native-"+level+".json")).write_text(json.dumps(rows))
import onnxruntime.capi.onnxruntime_pybind11_state as ob
(logs/("native-environment49-"+level+".json")).write_text(json.dumps({"cpu":pathlib.Path("/proc/cpuinfo").read_text().split("\n\n")[0],"platform":platform.platform(),"ort":ort.__version__,"numpy":np.__version__,"ortBinarySha256":hashlib.sha256(pathlib.Path(ob.__file__).read_bytes()).hexdigest(),"threads":1,"optimization":"basic" if level.endswith("-basic") else "disabled"},indent=2))
print("LUDI_PORT49_NATIVE "+json.dumps({"level":level,"loadMs":load,"meanMs":sum(r["ms"] for r in rows)/len(rows),"rssKiB":resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,"inputs":len(rows)}),flush=True)
