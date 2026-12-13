"""Independent HEOS reconstruction at the game's imposed pressures, inlet enthalpy and target."""
from pathlib import Path
import subprocess,json
import CoolProp as cp
data=json.loads(subprocess.check_output(['node','moisture.cjs','--raw'],cwd=Path(__file__).parent))
water=cp.AbstractState('HEOS','Water')
worst={}
def compare(k,a,b,tol):
    delta=abs(a-b)/max(abs(b),1)
    worst[k]=max(worst.get(k,0),delta)
    assert delta<tol,(k,a,b,delta,q['name'])
for q in data['samples']:
    p=q['w']['p']*1e5
    h=q['w']['h']*1e3
    water.update(cp.HmassP_INPUTS,h,p)
    x=water.Q()
    m=q['m']
    drain=(1-x)*m*.01*q['capture'] if 0<=x<=1 else 0
    compare('drain',q['drain'],drain,.002)
    water.update(cp.PQ_INPUTS,p,0)
    hg=(m*h-drain*water.hmass())/(m-drain)
    compare('separated h',q['h0']*1000,hg,.0002)
    water.update(cp.PT_INPUTS,q['out']['p']*1e5,q['out']['t']+273.15)
    heat=(water.hmass()-hg)*(m-drain)/1e6
    compare('MW',q['heat'],heat,.002)
print(data['count'],'assertions',len(data['samples']),'samples',data['worst'],'MW agreement. HEOS max relative differences',worst)
