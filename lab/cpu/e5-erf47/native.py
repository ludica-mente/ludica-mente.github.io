import base64,hashlib,json,math,pathlib,platform,resource,socket,sys,time
import numpy as np,onnxruntime as ort
root,logs=map(pathlib.Path,sys.argv[1:3]);level=sys.argv[3]
assert sys.byteorder=="little" and {n for _,n in socket.if_nameindex()}=={"lo"}
with socket.socket() as s:s.settimeout(1);assert s.connect_ex(("1.1.1.1",443))!=0
manifest=json.loads((root/"manifest.json").read_text())
def verify(name):
 p=root/name
 with p.open("rb") as f:assert p.stat().st_size==manifest[name]["bytes"] and hashlib.file_digest(f,"sha256").hexdigest()==manifest[name]["sha256"]
 return p
spec=json.loads(verify("spec47.json").read_text());fixtures=json.loads(verify("probes.json").read_text());variant=next(v for v in spec["variants"] if v["name"]==level)
def session(name):
 o=ort.SessionOptions();o.intra_op_num_threads=1;o.inter_op_num_threads=1;o.execution_mode=ort.ExecutionMode.ORT_SEQUENTIAL;o.graph_optimization_level=ort.GraphOptimizationLevel.ORT_DISABLE_ALL
 s=ort.InferenceSession(str(verify(name)),sess_options=o,providers=["CPUExecutionProvider"]);assert s.get_providers()==["CPUExecutionProvider"];return s
def pack(a,full=False):
 a=np.ascontiguousarray(a,dtype=np.float32);assert np.isfinite(a).all()
 p={"shape":list(a.shape),"length":a.size,"sha":hashlib.sha256(a.tobytes()).hexdigest()}
 if full:p["b64"]=base64.b64encode(a.tobytes()).decode("ascii")
 return p
def feed(s,f):return {i.name:np.array([f["tokens"][i.name]],dtype=np.int64) for i in s.get_inputs()}
names=[x for d in spec["ops"].values() for x in (d["input"],d["output"])]+["last_hidden_state"]
s=session(variant["file"]);rows=[]
for f in fixtures:
 t=time.perf_counter();out=s.run(names,feed(s,f));v=dict(zip(names,out));stats={}
 for k,d in spec["ops"].items():
  a,b=v[d["input"]],v[d["output"]];ref=np.fromiter((math.erf(float(x)) for x in a.flat),dtype=np.float64,count=a.size).astype(np.float32).reshape(a.shape)
  stats[k]={"total":a.size,"different":int(np.count_nonzero(b!=ref)),"maxAbs":float(np.max(np.abs(b.astype(np.float64)-ref.astype(np.float64))))}
 rows.append({"id":f["id"],"outputs":{n:pack(v[n],n=="last_hidden_state") for n in names},"ref":stats,"ms":(time.perf_counter()-t)*1000})
del s,out,v
s=session(variant["plain"]);plain=[{"id":f["id"],"sha":pack(s.run(["last_hidden_state"],feed(s,f))[0])["sha"]} for f in fixtures]
(logs/("native-"+level+".json")).write_text(json.dumps({"rows":rows,"plain":plain}))
import onnxruntime.capi.onnxruntime_pybind11_state as ob
(logs/"native-environment47.json").write_text(json.dumps({"cpu":pathlib.Path("/proc/cpuinfo").read_text().split("\n\n")[0],"platform":platform.platform(),"ort":ort.__version__,"numpy":np.__version__,"ortBinarySha256":hashlib.sha256(pathlib.Path(ob.__file__).read_bytes()).hexdigest(),"threads":1,"optimization":"disabled"},indent=2))
print("LUDI_ERF47_NATIVE "+json.dumps({"level":level,"probes":len(rows),"rssKiB":resource.getrusage(resource.RUSAGE_SELF).ru_maxrss}),flush=True)
