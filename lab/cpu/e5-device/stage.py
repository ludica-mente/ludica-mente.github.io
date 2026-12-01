import base64,hashlib,json,pathlib,shutil,sys,tarfile
root,model,logs,package,tokenpackage=map(pathlib.Path,sys.argv[1:])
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
for name in ["intent-head.f32","learned0.f32","learned1.f32","learned2.f32"]:
    shutil.copyfile(logs/name,root/name)
for name in ["browser.html","browser.mjs","worker.mjs","policy.mjs"]:
    shutil.copyfile(pathlib.Path(__file__).with_name(name),root/name)
# Tokenizer runtime pinned to the successful isolated test.
meta2=json.loads((logs/"npm-pack-tokenizer.json").read_text())[0]
assert meta2["name"]=="@huggingface/tokenizers" and meta2["version"]=="0.2.0"
assert meta2["integrity"]=="sha512-LidMHe1FpcSYH4vcSjXooda34pC0M8m1gmDOv7SQi6Iv+ib1zX7J3sHBCC9/3FPCkn2k1b55FneVqMRxrr99pg=="
assert meta2["integrity"]=="sha512-"+base64.b64encode(hashlib.sha512(tokenpackage.read_bytes()).digest()).decode()
(root/"dist").mkdir(exist_ok=True)
with tarfile.open(tokenpackage) as t:
    m=t.getmember("package/dist/tokenizers.mjs");assert m.isfile() and m.size==98937
    (root/"dist/tokenizers.mjs").write_bytes(t.extractfile(m).read())
shutil.copyfile(model/"tokenizer.json",root/"tokenizer.json")
import subprocess
spec=json.loads((pathlib.Path(__file__).parent.parent/"semantic/manifest.json").read_text())
subprocess.run(["curl","--fail","--location","--proto","=https","--proto-redir","=https","--max-filesize","443","--max-time","180","https://huggingface.co/"+spec["model"]+"/resolve/"+spec["revision"]+"/tokenizer_config.json","-o",str(root/"tokenizer_config.json")],check=True)
base=pathlib.Path(__file__).parent.parent
read=lambda p:json.loads(p.read_text())
catalog=read(base/"response-integrated/catalog.json")
descriptors=read(base/"response-descriptors/descriptors.json")
cases=read(base/"response-consensus/holdout.json")
intent=read(base/"response-descriptors/intent-holdout.json")
dev=read(base/"response-descriptors/holdout.json")+read(base/"response-rerank/holdout.json")
assert len(cases)==24 and len(intent)==60 and len(dev)==48
# Browser never receives expected answers, labels or reference vectors/tokens.
fixture={"catalog":catalog,"descriptors":descriptors,"cases":[{k:c[k] for k in ("id","question","theme","language")} for c in dev+cases],"intent":[{"id":c["id"],"question":c["question"]} for c in intent]}
(root/"fixture.json").write_text(json.dumps(fixture,ensure_ascii=False))
for folder,name in [("response-consensus","rank.mjs"),("pipeline","scope.mjs")]:
    (root/folder).mkdir(exist_ok=True);shutil.copyfile(base/folder/name,root/folder/name)
manifest={str(p.relative_to(root)):{"bytes":p.stat().st_size,"sha256":hashlib.file_digest(p.open("rb"),"sha256").hexdigest()} for p in root.rglob("*") if p.is_file()}
assert manifest["model.onnx"]["sha256"]=="f80102d3f2a1229f387d3c81909990d8945513e347b0eab049f7de3c6f98c193"
pins=json.loads(pathlib.Path(__file__).with_name("pins.json").read_text())
for name,(size,sha) in pins.items():assert manifest[name]=={"bytes":size,"sha256":sha},name
(root/"manifest.json").write_text(json.dumps(manifest))
(logs/"browser-manifest.json").write_text(json.dumps(manifest,indent=2))
print("LUDI_WORKER24_STAGE "+json.dumps({"runtimeVersion":"1.20.1","registryIntegrity":meta["integrity"],"files":manifest}),flush=True)

# Optional laboratory package; never included in the production shell.
chunkdir=root/"chunks";chunkdir.mkdir()
chunks=[]
with (root/"model.onnx").open("rb") as f:
    while data:=f.read(16*1024*1024):
        name=f"chunks/{len(chunks)}.bin";(root/name).write_bytes(data)
        chunks.append({"path":name,"bytes":len(data),"sha256":hashlib.sha256(data).hexdigest()})
assert sum(x["bytes"] for x in chunks)==manifest["model.onnx"]["bytes"]
assert len(chunks)==8
(root/"model.onnx").unlink()
assets={n:v for n,v in manifest.items() if n!="model.onnx"}
assets["manifest.json"]={"bytes":(root/"manifest.json").stat().st_size,"sha256":hashlib.sha256((root/"manifest.json").read_bytes()).hexdigest()}
for x in chunks:assets[x["path"]]={"bytes":x["bytes"],"sha256":x["sha256"]}
# The installer is bootstrap-only and is not available offline.
spec={"assets":assets,"chunks":chunks,"model":manifest["model.onnx"],"bytes":sum(v["bytes"] for v in assets.values())}
key=hashlib.sha256(json.dumps(spec,sort_keys=True).encode()).hexdigest()
spec["key"]=key
(root/"install-spec.json").write_text(json.dumps(spec))
(root/"install.html").write_text('<!doctype html><meta charset="utf-8"><title>Optional E5 lab installation</title><script type="module" src="install.mjs"></script>')
(root/"install.mjs").write_text(pathlib.Path(__file__).with_name("install.mjs").read_text())
(root/"sw.js").write_text(pathlib.Path(__file__).with_name("sw.template.js").read_text().replace("__SPEC__",json.dumps(spec)))
(logs/"persistence-spec.json").write_text(json.dumps(spec,indent=2))
print("LUDI_DEVICE26_PACKAGE "+json.dumps({"bytes":spec["bytes"],"chunks":len(chunks),"key":key}),flush=True)
