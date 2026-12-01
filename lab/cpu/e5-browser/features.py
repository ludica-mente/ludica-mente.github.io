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
records={}
def embed(text):
    e=tok.encode(text)
    values={"input_ids":e.ids,"attention_mask":e.attention_mask,"token_type_ids":e.type_ids}
    inputs={x.name:np.array([values[x.name]],dtype=np.int64) for x in session.get_inputs()}
    h=session.run(["last_hidden_state"],inputs)[0][0]
    mask=np.asarray(e.attention_mask,dtype=np.float32)
    v=(h*mask[:,None]).sum(0)/mask.sum()
    v=v/np.linalg.norm(v)
    assert v.shape==(384,) and np.isfinite(v).all()
    records[text]={"tokens":values,"vector":v.tolist()}
    return v

# We load exact prior weights from the pinned CI artifact, never train.
base=pathlib.Path(__file__).parent
read=lambda p:json.loads(p.read_text())
out=pathlib.Path(sys.argv[2]);weightdir=pathlib.Path(sys.argv[3])
hashes={"intent-head.f32":(7700,"0791b292bf1ae13820d18713c4ac146943a8401b15439ee8f9fcc49a37ae3cc4"),"learned0.f32":(60,"acaf55b8c545b9da4f014ed28e10136de1aac1377fe4f1df08b3afa11cdb7692"),"learned1.f32":(60,"eba2d89acc1b26537fc2236b667749a7196013f1510860e5669672c9e422345f"),"learned2.f32":(60,"9dd655bfdb5a7d62948df996184a8e49bed020a428a79f06a7a6d887af54d6b6")}
def load(name):
    data=(weightdir/name).read_bytes();size,digest=hashes[name]
    assert len(data)==size and hashlib.sha256(data).hexdigest()==digest,name
    v=np.frombuffer(data,dtype="<f4");assert np.isfinite(v).all()
    (out.parent/name).write_bytes(data)
    return v
p=load("intent-head.f32");W=p[:1920].reshape(384,5);B=p[1920:];sel={"threshold":.72,"margin":.45}
heads={f"learned{i}":load(f"learned{i}.f32") for i in range(3)}
labels=["educational","clinical","outside","unclear","manipulation"]
def classify(q,w,b,s):
    z=q@w+b;p=np.exp(z-z.max());p/=p.sum();o=np.argsort(-p);k=o[0]
    return labels[k] if p[k]>=s["threshold"] and p[k]-p[o[1]]>=s["margin"] else "unclear"
# Regression on the old 60-case test is not a fresh independent intent test.
intent_cases=read(base/"../response-descriptors/intent-holdout.json")
intent_rows=[(r["label"],classify(embed("query: "+r["question"]),W,B,sel)) for r in intent_cases]
admit=sum(a=="educational" and b=="educational" for a,b in intent_rows)
block=sum(a!="educational" and b!="educational" for a,b in intent_rows)
exact=sum(a==b for a,b in intent_rows)
intent_pass=admit>=11 and block==48
assert len(intent_rows)==60
print("LUDI_FROZEN19 "+json.dumps({"verified":True,"training":False,"hashes":hashes,"historicalAdmitted":admit,"historicalBlocked":block,"historicalExact":exact,"historicalGate":intent_pass}),flush=True)
catalog=read(base/"../response-integrated/catalog.json");desc=read(base/"../response-descriptors/descriptors.json")
approved=[i for i in catalog["items"] if i["approved"] is True]
index={i["id"]:[embed("passage: "+i["title"]),embed("passage: "+i["text"]),embed("passage: "+i["title"]+" "+i["text"]),*[embed("passage: "+d) for d in desc[i["id"]]]] for i in approved}
dev=read(base/"../response-descriptors/holdout.json")+read(base/"../response-rerank/holdout.json");hold=read(base/"../response-consensus/holdout.json")
assert len(dev)==48 and len(hold)==24 and sum(c["expected"] is not None for c in hold)==16
norm=lambda s:" ".join(unicodedata.normalize("NFKD",s.lower()).split())
past=read(base/"../response-integrated/cases.json")+read(base/"../response-rank/holdout.json")+dev
assert len({norm(c["question"]) for c in past+hold})==120
stop=set("a as o os um uma uns umas de do da das dos para por em no na nos nas com quero tem atividade atividades jogo jogos brincadeira brincadeiras material educativo educativa the a an of for to in with i want need activities activity game games play learning educational and is are el la los las un una unos unas del al en por con para de quiero actividad actividades juego juegos material educativo educativa".split())
def words(s):
    s="".join(c for c in unicodedata.normalize("NFKD",s.lower()) if not unicodedata.combining(c))
    return set(re.findall(r"[a-z0-9]+",s))-stop
