// Physical assembly data. A port address is [part id, socket name].
const types={
 fire:['Boiler',6,5,11,'Heat supply'],atom:['Reactor',6,6,9,'Heat supply'],gas:['Gas + HRSG',7,5,7,'Heat supply'],geo:['Wellfield',6,5,6,'Heat supply'],
 hp:['HP turbine',4.6,3.4,3.4,'Expansion'],ip:['IP turbine',4.8,3.6,3.7,'Expansion'],lp:['LP turbine',5.4,4,4.2,'Expansion'],rh:['Reheater',3.6,3.4,5.2,'Expansion'],
 gen:['Generator',5.8,3.8,4.1,'Expansion'],
 cond:['Condenser',6,4,4,'Water circuit'],pump:['Feed pump',4.2,3.2,3,'Water circuit'],open:['Open mixer',4,3.4,4.5,'Water circuit'],closed:['Closed heater',4,3.2,3.7,'Water circuit'],
 cw:['CW pump',4.2,3.8,3.25,'Cooling'],wet:['Wet tower',6,6,9.5,'Cooling'],dry:['Air cooler',5,4,4.3,'Cooling'],hybrid:['Hybrid',6,6,7.4,'Cooling'],river:['River intake',5,4.5,4,'Cooling']
};
const sources=['fire','atom','gas','geo'],turbines=['hp','ip','lp'],coolers=['wet','hybrid','dry','river'],heaters=['open','closed'];
const services={shaft:['Shaft','#ffe77a',0xffc327],steam:['Steam','#ffaf48',0xe98a26],water:['Feedwater','#5fcaff',0x2a9eda],tap:['Bleed','#ff7e73',0xdd5645],cool:['Cold water','#53f6d9',0x00b59c],warm:['Warm return','#ff9372',0xfa573c],air:['Dry cooler link','#bccbf3',0x8596c1],drain:['Drain','#c8acff',0x9068c5]};
const card=k=>types[k][0],title=p=>card(p.k)+' '+String(p.id).padStart(2,'0'),find=id=>model.parts.find(p=>p.id===+id);
const defaults=()=>({qty:1,shares:[35,25],steam:0,weather:0,duty:1,tariff:3,fuel:1,capital:0,allowance:0,head:0,pressure:0,capacity:0,process:0,intake:0});
function blank(){return {loop11:1,name:'Untitled plant',parts:[],links:[],next:1,cfg:defaults()}}
function make(k,x,z,id,y=0,r=0){
 const group=turbines.indexOf(k);
 if(k==='cw')return {k,x,z,y,r,id,p:1,eta:80,hot:540,ttd:3,rows:[],rating:5};
 if(k==='gen')return {k,x,z,y,r,id,p:1,eta:98.5,hot:540,ttd:3,rows:[],rating:250};
 return {k,x,z,y,r,id,p:[30,7,.8][group]||1,eta:[90,92,88][group]||90,hot:540,ttd:3,rows:[]}
}
function sockets(p,q=model.cfg.qty,dry=airOnly11(model)){
 const a=[],[name,w,d]=types[p.k],k=p.k,X=w/2,Z=d/2;
 function port(key,service,out,x,y,z,label,axis){a.push({key,service,out,x,y,z,label,axis,id:p.id})}
 if(sources.includes(k)||k==='cond'){
  for(let i=0;i<q;i++){
   const off=(i-(q-1)/2)*1.45,tag=q===1?'':' '+letters8[i];
   if(k==='cond'){
    port('i'+i,'steam',false,off,4,0,'Exhaust'+tag,[0,1,0]);
    port('w'+i,'water',true,-X,1.3,off,'Condensate'+tag)
   }else{
    port('s'+i,'steam',true,X,3.3,off,'Live steam'+tag);
    port('f'+i,'water',false,off,1.45,Z,'Return'+tag)
   }
  }
  if(k==='cond'){
   if(dry)port('air','air',false,X,2,0,'Dry cooler')
   else{
    port('c','cool',false,X,1.46,.68,'Cold water in');
    port('ret','warm',true,X,2.42,-.68,'Warm water out')
   }
  }
 }else if(turbines.includes(k)){
  const lp=k==='lp',ip=k==='ip';
  port('L','shaft',true,-X,2,0,'Shaft left',[-1,0,0]);
  port('R','shaft',true,X,2,0,'Shaft right',[1,0,0]);
  port('i','steam',false,lp?0:-1.05,lp?4.06:3.56,0,ip?'Hot reheat inlet':lp?'LP admission':'Steam chest',[0,1,0]);
  if(lp&&p.y>=5)port('s','steam',true,0,0,0,'Downward exhaust',[0,-1,0]);
  else if(ip)port('s','steam',true,1.05,3.68,0,'Crossover',[0,1,0]);
  else port('s','steam',true,lp?0:1.06,lp?1.25:1.75,-Z,lp?'Exhaust hood':'Casing outlet',[0,0,-1]);
  port('b','tap',true,.54,1.73,Z,'Bleed steam',[0,0,1])
 }else if(k==='gen'){
  port('drive','shaft',false,-X,2,0,'Drive coupling',[-1,0,0])
 }else if(k==='pump'){
  port('f','water',false,-.48,1.66,Z,'Radial suction',[0,0,1]);
  port('w','water',true,-1.44,3.03,0,'Top discharge',[0,1,0])
 }else if(k==='rh'){
  port('i','steam',false,-X,2,0,'Cold reheat');port('s','steam',true,X,2,0,'Hot reheat')
 }else if(k==='cw'){
  port('suc','cool',false,X,1.46,.55,'Pump suction');
  port('del','cool',true,-X,1.46,.55,'Pump discharge')
 }else if(k==='dry')port('ac','air',true,-X,2,0,'Dry cooler')
 else if(coolers.includes(k)){
  port('k','cool',true,-X,1.46,1.1,k==='river'?'Intake':'Cold basin outlet');
  port('hot','warm',false,-X,k==='river'?1.65:3.95,-1.1,k==='river'?'Outfall':'Warm distribution inlet')
 }
 else{
  port('f','water',false,X,1.4,0,'Water in');port('w','water',true,-X,1.4,0,'Water out');
  if(k!=='pump'){
   port('t','tap',false,0,2.5,-Z,'Bleed inlet');
   port('h','drain',false,.85,1.2,Z,'Drain inlet');
   if(k==='closed')port('d','drain',true,-.85,1.2,Z,'Drain out')
  }
 }
 return a
}
const portAt=(p,key)=>p&&sockets(p).find(v=>v.key===key);
function offset(p,x,z){return [[x,z],[-z,x],[-x,-z],[z,-x]][p.r]}
function socketLoc(p,v){
 const [x,z]=offset(p,v.x,v.z);
 return new T.Vector3(p.x+x,p.y+v.y,p.z+z)
}
function direction(p,v){
 if(v.axis){const [u,w]=offset(p,v.axis[0],v.axis[2]);return new T.Vector3(u,v.axis[1],w)}
 const [x,z]=offset(p,v.x,v.z);
 return Math.abs(x)>Math.abs(z)?new T.Vector3(Math.sign(x),0,0):new T.Vector3(0,0,Math.sign(z))
}
const used=(id,key)=>model.links.filter(l=>(l[0]===id&&l[1]===key)||(l[2]===id&&l[3]===key));
const spare=v=>v.key==='b'||v.key==='h'||!used(v.id,v.key).length;
function join(a,b){
 if(!a||!b||a.id===b.id||a.service!==b.service)return null;
 if(a.service==='shaft'){
  if(a.key==='drive'&&b.key==='drive')return null;
  const [x,y]=a.key==='drive'||(b.key!=='drive'&&a.id>b.id)?[b,a]:[a,b];
  return [x.id,x.key,y.id,y.key]
 }
 if(a.out===b.out)return null;
 const [o,i]=a.out?[a,b]:[b,a];
 if(o.service==='cool'&&(o.key==='k'?i.key!=='suc':i.key!=='c'))return null;
 return [o.id,o.key,i.id,i.key]
}
function segmentHits(a,b,part,margin){
 const [w,d,h]=size(part);
 return Math.min(a.x,b.x)<part.x+w/2+margin&&Math.max(a.x,b.x)>part.x-w/2-margin&&
  Math.min(a.y,b.y)<part.y+h+margin&&Math.max(a.y,b.y)>part.y-margin&&
  Math.min(a.z,b.z)<part.z+d/2+margin&&Math.max(a.z,b.z)>part.z-d/2-margin
}
function route(l){
 const a=find(l[0]),b=find(l[2]),A=portAt(a,l[1]),B=portAt(b,l[3]);
 const p=socketLoc(a,A),q=socketLoc(b,B),u=direction(a,A),v=direction(b,B),service=A.service;
 if(service==='shaft')return {service,pts:[p,q],len:p.distanceTo(q),straight:shaftFits(A,B)};
 const hood=a.k==='lp'&&b.k==='cond',crossover=a.k==='ip'&&b.k==='lp';
 const diameter=hood?1.36:crossover?.77:service==='steam'?.48:service==='cool'||service==='warm'?.77:service==='tap'||service==='drain'?.23:a.k==='cond'||b.k==='pump'?.43:.33;
 const finish=pts=>({service,diameter,pts,len:pts.slice(1).reduce((sum,x,j)=>sum+x.distanceTo(pts[j]),0)});
 if(hood&&u.y<0&&q.y<p.y&&Math.hypot(p.x-q.x,p.z-q.z)<.01)return finish([p,q]);
 const stub=hood?.82:service==='warm'?1.45:.65;
 const x=p.clone().addScaledVector(u,stub),z=q.clone().addScaledVector(v,b.k==='pump'?1.6:stub);
 // A downward hood must leave the footprint under the deck before rising.
 const lead=[p,x];
 if(u.y<0){
  const [dx,dz]=offset(a,0,-sizeLocal(a));
  lead.push(x.clone().add(new T.Vector3(dx,0,dz)))
 }
 const start=lead.at(-1),tier=service==='steam'?(crossover?1.2:.65):service==='water'?.5:service==='tap'?1.1:.38;
 // Avoid unnecessary high points on the pump suction. Keep a straight
 // approach to the suction nozzle whenever clearance allows.
 const low=Math.max(start.y,z.y)+(b.k==='pump'||service==='cool'?0:tier),clear=diameter/2+.14;
 let best=null,cost=Infinity;
 const levels=[low,...new Set(model.parts.map(o=>o.y+size(o)[2]+clear+.25).filter(y=>y>low))].sort((a,b)=>a-b);
 // Compare both elbows and side lanes around machinery. Check the risers,
 // forbid immediate reversals and prefer shorter runs with fewer bends.
 function tryRoute(path){
  const knots=[];
  for(const pt of path){
   const last=knots.at(-1);if(last&&last.distanceToSquared(pt)<1e-8)continue;
   if(knots.length>=2){
    const d=last.clone().sub(knots.at(-2)).normalize().dot(pt.clone().sub(last).normalize());
    if(d>.999)knots.pop();else if(d<-.999)return
   }
   knots.push(pt)
  }
  let score=knots.length*.28;
  for(let i=1;i<knots.length;i++){
   const from=knots[i-1],to=knots[i];
   score+=from.distanceTo(to);
   if(score>=cost)return;
   for(const item of model.parts){
    if(item===a&&i===1||item===b&&i===knots.length-1)continue;
    if(segmentHits(from,to,item,clear))score+=120
   }
  }
  if(score<cost){cost=score;best=knots}
 }
 for(const y of levels){
  if(best&&cost<120&&2*y-start.y-z.y+Math.abs(start.x-z.x)+Math.abs(start.z-z.z)>=cost)break;
  const i=start.clone().setY(y),j=z.clone().setY(y);
  const test=(...bends)=>tryRoute([...lead,i,...bends,j,z,q]);
  if(service==='warm'){test(new T.Vector3(i.x,y,j.z));test(new T.Vector3(j.x,y,i.z))}
  else {test(new T.Vector3(j.x,y,i.z));test(new T.Vector3(i.x,y,j.z))}
  if(cost>=120){
   const side=clear+.48;
   for(const dir of [-1,1]){
    const x=(dir<0?Math.min(i.x,j.x):Math.max(i.x,j.x))+dir*(side+2);
    const z1=(dir<0?Math.min(i.z,j.z):Math.max(i.z,j.z))+dir*(side+2);
    test(new T.Vector3(x,y,i.z),new T.Vector3(x,y,j.z));
    test(new T.Vector3(i.x,y,z1),new T.Vector3(j.x,y,z1))
   }
  }
 }
 const path=best||[...lead,start.clone().setY(low),new T.Vector3(z.x,low,start.z),z.clone().setY(low),z,q];
 // Sample the same swept elbows for rendering, flow markers and length.
 const smooth=[path[0]];
 for(let i=1;i<path.length-1;i++){
  const c=path[i],a=path[i-1],b=path[i+1];
  const r=Math.min(c.distanceTo(a)*.44,c.distanceTo(b)*.44,diameter*1.6);
  if(r<.01){smooth.push(c);continue}
  const begin=c.clone().lerp(a,r/c.distanceTo(a)),end=c.clone().lerp(b,r/c.distanceTo(b));
  for(let j=0;j<=6;j++){
   const t=j/6;
   smooth.push(begin.clone().multiplyScalar((1-t)**2).addScaledVector(c,2*t*(1-t)).addScaledVector(end,t*t))
  }
 }
 smooth.push(q);return finish(smooth)
}
function sizeLocal(p){return types[p.k][2]/2+1.35}
// Mechanical couplings form separate undirected paths. They carry power,
// never steam, and have no routed-pipe allowance.
const isShaft=l=>['L','R','drive'].includes(l[1]);
function shaftFits(a,b){
 const p=find(a.id),q=find(b.id),d=direction(p,a),e=direction(q,b);
 const separation=socketLoc(q,b).sub(socketLoc(p,a)),gap=separation.dot(d);
 if(d.dot(e)>-.999||gap<.12||gap>3.5||separation.clone().cross(d).length()>.02)return false;
 const start=socketLoc(p,a),end=socketLoc(q,b);
 return !model.parts.some(x=>x!==p&&x!==q&&segmentHits(start,end,x,.34))
}
function powerGroups(fail){
 const adj=new Map(),groups=[],visited=new Set();
 for(const p of model.parts)if(turbines.includes(p.k)||p.k==='gen')adj.set(p.id,[]);
 for(const [i,l] of model.links.entries())if(isShaft(l)){
  const a=portAt(find(l[0]),l[1]),b=portAt(find(l[2]),l[3]);
  adj.get(a.id).push(b.id);adj.get(b.id).push(a.id);
  if(!shaftFits(a,b))fail('Shaft misaligned · '+title(find(a.id))+' / '+title(find(b.id))+'. Face the ends toward each other at the same height, with a clear 0.24–7 m gap. Select the red link to realign.',find(b.id),i)
 }
 for(const id of adj.keys()){
  if(visited.has(id))continue;
  const queue=[id],drives=[],gens=[];
  while(queue.length){
   const j=queue.pop();if(visited.has(j))continue;
   visited.add(j);const p=find(j);(p.k==='gen'?gens:drives).push(p);queue.push(...adj.get(j))
  }
  if(!gens.length)fail('No generator on '+title(drives[0])+'. Couple the turbine ends or attach a generator.',drives.find(d=>adj.get(d.id).length<2)||drives[0]);
  else if(gens.length>1)fail('Use one generator per connected shaft.',gens[1]);
  else if(!drives.length)fail(title(gens[0])+' has no driving turbine.',gens[0]);
  else groups.push({generator:gens[0],drives})
 }
 return groups
}
function convertPower(result,fail){
 let total=0,electric=0,over=false;
 for(const set of result.machines){
  const g=set.generator;
  set.shaft=set.drives.reduce((sum,p)=>{
   const [b,,i]=result.assign.get(p.id);
   return sum+bm8(b,1,i,1)*bm8(b,4,0,0)*s(4)/1000
  },0);
  set.mw=set.shaft*g.eta/100;
  total+=set.shaft;electric+=set.mw;
  if(set.mw>g.rating+1e-6){
   over=true;fail(title(g)+' overloaded · '+mw(set.mw)+' electrical exceeds '+g.rating+' MW. Increase the rating or split the shaft.',g)
  }
 }
 if(total>0)game.generation(electric/total,over?1:0);
 result.electric=electric;result.loss=total-electric
}
function defaultMW(k){return ({fire:250,atom:1400,gas:300,geo:75})[k]||250}
function genPart(id,x,z,y,r,src){
 const gen=make('gen',x,z,id,y,r);
 gen.rating=defaultMW(src);return gen
}
function connectShaft(b,train,gen){
 for(let i=0;i<train.length-1;i++)b.links.push([train[i].id,'R',train[i+1].id,'L']);
 b.links.push([train.at(-1).id,'R',gen.id,'drive'])
}
// Each wet cooling circuit has a single motor-driven pump station, one
// cold suction, one cold delivery and a separate warm leg. A river station
// represents two distinct boundary points. Dry cooling has no water circuit.
const liquid11=b=>b.parts.find(p=>['wet','hybrid','river'].includes(p?.k));
const airOnly11=b=>b?.parts?.some(p=>p?.k==='dry')&&!liquid11(b);
const nominal11=k=>k==='river'?70:80;
function pump11(b,x,z,r=0){
 const p=make('cw',x,z,b.next++,0,r);
 p.eta=nominal11(liquid11(b)?.k);
 p.rating=b.parts.some(t=>t.k==='atom')?25:5;
 b.parts.push(p);return p
}
function loop11(b,site,cond,pump){
 if(site.k==='dry')b.links.push([site.id,'ac',cond.id,'air']);
 else b.links.push([site.id,'k',pump.id,'suc'],[pump.id,'del',cond.id,'c'],[cond.id,'ret',site.id,'hot'])
}
function buildLoop11(b){
 const site=b.parts.find(p=>coolers.includes(p.k)),cond=b.parts.find(p=>p.k==='cond');
 if(!site||!cond)return;
 let pump=b.parts.find(p=>p.k==='cw');
 if(site.k!=='dry'&&!pump&&b.parts.length<160){
  const [dx,dz]=offset(site,-1,0),x=(site.x+cond.x)/2,z=(site.z+cond.z)/2;
  const spots=[[site.x+6*dx+.55*dz,site.z+6*dz-.55*dx],[x,z]];
  for(let r=4;r<=80;r+=2)for(let j=0;j<16;j++)spots.push([x+r*Math.cos(j*Math.PI/8),z+r*Math.sin(j*Math.PI/8)]);
  for(const [u,v] of spots){
   const temp=make('cw',Math.round(u*2)/2,Math.round(v*2)/2,b.next,0,site.r);
   if(Math.abs(temp.x)>36||Math.abs(temp.z)>23||b.parts.some(p=>hit(p,temp)))continue;
   pump=pump11(b,temp.x,temp.z,temp.r);break
  }
 }
 if(!pump&&site.k!=='dry')return;
 b.links=b.links.filter(([a,k])=>!(['k','ret','del','ac'].includes(k)&&[site.id,cond.id,pump?.id].includes(a)));
 loop11(b,site,cond,pump)
}
function switch11(site,k){
 const old=site.k,pump=model.parts.find(p=>p.k==='cw');
 if(old===k)return;
 site.k=k;
 if(old==='dry'||k==='dry'){
  const ids=new Set([site.id,...model.parts.filter(p=>p.k==='cw').map(p=>p.id)]);
  model.links=model.links.filter(([a,,b])=>!ids.has(a)&&!ids.has(b));
  if(k==='dry'&&pump)model.parts=model.parts.filter(p=>p.k!=='cw');
  buildLoop11(model)
 }else if(pump&&pump.eta===nominal11(old))pump.eta=nominal11(k)
}
function upgrade11(b){
 if(!b||b.loop11||!Array.isArray(b.links)||!Array.isArray(b.parts)||!b.parts.every(p=>p&&Object.hasOwn(types,p.k))||!b.links.every(Array.isArray))return b;
 const old=b.links.find(l=>l[1]==='k'&&l[3]==='c');
 if(old){
  b.links=b.links.filter(l=>l!==old);
  buildLoop11(b)
 }
 b.loop11=1;return b
}
function circuit11(){
 const cooler=model.parts.find(p=>coolers.includes(p.k));
 if(!cooler||cooler.k==='dry')return null;
 const river=cooler.k==='river',hybrid=cooler.k==='hybrid';
 const flow=river?s(29):s(5)*(hybrid?.63/1.65:1)/(4.18*10);
 return {river,flow,rise:river?s(28)-s(27):10}
}

