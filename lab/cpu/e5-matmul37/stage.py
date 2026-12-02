"""Round 37: isolated MatMul candidates on verified archived round 36 operands."""
import hashlib,json,pathlib,sys,tarfile,shutil
import numpy as np,onnx
from onnx import helper,TensorProto,numpy_helper
root,prior,logs,package=map(pathlib.Path,sys.argv[1:]);root.mkdir(parents=True,exist_ok=True)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(prior/"native-norm.json")=="cb90baec1909fa6e81ebe89b3590a684bec45e3f98419fa7a8eb9d9f7d8783e2"
assert sha(prior/"web-norm.json")=="14d0ce60072d4b17e2080a3363ad8192046d8ed90b611593b343acbd81151b01"
n=json.loads((prior/"native-norm.json").read_text());w=json.loads((prior/"web-norm.json").read_text())["rows"]
assert [r["id"] for r in n]==[r["id"] for r in w]==[0,17,34,68,102,136,170,185,203]
for a,b in zip(n,w):
    assert a["left"]==b["left"] and a["right"]==b["right"]
    s=a["left"]["shape"];t=a["right"]["shape"]
    assert s[:2]==t[:2]==[1,12] and s[-1]==t[-2]==32
(root/"fixtures.json").write_text(json.dumps([{k:r[k] for k in ("id","left","right")} for r in n]))
(logs/"archived-reference.json").write_text(json.dumps([{"id":a["id"],"native":a["y"],"web":b["y"]} for a,b in zip(n,w)]))
def info(n,shape):return helper.make_tensor_value_info(n,TensorProto.FLOAT,shape)
ins=[info("A",[1,12,"M",32]),info("B",[1,12,32,"N"])];out=[info("Y",[1,12,"M","N"])]
spec=[]
def save(name,nodes,initializers=()):
    g=helper.make_graph(nodes,name,ins,out,initializer=list(initializers));m=helper.make_model(g,opset_imports=[helper.make_opsetid("",13)],ir_version=8)
    onnx.checker.check_model(m);p=root/(name+".onnx");onnx.save(m,str(p));spec.append({"name":name,"file":p.name,"nodes":len(nodes),"sha256":sha(p)})
save("original",[helper.make_node("MatMul",["A","B"],["Y"])])
save("matmul64",[helper.make_node("Cast",["A"],["A64"],to=TensorProto.DOUBLE),helper.make_node("Cast",["B"],["B64"],to=TensorProto.DOUBLE),helper.make_node("MatMul",["A64","B64"],["Y64"]),helper.make_node("Cast",["Y64"],["Y"],to=TensorProto.FLOAT)])
nodes=[];weights=[numpy_helper.from_array(np.asarray(0,dtype=np.float32),name="zero")];prev="zero"
for k in range(32):
    p=f"k{k}_";idx=p+"index";weights.append(numpy_helper.from_array(np.asarray([k],dtype=np.int64),name=idx))
    y="Y" if k==31 else p+"sum"
    nodes.extend([helper.make_node("Gather",["A",idx],[p+"a"],axis=-1),helper.make_node("Gather",["B",idx],[p+"b"],axis=-2),helper.make_node("Mul",[p+"a",p+"b"],[p+"product"]),helper.make_node("Add",[prev,p+"product"],[y])]);prev=y
save("sequential32",nodes,weights)
pins={"ort.wasm.min.mjs":"f53ed4792e758e7232f779d479eb8931b97ff3ab2e3b9a33ee00d1251ffdaad6","ort-wasm-simd-threaded.wasm":"207d02be4591c156b0a98f024f3d58005b5b04c92274d759fb390338c63559ea","ort-wasm-simd-threaded.mjs":"745eb7c0ce6f18a6aa521971b2877babc7ffb27eecb58ab3bc6e5ef4692672e8"}
with tarfile.open(package,"r:gz") as t:
    for name,digest in pins.items():
        b=t.extractfile("package/dist/"+name).read();assert hashlib.sha256(b).hexdigest()==digest;(root/name).write_bytes(b)
for name in ("browser.html","browser.mjs"):shutil.copyfile(pathlib.Path(__file__).with_name(name),root/name)
(root/"candidates.json").write_text(json.dumps(spec));(logs/"candidates.json").write_text(json.dumps(spec,indent=2))
manifest={p.name:{"bytes":p.stat().st_size,"sha256":sha(p)} for p in root.iterdir() if p.is_file() and p.name!="manifest.json"}
(root/"manifest.json").write_text(json.dumps(manifest));(logs/"browser-manifest.json").write_text(json.dumps(manifest,indent=2))
print("LUDI_MM37_STAGE "+json.dumps({"probes":len(n),"candidates":spec}),flush=True)