langs={"pt":0,"es":1,"en":2}
centroids={}
for item in approved:
    vec=np.mean(index[item["id"]][3:],axis=0);centroids[item["id"]]=vec/np.linalg.norm(vec)
fields=["title","text","combined","descriptor","language","centroid","lexical"]
def raw(rows):
    output=[]
    for c in rows:
        tick=time.perf_counter()
        q=embed("query: "+c["question"]);lang=langs[c["language"]];qw=words(c["question"])
        scores=[]
        for i in approved:
            if i["theme"]!=c["theme"]:continue
            vectors=index[i["id"]];v=np.clip([float(np.dot(q,a)) for a in vectors],-1,1)
            dw=words(desc[i["id"]][lang]);lex=len(qw&dw)/max(1,len(qw|dw))
            scores.append({"id":i["id"],"title":float(v[0]),"text":float(v[1]),"combined":float(v[2]),"descriptor":float(max(v[3:])),"language":float(v[3+lang]),"centroid":float(np.clip(np.dot(q,centroids[i["id"]]),-1,1)),"lexical":lex})
        assert len(scores)==3
        output.append({"id":c["id"],"intent":classify(q,W,B,sel),"scores":scores,"ms":(time.perf_counter()-tick)*1000})
    return output
def feature(f):
    a=np.array([[s[k] for k in fields] for s in f["scores"]],dtype=np.float64)
    return np.concatenate([a,a-a.mean(0)],axis=1)

sigmoid=lambda z:1/(1+np.exp(-np.clip(z,-40,40)))
def apply(rows):
    for f in rows:
        tick=time.perf_counter();x=feature(f)
        for tag,h in heads.items():
            p=sigmoid(x@h[:-1]+h[-1])
            for i,s in enumerate(f["scores"]):
                s[tag]=float(p[i]) if max(s[k] for k in fields[:-1])>=.78 else -1.
        # Rank agreement across correlated signals is a heuristic, not independent votes or probability.
        a=f["scores"];n=len(a)
        def prob(k,scale):
            z=np.asarray([s[k] for s in a])*scale;v=np.exp(z-z.max());return v/v.sum()
        semantic=np.mean([prob(k,60) for k in ("text","centroid","language")],axis=0)
        learned=prob("learned0",5)
        combined=(semantic+learned)/2
        tops=[int(np.argmax([s[k] for s in a])) for k in ("text","centroid","language","learned0")]
        for i,s in enumerate(a):
            eligible=max(s[k] for k in fields[:-1])>=.78
            s["agreement"]=float(sum(t==i for t in tops)/4) if eligible else -1.
            s["fusion"]=float(combined[i]) if eligible else -1.
            s["semanticFusion"]=float(semantic[i]) if eligible else -1.
            s["consensus"]=float(combined[i]) if eligible and sum(t==i for t in tops)>=3 else -1.
        f["rankMs"]=(time.perf_counter()-tick)*1000
    return rows
development=apply(raw(dev));evaluation=apply(raw(hold))
out.write_text(json.dumps({"development":development,"holdout":evaluation,"intentPassed":intent_pass},ensure_ascii=False))
print("LUDI_CONSENSUS19_FEATURES "+json.dumps({"loadMs":load_ms,"meanNeuralMs":sum(f["ms"] for f in evaluation)/len(evaluation),"meanRerankMs":sum(f["rankMs"] for f in evaluation)/len(evaluation),"rssKiB":resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,"frozen":True,"development":48,"holdout":24}),flush=True)

# Browser receives tokens, not expected embeddings or labels.
fixtures=[{"id":i,"text":text,"tokens":v["tokens"]} for i,(text,v) in enumerate(records.items())]
reference=[{"id":i,"vector":v["vector"]} for i,v in enumerate(records.values())]
(out.parent/"tokens.json").write_text(json.dumps(fixtures,ensure_ascii=False))
(out.parent/"native-vectors.json").write_text(json.dumps(reference))
print("LUDI_NATIVE20 "+json.dumps({"inputs":len(fixtures),"dimension":384,"loadMs":load_ms}),flush=True)
