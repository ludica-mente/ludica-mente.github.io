import hashlib,json,pathlib,sys,numpy as np
logs,prior=map(pathlib.Path,sys.argv[1:]);read=lambda p:json.loads(p.read_text())
pins={"native-allsoft64.json":"23f8a8e4d742ccd777f6d091b39ffa5db90d190a9543285188843e660cebe3fd","web-allsoft64.json":"244744ed46ab6cfa534efe24bcb5045bd2e4addd0bf7b9fac515743301ae1b09","native-original.json":"ef99e45c162ec87337a9f654ec7dc7553467779b5946bfed7388d896b9eadd09","native-vectors.json":"fa2013fc1768b2c168ef6a9f62828bab1b72649981227f3b3d3ce4f10fcee022","tokens.json":"6c4e30cddd877ddcd487f11b98f57780274fe238340df8e49fe473e3fa0fb810"}
for f,h in pins.items():assert hashlib.sha256((prior/f).read_bytes()).hexdigest()==h
for f in ("tokens.json","native-vectors.json"):assert (prior/f).read_bytes()==(logs/f).read_bytes()
n,w=read(logs/"native-trace.json"),read(logs/"web-trace.json");spec=read(logs/"trace-spec.json")
assert [r["id"] for r in n["rows"]]==[r["id"] for r in w["rows"]]==spec["probes"]
archiveN={r["id"]:r["hiddenSHA"] for r in read(prior/"native-allsoft64.json")};archiveW={r["id"]:r["hiddenSHA"] for r in read(prior/"web-allsoft64.json")}
bn={r["id"]:r["sha"] for r in n["baseline"]};bw={r["id"]:r["sha"] for r in w["baseline"]}
rows=[]
for a,b in zip(n["rows"],w["rows"]):
 i=a["id"];x,y=a["outputs"],b["outputs"]
 assert set(x)==set(y)
 for k in x:assert x[k]["dtype"]==y[k]["dtype"] and x[k]["shape"]==y[k]["shape"] and x[k]["length"]==y[k]["length"],(i,k,x[k],y[k])
 assert x["last_hidden_state"]["sha"]==bn[i] and y["last_hidden_state"]["sha"]==bw[i],("instrumentation effect",i)
 diff=[t for t in spec["selected"] if x[t["output"]]["sha"]!=y[t["output"]]["sha"]]
 first=diff[0] if diff else None
 nonDouble=[t for t in diff if t["dtype"]!="DOUBLE"]
 firstNonDouble=nonDouble[0] if nonDouble else None
 def states(t):
  return {k:("equal" if x[k]["sha"]==y[k]["sha"] else "different") if k in x else ("immutable" if k in spec["immutableInputs"] else "not traced") for k in (t["inputs"] if t else [])}
 boundaries=[{"node":t["node"],"kind":t["kind"],"output":t["output"],"inputs":states(t)} for t in nonDouble if all(v in ("equal","immutable") for v in states(t).values()) and states(t)]
 inputs={k:("equal" if x[k]["sha"]==y[k]["sha"] else "different") if k in x else "not traced" for k in (first["inputs"] if first else [])}
 rows.append({"id":i,"firstDivergence":first,"firstInputs":inputs,"firstNonDouble":firstNonDouble,"firstNonDoubleInputs":states(firstNonDouble),"sameInputNonDoubleBoundaries":boundaries,"differentOutputs":len(diff)+int(bn[i]!=bw[i]),"totalOutputs":len(x),"finalEqual":bn[i]==bw[i],"nativeMatchesR41":bn[i]==archiveN[i],"webMatchesR41":bw[i]==archiveW[i],"comparedElements":sum(t["length"] for t in x.values()),"diffNodes":[{"node":t["node"],"kind":t["kind"],"output":t["output"]} for t in diff]})

summary={"probes":spec["probes"],"rows":[{k:v for k,v in r.items() if k not in ("diffNodes","sameInputNonDoubleBoundaries")} for r in rows],"selected":len(spec["selected"])+1,"skipped":len(spec["skipped"]),"recoveredRanks":len(spec["recoveredRanks"]),"comparedElements":sum(r["comparedElements"] for r in rows),"qualityPassed":False,"globalParityReevaluated":False}
(logs/"trace45-result.json").write_text(json.dumps({"summary":summary,"rows":rows},indent=2));print("LUDI_TRACE45_RESULT "+json.dumps(summary),flush=True)
