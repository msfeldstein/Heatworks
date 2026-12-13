"""Independent check of the workshop's six-section example with CoolProp HEOS.
Solve one linear system for all five extraction flows from total enthalpy balances.
Run from Game with Python, CoolProp and Node available.
"""
from CoolProp.CoolProp import PropsSI
import json
import subprocess

def prop(k,p,mode,x):
    return PropsSI(k,'P',p*1e5,mode,x,'HEOS::Water')

def sat(p):
    return prop('H',p,'Q',0)

def hot(p,t):
    return prop('H',p,'T',t+273.15)

def lift(a,b):
    return (b-a)*1e5/prop('D',a,'Q',0)/.82

def expand(a,b,h,eta):
    return h-eta*(h-prop('H',b,'S',prop('S',a,'H',h)))

def closed(shell,tube,ttd):
    return prop('H',tube,'T',prop('T',shell,'Q',0)-ttd)

p=[140,40,12,6,2,.5,.08]
inlets=[]
outs=[]
for i,eta in enumerate([.90,.915,.9,.87,.87,.85]):
    h=hot(p[i],[540,540,490][i]) if i<3 else outs[-1]
    inlets.append(h)
    outs.append(expand(p[i],p[i+1],h,eta))

# Water side. Low heaters are on the 6 bar line, high heaters at 140 bar.
a=sat(.08)+lift(.08,6)
b=closed(.5,6,3)
c=closed(2,6,3)
d=sat(6)
e=d+lift(6,140)
f=closed(12,140,4)
g=closed(40,140,4)
h5,h4,h3,h2,h1,_=outs
# Unknowns y1 to y5 in feedwater order, followed by cold feed mass.
rows=[
 [h1-sat(.5),sat(2)-sat(.5),0,0,0,a-b,0],
 [0,h2-sat(2),0,0,0,b-c,0],
 [0,0,h3,sat(12),sat(12),c,d],
 [0,0,0,h4-sat(12),sat(40)-sat(12),0,f-e],
 [0,0,0,0,h5-sat(40),0,g-f],
 [0,0,1,1,1,1,1]
]
for j in range(6):
    pivot=rows[j][j]
    rows[j]=[r/pivot for r in rows[j]]
    for i in range(6):
        if i!=j:
            rows[i]=[x-rows[i][j]*r for x,r in zip(rows[i],rows[j])]
y=[r[-1] for r in rows]
m=[1-sum(y[5-i:5]) for i in range(6)]
shaft=sum(v*(u-w) for v,u,w in zip(m,inlets,outs))
pump=y[5]*lift(.08,6)+lift(6,140)
heat=inlets[0]-g+sum(m[i]*(inlets[i]-outs[i-1]) for i in [1,2])
eta=100*(shaft-pump)/heat
raw=subprocess.check_output(['node','-e',"""
const g=new WebAssembly.Instance(new WebAssembly.Module(require('fs').readFileSync('Preview/sim.wasm'))).exports;
g.reset(1);
for(let i=0;i<29;i++)g.put(i,g.get(i));
[6,5,40000,900,540,1,12000,915,490,2,6000,900,0,2,2000,870,0,3,500,870,0,3,0,850,0,3].forEach((x,i)=>g.planPut(i,x));
[5,0,30,0,4,0,30,1,3,1,0,0,2,0,40,3,1,0,40,4].forEach((x,i)=>g.planPut(i+66,x));
if(!g.commit()||!g.stat(75))throw Error('Invalid train');
console.log(JSON.stringify([g.stat(2),...[0,1,2,3,4].map(i=>g.planMetric(2,i,0))]));
"""])
sim=json.loads(raw)
print('HEOS steam efficiency',eta,'in-game',sim[0])
print('HEOS bleed fractions',y[:5])
print('In-game fractions',sim[1:])
print('Max bleed difference in percentage points',100*max(abs(u-v) for u,v in zip(y,sim[1:])))
assert abs(eta-sim[0])<.03
assert all(abs(u-v)<.0003 for u,v in zip(y,sim[1:]))

