"""R50: lower degree and smaller local radius; all other operators frozen."""
import copy,hashlib,json,math,pathlib,runpy,sys
import numpy as np,onnx
from onnx import helper,TensorProto,numpy_helper
root,model,logs,package=map(pathlib.Path,sys.argv[1:])
runpy.run_path(str(pathlib.Path(__file__).parents[1]/"e5-full48"/"stage.py"),run_name="__main__")
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
p=root/"model-allsoft64.onnx"
assert sha(p)=="170e00dacc998902fb4275b3917c44827f812f4cc97dcf466db714e706193220"
m=onnx.load(str(p));targets=[n for n in m.graph.node if n.op_type=="Erf"]
assert len(targets)==12 and all(f"/encoder/layer.{i}/" in n.name for i,n in enumerate(targets))
def coefficients(degree,scale):
 centers=np.arange(6*scale+1,dtype=np.float64)/scale;coef=[]
 for a in centers:
  c=[math.erf(a),2/math.sqrt(math.pi)*math.exp(-a*a)]
  for k in range(degree-1):
   c.append((-2*a*(k+1)*c[k+1]-(2*k*c[k] if k else 0))/((k+2)*(k+1)))
  coef.append(c)
 return centers,np.asarray(coef,dtype=np.float64)
def evalpoly(x,degree,scale,centers,coef):
 xx=x.astype(np.float64);a=np.minimum(np.abs(xx),6)
 idx=np.floor(a*scale+.5).astype(np.int64);d=a-centers[idx];y=coef[idx,degree]
 for k in range(degree-1,-1,-1):y=y*d+coef[idx,k]
 return np.copysign(y,xx)
def poly(n,prefix,centers,coef,degree,scale):
 nodes=[];initial=[]
 def const(key,value):
  name=prefix+key;initial.append(numpy_helper.from_array(np.asarray(value,dtype=np.float64),name));return name
 def op(kind,ins,key,**attrs):
  name=prefix+key;nodes.append(helper.make_node(kind,ins,[name],name=name,**attrs));return name
 x=n.input[0];xx=op("Cast",[x],"x",to=TensorProto.DOUBLE)
 zero=const("zero",0.);six=const("six",6.);four=const("scale",scale);half=const("half",.5)
 absx=op("Abs",[xx],"abs");a=op("Min",[absx,six],"clamp")
 scaled=op("Mul",[a,four],"scaled");rounded=op("Add",[scaled,half],"rounded")
 fl=op("Floor",[rounded],"floor");idx=op("Cast",[fl],"idx",to=TensorProto.INT64)
 center=op("Gather",[const("centers",centers),idx],"center",axis=0);d=op("Sub",[a,center],"delta")
 y=op("Gather",[const("c"+str(degree),coef[:,degree]),idx],"p"+str(degree),axis=0)
 for k in range(degree-1,-1,-1):
  v=op("Gather",[const("c"+str(k),coef[:,k]),idx],"v"+str(k),axis=0)
  prod=op("Mul",[y,d],"m"+str(k));y=op("Add",[prod,v],"p"+str(k))
 neg=op("Neg",[y],"neg");sign=op("Less",[xx,zero],"sign")
 sy=op("Where",[sign,neg,y],"signed");iszero=op("Equal",[xx,zero],"iszero")
 out=op("Where",[iszero,xx,sy],"preservezero")
 nodes.append(helper.make_node("Cast",[out],list(n.output),name=n.name,to=TensorProto.FLOAT))
 return nodes,initial

# Predeclared stress cases: uniform dense grid, seeded random float32 bit patterns,
# and immediate Float32 neighbors of every center-selection boundary.
rng=np.random.default_rng(5049)
rand=rng.integers(0,2**32,524288,dtype=np.uint32).view(np.float32);rand=rand[np.isfinite(rand)]
boundary=np.unique(np.concatenate([np.arange(0.5,6*s,1,dtype=np.float64)/s for s in (4,8,32)])).astype(np.float32)
boundary=np.concatenate([boundary,np.nextafter(boundary,np.float32(-np.inf)),np.nextafter(boundary,np.float32(np.inf))]);boundary=np.concatenate([boundary,-boundary])
x=np.concatenate([np.linspace(-8,8,262145,dtype=np.float32),rand,boundary,np.array([0.,-0.],dtype=np.float32)])
ref=np.array([math.erf(float(t)) for t in x],dtype=np.float64)
old=evalpoly(x,12,4,*coefficients(12,4)).astype(np.float32)
oldbits=old.view(np.uint32)
basevars=json.loads((root/"variants48.json").read_text());variants=[v for v in basevars if v["name"]=="allpoly"]
assert len(variants)==1
manifest=json.loads((root/"manifest.json").read_text());stress={}
for level,degree,scale in [("poly8",8,8),("poly6",6,32)]:
 centers,coef=coefficients(degree,scale)
 y=evalpoly(x,degree,scale,centers,coef);bits=y.astype(np.float32).view(np.uint32)
 stats={"degree":degree,"scale":scale,"centers":len(centers),"count":len(x),"maxAbs64":float(np.max(np.abs(y-ref))),"differentVsMathFP32":int(np.count_nonzero(bits!=ref.astype(np.float32).view(np.uint32))),"differentVsAllPolyFP32":int(np.count_nonzero(bits!=oldbits)),"coefficientSHA":hashlib.sha256(coef.tobytes()).hexdigest()}
 assert stats["maxAbs64"]<1e-12,stats
 stress[level]=stats
 mm=copy.deepcopy(m);nodes=[];added=[];changed=[]
 for i,n in enumerate(mm.graph.node):
  if n.op_type!="Erf":nodes.append(copy.deepcopy(n));continue
  ns,init=poly(n,f"r50_{level}_{i}_",centers,coef,degree,scale);nodes.extend(ns);added.extend(init);changed.append(n.name)
 assert len(changed)==12 and all(a.SerializeToString()==b.SerializeToString() for a,b in zip(m.graph.initializer,mm.graph.initializer))
 del mm.graph.node[:];mm.graph.node.extend(nodes);mm.graph.initializer.extend(added)
 onnx.checker.check_model(mm);q=root/f"plain-{level}.onnx";onnx.save(mm,str(q))
 variants.append({"name":level,"file":q.name,"sha256":sha(q),"degree":degree,"scale":scale,"nodes":len(nodes),"changed":changed,"bytes":q.stat().st_size})
 manifest[q.name]={"bytes":q.stat().st_size,"sha256":sha(q)}
(logs/"poly50-stress.json").write_text(json.dumps(stress,indent=2))
(root/"variants50.json").write_text(json.dumps(variants));(logs/"variants50.json").write_text(json.dumps(variants,indent=2))
for f in ("browser.html","browser.mjs"):(root/f).write_bytes(pathlib.Path(__file__).with_name(f).read_bytes())
for f in ("variants50.json","browser.html","browser.mjs"):
 q=root/f;manifest[f]={"bytes":q.stat().st_size,"sha256":sha(q)}
(root/"manifest.json").write_text(json.dumps(manifest));(logs/"browser-manifest.json").write_text(json.dumps(manifest,indent=2))
print("LUDI_FAST50_STAGE "+json.dumps({"variants":variants,"stress":stress}),flush=True)
