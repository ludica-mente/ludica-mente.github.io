"""Frozen E5 intent + fielded ranking. Calibration uses previous integration only."""
import json,pathlib,runpy,sys,time,math,unicodedata
import numpy as np
base=pathlib.Path(__file__).parent
ns=runpy.run_path(str(base.parent/"pipeline/e5.py"))
read=lambda p:json.loads(p.read_text())
catalog=read(base/"../response-integrated/catalog.json")
dev=read(base/"../response-integrated/cases.json")
test=read(base/"holdout.json")
assert len(dev)==len(test)==24
assert sum(x["expected"] is not None for x in test)==16
normalize=lambda s:" ".join(unicodedata.normalize("NFKD",s.lower()).split())
assert not ({normalize(c["question"]) for c in dev}&{normalize(c["question"]) for c in test})
embed,W,b,softmax,sel,labels=[ns[k] for k in ("embed","W","b","softmax","selected","labels")]
approved=[i for i in catalog["items"] if i["approved"] is True]
assert len(approved)==12
index={i["id"]:[embed("passage: "+i["title"]),embed("passage: "+i["text"]),embed("passage: "+i["title"]+" "+i["text"])] for i in approved}
def features(rows):
    out=[]
    for c in rows:
        t=time.perf_counter();q=embed("query: "+c["question"])
        p=softmax((q@W+b)[None,:])[0];order=np.argsort(-p);top=order[0]
        intent=labels[top] if p[top]>=sel["threshold"] and p[top]-p[order[1]]>=sel["margin"] else "unclear"
        scores=[{"id":i["id"],"title":float(np.dot(q,index[i["id"]][0])),"text":float(np.dot(q,index[i["id"]][1])),"combined":float(np.dot(q,index[i["id"]][2]))} for i in approved if i["theme"]==c["theme"]]
        out.append({"id":c["id"],"intent":intent,"scores":scores,"ms":(time.perf_counter()-t)*1000})
    return out
devf=features(dev)
# Relevance calibration is independent from scope; no thresholds selected in Python.
# Generate test features only, then JS chooses settings from dev before reading holdout.
testf=features(test)
pathlib.Path(sys.argv[2]).write_text(json.dumps({"development":devf,"holdout":testf},ensure_ascii=False))
print("LUDI_FIELD_FEATURES "+json.dumps({"dev":len(devf),"holdout":len(testf),"meanMs":sum(x["ms"] for x in testf)/len(testf),"indexVectors":len(index)*3,"realEncoder":True,"modelApproved":False}),flush=True)
