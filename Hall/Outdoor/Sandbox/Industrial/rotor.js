// Optional flow path. Lengths on the component drawing are in mm.
// One descriptor is shared by the steam calculation, mesh and clearance tool.
const rtLimits={flows:[1,2,1],pairs:[1,8,1],hub:[350,4000,1],span:[30,2100,1],
 pitch:[100,1450,1],blades:[16,180,1],root:[15,100,1],bore:[220,1800,1],
 tilt:[-40,40,1],hood:[0,2,1],seal:[0,2,1],clearance:[.1,5,.01],
 bearing:[0,2,1],material:[0,1,1],turn:[0,2,1],shell:[0,1,1],block:[0,15,.1]};
const rtRows=p=>p.rows?.length||p.rotor.pairs;
function rtValid(p){
 const t=p.rotor;
 if(p.rpm!==undefined&&(p.k!=='gen'||![1500,1800,3000,3600].includes(p.rpm)))return false;
 if(t===undefined)return true;
 if(t?.sliding!==undefined&&![0,1].includes(t.sliding))return false;
 if(t?.stages!==undefined&&(!Array.isArray(t.stages)||t.stages.length>8||!t.stages.every(row=>row===null||
   row&&Number.isInteger(row.span)&&row.span>=10&&row.span<=2100&&Number.isInteger(row.blades)&&row.blades>=16&&row.blades<=180&&
   Number.isInteger(row.guides)&&row.guides>=16&&row.guides<=180&&Number.isInteger(row.angle)&&Math.abs(row.angle)<=50)))return false;
 return turbines.includes(p.k)&&!!t&&Object.entries(rtLimits).every(([key,[lo,hi,step]])=>{
  const v=t[key];return Number.isFinite(v)&&v>=lo&&v<=hi&&Math.abs(Math.round(v/step)-v/step)<1e-7
 })
}
function rtSpeed(b,gen){return gen?.rpm||(b.parts.some(o=>o.k==='atom')?1800:3600)}
function rtFrequency(b,gen){return [1500,3000].includes(rtSpeed(b,gen))?50:60}
function rtMachine(r,p){return r?.machines?.find(m=>m.drives.some(t=>t.id===p.id))}
function rtSection(p,r){
 const a=r?.assign?.get(p.id);
 if(!a||!r.solved||a[1]!==1)return null;
 const reading=i=>sectionMetric(a,i),frac=reading(0);
 const kg=s(4)*bm8(a[0],4,0,0)*frac;
 const incoming=model.links.findIndex(t=>t[2]===p.id&&t[3]==='i');
 const line=r.runs?.get(incoming),entrance=line?.governor?.state||line?.flow?.outlet;
 const h=a[3]!=null?reading(7):entrance?.h,pin=a[3]!=null?reading(6):entrance?.p;
 const work=reading(1)/frac,exit=reading(5);
 if(!(kg>0&&pin>exit&&h>work&&work>0))return null;
 const out=waterPH(exit,h-work),inlet=waterPH(pin,h),m=rtMachine(r,p);
 if(!(out.v>0&&inlet.v>0))return null;
 return {kg,exit,pin,h,work,inlet,out,volume:kg*out.v,kw:kg*work,rpm:rtSpeed(model,m?.generator),gen:m?.generator.id,
   last:a[2]===r.units[a[0]].t.length-1}
}
function rtArea(hub,span,flows,block){
 return flows*Math.PI*span*(hub+span)*1e-6*(1-block*.01)
}
function rtInitial(p,r){
 const section=rtSection(p,r),lp=p.k==='lp',ip=p.k==='ip',f=frameFactor(p);
 const rpm=section?.rpm||rtSpeed(model),slow=rpm<2500,flows=lp?2:1;
 const hub=lp?(slow?2500:1500):Math.round((ip?1240:1080)*f);
 const target=section?.volume||((lp?1700:ip?42:12)*f*f);
 const span=(Math.sqrt(hub**2+4e6*target/(Math.PI*(lp?165:ip?115:85)*flows*.96))-hub)*.5;
 const pairs=p.rows.length||({hp:7,ip:6,lp:5})[p.k];
 const ref=(envelope[p.k][0]-(lp?3.22:3.35))*f;
 return {flows,pairs,sliding:0,hub,span:clamp(Math.round(span),45,lp?slow?1730:1010:1250),
  pitch:clamp(Math.floor(ref*1000/(pairs*flows)),135,1450),blades:lp?64:76,
  root:lp?18:45,bore:Math.round(f*(lp?660:550)),tilt:lp?24:12,hood:1,seal:0,clearance:.65,
  bearing:0,material:0,turn:1,shell:0,block:4}
}
function rtShape(p){
 const t=p.rotor,f=frameFactor(p),k=p.k,scale=1/(p.fabrication||1),m=scale*.001;
 const pairs=rtRows(p),lp=k==='lp',length=t.flows*pairs*t.pitch*m,arc=length/t.flows;
 const shaft=4*f,hub=t.hub*m/2,tip=hub+t.span*m,bore=t.bore*m;
 const radius=Math.max(tip+.21*f,lp?2.12*f:1.33*f)+(t.shell?.2:0)*f;
 const hood=lp?[.22,.48,.83][t.hood]*f:.19*f;
 const outer=radius+hood;
 const width=Math.max(envelope[k][0]*f,length+(t.flows===2?.44:0)*f+(lp?2.78:3.35)*f);
 const depth=2*outer+1.42*f;
 const height=shaft+outer+(lp?.86:1.06)*f;
 return {pairs,lp,scale,f,hub,tip,bore,shaft,radius,outer,width,depth,height,length,arc,
  left:t.flows===1?-arc/2:.22*f,space:t.pitch*m}
}
function rtSocket(p,t){
 const q=rtShape(p),split=p.rotor.flows===2;
 if(t.service==='shaft')return {...t,x:(t.key==='L'?-.5:.5)*q.width,y:q.shaft,z:0};
 if(t.key==='i')return {...t,x:split?0:-.4*q.length,y:q.height,z:0,axis:[0,1,0]};
 if(t.key==='b')return {...t,x:q.length*.21,y:q.shaft-.41,z:q.depth/2,axis:[0,0,1]};
 if(q.lp&&p.y>=12)return {...t,x:split?0:q.length*.39,y:0,z:0,axis:[0,-1,0]};
 if(p.k==='ip'&&!split)return {...t,x:q.length*.39,y:q.height,z:0,axis:[0,1,0]};
 return {...t,x:split?0:q.length*.38,y:q.shaft-.36,z:-q.depth/2,axis:[0,0,-1]}
}
// The yard already charges for complete casings and thermodynamic blade
// pairs. Charge only incremental construction features and oversizing here.
function rtPrice(p){
 const t=p.rotor;if(!t)return 0;
 const f=frameFactor(p),q=rtShape(p);
 const base=(p.k==='lp'?155:105)*1000*244*(304.7/251.107)*f**2;
 const volume=q.width*q.height*q.depth;
 const reference=envelope[p.k].reduce((v,w)=>v*w*f,1);
 const premium=.046*Math.max(0,(volume/reference)**.64-1)+
  .017*t.shell+[0,.007,.019][t.seal]+[0,.004,.008][t.bearing]+
  [0,.002,.005][t.turn]+.021*t.material*Math.pow(t.span/900,.7)+
  (p.k==='lp'?[0,.004,.014][t.hood]:0)+.003*(t.flows-1)+
  Math.max(0,t.blades-50)*.000027*q.pairs*t.flows;
 return Math.round(base*premium)
}
function rtLoss(p,q){
 const t=p.rotor,shape=rtShape(p),area=rtArea(t.hub,t.span,t.flows,t.block);
 const axial=q.volume/area,tip=Math.PI*(t.hub+2*t.span)*.001*q.rpm/60;
 const omega=Math.PI*q.rpm/30,torque=q.kw/omega;
 const stress=16*torque*1000/(Math.PI*shape.bore**3)*1e-6;
 const speedRatio=tip/(t.material?815:735);
 const density=t.material?4500:7800;
 const bladeStress=.5*density*omega**2*(shape.tip**2-shape.hub**2)*.55e-6;
 const dynamic=axial**2*.0005;
 const leaving=q.last?dynamic*[1.05,.75,.51][t.hood]+.00036*Math.max(0,120-axial)**2:dynamic*.12;
 const reference=q.last?165**2*.0005*.75:100**2*.0005*.12;
 const gland=clamp(.006*t.clearance/.65*[1,.64,.41][t.seal]*(1+.035*(shape.pairs-5)),0,.15);
 const bearing=[.0019,.00125,.00105][t.bearing];
 const stages=rtSchedule(p,q);
 const custom=stages.filter(z=>z.custom);
 const passageLoss=custom.reduce((sum,z)=>sum+.18*Math.max(0,z.axial-175)**2*.0005+
  .00008*q.work*(Math.abs(z.angle-t.tilt)+Math.abs(z.guides-z.blades)*.15),0);
 const secondary=passageLoss/q.work+(.0016*Math.abs(t.tilt-18)/10+.002*Math.abs(64/t.blades-1)+.0004*Math.max(0,5-shape.pairs));
 // Reference efficiencies incorporate a standard exit, gland and bearing.
 // Replace these losses instead of subtracting them twice.
 const correction=(leaving-reference)/Math.max(25,q.work)+gland-.006+bearing-.0019+secondary;
 const factor=clamp(1-correction,.55,1.035);
 const inertia=rtInertia(p,q.rpm);
 const warnings=[],faults=[];
 for(const z of custom){
  if(z.axial>420)faults.push('Pair '+(z.i+1)+' throat velocity too high. Increase the blade span.');
  if(z.tip>shape.radius-.05)faults.push('Pair '+(z.i+1)+' blades intersect the casing. Reduce span or enlarge the shell.')
 }
 if(t.hub<=t.bore+90)faults.push('Shaft leaves no wheel root. Enlarge the hub.');
 if(shape.outer>shape.shaft-.1)faults.push('Exhaust hood extends below its bedplate. Change frame or tip diameter.');
 if(speedRatio>1)faults.push('Tip speed exceeds the selected blade material screen.');
 if(stress>165)faults.push('Shaft torsion above the model limit. Increase shaft diameter.');
 if(bladeStress>(t.material?680:720))faults.push('Blade stress exceeds the simplified material screen.');
 if(axial>(q.last?410:340))faults.push('Exit area cannot pass this volume. Increase span or add a flow path.');
 if(axial<65&&q.last)warnings.push('Low exhaust velocity · review ventilation at reduced load.');
 if(q.out.x>=0&&q.out.x<.88)warnings.push('Wet exhaust · inspect moisture separation or reheat.');
 if(t.pitch<130)warnings.push('Limited axial clearance between stages.');
 if(t.clearance<.25)warnings.push('Tight gland clearance · check rubbing allowance.');
 return {...q,inertia,area,axial,stages,tip,torque,stress,bladeStress,dynamic,leaving,reference,gland,bearing,secondary,
  lossKW:correction*q.kw,factor,warnings,faults,price:rtPrice(p)}
}

