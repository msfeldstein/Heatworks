"""Independent full steam-cycle heat balances for the editable gallery.

Hold the solved piping/valve drops, condenser pressure, source duty, feed
pump efficiencies and other auxiliary loads fixed. Recompute steam states
and flow from HEOS, without reading the game's section states or outputs.
Explicit heater balance for the reference yards (at most one open mixer
and one closed heater draining to it). Units are bar, °C, kJ/kg and MW.
"""
from functools import lru_cache
from pathlib import Path
import json, math, subprocess
from CoolProp.CoolProp import PropsSI
here=Path(__file__).parent
cases=json.loads(subprocess.check_output(['node','station_samples.cjs'],cwd=here))

@lru_cache(None)
def prop(out,p,field,v):
    return PropsSI(out,'P',1e5*p,field,v,'HEOS::Water')

def liq(p):
    return prop('H',p,'Q',0)/1000

def vap(p):
    return prop('H',p,'Q',1)/1000

def sensible(p,c):
    return prop('H',p,'T',c+273.15)/1000

def turbine(p,h,dest,eff):
    entropy=prop('S',p,'H',1000*h)
    h_is=prop('H',dest,'S',entropy)/1000
    return (h-h_is)*eff

def train(x,u):
    pc=x['pc']
    hotwell=liq(pc)
    p=x['p']
    h=steam=vap(p) if x['wet'] or x['geo'] else sensible(p,x['temp'])
    def loss(leg,i=0):
        return u['loss'].get(f'{leg}/{i}',(0.,0.))
    def tube(leg,i,p,h):
        dp,dh=loss(leg,i)
        return p-dp,h-dh
    stages=[]
    for i,(bar,eta,hot,group) in enumerate(u['sections']):
        inlet,h=tube(0,i,p,h)
        p=bar*.001 if bar else pc+loss(2)[0]
        if not bar and u['split']:
            weight=sum(w for w,e in u['split'])
            work=0
            for k,(w,e) in enumerate(u['split']):
                dp,dh=loss(9,k)
                assert dh==0 and loss(8,k)[1]>=0
                work+=w/weight*turbine(*tube(8,k,inlet,h),pc+dp,e)
            h-=work+sum(w/weight*loss(8,k)[1] for k,(w,e) in enumerate(u['split']))
        else:
            work=turbine(inlet,h,p,eta/1000)
            h-=work
        stages.append((p,h,group,work,hot))
        if i==0 and x['wet']:
            h=max(h,vap(p))
        if hot:
            p-=loss(1,i)[0]
            h=sensible(p,hot)
    # Model the reference heaters by solving the closed duty first,
    # then the mass and energy balances at the open mixing junction.
    pump=0
    bleeds=[0.]*len(stages)
    def lift(a,b,dp,e):
        return 100*(b+dp-a)/prop('D',a,'Q',0)/e
    final=loss(6)[0]+loss(7)[0]
    wall=loss(6)[1]+loss(7)[1]
    if x['geo']:
        feed=hotwell
    elif not u['heaters']:
        pump=lift(pc,x['p'],final,u['pump'])
        feed=hotwell+pump-wall
    else:
        mix,*closed=u['heaters']
        assert mix[1] and len(closed)<=1
        pm,hm=tube(3,0,*stages[mix[0]-1][:2])
        low=lift(pc,pm,loss(4)[0],.82)
        cold=hotwell+low-loss(4)[1]
        high=lift(pm,x['p'],final+loss(4,1)[0],u['pump'])
        feed=liq(pm)+high-wall
        cascade=0
        if closed:
            section,kind,ttd,dest=closed[0]
            assert not kind and dest==1 and u['feed']==1
            ps,hs=tube(3,1,*stages[section-1][:2])
            target=prop('T',ps,'Q',0)-273.15-ttd/10
            output=sensible(x['p'],target)
            bleed=(output-liq(pm)-high+loss(4,1)[1]+loss(6)[1])/(hs-liq(ps))
            bleeds[section-1]+=bleed
            cascade=bleed*(liq(ps)-loss(5,1)[1]-cold)
            feed=output-loss(7)[1]
        bleeds[mix[0]-1]+=(liq(pm)-cold-cascade)/(hm-cold)
        pump=low*(1-sum(bleeds))+high
    flow=1.
    duty=steam-feed
    reject=0.
    work=[0.,0.,0.]
    for i,(p,h,group,energy,hot) in enumerate(stages):
        work[group-1]+=flow*energy
        flow-=bleeds[i]
        if i==0 and x['wet'] and h<vap(p):
            drain=flow*(vap(p)-h)/(vap(p)-liq(p))
            reject+=drain*(liq(p)-hotwell)
            flow-=drain
            h=vap(p)
        if hot:
            p,h=tube(1,i,p,h)
            duty+=flow*(sensible(p,hot)-h)
    reject+=flow*(h-hotwell)
    return [*work,pump,duty,reject,sum(bleeds),flow,(h-hotwell)*flow]


def station(x):
    trains=[(u['share'],train(x,u)) for u in x['units']]
    hp,ip,lp,pump,duty,reject,bleed,vapor,superheat=[
        sum(w*v[i] for w,v in trains) for i in range(9)]
    if x['geo']:
        rate=520*.17597569800776275*x['level']
    elif x['gas']:
        rate=145*x['level']
    else:
        rate=1000*x['steam']/duty
    t=.001*rate
    work=(hp+ip+lp)*t
    quality=100*superheat/vapor/(vap(x['pc'])-liq(x['pc']))
    gross=work*x['eta']+x['top']
    feed=pump*t/.96
    net=gross-feed-x['rest']
    return dict(flow=rate,extractions=100*bleed,turbine=work,hp=t*hp,ip=t*ip,lp=t*lp,
        reject=reject*t,quality=quality,gross=gross,feed=feed,net=net,eff=100*net/x['thermal'])

stations={}
worst={}
for x in cases:
    measures=station(x)
    plant=stations.setdefault(x['name'],{'points':0,'permitted':0,'worst':0})
    plant['points']+=1
    plant['permitted']+=int(x['ready'])
    for key,ref in measures.items():
        actual=x['measures'][key]
        error=abs(ref-actual)/abs(ref) if ref else abs(actual)
        assert math.isfinite(error)
        if error>plant['worst']:
            plant.update(worst=error,metric=key)
        if key not in worst or error>worst[key]['relative']:
            worst[key]=dict(name=x['name'],climate=x['climate'],level=x['level'],
                relative=error,solver=actual,heos=ref)
for name,info in stations.items():
    print(name,info['permitted'],info['metric'],round(info['worst']*100,6),'%')
for key,r in worst.items():
    print(key,r['name'],r['level'],r['climate'],r['solver'],r['heos'],round(100*r['relative'],6),'%')
assert len(cases)==192 and all(v['relative']<.003 for v in worst.values())
(here.parent/'Cycles.json').write_text(json.dumps(dict(cases=len(cases),plants=stations,largest=worst),indent=2)+'\n',encoding='utf8')
