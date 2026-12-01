"""Deterministic toy neural ranker: synthetic numeric features only, no clinical data."""
import random, math, pathlib
r=random.Random(42)
w=[[r.uniform(-.3,.3) for _ in range(4)] for _ in range(4)]
v=[r.uniform(-.3,.3) for _ in range(4)]
b=[0.0]*4; a=0.0
sig=lambda x: 1/(1+math.exp(-x))
def forward(x):
    h=[sig(sum(z*t for z,t in zip(row,x))+bi) for row,bi in zip(w,b)]
    return h,sig(sum(z*t for z,t in zip(v,h))+a)
def sample():
    x=[r.random() for _ in range(4)]
    return x,int(x[0]+x[1] > x[2]+x[3])
for _ in range(12000):
    x,y=sample();h,p=forward(x);e=p-y
    delta=[e*vi*hi*(1-hi) for vi,hi in zip(v,h)]
    for j in range(4):
        v[j]-=.1*e*h[j];b[j]-=.1*delta[j]
        for k in range(4):w[j][k]-=.1*delta[j]*x[k]
    a-=.1*e
fmt=lambda x:format(x,'.9g')+'f' if '.' in format(x,'.9g') or 'e' in format(x,'.9g') else format(x,'.9g')+'.0f'
arr=lambda xs:'{'+','.join(fmt(x) for x in xs)+'}'
pathlib.Path('weights.h').write_text('static const float W[4][4]={'+','.join(arr(row) for row in w)+'};\nstatic const float V[4]='+arr(v)+';\nstatic const float B[4]='+arr(b)+';\nstatic const float A='+fmt(a)+';\n')
import json
cases=[sample() for _ in range(256)]
pathlib.Path('cases.json').write_text(json.dumps([{'x':x,'label':y,'expected':forward(x)[1]} for x,y in cases]))
