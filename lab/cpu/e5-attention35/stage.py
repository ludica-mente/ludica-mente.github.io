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
# Capture every numeric activation in the attention prefix whose type and rank can be established.
end=next(i for i,n in enumerate(nodes) if n.name=="/encoder/layer.0/attention/self/Reshape_3_output_0_QuantizeLinear")
assert end>boundary
selected=[];skipped=[]
allowed=(TensorProto.FLOAT,TensorProto.DOUBLE,TensorProto.UINT8,TensorProto.INT8,TensorProto.INT32)
for i in range(boundary,end+1):
    n=nodes[i]
    if n.op_type=="Constant":continue
    for name in n.output:
        if name in existing:continue
        vi=infos.get(name)
        if vi is None or not vi.type.HasField("tensor_type"):
            skipped.append({"node":i,"name":name,"reason":"missing tensor type"});continue
        dtype=vi.type.tensor_type.elem_type
        if dtype not in allowed:
            skipped.append({"node":i,"name":name,"reason":"non-target dtype","dtype":dtype});continue
        if not vi.type.tensor_type.HasField("shape"):
            # Attention ranks are established for the specific tensors already captured in round 34.
            if name=="/encoder/layer.0/attention/self/Transpose_3_output_0":
                vi=onnx.helper.make_tensor_value_info(name,dtype,[None]*4)
            elif name in ("/encoder/layer.0/attention/self/Reshape_3_output_0","/encoder/layer.0/attention/self/Reshape_3_output_0_quantized"):
                vi=onnx.helper.make_tensor_value_info(name,dtype,[None]*3)
            elif n.op_type=="DynamicQuantizeLinear" and name in list(n.output)[1:]:
                vi=onnx.helper.make_tensor_value_info(name,dtype,[])
            elif n.op_type in ("Softmax","MatMul","Div") and "/attention/self/" in name:
                vi=onnx.helper.make_tensor_value_info(name,dtype,[None]*4)
            else:
                skipped.append({"node":i,"name":name,"reason":"unknown rank"});continue
        m.graph.output.add().CopyFrom(vi);existing.add(name)
        selected.append({"node":i,"kind":n.op_type,"name":n.name,"output":name,"dtype":TensorProto.DataType.Name(dtype),"inputs":list(n.input)})
assert selected and selected[0]["node"]==boundary
assert all(x in existing for x in ["/encoder/layer.0/attention/self/Transpose_3_output_0","/encoder/layer.0/attention/self/Reshape_3_output_0"])
onnx.checker.check_model(m);onnx.save(m,str(root/"trace.onnx"))
tokens=json.loads((root/"tokens.json").read_text());fixtures=[tokens[i] for i in [0,17,34,68,102,136,170,185,203]]
(root/"probes.json").write_text(json.dumps(fixtures))
spec={"selected":selected,"probes":[f["id"] for f in fixtures],"boundary":boundary,"denseNodes":end-boundary+1,"skipped":skipped,"baselineSha256":"9e616da3c3c3b18936c406fbee5cb567dc12009df95c310bb01d2a794c01d666","graphUnchangedExceptOutputs":True}
(root/"trace-spec.json").write_text(json.dumps(spec));(logs/"trace-spec.json").write_text(json.dumps(spec,indent=2))
for f in ("browser.html","browser.mjs"):(root/f).write_bytes(pathlib.Path(__file__).with_name(f).read_bytes())
manifest=json.loads((root/"manifest.json").read_text())
for f in ("trace.onnx","trace-spec.json","probes.json","browser.html","browser.mjs"):
    p=root/f
    with p.open("rb") as b:manifest[f]={"bytes":p.stat().st_size,"sha256":hashlib.file_digest(b,"sha256").hexdigest()}
(root/"manifest.json").write_text(json.dumps(manifest));(logs/"browser-manifest.json").write_text(json.dumps(manifest,indent=2))
print("LUDI_ATTN35_STAGE "+json.dumps({"outputs":len(selected),"probes":len(fixtures),"boundary":boundary,"traceBytes":manifest["trace.onnx"]["bytes"],"traceSHA":manifest["trace.onnx"]["sha256"]}),flush=True)
