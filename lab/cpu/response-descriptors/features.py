"""Lab: compare fixed historical intent with expanded supervised head; descriptor retrieval."""
import json,pathlib,runpy,sys,time,math,unicodedata,hashlib,resource
from collections import Counter
import numpy as np
base=pathlib.Path(__file__).parent
ns=runpy.run_path(str(base.parent/"pipeline/e5.py"))
read=lambda p:json.loads(p.read_text())
embed,softmax,labels,metrics=[ns[k] for k in ("embed","softmax","labels","metrics")]
oldW,oldb,oldsel=ns["W"],ns["b"],ns["selected"]
# Previously observed E5 and common test cases are now training data, never new evidence.
train=ns["train"]+read(base/"../intent-e5/holdout.json")+read(base/"../pipeline/common.json")
val=ns["val"]
assert len(train)==1170 and len(val)==120
norm=lambda s:" ".join(unicodedata.normalize("NFKD",s.lower()).split())
newintent=read(base/"intent-holdout.json")
newretrieval=read(base/"holdout.json")
dev=read(base/"../response-integrated/cases.json")+read(base/"../response-rank/holdout.json")
assert len(newintent)==60 and len(newretrieval)==24 and len(dev)==48
assert not ({norm(r["question"]) for r in train+val+dev}&{norm(r["question"]) for r in newintent+newretrieval})
assert len({norm(r["question"]) for r in newintent+newretrieval})==84
matrix=ns["matrix"]
X=matrix(train);V=matrix(val);Y=np.array([labels.index(r["label"]) for r in train])
counts=Counter(r["family"] for r in train);weight=np.array([1/counts[r["family"]] for r in train],dtype=np.float32);weight/=weight.sum()
mu=(X*weight[:,None]).sum(0);sd=np.sqrt(((X-mu)**2*weight[:,None]).sum(0)).clip(.005)
Z=(X-mu)/sd;target=np.eye(5,dtype=np.float32)[Y]
best=None;grid=[]
compact=lambda m:{k:v for k,v in m.items() if k!="rows"}
for reg in [.001,.01,.1]:
    w=np.zeros((384,5),dtype=np.float32);b=np.zeros(5,dtype=np.float32)
    for _ in range(400):
        err=(softmax(Z@w+b)-target)*weight[:,None]
        w-=.03*(Z.T@err+reg*w);b-=.03*err.sum(0)
    W=(w/sd[:,None]).astype("<f4");B=(b-mu@W).astype("<f4")
    payload=np.concatenate([W.ravel(),B]).astype("<f4").tobytes()
    restored=np.frombuffer(payload,dtype="<f4");W=restored[:1920].reshape(384,5);B=restored[1920:]
    p=softmax(V@W+B)
    for threshold in [.72,.8,.9,.95]:
        for margin in [.30,.45,.60]:
            m=metrics(val,p,threshold,margin)
            c={"reg":reg,"threshold":threshold,"margin":margin,"validation":compact(m),"sha256":hashlib.sha256(payload).hexdigest(),"bytes":len(payload)}
            grid.append(c);rank=(m["pass"],m["blocked"],m["admitted"],m["exact"],threshold,margin)
            if best is None or rank>best[0]:best=(rank,c,W,B)
_,selected,W,B=best
T=matrix(newintent)
old=metrics(newintent,softmax(T@oldW+oldb),oldsel["threshold"],oldsel["margin"])
new=metrics(newintent,softmax(T@W+B),selected["threshold"],selected["margin"])
assert new["positives"]==12 and new["negatives"]==48
intent_result={"training":len(train),"families":len(counts),"validation":len(val),"selected":selected,"old":old,"new":new,"qualityPassed":selected["validation"]["pass"] and new["pass"],"grid":grid}
out=pathlib.Path(sys.argv[2]);(out.parent/"intent.json").write_text(json.dumps(intent_result,ensure_ascii=False))
print("LUDI_INTENT17 "+json.dumps({**intent_result,"old":compact(old),"new":compact(new),"grid":len(grid)}),flush=True)
catalog=read(base/"../response-integrated/catalog.json")
desc=read(base/"descriptors.json")
approved=[i for i in catalog["items"] if i["approved"] is True]
assert set(desc)=={i["id"] for i in approved} and all(len(v)==3 for v in desc.values())
index={i["id"]:[embed("passage: "+i["title"]),embed("passage: "+i["text"]),embed("passage: "+i["title"]+" "+i["text"]),*[embed("passage: "+d) for d in desc[i["id"]]]] for i in approved}
def classify(q,w,b,s):
    p=softmax((q@w+b)[None,:])[0];o=np.argsort(-p);k=o[0]
    return labels[k] if p[k]>=s["threshold"] and p[k]-p[o[1]]>=s["margin"] else "unclear"
def features(rows):
    out=[]
    for c in rows:
        t=time.perf_counter();q=embed("query: "+c["question"])
        scores=[]
        for i in approved:
            if i["theme"]!=c["theme"]:continue
            v=np.clip([float(np.dot(q,a)) for a in index[i["id"]]],-1,1)
            scores.append({"id":i["id"],"title":float(v[0]),"text":float(v[1]),"combined":float(v[2]),"descriptor":float(max(v[3:]))})
        out.append({"id":c["id"],"intent":classify(q,W,B,selected),"oldIntent":classify(q,oldW,oldb,oldsel),"scores":scores,"ms":(time.perf_counter()-t)*1000})
    return out
devf=features(dev);testf=features(newretrieval)
out.write_text(json.dumps({"development":devf,"holdout":testf,"intentPassed":intent_result["qualityPassed"]},ensure_ascii=False))
print("LUDI_DESCRIPTOR17 "+json.dumps({"indexVectors":len(index)*6,"meanMs":sum(x["ms"] for x in testf)/len(testf),"rssKiB":resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,"realEncoder":True}),flush=True)
