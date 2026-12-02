"""Round 44: capture and cross replay first observed float32 residual boundaries."""
import copy,hashlib,json,pathlib,runpy,sys
import onnx
from onnx import helper,TensorProto
root,model,logs,package=map(pathlib.Path,sys.argv[1:])
runpy.run_path(str(pathlib.Path(__file__).parents[1]/"e5-full41"/"stage.py"),run_name="__main__")
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
p=root/"model-allsoft64.onnx";assert sha(p)=="170e00dacc998902fb4275b3917c44827f812f4cc97dcf466db714e706193220"
m=onnx.load(str(p));nodes=list(m.graph.node);spec={"ops":{},"probes":[0,34,45,55,98,99,195,203]}
for key,index in [("quant8",1397),("quant10",1615),("quant11",1735),("div11",1684)]:
 n=nodes[index];ins=list(n.input);outs=list(n.output)
 if key.startswith("quant"):
  assert n.op_type=="DynamicQuantizeLinear" and len(ins)==1 and len(outs)==3
  it=[TensorProto.FLOAT];ir=[[None]*3];ot=[TensorProto.UINT8,TensorProto.FLOAT,TensorProto.UINT8];orr=[[None]*3,[],[]]
 else:
  assert n.op_type=="Div" and len(ins)==2 and len(outs)==1
  c=next(q for q in nodes if ins[1] in q.output)
  assert c.op_type=="Constant"
  value=helper.get_attribute_value(c.attribute[0]);assert value.data_type==TensorProto.FLOAT
  it=[TensorProto.FLOAT,TensorProto.FLOAT];ir=[[None]*4,list(value.dims)];ot=[TensorProto.FLOAT];orr=[[None]*4]
 inputs=[helper.make_tensor_value_info(x,t,r) for x,t,r in zip(ins,it,ir)]
 outputs=[helper.make_tensor_value_info(x,t,r) for x,t,r in zip(outs,ot,orr)]
 g=helper.make_graph([copy.deepcopy(n)],key,inputs,outputs)
 sub=helper.make_model(g,opset_imports=list(m.opset_import),ir_version=m.ir_version);onnx.checker.check_model(sub);onnx.save(sub,str(root/(key+".onnx")))
 existing={v.name for v in m.graph.output}
 for v in inputs+outputs:
  if v.name not in existing:m.graph.output.add().CopyFrom(v);existing.add(v.name)
 spec["ops"][key]={"node":index,"inputs":ins,"outputs":outs,"name":n.name,"kind":n.op_type}
onnx.checker.check_model(m);onnx.save(m,str(root/"trace44.onnx"))
tokens=json.loads((root/"tokens.json").read_text());byid={r["id"]:r for r in tokens}
(root/"probes.json").write_text(json.dumps([byid[i] for i in spec["probes"]]))
(root/"trace44-spec.json").write_text(json.dumps(spec));(logs/"trace44-spec.json").write_text(json.dumps(spec,indent=2))
manifest=json.loads((root/"manifest.json").read_text())
for f in ("model-allattn64.onnx","model-firstsoft64.onnx"):
 (root/f).unlink();manifest.pop(f,None)
for f in ("browser.html","browser.mjs"):(root/f).write_bytes(pathlib.Path(__file__).with_name(f).read_bytes())
for f in ("trace44.onnx","quant8.onnx","quant10.onnx","quant11.onnx","div11.onnx","probes.json","trace44-spec.json","browser.html","browser.mjs"):
 q=root/f;manifest[f]={"bytes":q.stat().st_size,"sha256":sha(q)}
(root/"manifest.json").write_text(json.dumps(manifest));(logs/"browser-manifest.json").write_text(json.dumps(manifest,indent=2))
print("LUDI_Q44_STAGE "+json.dumps(spec),flush=True)
