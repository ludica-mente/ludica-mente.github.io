"""Round 31: frozen deterministic candidates, isolated first LayerNorm."""
import copy,hashlib,json,pathlib,runpy,sys
import onnx,numpy as np
from onnx import helper,TensorProto,numpy_helper
root,model,logs,package=map(pathlib.Path,sys.argv[1:])
runpy.run_path(str(pathlib.Path(__file__).parents[1]/"e5-layernorm"/"stage.py"),run_name="__main__")
m=onnx.load(str(root/"norm29.onnx"))
spec=[]
# The reduction tree is fixed before observing candidate results. 384 -> 192 -> ... -> 3 -> 2 -> 1.
# Preserve the original graph, epsilon, affine parameters and intermediate FP32 rounding.
def candidate(label,mode):
    mm=copy.deepcopy(m);g=mm.graph;nodes=[];extra=[]
    def const(name,value,dtype):
        extra.append(numpy_helper.from_array(np.asarray(value,dtype=dtype),name=name));return name
    for i,n in enumerate(g.node):
        if n.op_type not in ("ReduceMean","Sqrt"):
            nodes.append(copy.deepcopy(n));continue
        p="r31_"+str(i)+"_";x=n.input[0];y=n.output[0]
        if n.op_type=="ReduceMean" and mode=="tree32":
            attrs={a.name:helper.get_attribute_value(a) for a in n.attribute}
            assert attrs.get("axes")==[-1] or attrs.get("axes")==[2],attrs
            assert attrs.get("keepdims",1)==1
            width=384
            while width>1:
                k=p+str(width);pairs=width//2
                even=const(k+"even",np.arange(0,pairs*2,2),np.int64)
                odd=const(k+"odd",np.arange(1,pairs*2,2),np.int64)
                nodes.extend([helper.make_node("Gather",[x,even],[k+"a"],axis=-1),helper.make_node("Gather",[x,odd],[k+"b"],axis=-1),helper.make_node("Add",[k+"a",k+"b"],[k+"sum"])])
                if width%2:
                    last=const(k+"last",[width-1],np.int64)
                    nodes.extend([helper.make_node("Gather",[x,last],[k+"tail"],axis=-1),helper.make_node("Concat",[k+"sum",k+"tail"],[k+"next"],axis=-1)])
                    x=k+"next"
                else:x=k+"sum"
                width=(width+1)//2
            nodes.append(helper.make_node("Div",[x,const(p+"width",384,np.float32)],[y]))
        else:
            nodes.append(helper.make_node("Cast",[x],[p+"double"],to=TensorProto.DOUBLE))
            op=copy.deepcopy(n);op.input[0]=p+"double";op.output[0]=p+"out";nodes.append(op)
            nodes.append(helper.make_node("Cast",[p+"out"],[y],to=TensorProto.FLOAT))
    del g.node[:];g.node.extend(nodes);g.initializer.extend(extra)
    onnx.checker.check_model(mm);onnx.save(mm,str(root/(label+".onnx")))
    spec.append({"name":label,"file":label+".onnx","nodes":len(nodes),"mode":mode})
candidate("tree32_sqrt64","tree32")
candidate("reduce64_sqrt64","reduce64")
spec.insert(0,{"name":"original","file":"norm29.onnx","nodes":len(m.graph.node),"mode":"baseline"})
(root/"candidate31.json").write_text(json.dumps(spec));(logs/"candidate31.json").write_text(json.dumps(spec,indent=2))
for f in ("browser.html","browser.mjs"):(root/f).write_bytes(pathlib.Path(__file__).with_name(f).read_bytes())
manifest=json.loads((root/"manifest.json").read_text())
for f in ["candidate31.json","browser.html","browser.mjs"]+[s["file"] for s in spec]:
    p=root/f
    with p.open("rb") as b:manifest[f]={"bytes":p.stat().st_size,"sha256":hashlib.file_digest(b,"sha256").hexdigest()}
(root/"manifest.json").write_text(json.dumps(manifest));(logs/"browser-manifest.json").write_text(json.dumps(manifest,indent=2))
print("LUDI_DET31_STAGE "+json.dumps(spec),flush=True)
