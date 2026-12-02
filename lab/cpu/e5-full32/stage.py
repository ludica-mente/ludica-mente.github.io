import copy,hashlib,json,pathlib,runpy,sys
import onnx
from onnx import helper,TensorProto
root,model,logs,package=map(pathlib.Path,sys.argv[1:])
runpy.run_path(str(pathlib.Path(__file__).parents[1]/"e5-parity"/"stage.py"),run_name="__main__")
m=onnx.load(str(root/"model.onnx"))
assert all(n.op_type not in ("LayerNormalization","SimplifiedLayerNormalization") for n in m.graph.node)
groups={}
for n in m.graph.node:
    if "/LayerNorm/" in n.name and n.op_type in ("ReduceMean","Sqrt"):
        groups.setdefault(n.name.rsplit("/",1)[0],[]).append(n)
assert "/embeddings/LayerNorm" in groups and len(groups)==25, list(groups)
assert all([n.op_type for n in ns]==["ReduceMean","ReduceMean","Sqrt"] for ns in groups.values())
variants=[]
for name,selected in [("original",set()),("embedding64",{"/embeddings/LayerNorm"}),("allnorm64",set(groups))]:
    mm=copy.deepcopy(m);nodes=[];changed=[]
    for i,n in enumerate(mm.graph.node):
        if n.name.rsplit("/",1)[0] not in selected or n.op_type not in ("ReduceMean","Sqrt"):
            nodes.append(copy.deepcopy(n));continue
        assert len(n.output)==1 and len(n.input)==1
        p="r32_"+str(i)+"_";x=n.input[0];y=n.output[0]
        nodes.append(helper.make_node("Cast",[x],[p+"double"],to=TensorProto.DOUBLE))
        op=copy.deepcopy(n);op.input[0]=p+"double";op.output[0]=p+"out";nodes.append(op)
        nodes.append(helper.make_node("Cast",[p+"out"],[y],to=TensorProto.FLOAT));changed.append(n.name)
    assert len(changed)==len(selected)*3
    assert all(a.SerializeToString()==b.SerializeToString() for a,b in zip(m.graph.initializer,mm.graph.initializer))
    del mm.graph.node[:];mm.graph.node.extend(nodes)
    onnx.checker.check_model(mm)
    path=root/("model-"+name+".onnx")
    if name=="original":path=root/"model.onnx"
    else:onnx.save(mm,str(path))
    with path.open("rb") as f:sha=hashlib.file_digest(f,"sha256").hexdigest()
    variants.append({"name":name,"file":path.name,"sha256":sha,"bytes":path.stat().st_size,"groups":sorted(selected),"changed":changed})
(root/"variants32.json").write_text(json.dumps(variants));(logs/"variants32.json").write_text(json.dumps(variants,indent=2))
for f in ("browser.html","browser.mjs"):(root/f).write_bytes(pathlib.Path(__file__).with_name(f).read_bytes())
manifest=json.loads((root/"manifest.json").read_text())
for f in ["variants32.json","browser.html","browser.mjs"]+[x["file"] for x in variants]:
    p=root/f
    with p.open("rb") as b:manifest[f]={"bytes":p.stat().st_size,"sha256":hashlib.file_digest(b,"sha256").hexdigest()}
(root/"manifest.json").write_text(json.dumps(manifest));(logs/"browser-manifest.json").write_text(json.dumps(manifest,indent=2))
print("LUDI_FULL32_STAGE "+json.dumps([{"name":v["name"],"groups":len(v["groups"]),"changed":len(v["changed"]),"bytes":v["bytes"],"sha256":v["sha256"]} for v in variants]),flush=True)