function rtBlade(p,i){
 const t=p.rotor,m=rtRows(p),custom=t.stages?.[i];
 const z=m===1?1:i/(m-1);
 const span=i===m-1?t.span:custom?.span??Math.max(10,Math.round(t.span*(.01*t.root+(1-.01*t.root)*z**(p.k==='lp'?2.15:1.25))));
 const blades=custom?.blades??t.blades;
 return {i,custom:!!custom,span,blades,guides:custom?.guides??Math.max(16,blades-4),angle:custom?.angle??t.tilt,
  tip:.001*(t.hub*.5+span)}
}
function rtSchedule(p,q){
 const t=p.rotor,n=rtRows(p),rows=rtBlading(p);
 let prev=q.inlet;const results=[];
 for(let j=0;j<n;j++){
  const stage=rtBlade(p,j),row=rows[j];
  const dest=j===n-1?q.exit:row?row[0]*.001:q.pin*(q.exit/q.pin)**((j+1)/n);
  const eta=row?(row[3]*.001+(1-row[3]*.001)*row[1]*.001)*row[2]*.001:p.eta*.01;
  // Intermediate states with no explicit blade schedule are for sizing
  // only. The endpoint is always the actual casing exhaust.
  let out=q.out;
  if(j<n-1&&row){
   try{out=pxExpand(prev,dest,eta)}catch{out=null}
  }else if(j<n-1)out=waterPH(dest,q.h-q.work*(j+1)/n);
  const area=rtArea(t.hub,stage.span,t.flows,t.block);
  const axial=out?q.kg*out.v/area:0;
  results.push({...stage,dest,eta,area,axial,dh:out&&prev?prev.h-out.h:0});
  prev=out
 }
 return results
}
function rtAutoRows(p,q){
 const n=rtRows(p),rows=[],first=Math.min(160,q.pin*(q.exit/q.pin)**(1/n));
 // The steam table accepts a supercritical inlet. Interior blade-pair
 // pressure entries are limited to 160 bar in the train file format.
 const ratio=n>1?(q.exit/first)**(1/(n-1)):1;
 for(let j=0;j<n;j++){
  const pressure=j===n-1?0:Math.round(first*1000*ratio**j);
  if(j<n-1&&(pressure>160000||pressure<=q.exit*1000||pressure>=(rows.at(-1)?.[0]??q.pin*1000)))return null;
  rows.push([pressure,960,Math.min(1000,Math.round(p.eta*10/.98)),500])
 }
 return rows
}

