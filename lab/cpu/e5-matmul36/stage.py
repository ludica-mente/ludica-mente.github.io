"""Round 36: isolate the exact first floating-point attention MatMul."""
import copy,hashlib,json,pathlib,runpy,sys
import onnx
from onnx import helper,TensorProto
root,model,logs,package=map(pathlib.Path,sys.argv[1:])
runpy.run_path(str(pathlib.Path(__file__).parents[1]/"e5-full32"/"stage.py"),run_name="__main__")
p=root/"model-allnorm64.onnx"
with p.open("rb") as f:assert hashlib.file_digest(f,"sha256").hexdigest()=="9e616da3c3c3b18936c406fbee5cb567dc12009df95c310bb01d2a794c01d666"
m=onnx.load(str(p));q=next(n for n in m.graph.node if n.name=="/encoder/layer.0/attention/self/MatMul")
assert q.op_type=="MatMul" and len(q.input)==2 and len(q.output)==1
names={"left":q.input[0],"right":q.input[1],"y":q.output[0]}
def info(name):return helper.make_tensor_value_info(name,TensorProto.FLOAT,[None]*4)
g=helper.make_graph([copy.deepcopy(q)],"matmul36",[info(n) for n in q.input],[info(q.output[0])])
mm=helper.make_model(g,opset_imports=list(m.opset_import),ir_version=m.ir_version)
onnx.checker.check_model(mm);onnx.save(mm,str(root/"matmul36.onnx"))
for n in names.values():
    if n not in [v.name for v in m.graph.output]:m.graph.output.add().CopyFrom(info(n))
onnx.checker.check_model(m);onnx.save(m,str(root/"trace36.onnx"))
tokens=json.loads((root/"tokens.json").read_text());fixtures=[tokens[i] for i in [0,17,34,68,102,136,170,185,203]]
(root/"probes.json").write_text(json.dumps(fixtures))
spec={"names":names,"node":q.name,"probes":[f["id"] for f in fixtures],"reference":"original allnorm64"}
(root/"spec36.json").write_text(json.dumps(spec));(logs/"spec36.json").write_text(json.dumps(spec,indent=2))
for f in ("browser.html","browser.mjs"):(root/f).write_bytes(pathlib.Path(__file__).with_name(f).read_bytes())
manifest=json.loads((root/"manifest.json").read_text())
for name in ("trace36.onnx","matmul36.onnx","probes.json","spec36.json","browser.html","browser.mjs"):
    p=root/name
    with p.open("rb") as f:manifest[name]={"bytes":p.stat().st_size,"sha256":hashlib.file_digest(f,"sha256").hexdigest()}
(root/"manifest.json").write_text(json.dumps(manifest));(logs/"browser-manifest.json").write_text(json.dumps(manifest,indent=2))
print("LUDI_MM36_STAGE "+json.dumps(spec),flush=True)
