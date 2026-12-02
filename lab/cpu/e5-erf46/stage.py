"""Round 46: capture actual Erf tensors in all twelve layers."""
import copy,hashlib,json,pathlib,runpy,sys
import onnx
from onnx import helper,TensorProto
root,model,logs,package=map(pathlib.Path,sys.argv[1:])
runpy.run_path(str(pathlib.Path(__file__).parents[1]/"e5-full41"/"stage.py"),run_name="__main__")
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
p=root/"model-allsoft64.onnx";assert sha(p)=="170e00dacc998902fb4275b3917c44827f812f4cc97dcf466db714e706193220"
m=onnx.load(str(p));nodes=list(m.graph.node);spec={"ops":{},"probes":[0,34,45,55,98,99,195,203]}
erfs=[(i,n) for i,n in enumerate(nodes) if n.op_type=="Erf"]
assert len(erfs)==12 and erfs[0][0]==411
for layer,(index,n) in enumerate(erfs):
 key=f"erf{layer}"
 assert f"/encoder/layer.{layer}/" in n.name
 ins=list(n.input);outs=list(n.output)
 assert len(ins)==len(outs)==1
 it=[TensorProto.FLOAT];ir=[[None]*3];ot=[TensorProto.FLOAT];orr=[[None]*3]
 inputs=[helper.make_tensor_value_info(x,t,r) for x,t,r in zip(ins,it,ir)]
 outputs=[helper.make_tensor_value_info(x,t,r) for x,t,r in zip(outs,ot,orr)]
 g=helper.make_graph([copy.deepcopy(n)],key,inputs,outputs)
 sub=helper.make_model(g,opset_imports=list(m.opset_import),ir_version=m.ir_version);onnx.checker.check_model(sub);onnx.save(sub,str(root/(key+".onnx")))
 existing={v.name for v in m.graph.output}
 for v in inputs+outputs:
  if v.name not in existing:m.graph.output.add().CopyFrom(v);existing.add(v.name)
 spec["ops"][key]={"node":index,"inputs":ins,"outputs":outs,"name":n.name,"kind":n.op_type}
onnx.checker.check_model(m);onnx.save(m,str(root/"trace46.onnx"))
tokens=json.loads((root/"tokens.json").read_text());byid={r["id"]:r for r in tokens}
(root/"probes.json").write_text(json.dumps([byid[i] for i in spec["probes"]]))
(root/"trace46-spec.json").write_text(json.dumps(spec));(logs/"trace46-spec.json").write_text(json.dumps(spec,indent=2))
manifest=json.loads((root/"manifest.json").read_text())
for f in ("model-allattn64.onnx","model-firstsoft64.onnx"):
 (root/f).unlink();manifest.pop(f,None)
for f in ("browser.html","browser.mjs"):(root/f).write_bytes(pathlib.Path(__file__).with_name(f).read_bytes())
for f in ("trace46.onnx","probes.json","trace46-spec.json","browser.html","browser.mjs",*(k+".onnx" for k in spec["ops"])):
 q=root/f;manifest[f]={"bytes":q.stat().st_size,"sha256":sha(q)}
(root/"manifest.json").write_text(json.dumps(manifest));(logs/"browser-manifest.json").write_text(json.dumps(manifest,indent=2))
print("LUDI_ERF46_STAGE "+json.dumps(spec),flush=True)
