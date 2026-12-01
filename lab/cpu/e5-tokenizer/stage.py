import base64,hashlib,json,pathlib,subprocess,sys,tarfile
from tokenizers import Tokenizer
root,logs,archive,old=map(pathlib.Path,sys.argv[1:])
root.mkdir(parents=True,exist_ok=True)
meta=json.loads((logs/"npm-pack-tokenizer.json").read_text())[0]
assert meta["name"]=="@huggingface/tokenizers" and meta["version"]=="0.2.0"
assert meta["integrity"]=="sha512-"+base64.b64encode(hashlib.sha512(archive.read_bytes()).digest()).decode()
# Extract regular files only from dist; refuse unexpected paths/size.
with tarfile.open(archive) as t:
 package=json.load(t.extractfile("package/package.json"))
 entry=package.get("module")
 if not entry:
  entry=package["exports"]["."]
  if isinstance(entry,dict):entry=entry.get("import") or entry.get("default")
  if isinstance(entry,dict):entry=entry.get("default")
 assert isinstance(entry,str),package
 entry=entry.removeprefix("./");assert entry.startswith("dist/"),entry
 total=0
 for m in t.getmembers():
  if not m.name.startswith("package/dist/") or not m.isfile():continue
  rel=pathlib.PurePosixPath(m.name.removeprefix("package/"));assert ".." not in rel.parts
  total+=m.size;assert total<=8*1024*1024
  p=root/rel;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(t.extractfile(m).read())
 assert (root/entry).is_file()
 (logs/"package.json").write_text(json.dumps(package))
spec=json.loads((pathlib.Path(__file__).parent.parent/"semantic/manifest.json").read_text())
for name,limit in [("tokenizer.json",17082730),("tokenizer_config.json",262144)]:
 url="https://huggingface.co/"+spec["model"]+"/resolve/"+spec["revision"]+"/"+name
 p=root/name
 subprocess.run(["curl","--fail","--location","--proto","=https","--proto-redir","=https","--max-filesize",str(limit),"--max-time","180",url,"-o",str(p)],check=True)
 assert 0<p.stat().st_size<=limit
 if name=="tokenizer.json":assert p.stat().st_size==limit and hashlib.sha256(p.read_bytes()).hexdigest()==spec["files"][1]["sha256"]
tokenizer=Tokenizer.from_file(str(root/"tokenizer.json"));tokenizer.enable_truncation(max_length=128);tokenizer.no_padding()
historical=json.loads((old/"tokens.json").read_text())
assert len(historical)==204 and hashlib.sha256((old/"tokens.json").read_bytes()).hexdigest()=="6c4e30cddd877ddcd487f11b98f57780274fe238340df8e49fe473e3fa0fb810"
edge=["query: ação, coração, não, bênção", "query: ac\u0327a\u0303o e cafe\u0301", "query:   espaços\t e\n linhas", "query: ¿Cómo estás? ¡Sí!", "query: child's toy — don't", "query: 👩‍👧 família 🙂", "query: １２３ ABC", "query: 中文 العربية हिन्दी", "query: <s> </s> <mask>", "query: A\u00a0B\u202fC", "query: ", "query: "+"palavra "*180, "query: "+"educación "*140, "query: "+"🧩 "*140, "query: "+"a"*1024, "query: café Café CAFÉ"]
inputs=[{"id":r["id"],"text":r["text"]} for r in historical]+[{"id":204+i,"text":s} for i,s in enumerate(edge)]
reference=[]
for x in inputs:
 e=tokenizer.encode(x["text"])
 t={"input_ids":e.ids,"attention_mask":e.attention_mask,"token_type_ids":e.type_ids}
 if x["id"]<204:assert t==historical[x["id"]]["tokens"]
 reference.append({"id":x["id"],"tokens":t})
(root/"inputs.json").write_text(json.dumps(inputs,ensure_ascii=False))
(logs/"reference.json").write_text(json.dumps(reference))
(root/"entry.json").write_text(json.dumps(entry))
for name in ["browser.html","browser.mjs"]:(root/name).write_bytes(pathlib.Path(__file__).with_name(name).read_bytes())
manifest={str(p.relative_to(root)):{"bytes":p.stat().st_size,"sha256":hashlib.sha256(p.read_bytes()).hexdigest()} for p in root.rglob("*") if p.is_file()}
(root/"manifest.json").write_text(json.dumps(manifest));(logs/"tokenizer-manifest.json").write_text(json.dumps(manifest))
print("LUDI_TOKENIZER22_STAGE "+json.dumps({"version":meta["version"],"integrity":meta["integrity"],"entry":entry,"bytes":total,"cases":len(inputs),"config":manifest["tokenizer_config.json"]}),flush=True)
