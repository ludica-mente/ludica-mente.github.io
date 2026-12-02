"""Round 43: capture and cross-replay DOUBLE operators, including their FP32 casts."""
import copy,hashlib,json,pathlib,runpy,sys
import onnx
from onnx import helper,TensorProto
root,model,logs,package=map(pathlib.Path,sys.argv[1:])
runpy.run_path(str(pathlib.Path(__file__).parents[1]/"e5-full41"/"stage.py"),run_name="__main__")
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
p=root/"model-allsoft64.onnx";assert sha(p)=="170e00dacc998902fb4275b3917c44827f812f4cc97dcf466db714e706193220"
m=onnx.load(str(p));nodes=list(m.graph.node);spec={"ops":{},"probes":[0,34,45,55,98,99,195,203]}
for key,index,kind,rank in [("mean",308,"ReduceMean",3),("matmul",362,"MatMul",4)]:
 n=nodes[index];assert n.op_type==kind and len(n.output)==1
 assert len(n.input)==(1 if key=="mean" else 2)
 casts=[q for q in nodes if q.op_type=="Cast" and list(q.input)==list(n.output)]
 assert len(casts)==1 and helper.get_attribute_value(casts[0].attribute[0])==TensorProto.FLOAT
 cast=casts[0];ins=list(n.input);out=n.output[0];rounded=cast.output[0]
 info=lambda name,dt:helper.make_tensor_value_info(name,dt,[None]*rank)
 inputs=[info(x,TensorProto.DOUBLE) for x in ins];outputs=[info(out,TensorProto.DOUBLE),info(rounded,TensorProto.FLOAT)]
 g=helper.make_graph([copy.deepcopy(n),copy.deepcopy(cast)],key,inputs,outputs)
 sub=helper.make_model(g,opset_imports=list(m.opset_import),ir_version=m.ir_version);onnx.checker.check_model(sub);onnx.save(sub,str(root/(key+".onnx")))
 for v in inputs+outputs:m.graph.output.add().CopyFrom(v)
 spec["ops"][key]={"node":index,"inputs":ins,"output":out,"rounded":rounded,"name":n.name,"attrs":{a.name:helper.get_attribute_value(a) for a in n.attribute}}
onnx.checker.check_model(m);onnx.save(m,str(root/"trace43.onnx"))
tokens=json.loads((root/"tokens.json").read_text());byid={r["id"]:r for r in tokens}
(root/"probes.json").write_text(json.dumps([byid[i] for i in spec["probes"]]))
(root/"trace43-spec.json").write_text(json.dumps(spec));(logs/"trace43-spec.json").write_text(json.dumps(spec,indent=2))
manifest=json.loads((root/"manifest.json").read_text())
for f in ("model-allattn64.onnx","model-firstsoft64.onnx"):
 (root/f).unlink();manifest.pop(f,None)
for f in ("browser.html","browser.mjs"):(root/f).write_bytes(pathlib.Path(__file__).with_name(f).read_bytes())
for f in ("trace43.onnx","mean.onnx","matmul.onnx","probes.json","trace43-spec.json","browser.html","browser.mjs"):
 q=root/f;manifest[f]={"bytes":q.stat().st_size,"sha256":sha(q)}
(root/"manifest.json").write_text(json.dumps(manifest));(logs/"browser-manifest.json").write_text(json.dumps(manifest,indent=2))
print("LUDI_DBL43_STAGE "+json.dumps(spec),flush=True)
