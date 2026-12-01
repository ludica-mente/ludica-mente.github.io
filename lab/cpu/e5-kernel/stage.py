import base64,hashlib,json,pathlib,shutil,sys,tarfile
root,model,logs,package=map(pathlib.Path,sys.argv[1:])
root.mkdir(parents=True,exist_ok=True)
# npm pack --json is recorded before extraction; verify tarball against registry-reported SRI.
meta=json.loads((logs/"npm-pack.json").read_text())[0]
assert meta["name"]=="onnxruntime-web" and meta["version"]=="1.20.1"
assert meta["integrity"]=="sha512-TePF6XVpLL1rWVMIl5Y9ACBQcyCNFThZON/jgElNd9Txb73CIEGlklhYR3UEr1cp5r0rbGI6nDwwrs79g7WjoA=="
assert meta["integrity"]=="sha512-"+base64.b64encode(hashlib.sha512(package.read_bytes()).digest()).decode()
files=["ort.wasm.min.mjs","ort-wasm-simd-threaded.mjs","ort-wasm-simd-threaded.wasm"]
with tarfile.open(package) as t:
    for name in files:
        member=t.getmember("package/dist/"+name)
        assert member.isfile() and member.size<=64*1024*1024
        (root/name).write_bytes(t.extractfile(member).read())
# Optional lab files, not production shell.
shutil.copyfile(model/"onnx/model_quantized.onnx",root/"model.onnx")
for name in ["tokens.json","intent-head.f32","learned0.f32","learned1.f32","learned2.f32"]:
    shutil.copyfile(logs/name,root/name)
for name in ["browser.html","browser.mjs"]:
    shutil.copyfile(pathlib.Path(__file__).with_name(name),root/name)
manifest={p.name:{"bytes":p.stat().st_size,"sha256":hashlib.file_digest(p.open("rb"),"sha256").hexdigest()} for p in root.iterdir() if p.is_file()}
assert manifest["model.onnx"]["sha256"]=="f80102d3f2a1229f387d3c81909990d8945513e347b0eab049f7de3c6f98c193"
pins=json.loads(pathlib.Path(__file__).with_name("pins.json").read_text())
for name,(size,sha) in pins.items():assert manifest[name]=={"bytes":size,"sha256":sha},name
(root/"manifest.json").write_text(json.dumps(manifest))
(logs/"browser-manifest.json").write_text(json.dumps(manifest,indent=2))
print("LUDI_BROWSER20_STAGE "+json.dumps({"runtimeVersion":"1.20.1","registryIntegrity":meta["integrity"],"files":manifest}),flush=True)


import onnx, copy
from onnx import TensorProto,numpy_helper
m=onnx.load(str(root/"model.onnx"))
assert not any(t.data_location==TensorProto.EXTERNAL for t in m.graph.initializer)
inferred=onnx.shape_inference.infer_shapes(m,strict_mode=False)
infos={v.name:v for v in list(inferred.graph.value_info)+list(inferred.graph.output)+list(inferred.graph.input)}
i,node=next((i,n) for i,n in enumerate(m.graph.node) if n.op_type=="MatMulInteger")
assert i==315 and len(node.input)==4 and all(node.input),list(node.input)
a,b,az,bz=node.input
initializers={x.name:x for x in m.graph.initializer}
assert b in initializers and bz in initializers and a not in initializers and az not in initializers
q=next(n for n in m.graph.node if a in n.output)
assert q.op_type=="DynamicQuantizeLinear" and q.output[2]==az
source=q.input[0];scale=q.output[1];y=node.output[0]
assert all(n in infos for n in [a,az,scale,y])
# Some exporter versions omit the float source annotation; its shape equals quantized A.
if source not in infos:
 vi=copy.deepcopy(infos[a]);vi.name=source;vi.type.tensor_type.elem_type=TensorProto.FLOAT;infos[source]=vi
names=[source,a,scale,az,y]
assert len(set(names))==5
for name in names:m.graph.output.add().CopyFrom(infos[name])
onnx.checker.check_model(m);onnx.save(m,str(root/"trace.onnx"))
# Preserve the exact node and constant weights; expose A and its zero point as inputs.
graph=onnx.helper.make_graph([copy.deepcopy(node)],"first_integer_matmul",[copy.deepcopy(infos[a]),copy.deepcopy(infos[az])],[copy.deepcopy(infos[y])],initializer=[copy.deepcopy(initializers[b]),copy.deepcopy(initializers[bz])])
kernel=onnx.helper.make_model(graph,opset_imports=list(m.opset_import),ir_version=m.ir_version)
onnx.checker.check_model(kernel);onnx.save(kernel,str(root/"kernel.onnx"))
weights=numpy_helper.to_array(initializers[b]);zero=numpy_helper.to_array(initializers[bz])
assert weights.ndim==2 and weights.dtype.name in ("int8","uint8")
spec={"node":i,"names":{"source":source,"a":a,"scale":scale,"az":az,"y":y,"b":b,"bz":bz},"weightShape":list(weights.shape),"weightDtype":str(weights.dtype),"weightSHA":hashlib.sha256(weights.tobytes()).hexdigest(),"zeroShape":list(zero.shape),"zeroDtype":str(zero.dtype),"zeroSHA":hashlib.sha256(zero.tobytes()).hexdigest()}
tokens=json.loads((root/"tokens.json").read_text())
fixtures=[tokens[i] for i in [0,17,34,68,102,136,170,185,203]]
spec["probes"]=[f["id"] for f in fixtures]
(root/"probes.json").write_text(json.dumps(fixtures));(root/"kernel-spec.json").write_text(json.dumps(spec));(logs/"kernel-spec.json").write_text(json.dumps(spec,indent=2))
for name in ["trace.onnx","kernel.onnx","kernel-spec.json","probes.json"]:
 p=root/name;manifest[name]={"bytes":p.stat().st_size,"sha256":hashlib.file_digest(p.open("rb"),"sha256").hexdigest()}
(root/"manifest.json").write_text(json.dumps(manifest))
(logs/"browser-manifest.json").write_text(json.dumps(manifest,indent=2))
print("LUDI_KERNEL28_STAGE "+json.dumps(spec),flush=True)
