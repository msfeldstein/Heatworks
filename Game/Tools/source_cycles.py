"""IF97 steam paths for all sources. Internal SI, tables in kJ/kg."""
from itertools import product
from pathlib import Path

from CoolProp.CoolProp import PropsSI
from functools import lru_cache

@lru_cache(None)
def prop(fluid,out,p,key,val):
    return PropsSI(out,'P',p,key,val,fluid)

def solve(source,rh, heater, split, bleed, sink, hp, ip, lp, fluid='IF97::Water',trace=None):
    # split and bleed in bar, sink in kPa, efficiencies given in percent
    main, mid, low, cond = [14e6,5.76e6,17.24e6,.6e6,24.1e6,27.6e6][source], split*1e5, bleed*1e5, sink*1e3
    temp=[813.15,531.15,858.15,0,866.15,922.15][source]
    # Equal crossover pressures omit the IP section. Setting both to
    # condenser pressure represents one direct expansion, with no crossover.
    assert main>mid>=low>=cond
    one=mid==cond
    assert not one or not (rh or heater)
    def f(out,p,key,v):
        return prop(fluid,out,p,key,v)
    def sat(p,q=0):
        return f('H',p,'Q',q)
    def expand(pin,h,pout,eta):
        s=f('S',pin,'H',h)
        ideal=f('H',pout,'S',s)
        return h - eta/100*(h-ideal)
    def pump(pin,pout):
        # constant specific volume evaluated at saturated liquid inlet
        return (pout-pin)/f('D',pin,'Q',0)/0.82
    pwr=source==1
    geo=source==3
    a=sat(main,1) if pwr or geo else f('H',main,'T',temp)
    b=expand(main,a,mid,hp)
    # A moisture separator before nuclear reheat. Route liquid to the
    # condenser via an ideal throttle. Reheat is part of total steam duty.
    sep=(sat(mid,1)-b)/(sat(mid,1)-sat(mid)) if pwr and not one else 0
    v=1-sep
    assert 0<v<=1
    inlet=sat(mid,1) if pwr and not one else b
    c=f('H',mid,'T',temp) if rh else inlet
    d=expand(mid,c,low,ip) if low<mid else c
    e=expand(low,d,cond,lp) if cond<low else d
    liquid=sat(cond)
    # One open mixer at the IP exhaust. Optional closed heaters use LP
    # extractions, with drains throttled down toward the condenser.
    closed=max(0,heater-1)
    extra=[]
    if heater:
        cold=pump(cond,low)
        hot=pump(low,main)
        hin=liquid+cold
        tc=f('T',low,'H',hin)
        th=f('T',low,'Q',0)
        # Equal feed temperature steps to the open heater. The steam side
        # condenses 3 K above each closed heater outlet. The section expansion
        # follows one LP efficiency referenced to its original inlet.
        water=[hin]
        ports=[]
        for j in range(1,closed+1):
            tout=tc+(th-tc)*j/(closed+1)
            water.append(f('H',low,'T',tout))
            pb=PropsSI('P','T',tout+3,'Q',0,fluid)
            hb=expand(low,d,pb,lp)
            assert cond<pb<low and d>hb>e
            ports.append((pb,hb,sat(pb)))
        y=(sat(low)-water[-1])/(d-water[-1])
        fw=sat(low)+hot
        assert 0<y<1 and abs(y*d+(1-y)*water[-1]-sat(low))<1e-6
        drains=0
        drain_h=0
        for j in reversed(range(closed)):
            pb,hb,hf=ports[j]
            duty=(1-y)*(water[j+1]-water[j])
            bleed_fraction=(duty-drains*(drain_h-hf))/(hb-hf)
            assert 0<bleed_fraction<1-y-drains
            extra.append((pb,hb,bleed_fraction))
            drains+=bleed_fraction
            drain_h=hf
    else:
        y=cold=drains=drain_h=0
        hot=0 if geo else pump(cond,main)
        fw=liquid+hot
    pumpwork=hot+(1-y)*cold
    work=[a-b,v*(c-d),(v-y)*(d-e)-sum(z*(hb-e) for pb,hb,z in extra)]
    reheat=v*(c-inlet)
    heat=a-fw+reheat
    rejection=(v-y-drains)*(e-liquid)+drains*(drain_h-liquid)+sep*(sat(mid)-liquid)
    # Separator liquid replaces part of the cold condensate to the mixer.
    assert v>y+drains
    quality=(e-liquid)/(sat(cond,1)-liquid)
    superheat=f("T",cond,"H",e)-f("T",cond,"Q",1) if quality>1 else 0
    assert 0<quality and min(work)>=0 and work[0]>0 and c>=b
    assert abs(heat+pumpwork-sum(work)-rejection)<1e-6
    if trace is not None:
        trace(main,mid,low,cond,a,b,inlet,c,d,e,liquid,fw,water if heater else [],extra,expand,hp,ip,lp,geo)
    return [round(z/1000,7) for z in [heat,*work,pumpwork,rejection,reheat]] + [round(y,10),round(quality if quality<=1 else -superheat,10),round(drains,10)]

if __name__=='__main__':
    data=Path(__file__).resolve().parents[1]/'Source'/'Heatworks'/'Data'
    for source,name,mid,low in [
        (1,'Pwr',[8,11,14,17],[2,3,5]),
        (2,'Combined',[20,30,40,50],[4,7,10]),
        (3,'Flash',[2,2.5,3,4],[.6,.9,1.2])]:
        cases=product([0] if source==3 else [0,1],range(1 if source==3 else 6),mid,low,[5,8,12,18],[86,90],[88,92],[84,88])
        rows=[solve(source,*case) for case in cases]
        (data/(name+'.inl')).write_text(''.join('{'+','.join(map(str,row))+'},\n' for row in rows))
        print(name,len(rows),rows[175] if source==3 else rows[2304+384+175])
    for p in (5.76e6,.6e6):
        print(p,PropsSI('T','P',p,'Q',1,'IF97::Water')-273.15)
    fluid='IF97::Water'
    hf=PropsSI('H','P',6e5,'Q',0,fluid)
    print('flash fraction',(PropsSI('H','T',513.15,'Q',0,fluid)-hf)/(PropsSI('H','P',6e5,'Q',1,fluid)-hf))

