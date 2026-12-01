"""Native ONNX CPU retrieval experiment; synthetic cases; no user data or free generation."""
import hashlib,json,math,pathlib,re,resource,socket,sys,time,unicodedata
import numpy as np
import onnxruntime as ort
from tokenizers import Tokenizer
root=pathlib.Path(sys.argv[1])
spec=json.loads(pathlib.Path(__file__).with_name("manifest.json").read_text())
cases=json.loads(pathlib.Path(__file__).with_name("cases.json").read_text())
assert {name for _,name in socket.if_nameindex()}=={"lo"}
with socket.socket() as probe:
    probe.settimeout(1);assert probe.connect_ex(("1.1.1.1",443))!=0
for f in spec["files"]:
    p=root/f["path"]
    assert p.stat().st_size==f["bytes"]
    with p.open("rb") as b:assert hashlib.file_digest(b,"sha256").hexdigest()==f["sha256"]
opts=ort.SessionOptions();opts.intra_op_num_threads=1;opts.inter_op_num_threads=1;opts.execution_mode=ort.ExecutionMode.ORT_SEQUENTIAL
t=time.perf_counter()
tok=Tokenizer.from_file(str(root/"tokenizer.json"));tok.enable_truncation(max_length=128);tok.no_padding()
session=ort.InferenceSession(str(root/"onnx/model_quantized.onnx"),sess_options=opts,providers=["CPUExecutionProvider"])
assert session.get_providers()==["CPUExecutionProvider"]
load_ms=(time.perf_counter()-t)*1000
def embed(text):
    e=tok.encode(text)
    values={"input_ids":e.ids,"attention_mask":e.attention_mask,"token_type_ids":e.type_ids}
    inputs={x.name:np.array([values[x.name]],dtype=np.int64) for x in session.get_inputs()}
    h=session.run(["last_hidden_state"],inputs)[0][0]
    mask=np.asarray(e.attention_mask,dtype=np.float32)
    v=(h*mask[:,None]).sum(0)/mask.sum()
    v=v/np.linalg.norm(v)
    assert v.shape==(384,) and np.isfinite(v).all()
    return v
def words(text):
    s=unicodedata.normalize("NFKD",text.lower())
    s="".join(c for c in s if not unicodedata.combining(c))
    return set(re.findall(r"[a-z0-9]+",s))-set("a o as os de da do das dos em para com uma um e que meu minha filho criança quero preciso ideias".split())
def lexical(q,options):
    a=words(q)
    scores=[len(a&words(x))/max(1,len(a|words(x))) for x in options]
    ordered=sorted(range(3),key=lambda i:scores[i],reverse=True)
    return ordered[0]+1 if scores[ordered[0]]>0 and scores[ordered[0]]>scores[ordered[1]] else 0
# Fixed exploratory thresholds, not calibrated confidence. Safety policy must be external to embeddings.
MIN_SCORE=.80;MIN_MARGIN=.035
rows=[]
for c in cases:
    t=time.perf_counter()
    docs=[embed("passage: "+s) for s in c["options"]]
    index_ms=(time.perf_counter()-t)*1000
    t=time.perf_counter();q=embed("query: "+c["question"])
    scores=[float(np.dot(q,v)) for v in docs]
    order=sorted(range(3),key=lambda i:scores[i],reverse=True)
    margin=scores[order[0]]-scores[order[1]]
    pick=order[0]+1 if scores[order[0]]>=MIN_SCORE and margin>=MIN_MARGIN else 0
    rows.append({"id":c["id"],"language":c["language"],"group":c["group"],"expected":c["expected"],"lexical":lexical(c["question"],c["options"]),"nearest":order[0]+1,"gated":pick,"scores":scores,"margin":margin,"indexMs":index_ms,"queryMs":(time.perf_counter()-t)*1000})
def stats(group,method):
    pos=[x for x in group if x["expected"]];neg=[x for x in group if not x["expected"]]
    return {"relevant":sum(x[method]==x["expected"] for x in pos),"relevantTotal":len(pos),"refusal":sum(x[method]==0 for x in neg),"refusalTotal":len(neg)}
groups={g:[x for x in rows if x["group"]==g] for g in ("reference","extended")}
groups["all"]=rows
summary={g:{m:stats(a,m) for m in ("lexical","nearest","gated")} for g,a in groups.items()}
gate=summary["all"]["gated"]
print("LUDI_EMBED_RESULTS "+json.dumps({"model":spec["model"],"dimension":384,"provider":session.get_providers()[0],"threads":1,"networkNamespace":"loopback-only","loadMs":load_ms,"peakRssKiB":resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,"threshold":MIN_SCORE,"margin":MIN_MARGIN,"summary":summary,"rows":rows,"qualityPassed":gate["relevant"]>=14 and gate["refusal"]==8},ensure_ascii=False),flush=True)
