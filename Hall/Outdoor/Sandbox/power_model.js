// Balanced three-phase loss and cost screen for an optional unit switchyard.
// Values are line-to-line kV, real MW, MVA and per-phase resistance.
// The original utility interface stays in effect until grid hardware is placed.
const gridKinds=['gsu','bay','bess'];
const generatorKinds=['gen','gas'],busKV=[115,138,230,345,500],unitKV=[13.8,18,21,24,27];
const electricalSettings={
 gen:{to:0,genV:2,pf:95,feeds:1},gas:{to:0,genV:2,pf:95,feeds:1},
 gsu:{to:0,genV:2,voltage:2,mva:300,count:1,off:0,iron:750,copper:2800,lines:1,cooling:0,fans:80,duct:0},
 bay:{voltage:2,limit:450,closed:1,paths:1,amps:2000,tie:0,gridX:0,height:32,span:190},
 bess:{to:0,mw:25,hours:4,efficiency:85,enabled:1}
};
const electricalLimits={
 cooling:[0,3],fans:[10,400],duct:[0,1],tie:[0,1],gridX:[0,13],height:[22,56],span:[100,320],
 to:[-1,10000000],genV:[0,4],voltage:[0,4],mva:[5,1500],count:[1,4],off:[0,4],
 pf:[70,100],iron:[100,3500],copper:[400,13000],feeds:[1,8],lines:[1,6],
 limit:[1,9000],closed:[0,1],paths:[1,4],amps:[400,5000],
 mw:[1,150],hours:[1,10],efficiency:[60,97],enabled:[0,1]
};
function powerSpec(p){
 return {...electricalSettings[p.k],...p.electrical}
}
function electricalItem(p){return !!p&&gridKinds.includes(p.k)}
function validElectrical(p){
 if(p.electrical===undefined)return true;
 const base=electricalSettings[p.k];
 return !!base&&!!p.electrical&&typeof p.electrical==='object'&&!Array.isArray(p.electrical)&&
   Object.entries(p.electrical).every(([k,v])=>Object.hasOwn(base,k)&&Number.isInteger(v)&&v>=electricalLimits[k][0]&&v<=electricalLimits[k][1])
}
function powerTarget(p){
 return generatorKinds.includes(p.k)?'gsu':p.k==='gsu'||p.k==='bess'?'bay':null
}
function powerDestination(b,p){
 const target=powerTarget(p);if(!target)return;
 const id=powerSpec(p).to;
 const peers=b.parts.filter(x=>x.k===target);
 if(!id)return peers.length===1?peers[0]:null;
 return peers.find(x=>x.id===id)
}
function copyTies(b,map){
 for(const p of b.parts){
  const to=p.electrical?.to;
  if(to>0)p.electrical.to=map.has(to)?map.get(to):-1
 }
}
function gridHalves(p,out=true){
 const [w,d,h]=dims(p);
 if(p.k==='gsu')return out?[6.39,9,0]:[-6.39,6.25,0];
 if(p.k==='bay')return [-6.65,13.8,0];
 if(p.k==='bess')return [-w*.5+1.5,1.7,d*.32];
 if(p.k==='gen')return [w*.21,h*.29,d*.455];
 return [w*.41,3.1,d*.5]
}
function powerTerminal(p,out=true,phase=0){
 const [x,y,z]=gridHalves(p,out);
 const pitch=(p.k==='bay'?3.5:p.k==='gsu'?out?2.29:1.72:.72)*phase;
 const along=generatorKinds.includes(p.k);
 const [u,w]=offset(p,x+(along?pitch:0),z+(along?0:pitch));
 return new T.Vector3(p.x+u,p.y+y,p.z+w)
}
function powerRoute(a,b,phase=0){
 const start=powerTerminal(a,true,phase),end=powerTerminal(b,false,phase);
 const high=a.k==='gsu',store=a.k==='bess';
 if(high&&powerSpec(a).duct){
  const [du,uv]=offset(a,1.85,0),[dw,vi]=offset(b,-1.67,0);
  const m=start.clone().add(new T.Vector3(du,0,uv)),n=end.clone().add(new T.Vector3(dw,0,vi));
  return cleanBends([start,m,m.clone().setY(-2.2),n.clone().setY(-2.2),n,end])
 }
 if(high){
  const delta=start.distanceTo(end),sag=Math.min(3.8,.032*delta),points=[];
  for(let i=0;i<=15;i++){
   const t=i/15,v=start.clone().lerp(end,t);v.y-=sag*4*t*(1-t);points.push(v)
  }
  return points
 }
 const z=offset(a,0,2.6);
 const offsetPt=start.clone().add(new T.Vector3(z[0],0,z[1]));
 const y=store?-1.6:-1.1;
 // Separate buried bus sections and deck exit risers. The route includes
 // their vertical distance, service loop and actual terminal pitch.
 const delta=offset(b,-2.75,0),riser=end.clone().add(new T.Vector3(delta[0],0,delta[1]));
 return cleanBends([start,offsetPt,offsetPt.clone().setY(y),riser.clone().setY(y),riser,end])
}
function gridEstimate(p){
 const e=powerSpec(p);
 if(p.k==='gsu'){
  // 69 kV row of MISO MTEP24, table 2.3-7 as a voltage-class proxy.
  const perMVA=[4564,5050,5896,7239,9336][e.voltage];
  return (perMVA*e.mva*1.72+420000)*e.count
 }
 if(p.k==='bay'){
  const interrupt=[59364+9498,62332+10092,112791+11873,373398+17809,491531+23745][e.voltage];
  return e.paths*(4.6*interrupt+850000)*(1+.16*(e.amps/2000-1))
 }
 if(p.k==='bess')return e.mw*1000*(344+350*e.hours);
 return 0
}
function transformerLoss(e,mva){
 const n=Math.max(0,e.count-e.off),full=n*e.mva;
 // Three transformer ratings, two banks of radiator fans. Cooling mode
 // limits MVA but does not change winding resistance or the iron losses.
 const load=full?mva/full:0,mode=e.cooling||0;
 const stages=!n?0:mode?mode-1:load>.8?2:load>.6?1:0;
 const rated=full*(mode?[0,.6,.8,1][mode]:1),continuous=full*(.6+.2*stages);
 return {rated,n,full,continuous,stages,load,fanMW:full*(e.fans??80)*stages*.5/1e6,
   noLoad:full*e.iron/1e6,winding:full*e.copper*load*load/1e6}
}
function gridCurrent(mva,kv){
 return 1000*mva/(Math.sqrt(3)*kv)
}
function gridCable(r,mva,kv,parallel){
 const I=gridCurrent(mva,kv),R=r.length*.001*r.ohm/parallel;
 r.volts=kv;r.amps=I;r.parallel=parallel;r.mva=mva;
 r.loss=3*I*I*R/1e6;
 return r.loss
}
function electricalNetwork(b,powers,defaultLoss,gross,house,checkTrip=null){
 const g={devices:new Map(),edges:[],issues:[],capital:0,service:0,gsu:0,fanMW:0,lines:0,core:0,copper:0,batteryMW:0,batteryMWh:0,
  gridLimit:0,explicit:b.parts.some(p=>p.k==='bay'||p.k==='gsu'),sourcePower:gross,loss:0};
 const issue=(p,msg)=>g.issues.push({id:p.id,msg:title(p)+' · '+msg});
 const gsus=b.parts.filter(p=>p.k==='gsu'),bays=b.parts.filter(p=>p.k==='bay');
 const storage=b.parts.filter(p=>p.k==='bess');
 const machines=b.parts.filter(p=>generatorKinds.includes(p.k));
 const by=p=>g.devices.get(p.id);
 for(const p of [...machines,...gsus,...bays,...storage]){
  const e=powerSpec(p),quote=gridEstimate(p);
  const service=p.k==='bess'?e.mw*40000:quote*.015;
  const rec={p,e,quote,service,mw:0,mvar:0,mva:0,loss:0,feeds:[],out:null};
  g.devices.set(p.id,rec);g.capital+=quote;g.service+=service
 }
 const edge=(p,q)=>{
  const high=p.k==='gsu',ess=p.k==='bess',e=powerSpec(p);
  const path=powerRoute(p,q),length=polyLength(path);
  const price=length*(high?(e.duct?11200:3500)*e.lines:ess?890:4360*e.feeds);
  const r={a:p,b:q,path,length,price,ohm:high?(e.duct?.041:.062):ess?.042:.0051,loss:0};
  by(p).out=r;by(q).feeds.push(p);
  g.capital+=price;g.service+=price*.0075;
  g.edges.push(r);return r
 };
 for(const p of storage){
  const rec=by(p),e=rec.e;
  if(e.enabled){g.batteryMW+=e.mw;g.batteryMWh+=e.mw*e.hours}
  const q=powerDestination(b,p);
  if(q)edge(p,q);else if(g.explicit||e.to!==0)issue(p,'Select an export bay for the storage inverter.')
 }
 if(!g.explicit){
  g.loss=defaultLoss;g.net=gross-house-defaultLoss;g.gridLimit=Infinity;
  return g
 }
 for(const p of machines){
  const source=powers.get(p.id)||0,e=by(p).e;
  const mw=source,mva=mw/(e.pf*.01),mvar=Math.sqrt(Math.max(0,mva*mva-mw*mw));
  const rec=by(p);Object.assign(rec,{mw,mva,mvar});
  const dest=powerDestination(b,p);
  if(!dest){issue(p,'Choose a step-up bank in Electrical.');continue}
  const bus=by(dest);
  if(bus.e.genV!==e.genV)issue(p,'Generator and transformer input voltages differ.');
  rec.loss=gridCable(edge(p,dest),mva,unitKV[e.genV],e.feeds);g.lines+=rec.loss;
  if(rec.out.amps/e.feeds>40000)issue(p,'Generator leads exceed 40 kA per run. Increase parallel feeds.');
  bus.mw+=mw-rec.loss;bus.mvar+=mvar
 }
 for(const p of gsus){
  const rec=by(p),e={...rec.e};
  if(checkTrip===p.id)e.off++;
  rec.mva=Math.hypot(rec.mw,rec.mvar);
  const bank=transformerLoss(e,rec.mva);Object.assign(rec,bank);
  if(!rec.feeds.length)issue(p,'Assign a generator to this bank.');
  if(!rec.n)issue(p,'All transformers are isolated.');
  if(rec.mva>rec.rated+.001&&rec.n)issue(p,'Apparent power exceeds the active MVA rating.');
  rec.loss=rec.noLoad+rec.winding+rec.fanMW;g.fanMW+=rec.fanMW;
  g.gsu+=rec.loss;g.core+=rec.noLoad;g.copper+=rec.winding;
  const dest=powerDestination(b,p);
  if(!dest){issue(p,'Choose a grid bay to complete the export path.');continue}
  const yard=by(dest);
  if(yard.e.voltage!==e.voltage)issue(p,'High-side voltage does not match the export bay.');
  const link=edge(p,dest),resistance=gridCable(link,rec.mva,busKV[e.voltage],e.lines);
  if(link.amps/e.lines>3000)issue(p,'High-side circuit exceeds 3 kA. Increase circuits or voltage.');
  if(!e.duct){
   if(link.length>185)issue(p,'Unsupported span exceeds 185 m. Select a duct bank or move the bay.');
   const wires=[-1,0,1].map(phase=>powerRoute(p,dest,phase));
   for(const element of b.parts){
    if(element===p||element===dest)continue;
    const bound=workBounds(element,.7);
    if(wires.some(line=>line.slice(1).some((pt,j)=>intersectsBox(line[j],pt,bound)))){
     issue(p,'Span crosses '+title(element)+'. Change the feeder or move the bay.');break
    }
   }
  }
  g.lines+=resistance;yard.mw+=rec.mw-rec.loss-resistance;yard.mvar+=rec.mvar
 }
 g.loss=g.lines+g.gsu;g.net=gross-house-g.loss;
 const preLineNet=gross-g.loss;
 for(const p of bays){
  const r=by(p),e=r.e;
  const share=r.mw/Math.max(1e-6,preLineNet);
  r.mw-=house*share;r.mva=Math.hypot(r.mw,r.mvar);
  r.amps=gridCurrent(r.mva,busKV[e.voltage]);
  r.limit=Math.min(e.limit,Math.sqrt(Math.max(0,(e.paths*e.amps*Math.sqrt(3)*busKV[e.voltage]/1000)**2-r.mvar**2)));
  r.sending=r.mw;
  evaluateRightOfWay(g,b,r,issue);
  if(r.mw<=0&&r.sending>0)issue(p,'The span loses the entire export. Shorten the route or increase voltage.');
  if(!r.feeds.some(x=>x.k==='gsu'))issue(p,'Connect a step-up transformer.');
  if(!e.closed)issue(p,'Export breaker is open.');
  else{
   if(r.amps>e.amps*e.paths+.01)issue(p,'Grid current exceeds the bay rating.');
   if(r.sending>e.limit+.001)issue(p,'Export exceeds the grid agreement.');
   g.gridLimit+=r.limit
  }
 }
 return g
}


