"""Round 45: recover attention ranks and expand exact hash tracing."""
import hashlib,json,pathlib,runpy,sys
import onnx
from onnx import TensorProto,helper
root,model,logs,package=map(pathlib.Path,sys.argv[1:])
runpy.run_path(str(pathlib.Path(__file__).parents[1]/"e5-full41"/"stage.py"),run_name="__main__")
path=root/"model-allsoft64.onnx"
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(path)=="170e00dacc998902fb4275b3917c44827f812f4cc97dcf466db714e706193220"
m=onnx.load(str(path));inf=onnx.shape_inference.infer_shapes(m,strict_mode=False)
infos={v.name:v for v in list(inf.graph.value_info)+list(inf.graph.output)}
# Rank annotations are computed on a separate copy; the original graph is not modified except outputs.
ranks={v.name:len(v.type.tensor_type.shape.dim) for v in list(inf.graph.input)+list(inf.graph.value_info)+list(inf.graph.output) if v.type.HasField("tensor_type") and v.type.tensor_type.HasField("shape")}
ranks.update({v.name:len(v.dims) for v in m.graph.initializer})
recovered={}
for i,n in enumerate(m.graph.node):
    if n.op_type=="Constant":
        for a in n.attribute:
            if a.name=="value":ranks[n.output[0]]=len(a.t.dims)
        continue
    ri=[ranks.get(x) for x in n.input if x]
    attrs={a.name:helper.get_attribute_value(a) for a in n.attribute}
    for j,out in enumerate(n.output):
        if not out or out in ranks:continue
        k=n.op_type;rank=None;reason=None
        if k=="Reshape" and n.name.startswith("/encoder/layer.") and "/attention/self/Reshape" in n.name:
            tail=n.name.rsplit("/",1)[-1]
            assert tail in ("Reshape","Reshape_1","Reshape_2","Reshape_3")
            rank=3 if tail=="Reshape_3" else 4;reason="attention context/head reshape layout"
        elif k=="DynamicQuantizeLinear":
            rank=ri[0] if j==0 else 0;reason="quantization schema"
        elif k in ("Cast","Sqrt","Erf","Softmax","Transpose","Identity","Neg","Abs"):
            rank=ri[0];reason="rank-preserving operator"
        elif k in ("Add","Sub","Mul","Div","Pow","MatMul","MatMulInteger") and ri and all(x is not None for x in ri):
            if k in ("MatMul","MatMulInteger"):
                if ri[0]>=2 and ri[1]>=2:rank=max(ri[0],ri[1])
            else:rank=max(ri)
            reason="broadcast or batched matrix rank"
        elif k in ("ReduceMean","ReduceSum","ReduceMax") and ri and ri[0] is not None and attrs.get("keepdims",1)==1:
            rank=ri[0];reason="keepdims reduction"
        if rank is not None:
            ranks[out]=rank;recovered[out]={"node":i,"rank":rank,"reason":reason}
existing={v.name for v in m.graph.output};selected=[];skipped=[]
allowed=(TensorProto.FLOAT,TensorProto.DOUBLE,TensorProto.UINT8,TensorProto.INT8,TensorProto.INT32,TensorProto.INT64,TensorProto.BOOL)
for i,n in enumerate(m.graph.node):
    if n.op_type=="Constant":continue
    for k,name in enumerate(n.output):
        if not name or name in existing:continue
        vi=infos.get(name)
        if vi is None or not vi.type.HasField("tensor_type"):
            skipped.append({"node":i,"name":name,"kind":n.op_type,"reason":"missing type"});continue
        dt=vi.type.tensor_type.elem_type
        if dt not in allowed:
            skipped.append({"node":i,"name":name,"kind":n.op_type,"reason":"dtype","dtype":dt});continue
        if not vi.type.tensor_type.HasField("shape"):
            if name not in ranks:
                skipped.append({"node":i,"name":name,"kind":n.op_type,"reason":"unknown rank"});continue
            vi=helper.make_tensor_value_info(name,dt,[None]*ranks[name])
        m.graph.output.add().CopyFrom(vi);existing.add(name)
        selected.append({"node":i,"kind":n.op_type,"name":n.name,"output":name,"inputs":list(n.input),"dtype":TensorProto.DataType.Name(dt)})
assert len(selected)>1000, (len(selected),len(skipped))
onnx.checker.check_model(m);onnx.save(m,str(root/"trace.onnx"))
tokens=json.loads((root/"tokens.json").read_text());ids=[0,34,45,55,98,99,195,203]
byid={f["id"]:f for f in tokens};fixtures=[byid[i] for i in ids]
(root/"probes.json").write_text(json.dumps(fixtures))
spec={"selected":selected,"probes":ids,"residual":[45,55,98,99,195],"controls":[0,34,203],"skipped":skipped,"nodes":len(m.graph.node),"baselineSha256":sha(path),"graphUnchangedExceptOutputs":True,"recoveredRanks":recovered,"immutableInputs":sorted({v.name for v in m.graph.initializer}|{v.name for v in m.graph.input}|{x for n in m.graph.node if n.op_type=="Constant" for x in n.output})}
(root/"trace-spec.json").write_text(json.dumps(spec));(logs/"trace-spec.json").write_text(json.dumps(spec,indent=2))
for f in ("browser.html","browser.mjs"):(root/f).write_bytes(pathlib.Path(__file__).with_name(f).read_bytes())
manifest=json.loads((root/"manifest.json").read_text())
for f in ("model-allattn64.onnx","model-firstsoft64.onnx"):
    (root/f).unlink();manifest.pop(f,None)
for f in ("trace.onnx","trace-spec.json","probes.json","browser.html","browser.mjs"):
    p=root/f;manifest[f]={"bytes":p.stat().st_size,"sha256":sha(p)}
(root/"manifest.json").write_text(json.dumps(manifest));(logs/"browser-manifest.json").write_text(json.dumps(manifest,indent=2))
print("LUDI_TRACE45_STAGE "+json.dumps({"outputs":len(selected)+1,"skipped":len(skipped),"nodes":len(m.graph.node),"probes":ids,"traceSHA":manifest["trace.onnx"]["sha256"]}),flush=True)
