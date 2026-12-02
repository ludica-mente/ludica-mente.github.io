"""Diagnostic only: isolate the original LayerNorm subgraph and DynamicQuantizeLinear."""
import copy, hashlib, json, pathlib, runpy, sys
import onnx
from onnx import TensorProto, helper, numpy_helper
root,model,logs,package=map(pathlib.Path,sys.argv[1:])
# Round 28 staging verifies the original encoder, weights, tokenizer fixtures and runtime.
runpy.run_path(str(pathlib.Path(__file__).parents[1]/"e5-kernel"/"stage.py"),run_name="__main__")
m=onnx.load(str(root/"model.onnx"))
inf=onnx.shape_inference.infer_shapes(m,strict_mode=False)
infos={v.name:v for v in list(inf.graph.value_info)+list(inf.graph.input)+list(inf.graph.output)}
init={v.name:v for v in m.graph.initializer}
prod={o:n for n in m.graph.node for o in n.output}
q=next(n for n in m.graph.node if "/embeddings/LayerNorm/Add_1_output_0_quantized" in n.output)
assert q.op_type=="DynamicQuantizeLinear"
source=q.input[0]; prefix="/embeddings/LayerNorm/"
selected=set(); external=set(); weights=set()
def visit(name):
    if not name:return
    if name in init:weights.add(name);return
    n=prod.get(name)
    if n is None or not (n.name.startswith(prefix) or any(o.startswith(prefix) for o in n.output)):
        external.add(name);return
    key=n.output[0]
    if key in selected:return
    selected.add(key)
    for i in n.input:visit(i)
visit(source)
nodes=[copy.deepcopy(n) for n in m.graph.node if n.output[0] in selected]
assert len(external)==1 and len(nodes)>=3, (external,[n.op_type for n in nodes])
boundary=next(iter(external))
def info(name,typ=None):
    if name in infos:return copy.deepcopy(infos[name])
    assert typ is not None,name
    return helper.make_tensor_value_info(name,typ,[1,None,384])
sourceinfo=info(source,TensorProto.FLOAT)
boundaryinfo=info(boundary,TensorProto.FLOAT)
assert boundaryinfo.type.tensor_type.elem_type==TensorProto.FLOAT
def save(name,nodes,inputs,outputs,initializers=()):
    g=helper.make_graph(nodes,name,inputs,outputs,initializer=list(initializers))
    mm=helper.make_model(g,opset_imports=list(m.opset_import),ir_version=m.ir_version)
    onnx.checker.check_model(mm);onnx.save(mm,str(root/(name+".onnx")))
save("norm29",nodes,[boundaryinfo],[sourceinfo],[copy.deepcopy(init[x]) for x in sorted(weights)])
save("quant29",[copy.deepcopy(q)],[sourceinfo],[info(x) for x in q.output])
names={"input":boundary,"source":source,"a":q.output[0],"scale":q.output[1],"az":q.output[2]}
# Capture actual inputs/outputs of the full, unchanged graph.
for k,n in names.items():
    if n not in [v.name for v in m.graph.output]:m.graph.output.add().CopyFrom(info(n,TensorProto.FLOAT if k in ("input","source") else None))
onnx.checker.check_model(m);onnx.save(m,str(root/"trace29.onnx"))
spec={"names":names,"normNodes":[{"name":n.name,"op":n.op_type,"inputs":list(n.input),"outputs":list(n.output)} for n in nodes],"initializers":[{"name":x,"shape":list(numpy_helper.to_array(init[x]).shape),"sha256":hashlib.sha256(numpy_helper.to_array(init[x]).tobytes()).hexdigest()} for x in sorted(weights)]}
(root/"norm-spec.json").write_text(json.dumps(spec));(logs/"norm-spec.json").write_text(json.dumps(spec,indent=2))
for n in ("browser.html","browser.mjs"):
    (root/n).write_bytes(pathlib.Path(__file__).with_name(n).read_bytes())
manifest=json.loads((root/"manifest.json").read_text())
for name in ("norm29.onnx","quant29.onnx","trace29.onnx","norm-spec.json","browser.html","browser.mjs"):
    p=root/name
    with p.open("rb") as f:manifest[name]={"bytes":p.stat().st_size,"sha256":hashlib.file_digest(f,"sha256").hexdigest()}
(root/"manifest.json").write_text(json.dumps(manifest));(logs/"browser-manifest.json").write_text(json.dumps(manifest,indent=2))
print("LUDI_NORM29_STAGE "+json.dumps(spec),flush=True)
