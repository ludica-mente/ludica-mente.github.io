import hashlib,json,pathlib,subprocess,sys
spec=json.loads(pathlib.Path(__file__).with_name("manifest.json").read_text())
root=pathlib.Path(sys.argv[1])
for f in spec["files"]:
    p=root/f["path"];p.parent.mkdir(parents=True,exist_ok=True)
    url="https://huggingface.co/"+spec["model"]+"/resolve/"+spec["revision"]+"/"+f["path"]
    subprocess.run(["curl","--fail","--location","--proto","=https","--proto-redir","=https","--max-filesize",str(f["bytes"]),"--max-time","240",url,"-o",str(p)],check=True)
    assert p.stat().st_size==f["bytes"]
    with p.open("rb") as b: assert hashlib.file_digest(b,"sha256").hexdigest()==f["sha256"]
    print("LUDI_EMBED_FILE "+json.dumps(f),flush=True)
