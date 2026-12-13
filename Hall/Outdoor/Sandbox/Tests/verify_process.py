"""Independent Lakeshore district heat benchmark using HEOS.
Use the game's solved line losses and pressure setpoints only. Derive mass
flows from a closed-form boiler + bleed energy balance for this topology.
"""
import json, subprocess
from pathlib import Path
from CoolProp.CoolProp import PropsSI
here=Path(__file__).parent
data=json.loads(subprocess.check_output(['node','-e',"""
const {lab}=require('../../Studio/yard_lab.cjs');
console.log(JSON.stringify(lab(`
const cases=[];
for(const level of [55,80,100])for(const duty of [5,20,65,120]){
 const b=lakeshore();run(b);b.processNet=pxPlan(b,1);
 const g=b.processNet;
 const a=pxTakeoff(g,g.nodes.find(n=>n.part===2),'district',duty);
 const sim=fleetCreate(b);sim.rows[0].load=level;
 const t=fleetRates(sim),r=sim.cycle;
 if(!r.ok||t.online!==1)throw Error(r.error||'dispatch failure');
 const losses=r.edges.map(e=>[e.dp,e.dh]);
 const pc=r.nodes.find(n=>n.kind==='cond').press;
 cases.push({level,duty,pc,losses,actual:[r.edges[0].mass,r.edges[11].mass,r.edges[13].mass,r.edges[12].mass,r.work,r.pump,r.reject]})
}
return cases
`)))
"""],cwd=here))
def state(p,key,v,prop='H'):
    return PropsSI(prop,'P',p*1e5,key,v,'HEOS::Water')
def sl(p):return state(p,'Q',0)/1000
def sv(p):return state(p,'Q',1)/1000
def expand(p,h,q,eta):
    s=state(p,'H',h*1000,'S')
    return eta*(h-state(q,'S',s)/1000)
peak=[0]*7
for c in data:
    d,h=zip(*c['losses'])
    pc=c['pc']
    hpIn=sv(57.6)-h[0]
    hp=expand(57.6-d[0],hpIn,11,.90)
    stage=hpIn-hp
    x=(stage-sl(11))/(sv(11)-sl(11))
    pm=11-d[11]
    low=(pm+d[8]-pc)*100/state(pc,'Q',0,'D')/.82
    high=(57.6+d[10]+d[9]-pm)*100/state(pm,'Q',0,'D')/.82
    cold=sl(pc)+low-h[8]
    y=(sl(pm)-cold)/(stage-h[11]-cold)
    feed=sl(pm)+high-h[9]-h[10]
    hot=state(11-d[1],'T',258+273.15)/1000
    reheat=hot-sv(11)+h[1]
    returned=state(11-d[13],'T',65+273.15)/1000
    client=1000*c['duty']/(stage-h[13]-returned)
    main=(34000*c['level']+client*x*reheat)/(sv(57.6)-feed+(1-y)*x*reheat)
    steam=main*(1-y)-client
    lp=0
    reject=(returned-h[14]-sl(pc))*client+(sl(11)-sl(pc))*steam*(1-x)
    for i in range(3):
        inlet=hot-h[2+i]
        delta=expand(11-d[1]-d[2+i],inlet,pc+d[5+i],.88)
        lp+=delta*steam*x/3
        reject+=(inlet-delta-h[5+i]-sl(pc))*steam*x/3
    expected=[main,main*y,client,steam*(1-x),(main*hp+lp)*.001,main*(high+low*(1-y))*.001,reject*.001]
    for i,(target,observed) in enumerate(zip(expected,c['actual'],strict=True)):
        error=abs(target-observed)/target
        assert error<.001,(c['level'],c['duty'],i,target,observed,error)
        peak[i]=max(peak[i],error)
print('PASS independent steam network, 12 HEOS heat and load cases. Maximum relative errors',peak)
