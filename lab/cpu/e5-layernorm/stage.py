"""Round 30: exact original LayerNorm operators, no weight changes."""
import copy,hashlib,json,pathlib,runpy,sys
import onnx
from onnx import helper,TensorProto
root,model,logs,package=map(pathlib.Path,sys.argv[1:])
runpy.run_path(str(pathlib.Path(__file__).parents[1]/"e5-normalize"/"stage.py"),run_name="__main__")
m=onnx.load(str(root/"norm29.onnx"))
inf=onnx.shape_inference.infer_shapes(m,strict_mode=True)
infos={v.name:v for v in list(inf.graph.value_info)+list(inf.graph.input)+list(inf.graph.output)}
init={v.name:v for v in m.graph.initializer}
const={o:n for n in m.graph.node if n.op_type=="Constant" for o in n.output}
nodes=[n for n in m.graph.node if n.op_type!="Constant"]
assert [n.op_type for n in nodes]==["ReduceMean","Sub","Pow","ReduceMean","Add","Sqrt","Div","Mul","Add"]
boundary=m.graph.input[0].name
def save(name,ns,ins,outs,weights=()):
    g=helper.make_graph(list(ns),name,[copy.deepcopy(infos[x]) for x in ins],[copy.deepcopy(infos[x]) for x in outs],initializer=list(weights))
    mm=helper.make_model(g,opset_imports=list(m.opset_import),ir_version=m.ir_version)
    onnx.checker.check_model(mm);onnx.save(mm,str(root/(name+".onnx")))
spec=[]
for i,n in enumerate(nodes):
    ins=[x for x in n.input if x and x not in init and x not in const]
    cn=[copy.deepcopy(const[x]) for x in n.input if x in const]
    ws=[copy.deepcopy(init[x]) for x in n.input if x in init]
    key=n.name.rsplit("/",1)[-1]
    assert len(n.output)==1
    save("op"+str(i),cn+[copy.deepcopy(n)],ins,list(n.output),ws)
    spec.append({"key":key,"op":n.op_type,"file":"op"+str(i)+".onnx","inputs":ins,"output":n.output[0]})
save("norm30",m.graph.node,[boundary],[n.output[0] for n in nodes],m.graph.initializer)
# Frozen inputs from the previous run, independently verify against both archived copies.
prior=pathlib.Path(__import__("os").environ["RUNNER_TEMP"])/"ludi-round29"
n=json.loads((prior/"native-norm.json").read_text())
w=json.loads((prior/"web-norm.json").read_text())["rows"]
assert [r["id"] for r in n]==[r["id"] for r in w]==[0,17,34,68,102,136,170,185,203]
assert all(a["input"]==b["input"] for a,b in zip(n,w))
fixtures=[{"id":r["id"],"input":r["input"]} for r in n]
(root/"inputs30.json").write_text(json.dumps(fixtures))
# Keep archived expected outputs in logs only, not served to browser.
(logs/"round29-reference.json").write_text(json.dumps([{"id":a["id"],"native":a["source"],"web":b["source"]} for a,b in zip(n,w)]))
(root/"ops30.json").write_text(json.dumps({"boundary":boundary,"ops":spec}))
(logs/"ops30.json").write_text((root/"ops30.json").read_text())
for f in ("browser.html","browser.mjs"):(root/f).write_bytes(pathlib.Path(__file__).with_name(f).read_bytes())
manifest=json.loads((root/"manifest.json").read_text())
for name in ["norm30.onnx","inputs30.json","ops30.json","browser.html","browser.mjs"]+[s["file"] for s in spec]:
    p=root/name
    with p.open("rb") as f:manifest[name]={"bytes":p.stat().st_size,"sha256":hashlib.file_digest(f,"sha256").hexdigest()}
(root/"manifest.json").write_text(json.dumps(manifest));(logs/"browser-manifest.json").write_text(json.dumps(manifest,indent=2))
print("LUDI_LN30_STAGE "+json.dumps({"ops":spec,"probes":len(fixtures),"inputSHA":manifest["inputs30.json"]["sha256"]}),flush=True)
