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

# Instrument the exact verified graph without changing nodes or initializers.
import onnx, collections
from onnx import TensorProto
m=onnx.load(str(root/"model.onnx"))
assert not any(t.data_location==TensorProto.EXTERNAL for t in m.graph.initializer)
inferred=onnx.shape_inference.infer_shapes(m,strict_mode=False)
infos={v.name:v for v in list(inferred.graph.value_info)+list(inferred.graph.output)}
kinds=("DynamicQuantizeLinear","MatMulInteger","DequantizeLinear","MatMul","Add","LayerNormalization","Softmax")
counts=collections.Counter(n.op_type for n in m.graph.node)
selected=[]
existing={v.name for v in m.graph.output}
for kind in kinds:
 nodes=[(i,n) for i,n in enumerate(m.graph.node) if n.op_type==kind]
 if not nodes:continue
 for j in sorted(set([0,len(nodes)//2,len(nodes)-1])):
  i,n=nodes[j]
  for output in n.output:
   if output in existing or output not in infos:continue
   vi=infos[output]
   if not vi.type.HasField("tensor_type") or not vi.type.tensor_type.HasField("shape"):continue
   dtype=vi.type.tensor_type.elem_type
   if dtype not in (TensorProto.FLOAT,TensorProto.UINT8,TensorProto.INT8,TensorProto.INT32):continue
   m.graph.output.add().CopyFrom(vi);existing.add(output)
   selected.append({"node":i,"kind":kind,"output":output,"dtype":TensorProto.DataType.Name(dtype)})
assert any(x["kind"]=="MatMulInteger" for x in selected) and any(x["kind"]=="DynamicQuantizeLinear" for x in selected),counts
assert len(selected)<=40
onnx.checker.check_model(m)
onnx.save(m,str(root/"trace.onnx"))
assert (root/"trace.onnx").stat().st_size<=140*1024*1024
tokens=json.loads((root/"tokens.json").read_text())
# Predetermined historical probes, including the two known divergent intent cases.
indices=[0,17,34,68,102,136,170,185,203]
fixtures=[tokens[i] for i in indices]
(root/"probes.json").write_text(json.dumps(fixtures))
trace={"operators":dict(counts),"selected":sorted(selected,key=lambda x:x["node"]),"probes":[f["id"] for f in fixtures],"originalOutputs":[v.name for v in inferred.graph.output],"graphUnchangedExceptOutputs":True}
(root/"trace-spec.json").write_text(json.dumps(trace))
(logs/"trace-spec.json").write_text(json.dumps(trace,indent=2))
for name in ["trace.onnx","trace-spec.json","probes.json"]:
 p=root/name;manifest[name]={"bytes":p.stat().st_size,"sha256":hashlib.file_digest(p.open("rb"),"sha256").hexdigest()}
(root/"manifest.json").write_text(json.dumps(manifest))
(logs/"browser-manifest.json").write_text(json.dumps(manifest,indent=2))
print("LUDI_TRACE27_STAGE "+json.dumps({"operators":dict(counts),"outputs":len(selected),"probes":len(fixtures),"traceBytes":manifest["trace.onnx"]["bytes"],"traceSha256":manifest["trace.onnx"]["sha256"]}),flush=True)
