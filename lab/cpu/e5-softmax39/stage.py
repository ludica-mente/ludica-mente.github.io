"""Round 39: trace corrected attention and isolate first Softmax."""
import copy,hashlib,json,pathlib,runpy,sys
import onnx
from onnx import TensorProto
root,model,logs,package=map(pathlib.Path,sys.argv[1:])
runpy.run_path(str(pathlib.Path(__file__).parents[1]/"e5-full38"/"stage.py"),run_name="__main__")
path=root/"model-allattn64.onnx"
with path.open("rb") as b:assert hashlib.file_digest(b,"sha256").hexdigest()=="9887bea85efbfb5e7f39f7253517d0d3fbd09eaa64e23cdd3d975d6bec58a76f"
m=onnx.load(str(path));inf=onnx.shape_inference.infer_shapes(m,strict_mode=False)
infos={v.name:v for v in list(inf.graph.value_info)+list(inf.graph.output)}
nodes=list(m.graph.node);existing={v.name for v in m.graph.output}
boundary=next(i for i,n in enumerate(nodes) if "/embeddings/LayerNorm/Add_1_output_0" in n.output)
# Capture every numeric activation in the attention prefix whose type and rank can be established.
end=next(i for i,n in enumerate(nodes) if n.name=="/encoder/layer.0/attention/self/Reshape_3_output_0_QuantizeLinear")
assert end>boundary
soft=next(n for n in nodes[boundary:end+1] if n.op_type=="Softmax")
assert len(soft.input)==len(soft.output)==1
softin,softout=soft.input[0],soft.output[0]
attrs={a.name:onnx.helper.get_attribute_value(a) for a in soft.attribute}
assert attrs.get("axis",-1) in (-1,3),attrs
required={softin,softout}
selected=[];skipped=[]
allowed=(TensorProto.FLOAT,TensorProto.DOUBLE,TensorProto.UINT8,TensorProto.INT8,TensorProto.INT32)
for i in range(boundary,end+1):
    n=nodes[i]
    if n.op_type=="Constant":continue
    for name in n.output:
        if name in existing:continue
        vi=infos.get(name)
        if name in required:
            # Rank four is established by the attention MatMul and Softmax axis.
            if vi is not None and vi.type.HasField("tensor_type"):assert vi.type.tensor_type.elem_type==TensorProto.FLOAT
            vi=onnx.helper.make_tensor_value_info(name,TensorProto.FLOAT,[None]*4)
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
assert required<=existing
g=onnx.helper.make_graph([copy.deepcopy(soft)],"softmax39",[onnx.helper.make_tensor_value_info(softin,TensorProto.FLOAT,[None]*4)],[onnx.helper.make_tensor_value_info(softout,TensorProto.FLOAT,[None]*4)])
sm=onnx.helper.make_model(g,opset_imports=list(m.opset_import),ir_version=m.ir_version)
onnx.checker.check_model(sm);onnx.save(sm,str(root/"softmax39.onnx"))
onnx.checker.check_model(m);onnx.save(m,str(root/"trace.onnx"))
tokens=json.loads((root/"tokens.json").read_text());fixtures=[tokens[i] for i in [0,17,34,68,102,136,170,185,203]]
(root/"probes.json").write_text(json.dumps(fixtures))
spec={"selected":selected,"probes":[f["id"] for f in fixtures],"boundary":boundary,"denseNodes":end-boundary+1,"skipped":skipped,"baselineSha256":"9887bea85efbfb5e7f39f7253517d0d3fbd09eaa64e23cdd3d975d6bec58a76f","graphUnchangedExceptOutputs":True,"softmax":{"input":softin,"output":softout,"node":soft.name,"axis":attrs.get("axis",-1)}}
(root/"trace-spec.json").write_text(json.dumps(spec));(logs/"trace-spec.json").write_text(json.dumps(spec,indent=2))
for f in ("browser.html","browser.mjs"):(root/f).write_bytes(pathlib.Path(__file__).with_name(f).read_bytes())
manifest=json.loads((root/"manifest.json").read_text())
for f in ("trace.onnx","softmax39.onnx","trace-spec.json","probes.json","browser.html","browser.mjs"):
    p=root/f
    with p.open("rb") as b:manifest[f]={"bytes":p.stat().st_size,"sha256":hashlib.file_digest(b,"sha256").hexdigest()}
(root/"manifest.json").write_text(json.dumps(manifest));(logs/"browser-manifest.json").write_text(json.dumps(manifest,indent=2))
print("LUDI_SOFT39_STAGE "+json.dumps({"outputs":len(selected),"probes":len(fixtures),"boundary":boundary,"traceBytes":manifest["trace.onnx"]["bytes"],"traceSHA":manifest["trace.onnx"]["sha256"]}),flush=True)