function stationElectrical(b,result){
 const powers=new Map();
 for(const m of result.machines)powers.set(m.generator.id,m.mw||0);
 const gas=b.parts.find(x=>x.k==='gas');
 if(gas)powers.set(gas.id,s(59));
 return [powers,s(47),s(3),s(14)-s(47)]
}
function applyElectrical(result,fail){
 if(!model.parts.some(electricalItem))return;
 const input=stationElectrical(model,result);
 const grid=electricalNetwork(model,...input);
 result.grid=grid;grid.input=input;
 if(!game.yardGrid(grid.loss,grid.capital,grid.service)){
  fail('Electrical budget exceeds the supported calculation range.');return
 }
 for(const issue of grid.issues)fail(issue.msg,find(issue.id))
}
function setElectricalDefaults(p,b){
 if(p.k==='gsu'||p.k==='bay'){
  const heat=b.parts.find(o=>sources.includes(o.k));
  const nominal=heat?.variant?reactorFor(heat).rated:({fire:180,atom:1078,gas:649,geo:50}[heat?.k]||220);
  const target=50*Math.ceil(nominal*1.36/50);
  p.electrical=p.k==='gsu'?{count:target>750?2:1,mva:target>750?Math.ceil(target/2):target,voltage:target>750?3:2}:
   {limit:target,voltage:target>750?3:2,paths:target>750?2:1}
 }
 return p
}
function intertie(){
 const b=demo();b.name='Junction · Grid and storage';b.cfg.duty=2;b.cfg.capital=1;
 const add=(k,x,z,electrical)=>{
  const p=make(k,x,z,b.next++);p.electrical=electrical;b.parts.push(p);return p
 };
 const bank=add('gsu',42,32,{mva:120,count:3});
 const bay=add('bay',91,32,{limit:265,voltage:2});
 const battery=add('bess',50,86,{mw:50,hours:4});
 b.parts.find(p=>p.k==='gen').electrical={to:bank.id};
 bank.electrical.to=bay.id;battery.electrical.to=bay.id;
 b.groups=[{name:'Switchyard',ids:[bank.id,bay.id,battery.id]}];
 b.sitePlan={auto:true,props:true,runs:[[1,-42,54,124,54],[2,-54,21,24,21],[5,23,59,118,59],[3,24,19,24,47]]};
 return b
}


