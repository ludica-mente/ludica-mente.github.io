"""R49: exact R48 uninstrumented graph, no weight or operator modifications."""
import hashlib,json,pathlib,runpy,sys
root,model,logs,package=map(pathlib.Path,sys.argv[1:])
runpy.run_path(str(pathlib.Path(__file__).parents[1]/"e5-full48"/"stage.py"),run_name="__main__")
manifest=json.loads((root/"manifest.json").read_text())
for f in ("browser.html","browser.mjs"):
 p=root/f;p.write_bytes(pathlib.Path(__file__).with_name(f).read_bytes());manifest[f]={"bytes":p.stat().st_size,"sha256":hashlib.sha256(p.read_bytes()).hexdigest()}
(root/"manifest.json").write_text(json.dumps(manifest));(logs/"browser-manifest.json").write_text(json.dumps(manifest,indent=2))
