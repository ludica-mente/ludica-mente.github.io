"""Round 40: isolated Softmax candidates on verified round 39 operands."""
import hashlib,json,pathlib,sys,tarfile,shutil
import numpy as np,onnx
from onnx import helper,TensorProto,numpy_helper
root,prior,logs,package=map(pathlib.Path,sys.argv[1:]);root.mkdir(parents=True,exist_ok=True)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(prior/"native-trace.json")=="a01ac8ad451926b47ef6cb46a8390e04dff52d8a5b4ec83e6d6807283ce628c9"
assert sha(prior/"web-trace.json")=="9156809ccf8e5e71d1fbdba850527e0df1699bfe1ec18c82f100e1104cfe8495"
assert sha(prior/"trace-spec.json")=="1e8c8ef1bff25b765e24e51b7f9658610da6f8c5ca18f3e5ddd474e89278fa2d"
n=json.loads((prior/"native-trace.json").read_text())["rows"];w=json.loads((prior/"web-trace.json").read_text())["rows"]
soft=json.loads((prior/"trace-spec.json").read_text())["softmax"];assert soft["axis"]==3
assert [r["id"] for r in n]==[r["id"] for r in w]==[0,17,34,68,102,136,170,185,203]
def pack(x):return {"shape":x["shape"],"values":x["sample"]}
fixtures=[];refs=[]
for a,b in zip(n,w):
    x=a["outputs"][soft["input"]];y=b["outputs"][soft["input"]]
    assert x==y and x["shape"][:2]==[1,12] and len(x["shape"])==4
    assert x["length"]==len(x["sample"]) and np.isfinite(x["sample"]).all()
    fixtures.append({"id":a["id"],"input":pack(x)})
    refs.append({"id":a["id"],"native":pack(a["isolated"]),"web":pack(b["isolated"])})
assert sum(len(x["input"]["values"]) for x in fixtures)==47340
(root/"fixtures.json").write_text(json.dumps(fixtures))
(logs/"archived-reference.json").write_text(json.dumps(refs))
def info(n,shape):return helper.make_tensor_value_info(n,TensorProto.FLOAT,shape)
ins=[info("X",[1,12,"M","N"])];out=[info("Y",[1,12,"M","N"])]
spec=[]
def save(name,nodes,initializers=()):
    g=helper.make_graph(nodes,name,ins,out,initializer=list(initializers));m=helper.make_model(g,opset_imports=[helper.make_opsetid("",13)],ir_version=8)
    onnx.checker.check_model(m);p=root/(name+".onnx");onnx.save(m,str(p));spec.append({"name":name,"file":p.name,"nodes":len(nodes),"sha256":sha(p)})
save("original",[helper.make_node("Softmax",["X"],["Y"],axis=3)])
save("softmax64",[helper.make_node("Cast",["X"],["D"],to=TensorProto.DOUBLE),helper.make_node("Softmax",["D"],["P"],axis=3),helper.make_node("Cast",["P"],["Y"],to=TensorProto.FLOAT)])
# Stable explicit decomposition in FP64. Fixed operation order; reduction/Exp kernels still need testing.
axes=numpy_helper.from_array(np.asarray([3],dtype=np.int64),name="axes")
save("stable64",[helper.make_node("Cast",["X"],["D"],to=TensorProto.DOUBLE),helper.make_node("ReduceMax",["D"],["M"],axes=[3],keepdims=1),helper.make_node("Sub",["D","M"],["Z"]),helper.make_node("Exp",["Z"],["E"]),helper.make_node("ReduceSum",["E","axes"],["S"],keepdims=1),helper.make_node("Div",["E","S"],["P"]),helper.make_node("Cast",["P"],["Y"],to=TensorProto.FLOAT)],[axes])
pins={"ort.wasm.min.mjs":"f53ed4792e758e7232f779d479eb8931b97ff3ab2e3b9a33ee00d1251ffdaad6","ort-wasm-simd-threaded.wasm":"207d02be4591c156b0a98f024f3d58005b5b04c92274d759fb390338c63559ea","ort-wasm-simd-threaded.mjs":"745eb7c0ce6f18a6aa521971b2877babc7ffb27eecb58ab3bc6e5ef4692672e8"}
with tarfile.open(package,"r:gz") as t:
    for name,digest in pins.items():
        b=t.extractfile("package/dist/"+name).read();assert hashlib.sha256(b).hexdigest()==digest;(root/name).write_bytes(b)
for name in ("browser.html","browser.mjs"):shutil.copyfile(pathlib.Path(__file__).with_name(name),root/name)
(root/"candidates.json").write_text(json.dumps(spec));(logs/"candidates.json").write_text(json.dumps(spec,indent=2))
manifest={p.name:{"bytes":p.stat().st_size,"sha256":sha(p)} for p in root.iterdir() if p.is_file() and p.name!="manifest.json"}
(root/"manifest.json").write_text(json.dumps(manifest));(logs/"browser-manifest.json").write_text(json.dumps(manifest,indent=2))
print("LUDI_SOFT40_STAGE "+json.dumps({"probes":len(n),"candidates":spec}),flush=True)
