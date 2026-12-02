"""Round 33: diagnose the residual numerical drift of the frozen allnorm64 candidate."""
import copy,hashlib,json,pathlib,runpy,sys
import onnx
from onnx import TensorProto
root,model,logs,package=map(pathlib.Path,sys.argv[1:])
runpy.run_path(str(pathlib.Path(__file__).parents[1]/"e5-full32"/"stage.py"),run_name="__main__")
path=root/"model-allnorm64.onnx"
with path.open("rb") as b:assert hashlib.file_digest(b,"sha256").hexdigest()=="9e616da3c3c3b18936c406fbee5cb567dc12009df95c310bb01d2a794c01d666"
m=onnx.load(str(path));inf=onnx.shape_inference.infer_shapes(m,strict_mode=False)
infos={v.name:v for v in list(inf.graph.value_info)+list(inf.graph.output)}
nodes=list(m.graph.node);existing={v.name for v in m.graph.output}
boundary=next(i for i,n in enumerate(nodes) if "/embeddings/LayerNorm/Add_1_output_0" in n.output)
# Dense sampling of first layer after corrected embeddings, plus sparse layer boundaries.
wanted=set(range(boundary,min(boundary+120,len(nodes))))
for i,n in enumerate(nodes):
    if "/LayerNorm/Add_1_output_0" in " ".join(n.output) or n.op_type=="Softmax":
        wanted.add(i)
selected=[]
allowed=(TensorProto.FLOAT,TensorProto.DOUBLE,TensorProto.UINT8,TensorProto.INT8,TensorProto.INT32)
for i in sorted(wanted):
    n=nodes[i]
    if n.op_type=="Constant":continue
    for name in n.output:
        if name in existing or name not in infos:continue
        vi=infos[name]
        if not vi.type.HasField("tensor_type") or not vi.type.tensor_type.HasField("shape"):continue
        dtype=vi.type.tensor_type.elem_type
        if dtype not in allowed:continue
        m.graph.output.add().CopyFrom(vi);existing.add(name)
        selected.append({"node":i,"kind":n.op_type,"name":n.name,"output":name,"dtype":TensorProto.DataType.Name(dtype),"inputs":list(n.input)})
assert selected and len(selected)<=220 and selected[0]["node"]==boundary, (boundary,len(selected))
onnx.checker.check_model(m);onnx.save(m,str(root/"trace.onnx"))
tokens=json.loads((root/"tokens.json").read_text());fixtures=[tokens[i] for i in [0,17,34,68,102,136,170,185,203]]
(root/"probes.json").write_text(json.dumps(fixtures))
spec={"selected":selected,"probes":[f["id"] for f in fixtures],"boundary":boundary,"denseNodes":120,"baselineSha256":"9e616da3c3c3b18936c406fbee5cb567dc12009df95c310bb01d2a794c01d666","graphUnchangedExceptOutputs":True}
(root/"trace-spec.json").write_text(json.dumps(spec));(logs/"trace-spec.json").write_text(json.dumps(spec,indent=2))
for f in ("browser.html","browser.mjs"):(root/f).write_bytes(pathlib.Path(__file__).with_name(f).read_bytes())
manifest=json.loads((root/"manifest.json").read_text())
for f in ("trace.onnx","trace-spec.json","probes.json","browser.html","browser.mjs"):
    p=root/f
    with p.open("rb") as b:manifest[f]={"bytes":p.stat().st_size,"sha256":hashlib.file_digest(b,"sha256").hexdigest()}
(root/"manifest.json").write_text(json.dumps(manifest));(logs/"browser-manifest.json").write_text(json.dumps(manifest,indent=2))
print("LUDI_TRACE33_STAGE "+json.dumps({"outputs":len(selected),"probes":len(fixtures),"boundary":boundary,"traceBytes":manifest["trace.onnx"]["bytes"],"traceSHA":manifest["trace.onnx"]["sha256"]}),flush=True)
