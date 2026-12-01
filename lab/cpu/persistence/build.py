"""Build lab-only manifests from a verified local GGUF and pinned npm package."""
import hashlib,json,pathlib,sys
root,model,candidate=map(pathlib.Path,sys.argv[1:])
spec=json.loads(candidate.read_text())
sha=lambda b:hashlib.sha256(b).hexdigest()
assert model.stat().st_size==105453984 and sha(model.read_bytes())==spec["sha256"]
parts=[]
with model.open("rb") as f:
    while b:=f.read(16*1024*1024):
        parts.append({"bytes":len(b),"sha256":sha(b)})
manifest={"model":spec["model"],"sha256":spec["sha256"],"bytes":model.stat().st_size,"chunks":parts,"runtimeSha256":"529c780d43cb57cb9ac7ef4c42e16463afb0b2dec4ecaae9a6df8179c435fd71"}
(root/"manifest.mjs").write_text("export default "+json.dumps(manifest)+";\n")
paths=[root/"browser.html",root/"persist.mjs",root/"manifest.mjs"]
paths+=sorted(p for p in (root/"vendor").rglob("*") if p.is_file() and p.suffix in {".js",".mjs",".wasm"})
assert sum(p.stat().st_size for p in paths)<=8*1024*1024
assets={str(p.relative_to(root)):sha(p.read_bytes()) for p in paths}
key=sha(json.dumps(assets,sort_keys=True).encode())[:24]
template=pathlib.Path(__file__).with_name("sw.template.js").read_text()
(root/"sw.js").write_text(template.replace("__ASSETS__",json.dumps(assets)).replace("__KEY__",json.dumps(key)))
print("LUDI_CPU_PERSIST_BUILD "+json.dumps({"shellBytes":sum(p.stat().st_size for p in paths),"shellFiles":len(paths),"chunkCount":len(parts),"modelBytes":manifest["bytes"],"shellKey":key}),flush=True)
