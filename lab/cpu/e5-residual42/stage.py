"""Round 42: whole-graph exact tensor hash trace on residual cases and controls."""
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
            if n.op_type=="DynamicQuantizeLinear" and k>0:
                vi=helper.make_tensor_value_info(name,dt,[])
            elif "/attention/self/" in n.name and n.op_type in ("Softmax","MatMul","Div"):
                vi=helper.make_tensor_value_info(name,dt,[None]*4)
            else:
                skipped.append({"node":i,"name":name,"kind":n.op_type,"reason":"unknown rank"});continue
        m.graph.output.add().CopyFrom(vi);existing.add(name)
        selected.append({"node":i,"kind":n.op_type,"name":n.name,"output":name,"inputs":list(n.input),"dtype":TensorProto.DataType.Name(dt)})
assert len(selected)>300
onnx.checker.check_model(m);onnx.save(m,str(root/"trace.onnx"))
tokens=json.loads((root/"tokens.json").read_text());ids=[0,34,45,55,98,99,195,203]
byid={f["id"]:f for f in tokens};fixtures=[byid[i] for i in ids]
(root/"probes.json").write_text(json.dumps(fixtures))
spec={"selected":selected,"probes":ids,"residual":[45,55,98,99,195],"controls":[0,34,203],"skipped":skipped,"nodes":len(m.graph.node),"baselineSha256":sha(path),"graphUnchangedExceptOutputs":True}
(root/"trace-spec.json").write_text(json.dumps(spec));(logs/"trace-spec.json").write_text(json.dumps(spec,indent=2))
for f in ("browser.html","browser.mjs"):(root/f).write_bytes(pathlib.Path(__file__).with_name(f).read_bytes())
manifest=json.loads((root/"manifest.json").read_text())
for f in ("model-allattn64.onnx","model-firstsoft64.onnx"):
    (root/f).unlink();manifest.pop(f,None)
for f in ("trace.onnx","trace-spec.json","probes.json","browser.html","browser.mjs"):
    p=root/f;manifest[f]={"bytes":p.stat().st_size,"sha256":sha(p)}
(root/"manifest.json").write_text(json.dumps(manifest));(logs/"browser-manifest.json").write_text(json.dumps(manifest,indent=2))
print("LUDI_RES42_STAGE "+json.dumps({"outputs":len(selected)+1,"skipped":len(skipped),"nodes":len(m.graph.node),"probes":ids,"traceSHA":manifest["trace.onnx"]["sha256"]}),flush=True)
