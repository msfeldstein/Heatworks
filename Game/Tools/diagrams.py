"""Generate steam chart curves, including the two once-through tables.
Run in the same CoolProp 8.1.0 environment as source_cycles.py."""
from pathlib import Path
from functools import lru_cache
from itertools import product
from math import isfinite
from source_cycles import prop, solve, PropsSI

data=Path(__file__).resolve().parents[1]/'Source'/'Heatworks'/'Data'
fluid='IF97::Water'
def value(out,p,key,v):
    return prop(fluid,out,p,key,v)
def sat(p,x):
    return value('H',p,'Q',x)

@lru_cache(None)
def state(p,h):
    # Within the saturation envelope use the lever rule, including dry and liquid limits.
    # Above the critical pressure no quality is defined, even at low temperatures.
    x=-1
    if p<22.064e6:
        frac=(h-sat(p,0))/(sat(p,1)-sat(p,0))
        if -1e-8<=frac<=1+1e-8:
            x=max(0,min(1,frac))
    t=value('T',p,'Q',0) if x>=0 else value('T',p,'H',h)
    s=(value('S',p,'Q',0)+x*(value('S',p,'Q',1)-value('S',p,'Q',0))) if x>=0 else value('S',p,'H',h)
    row=(p/1e5,t-273.15,h/1000,s/1000,x)
    assert all(isfinite(y) for y in row) and 0<row[1]<680 and 0<row[3]<10,row
    return tuple(round(y,6) for y in row)

# Index repeated points, curves and traces separately to keep both clients offline.
points={}
indices=[]
curves={():0}
spans=[(0,0)]
def curve(seq):
    ids=tuple(points.setdefault(v,len(points)) for v in seq)
    if ids not in curves:
        curves[ids]=len(spans)
        spans.append((len(indices),len(ids)))
        indices.extend(ids)
    return curves[ids]

@lru_cache(None)
def isobar(p,h0,h1,n):
    hs=[h0+(h1-h0)*i/n for i in range(n)]+[h1]
    if p<22.064e6:
        hs.extend(h for h in (sat(p,0),sat(p,1)) if h0+1e-5<h<h1-1e-5)
    return curve(state(p,h) for h in sorted(hs))

traces=[]
taps=[]
def trace(main,mid,low,cond,a,b,inlet,c,d,e,liquid,fw,water,extra,expand,hp,ip,lp,geo):
    def turbine(p,h,p2,h2,eta,n):
        path=[state(p,h)]
        for j in range(1,n):
            pj=p*(p2/p)**(j/n)
            path.append(state(pj,expand(p,h,pj,eta)))
        path.append(state(p2,h2))
        return curve(path)
    def pair(p,h,p2,h2):
        return curve([state(p,h),state(p2,h2)])
    row=[0]*11
    if water:
        row[0]=pair(cond,liquid,low,water[0])
        row[1]=curve(state(low,h) for h in [*water,sat(low,0)])
        row[2]=pair(low,sat(low,0),main,fw)
    elif not geo:
        row[2]=pair(cond,liquid,main,fw)
    if not geo:
        row[3]=isobar(main,fw,a,96)
    row[4]=turbine(main,a,mid,b,hp,12)
    if b!=inlet: row[5]=pair(mid,b,mid,inlet)
    if c!=inlet: row[6]=isobar(mid,inlet,c,20)
    if low<mid: row[7]=turbine(mid,c,low,d,ip,12)
    if cond<low: row[8]=turbine(low,d,cond,e,lp,24)
    # Per kg of process extraction at the final turbine inlet.
    # Heat is delivered to saturated liquid. The return throttles to the hotwell.
    passed=(b-sat(mid,0))/(sat(mid,1)-sat(mid,0)) if inlet!=b else 1
    taps.append([round((d-e)/1000,7),round((d-sat(low,0))/1000,7),round(passed,10)])
    wet=min(e,sat(cond,1))
    row[9]=curve(([state(cond,e)] if e>wet else [])+[state(cond,wet-(wet-liquid)*j/24) for j in range(24)]+[state(cond,liquid)])
    row[10]=curve(state(p,h) for p,h,_ in extra)
    traces.append(row)

def write(file,rows):
    (data/file).write_text(''.join('{'+','.join(map(str,row))+'},\n' for row in rows))
def generate():
    # Dome goes from liquid to vapor via the IAPWS critical state.
    ps=[PropsSI('P','T',273.15+t,'Q',0,fluid) for t in [*range(2,372,3),372,373,373.5,373.85,373.93]]
    critical=(220.64,373.946,2087.547,4.412021,-1)
    assert curve([state(p,sat(p,0)) for p in ps]+[critical]+[state(p,sat(p,1)) for p in reversed(ps)])==1
    for source,name in [(0,'SteamTable'),(1,'Pwr'),(2,'Combined'),(4,'Super'),(5,'Ultra'),(3,'Flash')]:
        mid,low={1:([8,11,14,17],[2,3,5]),3:([2,2.5,3,4],[.6,.9,1.2])}.get(source,([20,30,40,50],[4,7,10]))
        cases=product([0] if source==3 else [0,1],range(1 if source==3 else 6),mid,low,[5,8,12,18],[86,90],[88,92],[84,88])
        rows=[solve(source,*case,trace=trace) for case in cases]
        if source>=4:
            write(name+'.inl',rows)
        else:
            old=(data/(name+'.inl')).read_text().splitlines()
            assert len(old)==len(rows)
            for calc,text in zip(rows,old):
                existing=list(map(float,text.strip('{},').split(',')))
                assert len(existing)==10 and all(abs(a-b)<.0001 for a,b in zip(calc,existing)),(calc,existing)
        print(name,len(rows),len(points),len(spans),flush=True)
    assert len(traces)==23424
    reduced=[]
    for source in [0,1,2,4,5,3]:
        mid,low={1:([8,11,14,17],[2,3,5]),3:([2,2.5,3,4],[.6,.9,1.2])}.get(source,([20,30,40,50],[4,7,10]))
        for pressures,front,tail in [(mid,[86,90],[84,88]),(mid,[86,90],[88,92]),(low,[88,92],[84,88])]:
            for rh,n,p,kpa,first,last in product(range(1 if source==3 else 2),range(1 if source==3 else 6),pressures,[5,8,12,18],front,tail):
                reduced.append(solve(source,rh,n,p,p,kpa,first,90,last,trace=trace))
    assert len(reduced)==10736
    for source in [0,1,2,4,5,3]:
        for pair in [[86,90],[88,92],[84,88]]:
            for kpa,eff in product([5,8,12,18,100,300,500],pair):
                reduced.append(solve(source,0,0,kpa/100,kpa/100,kpa,eff,90,90,trace=trace))
    assert len(spans)<65536 and len(traces)==34412
    write('Reduced.inl',reduced)
    write('Taps.inl',taps)
    print('Total',len(traces),'paths',len(spans),'curves')
    write('States.inl',([str(float(num))+'f' for num in point] for point in points))
    write('Spans.inl',spans)
    write('Traces.inl',traces)
    (data/'Samples.inl').write_text(''.join(','.join(map(str,indices[i:i+24]))+',\n' for i in range(0,len(indices),24)))
if __name__=='__main__':generate()

