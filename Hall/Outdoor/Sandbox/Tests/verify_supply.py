"""Independent HEOS Rankine check. Hold calculated pressure losses and
pump efficiencies fixed, recompute heat rate, cycle and electrical output.
All derived powers in MW, entropy and enthalpy in kJ/kg units."""
from pathlib import Path
import json, math, subprocess
from CoolProp.CoolProp import PropsSI
root=Path(__file__).parent
source=json.loads(subprocess.check_output(['node', 'energy_samples.cjs'],cwd=root))
data={}
def state(output,p,f,v):
    return PropsSI(output,'P',p*1e5,f,v,'HEOS::Water')
for i,a in enumerate(source):
    curves=a['losses']
    pc=a['cond']
    steam_p=a['base']
    feed_h=state('H',pc,'Q',0)*.001
    feed_rho=state('D',pc,'Q',0)
    # Feed-pump work at the hotwell specific volume, then pipe heat losses.
    lift=steam_p-pc+curves['7']['dp']+curves['6']['dp']
    wp=100*lift/(feed_rho*a['feed'])
    h0=feed_h+wp-curves['6']['dh']-curves['7']['dh']
    main=('T',a['temp']+273.15) if i>=4 else ('Q',1.)
    h1=state('H',steam_p,*main)*.001
    s1=state('S',steam_p,*main)*.001
    rate=a['heat']*1000/(h1-h0)
    h2=h1-curves['0']['dh']
    s2=state('S',steam_p-curves['0']['dp'],'H',h2*1000)
    h3s=state('H',pc+curves['2']['dp'],'S',s2)*.001
    h3=h2-(h2-h3s)*a['eff']
    h4=h3-curves['2']['dh']
    quality=state('Q',pc,'H',h4*1000)*100
    turbine=(h2-h3)*rate*.001
    gross=turbine*a['gen']
    pump=wp*rate*.001/.96
    reject=(h4-feed_h)*rate*.001
    net=gross-pump-a['others']
    values={'h':h1,'s':s1,'flow':rate,'quality':quality,'turbine':turbine,'reject':reject,'gross':gross,'pump':pump,'net':net,'eta':net*100/a['thermal']}
    def record(k,v):
        error=abs(a[k]-v)/abs(v)
        assert math.isfinite(error) and error<(.004 if k=='pump' else .003),(a['name'],k,a[k],v,error)
        return {'solver':a[k],'heos':v,'relativeError':error}
    rows=data[a['name']]={k:record(k,v) for k,v in values.items()}
    print(a['name'],round(net,3),round(100*max(q['relativeError'] for q in rows.values()),5),'% maximum error')
(root.parent/'HEOS.json').write_text(json.dumps(data,indent=2)+'\n',encoding='utf8')
