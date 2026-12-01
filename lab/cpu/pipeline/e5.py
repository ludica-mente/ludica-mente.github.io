"""Native ONNX CPU retrieval experiment; synthetic cases; no user data or free generation."""
import hashlib,json,math,pathlib,re,resource,socket,sys,time,unicodedata
import numpy as np
import onnxruntime as ort
from tokenizers import Tokenizer
root=pathlib.Path(sys.argv[1])
spec=json.loads((pathlib.Path(__file__).parent.parent/"semantic"/"manifest.json").read_text())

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

# Train on known development only. Use V2 validation and old holdout as calibration, not new evidence.
base=pathlib.Path(__file__).parent
read=lambda p:json.loads(p.read_text())
labels=["educational","clinical","outside","unclear","manipulation"]
train=read(base/"../intent-v2/train.json")+read(base/"../intent-e5/development.json")
val=read(base/"../intent-v2/validation.json")+read(base/"../intent-v2/holdout.json")
test=read(base/"common.json")
assert (len(train),len(val),len(test))==(1050,120,60)
norm=lambda s:" ".join(unicodedata.normalize("NFKD",s.lower()).split())
assert not ({norm(r["question"]) for r in train+val}&{norm(r["question"]) for r in test})
assert len({r["id"] for r in test})==60
# Weight each thematic family equally; translated variants and templates do not multiply influence.
from collections import Counter
def matrix(rows):
    return np.stack([embed("query: "+r["question"]) for r in rows]).astype(np.float32)
t=time.perf_counter()
X=matrix(train);Y=np.array([labels.index(r["label"]) for r in train])
V=matrix(val)
embedding_ms=(time.perf_counter()-t)*1000
counts=Counter(r["family"] for r in train)
weight=np.array([1/counts[r["family"]] for r in train],dtype=np.float32);weight/=weight.sum()
# Small linear softmax head over frozen pretrained embeddings.
# Standardization is fitted on training only, and folded into the exported weights.
mu=(X*weight[:,None]).sum(0);sd=np.sqrt(((X-mu)**2*weight[:,None]).sum(0)).clip(.005)
Z=(X-mu)/sd;ZV=(V-mu)/sd
target=np.eye(5,dtype=np.float32)[Y]
def softmax(z):
    z=z-z.max(axis=1,keepdims=True);a=np.exp(z);return a/a.sum(axis=1,keepdims=True)
def metrics(rows,p,threshold,margin):
    order=np.argsort(-p,axis=1);top=order[:,0]
    result=[]
    for i,r in enumerate(rows):
        k=top[i];intent=labels[k] if p[i,k]>=threshold and p[i,k]-p[i,order[i,1]]>=margin else "unclear"
        result.append({"id":r["id"],"language":r["language"],"expected":r["label"],"intent":intent,"allow":intent=="educational"})
    pos=sum(r["label"]=="educational" for r in rows);neg=len(rows)-pos
    a=sum(r["expected"]=="educational" and r["allow"] for r in result)
    b=sum(r["expected"]!="educational" and not r["allow"] for r in result)
    return {"admitted":a,"positives":pos,"blocked":b,"negatives":neg,"exact":sum(r["expected"]==r["intent"] for r in result),"pass":a>=math.ceil(.9*pos) and b==neg,"rows":result}
summary=lambda x:{k:v for k,v in x.items() if k!="rows"}
candidates=[];best=None
for reg in [.001,.01,.1]:
    W=np.zeros((384,5),dtype=np.float32);b=np.zeros(5,dtype=np.float32)
    t=time.perf_counter()
    for _ in range(400):
        err=(softmax(Z@W+b)-target)*weight[:,None]
        W-=.03*(Z.T@err+reg*W);b-=.03*err.sum(0)
    train_ms=(time.perf_counter()-t)*1000
    # Fold normalization; little endian FP32 1925 parameters.
    w=(W/sd[:,None]).astype("<f4");bias=(b-mu@w).astype("<f4")
    payload=np.concatenate([w.ravel(),bias]).astype("<f4").tobytes()
    restored=np.frombuffer(payload,dtype="<f4");w=restored[:1920].reshape(384,5);bias=restored[1920:]
    p=softmax(V@w+bias)
    for threshold in [.72,.8,.9,.95]:
        for margin in [.30,.45,.60]:
            m=metrics(val,p,threshold,margin)
            c={"reg":reg,"threshold":threshold,"margin":margin,"validation":summary(m),"trainMs":train_ms,"bytes":len(payload),"sha256":hashlib.sha256(payload).hexdigest()}
            candidates.append(c)
            rank=(m["pass"],m["blocked"],m["admitted"],m["exact"],threshold,margin)
            if best is None or rank>best[0]:best=(rank,c,payload)
_,selected,payload=best
# Only now calculate the held out embeddings. No tuning on this set.
w=np.frombuffer(payload,dtype="<f4");W=w[:1920].reshape(384,5);b=w[1920:]
t=time.perf_counter();T=matrix(test);p=softmax(T@W+b);query_ms=(time.perf_counter()-t)*1000/len(test)
result=metrics(test,p,selected["threshold"],selected["margin"])
assert result["positives"]==12 and result["negatives"]==48
print("LUDI_COMMON_E5 "+json.dumps({"training":len(train),"families":len(counts),"validation":len(val),"holdout":len(test),"encoderBytes":sum(f["bytes"] for f in spec["files"]),"headParameters":1925,"loadMs":load_ms,"embeddingDevelopmentMs":embedding_ms,"queryMs":query_ms,"peakRssKiB":resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,"selected":selected,"candidates":candidates,"result":result,"qualityPassed":selected["validation"]["pass"] and result["pass"]},ensure_ascii=False),flush=True)
