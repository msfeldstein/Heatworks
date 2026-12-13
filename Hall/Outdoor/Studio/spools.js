// A saved pipe is identified by two port addresses. Link indices are transient:
// adding a heater, disconnecting a shaft or duplicating a train reorders links.
const lineTag=l=>l[0]+'.'+l[1]+'>'+l[2]+'.'+l[3];
const lineStyles=[
 {name:'Welded steel',rough:.046,rate:1},
 {name:'Drawn stainless',rough:.015,rate:1.72},
 {name:'Aged steel',rough:.28,rate:1},
 {name:'Rough lining',rough:1,rate:1.15}
];
const lagging=[
 {name:'Mineral wool',k:.055,rate:1},
 {name:'Calcium silicate',k:.078,rate:1.18},
 {name:'Aerogel blanket',k:.029,rate:3.85}
];
const fittings=[
 {name:'Gate valve',K:.2,rate:1},
 {name:'Swing check',K:2.5,rate:1.15},
 {name:'Globe valve',K:10,rate:1.45},
 {name:'Strainer',K:2,rate:1.25},
 {name:'Flow meter',K:.4,rate:1.7}
];
const elbowFamily=[
 {name:'Long sweep',K:.6,ratio:2.4,price:1.32},
 {name:'Standard',K:.8,ratio:1.5,price:1},
 {name:'Tight',K:.9,ratio:1,price:.86}
];
const pipeSizes=[25,40,50,65,80,100,125,150,175,200,250,300,350,400,450,500,550,600,650,700,750,800,850,900,1000,1100,1200,1300,1400,1500,1600,1800,2000,2200,2400,2600,2800,3000,3400,4000,4800,5600,6500,7400];
const pipeSpec=l=>model.pipework?.[lineTag(l)]||{};
const isCWLine=service=>service==='cool'||service==='warm';
function validPipeSpec(o){
 if(typeof o!=='object'||!o||Array.isArray(o))return false;
 const integer=(v,low,high)=>Number.isInteger(v)&&v>=low&&v<=high;
 const ranges={fitTemp:[-10,45],wallMM:[2,240],id:[25,7500],count:[1,24],jacket:[0,320],finish:[0,3],lag:[0,2],elbow:[0,2],support:[0,2]};
 for(const [k,v] of Object.entries(o)){
  if(k==='via'){
   if(!Array.isArray(v)||v.length>24||v.some(q=>!Array.isArray(q)||q.length!==3||!q.every(Number.isFinite)||!parcelFits(q[0],q[2])||q[1]<-18||q[1]>150))return false
  }else if(k==='items'){
   if(!Array.isArray(v)||v.length>8||v.some(q=>!Array.isArray(q)||q.length!==3||!integer(q[0],0,fittings.length-1)||!integer(q[1],1,99)||!integer(q[2],0,q[0]===0||q[0]===2?2:0)))return false
  }else if(k==='axis'){
   if(!['xyz','xzy','yxz','yzx','zxy','zyx','direct','curve'].includes(v))return false
  }else if(!Object.hasOwn(ranges,k)||!integer(v,...ranges[k]))return false
 }
 return true
}
function validPipework(b){
 if(b.pipework===undefined)return true;
 const data=b.pipework;
 if(!b.links.every(Array.isArray)||!data||typeof data!=='object'||Array.isArray(data))return false;
 const tags=new Set(b.links.filter(l=>!isShaft(l)).map(lineTag));
 return Object.entries(data).every(([k,v])=>tags.has(k)&&validPipeSpec(v))
}
function prunePipework(b){
 if(!b.pipework)return;
 const tags=new Set(b.links.filter(l=>!isShaft(l)).map(lineTag));
 for(const k in b.pipework)if(!tags.has(k))delete b.pipework[k];
 if(!Object.keys(b.pipework).length)delete b.pipework
}
function storeSpec(b,l,spec){
 if(!validPipeSpec(spec))throw Error('Invalid pipe settings');
 const k=lineTag(l);
 if(!Object.keys(spec).length){if(b.pipework)delete b.pipework[k];return}
 (b.pipework??={})[k]=spec
}
function fittingK([k,,state]){
 if(state===2)return Infinity;
 return fittings[k].K+(state===1?(k===2?28:12):0)
}
// Defaults depend only on design geometry, pressure settings and source.
// Changing the weather, dispatch or valve position must never resize steel.
function nominalRun(l,service){
 const a=find(l[0]),b=find(l[2]),src=model.parts.find(p=>sources.includes(p.k))?.k||'fire';
 const cw=isCWLine(service),hood=service==='steam'&&b.k==='cond';
 if(cw)return {id:Math.round(1000*cwDiameter()),count:1,jacket:0,bar:4};
 if(service==='air')return {id:770,count:1,jacket:0,bar:1};
 const design={fire:148,atom:1470,gas:145,geo:93}[src];
 const mass=design/Math.max(1,model.cfg.qty);
 const main={fire:[[140,540],[241,593],[276,649]][model.cfg.steam]||[140,540],gas:[172.4,585],atom:[57.6,273],geo:[6,159]}[src];
 const sizeFor=(q,limit,unitMax,totalMin=1)=>{
  const area=Math.max(.001,q/limit);
  const n=Math.min(24,Math.max(totalMin,Math.ceil(4*area/(Math.PI*unitMax**2))));
  const diameter=Math.sqrt(4*area/(Math.PI*n))*1000;
  return {id:pipeSizes.find(d=>d>=diameter)||7400,count:n}
 };
 if(hood){
  // One envelope can stand for several LP exhaust annuli. The short hood
  // follows the turbine footprint and uses a larger hydraulic area.
  const branch=feeding(a),bank=branch?lpPeers(branch):[];
  return {...sizeFor(mass*.84*18/Math.max(1,bank.length),115,3.4),jacket:0,bar:.12}
 }
 if(service==='steam'||service==='tap'){
  const primary=sources.includes(a.k),reheat=a.k==='rh',extraction=service==='tap';
  const prior=reheat?find(used(a.id,'i')[0]?.[0]):a;
  const bar=primary?main[0]:Math.max(.05,prior?.p||10);
  const ts=game.lineWater(bar,0,3,1);
  const t=primary?main[1]:reheat?a.hot:src==='atom'||src==='geo'?ts:Math.max(ts,bar<12?340:400);
  const v=game.lineWater(bar,t,t<=ts+1?3:1,4);
  let fraction=extraction?.15:1;
  if(!extraction&&b.k==='lp'&&splitFeed(a)&&lpPeers(a).length>1)fraction=1/lpPeers(a).length;
  const rate=t<=ts+1?34:50;
  return {...sizeFor(mass*fraction*v,rate,primary?.72:extraction?.82:1.45),jacket:bar>40?130:90,bar}
 }
 const inlet=b.k==='pump'||a.k==='cond',drain=service==='drain';
 return {...sizeFor(mass*(drain?.21:1)/890,inlet?1.65:2.9,.9),jacket:a.k==='cond'?0:drain?40:65,bar:inlet?8:main[0]}
}
function runSection(l,service){
 const spec=pipeSpec(l),auto=nominalRun(l,service);
 const id=spec.id??auto.id,count=spec.count??auto.count,jacket=spec.jacket??auto.jacket;
 const bore=id*.001,stockWall=Math.max(.003,Math.min(.12,bore*(auto.bar>80?.086:auto.bar>24?.045:.016)));
 const wall=spec.wallMM?spec.wallMM*.001:stockWall;
 const outer=bore+2*wall,od=outer+jacket*.002;
 const hood=service==='steam'&&find(l[2]).k==='cond';
 const specArea=count*Math.PI*bore*bore/4;
 const diameter=hood?Math.min(3.4,od*Math.sqrt(count)):od*Math.sqrt(count);
 const bend=elbowFamily[spec.elbow??1];
 return {tag:lineTag(l),service,spec,auto,id,count,jacket,bore,diameter,wall,stockWall,outer,od,area:specArea,hood,
  finish:lineStyles[spec.finish??0],lag:lagging[spec.lag??0],bend,items:spec.items||[]}
}
function turnEquivalent(pts){
 let total=0,prior;
 for(let i=1;i<pts.length;i++){
  const u=pts[i].clone().sub(pts[i-1]);
  if(u.lengthSq()<1e-8)continue;
  if(prior)total+=prior.angleTo(u);
  prior=u
 }
 return total/(Math.PI/2)
}
function pipeProfile(l,route){
 const base=route.run||runSection(l,route.service);
 const turns=route.turns??turnEquivalent(route.pts),len=route.len;
 const items=base.items.reduce((a,v)=>a+fittingK(v),0);
 const k=turns*base.bend.K+items;
 return {...base,turns,len,k,itemsK:items,closed:!Number.isFinite(k),dz:route.pts.at(-1).y-route.pts[0].y}
}
// A calculation may visit the same path for pump curves, thermodynamic
// corrections, takeoffs and the cost rollup. Never cache across a user edit.
let pathCache=null;
function route(l){
 if(!pathCache)return buildRun(l);
 const key=lineTag(l);let value=pathCache.get(key);
 if(!value){value=buildRun(l);pathCache.set(key,value)}
 return value
}
function calculate(){
 const prior=pathCache,base=designAdmissions,heat=dispatchHeat;
 pathCache=new Map();designAdmissions=null;
 try{
  if(governedModel()&&(heat<.999999||model.parts.some(p=>(p.nozzlePct??100)!==100))){
   dispatchHeat=1;
   designAdmissions=ratedAdmissions(solveAssembly());
   dispatchHeat=heat
  }
  const result=solveAssembly();result.paths=pathCache;return result
 }finally{pathCache=prior;designAdmissions=base;dispatchHeat=heat}
}
