"""R48: reuse exact R47 model generation, then test uninstrumented models on all 204 frozen inputs."""
import hashlib,json,pathlib,runpy,sys
root,model,logs,package=map(pathlib.Path,sys.argv[1:])
runpy.run_path(str(pathlib.Path(__file__).parents[1]/"e5-erf47"/"stage.py"),run_name="__main__")
spec=json.loads((root/"spec47.json").read_text())
v=next(v for v in spec["variants"] if v["name"]=="allpoly")
old=json.loads((root/"variants41.json").read_text())
variants=[x for x in old if x["name"] in ("original","allsoft64")]
variants.append({"name":"allpoly","file":v["plain"],"sha256":v["plainSHA"],"changed":v["changed"]})
assert len(variants)==3 and len(v["changed"])==12
assert len(json.loads((root/"tokens.json").read_text()))==204
manifest=json.loads((root/"manifest.json").read_text())
for variant in spec["variants"]:
 for f in [variant["file"]]+([variant["plain"]] if variant["name"]=="firstpoly" else []):
  (root/f).unlink();manifest.pop(f,None)
(root/"variants48.json").write_text(json.dumps(variants));(logs/"variants48.json").write_text(json.dumps(variants,indent=2))
for f in ("browser.html","browser.mjs"):(root/f).write_bytes(pathlib.Path(__file__).with_name(f).read_bytes())
for f in ("variants48.json","browser.html","browser.mjs"):
 p=root/f;manifest[f]={"bytes":p.stat().st_size,"sha256":hashlib.sha256(p.read_bytes()).hexdigest()}
(root/"manifest.json").write_text(json.dumps(manifest));(logs/"browser-manifest.json").write_text(json.dumps(manifest,indent=2))
print("LUDI_FULL48_STAGE "+json.dumps(variants),flush=True)
