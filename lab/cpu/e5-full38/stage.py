"""Round 38: combine the frozen LayerNorm correction and attention MatMul64."""
import copy,hashlib,json,pathlib,runpy,sys,re
import onnx
from onnx import helper,TensorProto
root,model,logs,package=map(pathlib.Path,sys.argv[1:])
runpy.run_path(str(pathlib.Path(__file__).parents[1]/"e5-full32"/"stage.py"),run_name="__main__")
p=root/"model-allnorm64.onnx"
with p.open("rb") as f:assert hashlib.file_digest(f,"sha256").hexdigest()=="9e616da3c3c3b18936c406fbee5cb567dc12009df95c310bb01d2a794c01d666"
m=onnx.load(str(p))
targets=[n for n in m.graph.node if n.op_type=="MatMul" and re.fullmatch(r"/encoder/layer\.\d+/attention/self/MatMul(_1)?",n.name)]
assert len(targets)==24, [n.name for n in targets]
assert {n.name for n in targets}=={f"/encoder/layer.{i}/attention/self/MatMul{s}" for i in range(12) for s in ("","_1")}
inf=onnx.shape_inference.infer_shapes(m,strict_mode=False)
types={x.name:x.type.tensor_type.elem_type for x in list(inf.graph.value_info)+list(inf.graph.input)+list(inf.graph.output) if x.type.HasField("tensor_type")}
# Shape inference may omit rank, but both inputs and output must be known float32.
for n in targets:assert len(n.input)==2 and len(n.output)==1 and all(types.get(x)==TensorProto.FLOAT for x in list(n.input)+list(n.output)),(n.name,[types.get(x) for x in list(n.input)+list(n.output)])
variants=json.loads((root/"variants32.json").read_text())
variants=[v for v in variants if v["name"] in ("original","allnorm64")]
for name,selected in [("firstattn64",{n.name for n in targets if n.name.startswith("/encoder/layer.0/")}),("allattn64",{n.name for n in targets})]:
    mm=copy.deepcopy(m);nodes=[];changed=[]
    for i,n in enumerate(mm.graph.node):
        if n.name not in selected:nodes.append(copy.deepcopy(n));continue
        assert n.op_type=="MatMul"
        prefix=f"r38_{i}_"
        a,b=n.input;y=n.output[0]
        nodes.extend([helper.make_node("Cast",[a],[prefix+"a"],to=TensorProto.DOUBLE),helper.make_node("Cast",[b],[prefix+"b"],to=TensorProto.DOUBLE),helper.make_node("MatMul",[prefix+"a",prefix+"b"],[prefix+"y"],name=n.name),helper.make_node("Cast",[prefix+"y"],[y],to=TensorProto.FLOAT)])
        changed.append(n.name)
    assert set(changed)==selected
    assert len(mm.graph.initializer)==len(m.graph.initializer) and all(a.SerializeToString()==b.SerializeToString() for a,b in zip(m.graph.initializer,mm.graph.initializer))
    del mm.graph.node[:];mm.graph.node.extend(nodes)
    onnx.checker.check_model(mm)
    path=root/("model-"+name+".onnx");onnx.save(mm,str(path))
    with path.open("rb") as f:sha=hashlib.file_digest(f,"sha256").hexdigest()
    variants.append({"name":name,"file":path.name,"sha256":sha,"bytes":path.stat().st_size,"attentionChanged":changed,"layerNormGroups":25})
(root/"variants38.json").write_text(json.dumps(variants));(logs/"variants38.json").write_text(json.dumps(variants,indent=2))
# Keep only the relevant variants for this experiment.
(root/"model-embedding64.onnx").unlink()
for f in ("browser.html","browser.mjs"):(root/f).write_bytes(pathlib.Path(__file__).with_name(f).read_bytes())
manifest=json.loads((root/"manifest.json").read_text());manifest.pop("model-embedding64.onnx",None)
for f in ["variants38.json","browser.html","browser.mjs"]+[v["file"] for v in variants]:
    p=root/f
    with p.open("rb") as b:manifest[f]={"bytes":p.stat().st_size,"sha256":hashlib.file_digest(b,"sha256").hexdigest()}
(root/"manifest.json").write_text(json.dumps(manifest));(logs/"browser-manifest.json").write_text(json.dumps(manifest,indent=2))
print("LUDI_FULL38_STAGE "+json.dumps([{"name":v["name"],"attentionChanged":len(v.get("attentionChanged",[])),"bytes":v["bytes"],"sha256":v["sha256"]} for v in variants]),flush=True)
