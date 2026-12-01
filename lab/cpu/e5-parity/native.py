import hashlib,json,pathlib,resource,socket,sys,time
import numpy as np,onnxruntime as ort
root,logs=map(pathlib.Path,sys.argv[1:3]);level=sys.argv[3]
assert {n for _,n in socket.if_nameindex()}=={"lo"}
with socket.socket() as s:
 s.settimeout(1);assert s.connect_ex(("1.1.1.1",443))!=0
model=root/"onnx/model_quantized.onnx"
with model.open("rb") as b:assert hashlib.file_digest(b,"sha256").hexdigest()=="f80102d3f2a1229f387d3c81909990d8945513e347b0eab049f7de3c6f98c193"
tokens=json.loads((logs/"tokens.json").read_text())
assert len(tokens)==204
o=ort.SessionOptions();o.intra_op_num_threads=1;o.inter_op_num_threads=1;o.execution_mode=ort.ExecutionMode.ORT_SEQUENTIAL
o.graph_optimization_level={"disabled":ort.GraphOptimizationLevel.ORT_DISABLE_ALL,"basic":ort.GraphOptimizationLevel.ORT_ENABLE_BASIC,"extended":ort.GraphOptimizationLevel.ORT_ENABLE_EXTENDED,"all":ort.GraphOptimizationLevel.ORT_ENABLE_ALL}[level]
t=time.perf_counter();sess=ort.InferenceSession(str(model),sess_options=o,providers=["CPUExecutionProvider"]);load=(time.perf_counter()-t)*1000
assert sess.get_providers()==["CPUExecutionProvider"]
rows=[]
for f in tokens:
 t=time.perf_counter()
 feed={x.name:np.array([f["tokens"][x.name]],dtype=np.int64) for x in sess.get_inputs()}
 h=sess.run(["last_hidden_state"],feed)[0][0];mask=np.array(f["tokens"]["attention_mask"],dtype=np.float32)
 v=(h*mask[:,None]).sum(0)/mask.sum();v/=np.linalg.norm(v)
 assert v.shape==(384,) and np.isfinite(v).all()
 rows.append({"id":f["id"],"vector":v.tolist(),"ms":(time.perf_counter()-t)*1000})
(logs/("native-"+level+".json")).write_text(json.dumps(rows))
print("LUDI_PARITY21_NATIVE "+json.dumps({"level":level,"loadMs":load,"meanMs":sum(r["ms"] for r in rows)/len(rows),"rssKiB":resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,"inputs":len(rows)}),flush=True)
