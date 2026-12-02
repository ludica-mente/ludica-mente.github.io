"""R47: controlled Erf interventions; preserve AllSoft64 and original weights."""
import copy,hashlib,json,math,pathlib,runpy,sys
import numpy as np,onnx
from onnx import helper,TensorProto,numpy_helper
root,model,logs,package=map(pathlib.Path,sys.argv[1:])
runpy.run_path(str(pathlib.Path(__file__).parents[1]/"e5-full41"/"stage.py"),run_name="__main__")
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
p=root/"model-allsoft64.onnx"
assert sha(p)=="170e00dacc998902fb4275b3917c44827f812f4cc97dcf466db714e706193220"
m=onnx.load(str(p));targets=[n for n in m.graph.node if n.op_type=="Erf"]
assert len(targets)==12 and all(f"/encoder/layer.{i}/" in n.name for i,n in enumerate(targets))
# Taylor coefficients at centers 0, .25, ..., 6; f''=-2x f'.
# Horner degree 12, radius <= .125; saturation beyond 6 rounds to 1 in FP32.
centers=np.arange(25,dtype=np.float64)/4
coef=[]
for a in centers:
 c=[math.erf(a),2/math.sqrt(math.pi)*math.exp(-a*a)]
 for k in range(11):
  c.append((-2*a*(k+1)*c[k+1]-(2*k*c[k] if k else 0))/((k+2)*(k+1)))
 coef.append(c)
coef=np.asarray(coef,dtype=np.float64)
# Validate approximation against a dense grid and boundary neighbors before graph construction.
x=np.linspace(-8,8,262145,dtype=np.float32).astype(np.float64)
a=np.minimum(np.abs(x),6);idx=np.floor(a*4+.5).astype(np.int64);d=a-centers[idx]
y=coef[idx,12]
for k in range(11,-1,-1):y=y*d+coef[idx,k]
y=np.copysign(y,x);ref=np.array([math.erf(v) for v in x]);err=float(np.max(np.abs(y-ref)))
assert err<1e-12,err
(logs/"poly47-grid.json").write_text(json.dumps({"count":len(x),"maxAbs64":err,"differentRounded32":int(np.count_nonzero(y.astype(np.float32)!=ref.astype(np.float32))),"coeffSha256":hashlib.sha256(coef.tobytes()).hexdigest()},indent=2))
def poly(n,prefix):
 nodes=[];initial=[]
 def const(key,value):
  name=prefix+key;initial.append(numpy_helper.from_array(np.asarray(value,dtype=np.float64),name));return name
 def op(kind,ins,key,**attrs):
  name=prefix+key;nodes.append(helper.make_node(kind,ins,[name],name=name,**attrs));return name
 x=n.input[0];xx=op("Cast",[x],"x",to=TensorProto.DOUBLE)
 zero=const("zero",0.);six=const("six",6.);four=const("four",4.);half=const("half",.5)
 absx=op("Abs",[xx],"abs");a=op("Min",[absx,six],"clamp")
 scaled=op("Mul",[a,four],"scaled");rounded=op("Add",[scaled,half],"rounded")
 fl=op("Floor",[rounded],"floor");idx=op("Cast",[fl],"idx",to=TensorProto.INT64)
 center=op("Gather",[const("centers",centers),idx],"center",axis=0);d=op("Sub",[a,center],"delta")
 y=op("Gather",[const("c12",coef[:,12]),idx],"p12",axis=0)
 for k in range(11,-1,-1):
  v=op("Gather",[const("c"+str(k),coef[:,k]),idx],"v"+str(k),axis=0)
  prod=op("Mul",[y,d],"m"+str(k));y=op("Add",[prod,v],"p"+str(k))
 neg=op("Neg",[y],"neg");sign=op("Less",[xx,zero],"sign")
 sy=op("Where",[sign,neg,y],"signed");iszero=op("Equal",[xx,zero],"iszero")
 out=op("Where",[iszero,xx,sy],"preservezero")
 nodes.append(helper.make_node("Cast",[out],list(n.output),name=n.name,to=TensorProto.FLOAT))
 return nodes,initial
variants=[];spec={"probes":[0,34,45,55,98,99,195,203],"ops":{}}
for i,n in enumerate(targets):
 spec["ops"][f"erf{i}"]={"input":n.input[0],"output":n.output[0],"name":n.name}
for level,count,mode in [("baseline",0,"none"),("firstpoly",1,"poly"),("allpoly",12,"poly")]:
 mm=copy.deepcopy(m);selected={n.name for n in targets[:count]};nodes=[];changed=[];added=[]
 for i,n in enumerate(mm.graph.node):
  if n.name not in selected:nodes.append(copy.deepcopy(n));continue
  prefix=f"r47_{i}_"
  if mode=="64":
   cast=helper.make_node("Cast",list(n.input),[prefix+"x"],to=TensorProto.DOUBLE)
   erf=copy.deepcopy(n);erf.input[0]=prefix+"x";erf.output[0]=prefix+"y"
   nodes.extend([cast,erf,helper.make_node("Cast",[prefix+"y"],list(n.output),to=TensorProto.FLOAT)])
  else:
   ns,init=poly(n,prefix);nodes.extend(ns);added.extend(init)
  changed.append(n.name)
 assert set(changed)==selected
 assert all(a.SerializeToString()==b.SerializeToString() for a,b in zip(m.graph.initializer,mm.graph.initializer))
 del mm.graph.node[:];mm.graph.node.extend(nodes);mm.graph.initializer.extend(added)
 # Save noninstrumented control then a trace with only extra outputs.
 onnx.checker.check_model(mm);plain=root/f"plain-{level}.onnx"
 if level=="baseline":plain=p
 else:onnx.save(mm,str(plain))
 for d in spec["ops"].values():
  for name in (d["input"],d["output"]):mm.graph.output.add().CopyFrom(helper.make_tensor_value_info(name,TensorProto.FLOAT,[None]*3))
 onnx.checker.check_model(mm);trace=root/f"trace-{level}.onnx";onnx.save(mm,str(trace))
 variants.append({"name":level,"file":trace.name,"plain":plain.name,"traceSHA":sha(trace),"plainSHA":sha(plain),"changed":changed,"addedConstants":len(added)})
tokens=json.loads((root/"tokens.json").read_text());byid={r["id"]:r for r in tokens}
(root/"probes.json").write_text(json.dumps([byid[i] for i in spec["probes"]]))
spec["variants"]=variants
spec["unsupported"]={"first64":"ORT 1.20.1 CPU Erf(9) DOUBLE NOT_IMPLEMENTED observed in run 46959051473; no WASM result","all64":"same unsupported operator; not executed"}
(root/"spec47.json").write_text(json.dumps(spec));(logs/"spec47.json").write_text(json.dumps(spec,indent=2))
manifest=json.loads((root/"manifest.json").read_text())
for f in ("model-allattn64.onnx","model-firstsoft64.onnx"):
 (root/f).unlink();manifest.pop(f,None)
for f in ("browser.html","browser.mjs"):(root/f).write_bytes(pathlib.Path(__file__).with_name(f).read_bytes())
for f in ("probes.json","spec47.json","browser.html","browser.mjs",*(v["file"] for v in variants),*(v["plain"] for v in variants)):
 q=root/f;manifest[f]={"bytes":q.stat().st_size,"sha256":sha(q)}
(root/"manifest.json").write_text(json.dumps(manifest));(logs/"browser-manifest.json").write_text(json.dumps(manifest,indent=2))
print("LUDI_ERF47_STAGE "+json.dumps({"variants":variants,"gridMaxAbs64":err}),flush=True)