// Solid shaft, annular wheel webs and tapered blade mass approximations.
// The inertia estimate excludes the generator, seals and stationary parts.
function rtInertia(p,rpm){
 const q=rtShape(p),t=p.rotor,shaftRadius=q.bore/2;
 const steel=7800,shaftMass=steel*Math.PI*shaftRadius**2*q.width;
 let mass=shaftMass,J=shaftMass*shaftRadius**2*.5;
 for(let j=0;j<q.pairs;j++){
  const z=rtBlade(p,j),span=z.span*.001;
  const wheel=steel*Math.PI*Math.max(0,q.hub**2-shaftRadius**2)*Math.min(.33*frameFactor(p),q.space*.34)*.72;
  const chord=Math.min(q.space*.368,2*Math.PI*(q.hub+.45*span)/z.blades*1.31);
  const blades=(t.material?4500:steel)*z.blades*span*chord**2*.072;
  mass+=t.flows*(wheel+blades);
  J+=t.flows*(wheel*(q.hub**2+shaftRadius**2)/2+blades*(q.hub**2+q.hub*span+span**2/3))
 }
 return {mass,J,energy:.5*J*(rpm*Math.PI/30)**2*1e-6}
}
function rtOperating(r){
 let energy=0,gearMW=0,turnRPM=0;
 for(const train of r.machines||[]){
  let mode=0;
  for(const p of train.drives)if(p.rotor){
   energy+=r.rotors?.get(p.id)?.inertia.energy||0;
   mode=Math.max(mode,p.rotor.turn)
  }
  if(mode){gearMW+=mode===1?.032:.055;turnRPM=Math.max(turnRPM,mode===1?3:6)}
 }
 return {energy,gearMW,turnRPM}
}
