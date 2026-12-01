"""Offline experiment: frozen intent + learned relevance head, never production."""
import hashlib,json,math,pathlib,re,resource,runpy,sys,time,unicodedata
import numpy as np
base=pathlib.Path(__file__).parent
ns=runpy.run_path(str(base.parent/"response-descriptors/features.py"))
read=lambda p:json.loads(p.read_text())
embed=ns["embed"];classify=ns["classify"];W,B,sel=ns["W"],ns["B"],ns["selected"]
out=pathlib.Path(sys.argv[2])
payload=np.concatenate([W.ravel(),B]).astype("<f4").tobytes()
digest=hashlib.sha256(payload).hexdigest()
# Historical payload was not archived. A retrained head is not bit-identical evidence.
historical="37e6b707a0fb5b74662c17db65106868287db6b479978c0fbec2830a9e79d6d4"
assert digest==sel["sha256"] and len(payload)==7700
assert (sel["reg"],sel["threshold"],sel["margin"])==(.001,.72,.45)
assert ns["intent_result"]["qualityPassed"] and ns["intent_result"]["new"]["admitted"]==12 and ns["intent_result"]["new"]["blocked"]==48
print("LUDI_REBUILT_INTENT18 "+json.dumps({"historicalSha256":historical,"actualSha256":digest,"bitIdentical":digest==historical,"sameSelectedConfig":True,"historicalGateReproduced":True}),flush=True)
(out.parent/"intent-head.f32").write_bytes(payload)
catalog=ns["catalog"];desc=ns["desc"];approved=ns["approved"];index=ns["index"]
train=read(base/"../response-integrated/cases.json")+read(base/"../response-rank/holdout.json")
val=read(base/"../response-descriptors/holdout.json")
hold=read(base/"holdout.json")
assert (len(train),len(val),len(hold))==(48,24,24)
norm=lambda s:" ".join(unicodedata.normalize("NFKD",s.lower()).split())
assert len({norm(c["question"]) for c in train+val+hold})==96
for part in (train,val,hold):
    assert sum(c["expected"] is not None for c in part)==len(part)*2//3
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
tr=raw(train)
X=np.concatenate([feature(f) for f in tr]);y=np.array([int(s["id"]==c["expected"]) for c,f in zip(train,tr) for s in f["scores"]],dtype=np.float64)
assert X.shape==(144,14) and y.sum()==32
mu=X.mean(0);sd=X.std(0).clip(.005);Z=(X-mu)/sd
# Balance positives and negatives across known development pairs, not holdout.
weights=np.where(y==1,.5/y.sum(),.5/(len(y)-y.sum()))
sigmoid=lambda z:1/(1+np.exp(-np.clip(z,-40,40)))
heads={}
for j,reg in enumerate([.01,.1,1.]):
    w=np.zeros(14);bias=0.
    for _ in range(600):
        err=(sigmoid(Z@w+bias)-y)*weights
        w-=.08*(Z.T@err+reg*w);bias-=.08*err.sum()
    # Fold normalization into 14 weights + one bias, serialize and restore FP32.
    w=w/sd;bias=bias-mu@w
    data=np.asarray([*w,bias],dtype="<f4").tobytes()
    tag=f"learned{j}";(out.parent/(tag+".f32")).write_bytes(data)
    restored=np.frombuffer(data,dtype="<f4")
    heads[tag]={"reg":reg,"weights":restored[:-1].tolist(),"bias":float(restored[-1]),"bytes":len(data),"sha256":hashlib.sha256(data).hexdigest()}
def apply(rows):
    for f in rows:
        start=time.perf_counter();x=feature(f)
        for tag,h in heads.items():
            p=sigmoid(x@np.asarray(h["weights"])+h["bias"])
            for i,s in enumerate(f["scores"]):
                # A learned score must also have a minimum raw semantic match.
                s[tag]=float(p[i]) if max(s[k] for k in fields[:-1])>=.78 else -1.
        f["rankMs"]=(time.perf_counter()-start)*1000
    return rows
# Freeze learned weights before calibration. Holdout labels not used by training or scoring.
validation=apply(raw(val));evaluation=apply(raw(hold))
out.write_text(json.dumps({"development":validation,"holdout":evaluation,"intentPassed":ns["intent_result"]["qualityPassed"],"heads":heads},ensure_ascii=False))
print("LUDI_RERANK18_FEATURES "+json.dumps({"intentSha256":digest,"trainPairs":len(y),"trainPositives":int(y.sum()),"validation":len(val),"holdout":len(hold),"heads":heads,"meanNeuralMs":sum(f["ms"] for f in evaluation)/len(evaluation),"meanRerankMs":sum(f["rankMs"] for f in evaluation)/len(evaluation),"rssKiB":resource.getrusage(resource.RUSAGE_SELF).ru_maxrss}),flush=True)
