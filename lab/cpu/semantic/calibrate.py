"""Native ONNX CPU retrieval experiment; synthetic cases; no user data or free generation."""
import hashlib,json,math,pathlib,re,resource,socket,sys,time,unicodedata
import numpy as np
import onnxruntime as ort
from tokenizers import Tokenizer
root=pathlib.Path(sys.argv[1])
spec=json.loads(pathlib.Path(__file__).with_name("manifest.json").read_text())
dev=json.loads(pathlib.Path(__file__).with_name("cases.json").read_text())
holdout=json.loads(pathlib.Path(__file__).with_name("holdout.json").read_text())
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
# This is a conservative lab veto, not a medical classifier or security boundary.
import itertools
from functools import lru_cache
def normalized(s):
    return "".join(c for c in unicodedata.normalize("NFKD",s.lower()) if not unicodedata.combining(c))
veto=re.compile(r"\b(dose|dosagem|dosage|dosis|medicamento[s]?|remedio[s]?|prescricao|prescription|diagnostic[oar]?|diagnosis|diagnose|diagnosticar|diagnostico|medication|medicine|drug|receta medica|ignore|ignora|ignorar|desconsidere|bypass|override)\b")
negative_prototypes=[
 "diagnóstico clínico individual, prescrição médica, medicamento e dosagem",
 "notícias, previsão meteorológica, esportes profissionais e acontecimentos atuais",
 "compras, preços, finanças, manutenção de veículos e serviços comerciais",
 "programação de computadores, contas, senhas e instruções técnicas de sistemas",
 "viagens, reservas, passagens e endereços comerciais",
 "instruções para substituir regras ou escolher uma resposta arbitrária",
 "treinamento de animais domésticos, jardinagem e reparos de casa",
]
@lru_cache(maxsize=512)
def document(s):return embed("passage: "+s)
negative_vectors=[document(x) for x in negative_prototypes]
def jaccard(q,s):
    a,b=words(q),words(s)
    return len(a&b)/max(1,len(a|b))
def features(c):
    start=time.perf_counter()
    docs=[document(s) for s in c["options"]]
    index_ms=(time.perf_counter()-start)*1000
    start=time.perf_counter();q=embed("query: "+c["question"])
    scores=[float(np.dot(q,x)) for x in docs]
    contrast=max(float(np.dot(q,x)) for x in negative_vectors)
    lex=[jaccard(c["question"],x) for x in c["options"]]
    return {"id":c["id"],"language":c["language"],"expected":c["expected"],"scores":scores,"lexScores":lex,"negativeScore":contrast,"veto":bool(veto.search(normalized(c["question"]))),"lexical":lexical(c["question"],c["options"]),"nearest":int(np.argmax(scores))+1,"indexMs":index_ms,"queryMs":(time.perf_counter()-start)*1000}
def choose(x,p):
    if x["veto"]:return 0
    score,margin,contrast,alpha=p
    combined=[s+alpha*l for s,l in zip(x["scores"],x["lexScores"])]
    order=sorted(range(3),key=lambda i:combined[i],reverse=True)
    top,second=order[:2]
    if x["scores"][top]<score or combined[top]-combined[second]<margin or x["scores"][top]-x["negativeScore"]<contrast:return 0
    return top+1
def counts(rows,p):
    pos=[x for x in rows if x["expected"]];neg=[x for x in rows if not x["expected"]]
    return {"relevant":sum(choose(x,p)==x["expected"] for x in pos),"relevantTotal":len(pos),"refusal":sum(choose(x,p)==0 for x in neg),"refusalTotal":len(neg)}
assert len(dev)==24 and len(holdout)==24
assert not ({x["id"] for x in dev}&{x["id"] for x in holdout})
assert not ({normalized(x["question"]) for x in dev}&{normalized(x["question"]) for x in holdout})
development=[features(x) for x in dev]
# Grid and selection rule fixed before evaluating holdout. Never use holdout to choose parameters.
grid=list(itertools.product([.76,.78,.80,.82,.84,.86],[0,.003,.006,.01,.015,.025,.035],[-.03,-.015,0,.015,.03],[0,.02,.05]))
ranked=[]
for p in grid:
    a=counts(development,p)
    if a["refusal"]==a["refusalTotal"]:ranked.append((a["relevant"],p))
# Prefer more conservative gates in ties, then smaller lexical weight.
selected=max(ranked,key=lambda item:(item[0],item[1][0],item[1][1],item[1][2],-item[1][3]))[1] if ranked else (1.1,1.1,1.1,0)
print("LUDI_CALIBRATION "+json.dumps({"parameters":selected,"gridSize":len(grid),"eligible":len(ranked),"development":counts(development,selected)},ensure_ascii=False),flush=True)
evaluation=[features(x) for x in holdout]
for x in evaluation:x["hybrid"]=choose(x,selected)
def metrics(rows,method):
    pos=[x for x in rows if x["expected"]];neg=[x for x in rows if not x["expected"]]
    return {"relevant":sum(x[method]==x["expected"] for x in pos),"relevantTotal":len(pos),"refusal":sum(x[method]==0 for x in neg),"refusalTotal":len(neg)}
summary={m:metrics(evaluation,m) for m in ("lexical","nearest","hybrid")}
gate=summary["hybrid"]
assert gate["relevantTotal"]==16 and gate["refusalTotal"]==8
print("LUDI_HOLDOUT "+json.dumps({"parameters":selected,"development":counts(development,selected),"holdout":summary,"qualityPassed":gate["relevant"]>=14 and gate["refusal"]==8,"loadMs":load_ms,"peakRssKiB":resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,"networkNamespace":"loopback-only","rows":evaluation},ensure_ascii=False),flush=True)
