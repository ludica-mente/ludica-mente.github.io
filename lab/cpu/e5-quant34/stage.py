"""Round 34: isolate the first sampled residual quantization in allnorm64."""
import copy,hashlib,json,pathlib,runpy,sys
import onnx
from onnx import helper,TensorProto
root,model,logs,package=map(pathlib.Path,sys.argv[1:])
runpy.run_path(str(pathlib.Path(__file__).parents[1]/"e5-full32"/"stage.py"),run_name="__main__")
p=root/"model-allnorm64.onnx"
with p.open("rb") as f:assert hashlib.file_digest(f,"sha256").hexdigest()=="9e616da3c3c3b18936c406fbee5cb567dc12009df95c310bb01d2a794c01d666"
m=onnx.load(str(p));inf=onnx.shape_inference.infer_shapes(m,strict_mode=False)
infos={v.name:v for v in list(inf.graph.value_info)+list(inf.graph.input)+list(inf.graph.output)}
q=next(n for n in m.graph.node if n.name=="/encoder/layer.0/attention/self/Reshape_3_output_0_QuantizeLinear")
assert q.op_type=="DynamicQuantizeLinear" and len(q.input)==1 and len(q.output)==3
source=q.input[0];producer=next(n for n in m.graph.node if source in n.output)
assert producer.op_type=="Reshape"
def info(name,typ):
    if name in infos and infos[name].type.tensor_type.HasField("shape"):return copy.deepcopy(infos[name])
    # BERT context reshape: input [batch, sequence, heads, head_dim], output [batch, sequence, hidden].
    # Preserve scalar scale/zero point, and leave unknown dimensions symbolic.
    shape=[] if name in q.output[1:] else ([None]*4 if name==producer.input[0] else [None]*3)
    return helper.make_tensor_value_info(name,typ,shape)
names={"input":producer.input[0],"source":source,"a":q.output[0],"scale":q.output[1],"az":q.output[2]}
types={"input":TensorProto.FLOAT,"source":TensorProto.FLOAT,"a":TensorProto.UINT8,"scale":TensorProto.FLOAT,"az":TensorProto.UINT8}
# Only the quantizer is isolated; upstream input is captured for diagnosis.
g=helper.make_graph([copy.deepcopy(q)],"quant34",[info(source,TensorProto.FLOAT)],[info(names[k],types[k]) for k in ("a","scale","az")])
mm=helper.make_model(g,opset_imports=list(m.opset_import),ir_version=m.ir_version)
onnx.checker.check_model(mm);onnx.save(mm,str(root/"quant29.onnx"))
for k,n in names.items():
    if n not in [v.name for v in m.graph.output]:m.graph.output.add().CopyFrom(info(n,types[k]))
onnx.checker.check_model(m);onnx.save(m,str(root/"trace29.onnx"))
tokens=json.loads((root/"tokens.json").read_text());fixtures=[tokens[i] for i in [0,17,34,68,102,136,170,185,203]]
(root/"probes.json").write_text(json.dumps(fixtures))
spec={"names":names,"quantizer":q.name,"producer":producer.name,"producerType":producer.op_type,"probes":[f["id"] for f in fixtures]}
(root/"norm-spec.json").write_text(json.dumps(spec));(logs/"norm-spec.json").write_text(json.dumps(spec,indent=2))
for f in ("browser.html","browser.mjs"):(root/f).write_bytes(pathlib.Path(__file__).with_name(f).read_bytes())
manifest=json.loads((root/"manifest.json").read_text())
for name in ("trace29.onnx","quant29.onnx","probes.json","norm-spec.json","browser.html","browser.mjs"):
    p=root/name
    with p.open("rb") as f:manifest[name]={"bytes":p.stat().st_size,"sha256":hashlib.file_digest(f,"sha256").hexdigest()}
(root/"manifest.json").write_text(json.dumps(manifest));(logs/"browser-manifest.json").write_text(json.dumps(manifest,indent=2))
print("LUDI_QUANT34_STAGE "+json.dumps(spec),flush=True)