function storageLayout(p){
 const e=powerSpec(p),packs=Math.max(1,Math.ceil(e.mw*e.hours/5)),columns=Math.max(1,Math.ceil(Math.sqrt(packs/2.1)));
 const rows=Math.ceil(packs/columns);
 return {packs,columns,rows,w:columns*8.45+11,d:rows*4.35+6}
}
function gridSize(p){
 if(p.k==='bess'){const a=storageLayout(p);return [designNumber(a.w),designNumber(a.d),4.68]}
 if(p.k==='gsu'){
  const {count,mva}=powerSpec(p);
  return [18,designNumber(Math.max(15.5,count*8.2+5)),mva>600?11.2:10.75]
 }
 return [26,28,17]
}
function secureGrid(b,result){
 const grid=result.grid;
 if(!grid||!grid.explicit)return [];
 const sims=[];
 for(const p of b.parts.filter(x=>x.k==='gsu')){
  const e=powerSpec(p);
  if(e.off>=e.count)continue;
  const trial=electricalNetwork(b,...grid.input,p.id);
  const after=trial.devices.get(p.id);
  sims.push({id:p.id,mva:after.mva,rating:after.rated,margin:after.rated-after.mva,output:trial.net,issues:trial.issues})
 }
 return sims
}
function assignGrid(b,actor,to){
 if(!actor||!powerTarget(actor)||to>0&&!b.parts.some(p=>p.id===to&&p.k===powerTarget(actor)))return false;
 actor.electrical={...actor.electrical,to};return true
}
function layGrid(b,storage=false){
 const plant=clone(b);
 if(plant.parts.some(p=>p.k==='gsu'||p.k==='bay'))return {error:'Electrical hardware already present. Use the one-line to assign connections.'};
 if(!plant.parts.some(p=>p.k==='gen'))return {error:'Add a driven generator first.'};
 const source=plant.parts.find(p=>sources.includes(p.k)),center=layoutBounds(plant.parts).getCenter(new T.Vector3());
 const near=plant.parts.find(p=>p.k==='gen');
 const blocks=['gsu','bay',...storage?['bess']:[]].map(k=>setElectricalDefaults(make(k,0,0,plant.next++),plant));
 const [gsu,bay,bess]=blocks;
 const kv=unitKV[powerSpec(near).genV];
 gsu.electrical.to=bay.id;gsu.electrical.genV=unitKV.indexOf(kv);
 if(bess)bess.electrical={to:bay.id};
 const other=[...b.parts,...(b.district?.others||[]).flatMap(r=>r.unit.parts)];
 let best=Infinity,loc=null;
 for(const dir of [0,2,1,3])for(let j=1;j<=9;j++)for(let u=-j;u<=j;u++)for(const side of [-1,1]){
  const anchor={x:Math.round(near.x+u*21),z:Math.round(near.z+j*side*29)};
  const trial=blocks.map((p,i)=>{
   const [dx,dz]=offset({r:dir},i===1?47:0,i===2?51:0);
   return {...p,x:anchor.x+dx,z:anchor.z+dz,r:dir}
  });
  if(trial.some(p=>!insideSite(p)||other.some(q=>workBounds(p,3).intersectsBox(workBounds(q)))))continue;
  const score=Math.hypot(near.x-trial[0].x,near.z-trial[0].z)+.2*Math.hypot(center.x-trial[1].x,center.z-trial[1].z);
  if(score<best){best=score;loc=trial}
 }
 if(!loc)return {error:'No free switchyard footprint. Place individual parts instead.'};
 plant.parts.push(...loc);
 for(const m of plant.parts)if(generatorKinds.includes(m.k))assignGrid(plant,m,gsu.id);
 if(!validBay(plant))return {error:'Station limits reached.'};
 return {b:plant,ids:loc.map(p=>p.id)}
}

function doubleNetwork(){
 const b=layGrid(twin9(),false).b,tx=b.parts.find(o=>o.k==='gsu'),bay=b.parts.find(o=>o.k==='bay');
 Object.assign(tx,{x:42,z:48,r:2});Object.assign(bay,{x:-20,z:83,r:2,rightOfWay:[[-140,85],[-140,-80]]});Object.assign(bay.electrical,{gridX:10,tie:1});
 const tx2=clone(tx),bay2=clone(bay);tx2.id=b.next++;bay2.id=b.next++;tx2.electrical.to=bay2.id;
 Object.assign(tx2,{x:54,z:96,r:0});Object.assign(bay2,{x:125,z:96,r:0,rightOfWay:[[207,79],[213,-181]]});Object.assign(bay2.electrical,{gridX:13,tie:1});
 b.parts.find(p=>p.id===13).electrical.to=tx2.id;b.parts.push(tx2,bay2);
 b.name='Crossroads · Split grid';b.cfg.capital=1;
 b.groups=[{name:'West export',ids:[15,16]},{name:'East export',ids:[17,18]}];
 b.sitePlan={auto:true,props:true,runs:[[1,-64,62,189,62],[2,26,14,26,110],[5,-43,68,164,68]]};
 return b
}