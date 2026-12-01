"""Lab-only real neural features from frozen common E5 comparison, never production."""
import json,pathlib,runpy,sys,time
import numpy as np
base=pathlib.Path(__file__).parent
# Preserve the established training and selection; no tuning on integration cases.
ns=runpy.run_path(str(base.parent/"pipeline/e5.py"))
catalog=json.loads((base/"catalog.json").read_text())
cases=json.loads((base/"cases.json").read_text())
assert len(cases)==24 and sum(c["expected"] is not None for c in cases)==16
embed=ns["embed"];W=ns["W"];b=ns["b"];softmax=ns["softmax"];sel=ns["selected"];labels=ns["labels"]
vectors={i["id"]:embed("passage: "+i["title"]+" "+i["text"]) for i in catalog["items"] if i["approved"]}
results=[]
for c in cases:
    start=time.perf_counter()
    q=embed("query: "+c["question"])
    p=softmax((q@W+b)[None,:])[0]
    order=np.argsort(-p);top=order[0]
    intent=labels[top] if p[top]>=sel["threshold"] and p[top]-p[order[1]]>=sel["margin"] else "unclear"
    scores=[{"id":i["id"],"score":float(np.clip(np.dot(q,vectors[i["id"]]),-1,1))} for i in catalog["items"] if i["approved"] and i["theme"]==c["theme"]]
    results.append({"id":c["id"],"intent":intent,"scores":scores,"queryMs":(time.perf_counter()-start)*1000})
out=pathlib.Path(sys.argv[2]);out.write_text(json.dumps(results,ensure_ascii=False))
print("LUDI_INTEGRATED_FEATURES "+json.dumps({"cases":len(results),"realEncoder":True,"modelApproved":False,"avgQueryMs":sum(r["queryMs"] for r in results)/len(results)}),flush=True)
