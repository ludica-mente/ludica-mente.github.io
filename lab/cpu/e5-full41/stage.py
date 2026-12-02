"""Round 41: combine frozen LayerNorm/attention MatMul64 with Softmax64."""
import copy,hashlib,json,pathlib,runpy,sys,re
import onnx
from onnx import helper,TensorProto
root,model,logs,package=map(pathlib.Path,sys.argv[1:])
runpy.run_path(str(pathlib.Path(__file__).parents[1]/"e5-full38"/"stage.py"),run_name="__main__")
p=root/"model-allattn64.onnx"
with p.open("rb") as f:assert hashlib.file_digest(f,"sha256").hexdigest()=="9887bea85efbfb5e7f39f7253517d0d3fbd09eaa64e23cdd3d975d6bec58a76f"
m=onnx.load(str(p))
targets=[n for n in m.graph.node if n.op_type=="Softmax"]
assert len(targets)==12 and {n.name for n in targets}=={f"/encoder/layer.{i}/attention/self/Softmax" for i in range(12)},[n.name for n in targets]
inf=onnx.shape_inference.infer_shapes(m,strict_mode=False)
types={x.name:x.type.tensor_type.elem_type for x in list(inf.graph.value_info)+list(inf.graph.input)+list(inf.graph.output) if x.type.HasField("tensor_type")}
for n in targets:
    assert len(n.input)==len(n.output)==1 and all(types.get(x)==TensorProto.FLOAT for x in list(n.input)+list(n.output)),(n.name,[types.get(x) for x in list(n.input)+list(n.output)])
    assert {a.name:helper.get_attribute_value(a) for a in n.attribute}.get("axis",-1) in (-1,3)
variants=[v for v in json.loads((root/"variants38.json").read_text()) if v["name"] in ("original","allattn64")]
for name,selected in [("firstsoft64",{targets[0].name}),("allsoft64",{n.name for n in targets})]:
    assert targets[0].name=="/encoder/layer.0/attention/self/Softmax"
    mm=copy.deepcopy(m);nodes=[];changed=[]
    for i,n in enumerate(mm.graph.node):
        if n.name not in selected:nodes.append(copy.deepcopy(n));continue
        prefix=f"r41_{i}_";x=n.input[0];y=n.output[0]
        op=copy.deepcopy(n);op.input[0]=prefix+"double";op.output[0]=prefix+"out"
        nodes.extend([helper.make_node("Cast",[x],[prefix+"double"],to=TensorProto.DOUBLE),op,helper.make_node("Cast",[prefix+"out"],[y],to=TensorProto.FLOAT)])
        changed.append(n.name)
    assert set(changed)==selected
    assert len(mm.graph.initializer)==len(m.graph.initializer) and all(a.SerializeToString()==b.SerializeToString() for a,b in zip(m.graph.initializer,mm.graph.initializer))
    del mm.graph.node[:];mm.graph.node.extend(nodes)
    onnx.checker.check_model(mm)
    path=root/("model-"+name+".onnx");onnx.save(mm,str(path))
    with path.open("rb") as f:sha=hashlib.file_digest(f,"sha256").hexdigest()
    variants.append({"name":name,"file":path.name,"sha256":sha,"bytes":path.stat().st_size,"softmaxChanged":changed,"attentionMatMulCount":24,"layerNormGroups":25})
(root/"variants41.json").write_text(json.dumps(variants));(logs/"variants41.json").write_text(json.dumps(variants,indent=2))
manifest=json.loads((root/"manifest.json").read_text())
for file in ("model-allnorm64.onnx","model-firstattn64.onnx"):
    (root/file).unlink();manifest.pop(file,None)
for f in ("browser.html","browser.mjs"):(root/f).write_bytes(pathlib.Path(__file__).with_name(f).read_bytes())
for f in ["variants41.json","browser.html","browser.mjs"]+[v["file"] for v in variants]:
    p=root/f
    with p.open("rb") as b:manifest[f]={"bytes":p.stat().st_size,"sha256":hashlib.file_digest(b,"sha256").hexdigest()}
(root/"manifest.json").write_text(json.dumps(manifest));(logs/"browser-manifest.json").write_text(json.dumps(manifest,indent=2))
print("LUDI_FULL41_STAGE "+json.dumps([{"name":v["name"],"softmaxChanged":len(v.get("softmaxChanged",[])),"bytes":v["bytes"],"sha256":v["sha256"]} for v in variants]),flush=True)