function demo(){
 const b=blank();b.name='Riverbend No. 1';
 b.parts=[make('fire',-15,-2,1),make('hp',-7,0,2,5),make('rh',-5,-8,3,3),make('ip',-.8,0,4,5),make('lp',6,0,5,5),make('cond',6,0,6),make('open',0,6.5,7),make('pump',-8,6.5,8),make('wet',21,7.8,9),genPart(10,13.2,0,5,0,'fire')];
 b.next=11;b.links=[[1,'s0',2,'i'],[2,'s',3,'i'],[3,'s',4,'i'],[4,'s',5,'i'],[5,'s',6,'i0'],[6,'w0',7,'f'],[7,'w',8,'f'],[8,'w',1,'f0'],[4,'b',7,'t']];loop11(b,b.parts[8],b.parts[5],pump11(b,13.2,8.35));connectShaft(b,[b.parts[1],b.parts[3],b.parts[4]],b.parts[9]);return b
}
function size(p){const [,w,d,h]=types[p.k];return p.r%2?[d,w,h]:[w,d,h]}
function hit(a,b){
 const [x,z,h]=size(a),[u,v,w]=size(b);
 return Math.abs(a.x-b.x)<(x+u)/2-.01&&Math.abs(a.z-b.z)<(z+v)/2-.01&&a.y<b.y+w-.01&&b.y<a.y+h-.01
}
function validBay(b){
 if(!b||typeof b.name!=='string'||b.name.length>48||!Array.isArray(b.parts)||b.parts.length>160||!Array.isArray(b.links)||b.links.length>500||!b.cfg||!Number.isInteger(b.next)||b.next<1||b.next>1e7)return false;
 const ix=new Map(),seen=new Set(),int=(v,a,z)=>Number.isInteger(v)&&v>=a&&v<=z;
 const limits={qty:3,weather:2,steam:2,duty:2,tariff:6,fuel:2,capital:1,allowance:2,head:5,pressure:4,capacity:4,process:4,intake:2};
 if(Object.entries(limits).some(([k,v])=>!int(b.cfg[k],k==='qty'?1:0,v))||!Array.isArray(b.cfg.shares)||b.cfg.shares.length!==2||b.cfg.shares.some(x=>!int(x,1,99)))return false;
 for(const p of b.parts){
  if(!p||!Object.hasOwn(types,p.k)||typeof p.k!=='string'||!int(p.id,1,b.next-1)||ix.has(p.id)||!int(p.r,0,3)||!int(p.y,0,18)||![p.x,p.z,p.p,p.eta,p.hot,p.ttd].every(Number.isFinite)||Math.abs(p.x)>39||Math.abs(p.z)>26||p.p<.05||p.p>160||p.eta<.1||p.eta>100||!int(p.hot,1,750)||p.ttd<0||p.ttd>80||!validTrain8({t:[[0,900,0,1]],h:[],blades:[p.rows]}))return false;
  if(p.k==='gen'&&(!int(p.rating,1,5000)||p.eta<1))return false;
  if(p.k==='cw'&&(!Number.isFinite(p.rating)||p.rating<.1||p.rating>200||p.eta<1))return false;
  if(p.bank!==undefined&&(!['cw','pump'].includes(p.k)||!validPump12(p.bank)))return false;
  ix.set(p.id,sockets(p,b.cfg.qty,airOnly11(b)))
 }
 for(const l of b.links){
  if(!Array.isArray(l)||l.length!==4)return false;
  const a=ix.get(l[0])?.find(v=>v.key===l[1]),c=ix.get(l[2])?.find(v=>v.key===l[3]);
  if(!a?.out||!join(a,c))return false;
  for(const v of [a,c])if(!['h','b'].includes(v.key)){const key=v.id+'-'+v.key;if(seen.has(key))return false;seen.add(key)}
 }
 return true
}
// Resolve directed sockets into independent series trains. Loose components,
// loops, crossed returns and wrong drains are design faults, not save errors.
function calculate(){
 const cfg=model.cfg,parts=model.parts,assign=new Map(),units=[],faults=[];
 const length=Math.round(2*model.links.reduce((sum,l)=>sum+(isShaft(l)?0:route(l).len),0));
 const fail=(msg,p,line)=>{if(faults.length<30)faults.push({msg,id:p?.id,line})};
 const unique=(list,label)=>{
  const a=parts.filter(p=>list.includes(p.k));
  if(!a.length)fail('Place '+label+'.');else if(a.length>1)fail('Only one shared '+label+' can run. Remove the spare.',a[1]);
  return a[0]
 };
 const sourcePart=unique(sources,'a heat source'),sink=unique(['cond'],'a condenser'),cool=unique(coolers,'a cooling system');
 const pumps=parts.filter(p=>p.k==='cw'),cw=pumps[0];
 if(cool&&cool.k!=='dry'&&!cw)fail('Add a CW pump between the cold outlet and condenser. Select the cooler to connect the loop.',cool);
 if(pumps.length>1)fail('Use one shared CW skid. Select it and open Pump workshop to add parallel units.',pumps[1]);
 if(cool?.k==='dry'&&cw)fail('Direct air cooling needs no water pump. Remove the CW pump.',cw);
 const machines=powerGroups(fail);
 const getLink=(p,k)=>p&&used(p.id,k)[0];
 const owner=new Set(),groups=new Set();
 for(const [i,p] of parts.entries()){
  if(parts.slice(i+1).some(o=>hit(p,o)))fail(title(p)+' overlaps another module. Move or lift it.',p);
  for(const v of sockets(p))if(v.service!=='shaft'&&!['d','b','h'].includes(v.key)&&!used(p.id,v.key).length)fail(title(p)+' · connect '+v.label.toLowerCase()+'.',p)
 }
 if(!faults.length){
  for(let i=0;i<cfg.qty;i++){
   const unit={t:[],h:[],blades:[],share:i?cfg.shares[i-1]:0},steam=[],water=[];
   const follow=(a,key,b,target,path)=>{
    let p=a;
    for(let j=0;j<=parts.length;j++){
     const link=getLink(p,key);if(!link){fail('Open path at '+title(p),p);return}
     p=find(link[2]);
     if(p===b){if(link[3]!==target)fail('Crossed train '+letters8[i]+' return at '+title(p)+'.',p);return}
     if(owner.has(p.id)){fail('Closed loop at '+title(p),p);return}
     owner.add(p.id);path.push(p);key=path===steam?'s':'w'
    }
   };
   follow(sourcePart,'s'+i,sink,'i'+i,steam);follow(sink,'w'+i,sourcePart,'f'+i,water);
   for(const p of steam){
    const t=unit.t;
    if(p.k==='rh'){
     if(!t.length||t.at(-1)[2])fail('Place '+title(p)+' between two turbines.',p);
     else {t.at(-1)[2]=p.hot;assign.set(p.id,[i,3,t.length-1])}
    }else{
     const g=turbines.indexOf(p.k)+1;groups.add(g);
     assign.set(p.id,[i,1,t.length]);t.push([Math.round(p.p*1000),Math.round(p.eta*10),0,g]);unit.blades.push(p.rows)
    }
   }
   if(!unit.t.length||unit.t.length>16)fail('Train '+letters8[i]+' needs 1–16 turbine sections.',sourcePart);
   else unit.t.at(-1)[0]=0;
   if(water.at(-1)?.k!=='pump'||water.filter(p=>p.k==='pump').length!==1)fail('Train '+letters8[i]+' needs one pump immediately before the heat source.',sourcePart);
   for(const p of water)if(p.k==='pump')assign.set(p.id,[i,6,0]);
   const bank=water.filter(p=>heaters.includes(p.k));
   if(bank.length>12)fail('At most 12 heaters per train.',bank.at(-1));
   for(const [j,p] of bank.entries()){
    const tap=getLink(p,'t'),draw=assign.get(tap?.[0]),drain=getLink(p,'d'),dest=drain?bank.findIndex(y=>y.id===drain[2]):-1;
    if(!draw||draw[0]!==i)fail('Bleed steam must come from this train.',p);
    if(drain&&dest<0)fail('Route drains into the same train.',p);
    assign.set(p.id,[i,2,j]);unit.h.push([(draw?.[2]??-1)+1,p.k==='open'?1:0,Math.round(p.ttd*10),dest+1])
   }
   units.push(unit)
  }
  for(const p of parts)if(p.k!=='gen'&&![sourcePart,sink,cool,cw].includes(p)&&!owner.has(p.id))fail(title(p)+' is isolated from the main circuit.',p)
 }
 const result={faults,assign,length,units,machines,solved:false};
 if(faults.length)return result;
 const kind=sources.indexOf(sourcePart.k),routeIndex=routes6.findIndex(list=>list.join()===[...groups].sort().join());
 const v=[0,0,1,1,cfg.weather,1,1,1,cool.k==='river'?3+cfg.intake:coolers.indexOf(cool.k),cfg.duty,cfg.tariff,cfg.fuel,51,54,56,58,106,100,109,127,kind,cfg.capital,kind===0?cfg.steam:0,routeIndex,cfg.process,cfg.head,cfg.pressure,1,cfg.capacity];
 const draft={v,existing:cfg.allowance,train:encode7(units[0]),extra:units.slice(1).map(u=>[u.share,encode7(u)]),scenario:0};
 if(!restore(draft)){fail('Check part values and train limits.');return result}
 game.wire(routeIndex);game.assemblyLength(length);
 draft.v[19]=get(19);result.draft=draft;
 if(broken7()){
  const b=bm8(0,4,3,0),j=metric7(0,1,0)-1,kind2=[5,6,7,8,9,10,11].includes(broken7())?2:1;
  const part=[...assign].find(([,a])=>a[0]===b&&a[1]===kind2&&a[2]===j);
  fail(issue7().join(' · '),find(part?.[0]));return result
 }
 result.solved=true;
 banks12(result,fail,cw);
 if(!result.solved)return result;
 for(const [head,body] of warnings6())fail(head+' · '+body);
 if(!s(76))fail('Cooling water exceeds the scenario limit. Change the sink, weather or intake flow.',cool);
 if(!s(21)&&!faults.length)fail('Plant cannot start at these settings.');
 return result
}
// Expand the site's engineering controls onto a fresh floor. Never alter
// the original snapshot or reuse its grouped site-pipe flags.
function fromSite9(){
 const b=blank(),v=entry.v;
 if(v[24]>=5)return null;
 const trains=[init8(expand7()),...extra8().map(([f,x])=>decode8(x,f))];
 if(trains.some(u=>u.t.some((a,i)=>i===u.t.length-1&&a[2]||i<u.t.length-1&&a[0]<50)||u.h.some(a=>a[0]>u.t.length||a[3]>u.h.length)))return null;
 b.name='Site rebuild';
 Object.assign(b.cfg,{qty:trains.length,weather:v[4],duty:v[9],tariff:v[10],fuel:v[11],capital:v[21],allowance:entry.existing,process:v[24],head:v[25],pressure:v[26],capacity:v[28],intake:Math.max(0,v[8]-3),steam:v[22]});
 trains.slice(1).forEach((t,i)=>b.cfg.shares[i]=t.share);
 const put=(k,x,z,y=0,r=0)=>{const p=make(k,x,z,b.next++,y,r);b.parts.push(p);return p};
 const link=(a,out,c,into)=>b.links.push([a.id,out,c.id,into]);
 const counts=trains.map(u=>Math.ceil(u.t.length/8)*(u.t.some(t=>t[2])?2:1)+Math.ceil((u.h.length+1)/9));
 const levels=counts.reduce((a,b)=>a+b,0)>6;
 const widest=Math.min(9,Math.max(...trains.map(u=>Math.max(u.t.length+1,u.h.length+1)))),extent=widest*3.15+4;
 const source=put(sources[v[20]],-extent,0),sink=put(coolers[Math.min(3,v[8])],extent,-15,0,3),cond=put('cond',extent,0,0,3);
 loop11(b,sink,cond,sink.k==='dry'?null:pump11(b,extent,-7.5,3));
 let start=0;
 for(const [j,u] of trains.entries()){
  const first=levels?0:start,lanes=levels?counts[j]:counts.reduce((a,b)=>a+b,0),height=levels?j*6:0;
  const reheat=u.t.some(t=>t[2]),stride=reheat?2:1;
  const lane=row=>(first+row-(lanes-1)/2)*7.4;
  const create=(k,n)=>{
   const row=Math.floor(n/9),width=Math.min(9,u.h.length+1);
   return put(k,((width-1)/2-n%9)*6.3,lane(Math.ceil(u.t.length/8)*stride+row),height)
  };
  const taps=[],bank=[];let prev=source;
  for(let j0=0;j0<u.t.length;j0+=8){
   const block=u.t.slice(j0,j0+8),row=j0/8*stride,deck=lane(row+Number(reheat)),drive=[];
   for(const [i,[p,eta,temp,g]] of block.entries()){
    const x=(i-block.length/2)*6.3;
    const mod=put(turbines[g-1],x,deck,height);
    mod.p=p?p/1000:[30,7,.8][g-1];mod.eta=eta/10;mod.rows=clone(u.blades[taps.length]);
    link(prev,prev===source?'s'+j:'s',mod,'i');prev=mod;taps.push(mod);drive.push(mod);
    if(temp){prev=put('rh',x,lane(row),height);prev.hot=temp;link(mod,'s',prev,'i')}
   }
   const gen=put('gen',block.length*3.15,deck,height);gen.rating=defaultMW(source.k);
   connectShaft(b,drive,gen)
  }
  link(prev,'s',cond,'i'+j);prev=cond;
  for(const [idx,open,ttd] of u.h){
   const mod=create(open?'open':'closed',bank.length,true);mod.ttd=open?3:ttd/10;
   link(prev,prev===cond?'w'+j:'w',mod,'f');prev=mod;bank.push(mod);
   if(idx)link(taps[idx-1],'b',mod,'t')
  }
  u.h.forEach((h,i)=>{if(!h[1]&&h[3])link(bank[i],'d',bank[h[3]-1],'h')});
  const pump=create('pump',bank.length,true);
  link(prev,prev===cond?'w'+j:'w',pump,'f');link(pump,'w',source,'f'+j);start+=counts[j]
 }
 return validBay(b)?b:null
}
function profile9(k){
 const b=demo();b.parts[0].k=k;b.parts[9].rating=defaultMW(k);b.parts[10].rating=k==='atom'?25:5;b.name=({fire:'Riverbend No. 1',gas:'Combined cycle',atom:'Nuclear steam',geo:'Geothermal flash'})[k];
 if(k==='atom'){b.parts[1].p=11;b.parts[3].p=3;b.parts[2].hot=258}
 if(k==='gas')b.parts[2].hot=585;
 if(k==='geo'){
  b.parts=b.parts.filter(p=>![3,7].includes(p.id));b.parts[1].p=2.5;b.parts[2].p=.9;
  b.links=b.links.filter(([a,o,c])=>![3,7].includes(a)&&![3,7].includes(c));b.links.push([2,'s',4,'i'],[6,'w0',8,'f'])
 }
 return b
}
