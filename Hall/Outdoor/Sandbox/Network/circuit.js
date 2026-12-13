// Station process circuit. Numerical IDs and unit-local equipment addresses
// are stable across edits, changes of active unit and save restoration.
const pxKinds=['boiler','cond','expand','reheat','pump','open','closed','steam','water','valve','process','district','separator'];
function pxValid(g){
 if(g===undefined)return true;
 const num=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b,id=v=>Number.isSafeInteger(v)&&v>0&&v<1e7;
 if(!g||!id(g.next)||!Array.isArray(g.nodes)||!Array.isArray(g.edges)||g.nodes.length>144||g.edges.length>256)return false;
 const used=new Set(),ix=new Set(),parts=new Set();
 for(const n of [...g.nodes,...g.edges]){
  if(!n||!id(n.id)||n.id>=g.next||used.has(n.id))return false;
  used.add(n.id)
 }
 for(const n of g.nodes){
  if(!pxKinds.includes(n.kind)||!id(n.unit)||!num(n.x,estate.west,estate.east)||!num(n.z,estate.north,estate.south)||!num(n.y,-18,100)||
    !num(n.p,.05,300)||!num(n.temp,0,750)||!num(n.eta,.1,1)||!num(n.ttd,0,80)||!num(n.duty,.01,5000)||!num(n.price,0,500)||
    typeof n.auto!=='boolean'||typeof n.separate!=='boolean')return false;
  if(n.kind==='district'&&n.supplyC!==undefined&&(!num(n.supplyC,20,190)||!num(n.returnC,1,170)||!num(n.secondary,0,5000)||!num(n.maxFlow,1,50000)))return false;
  if(n.part!=null){
   const key=n.unit+'.'+n.part;if(!id(n.part)||parts.has(key))return false;
   parts.add(key)
  }else if(['boiler','cond'].includes(n.kind))return false;
  ix.add(n.id)
 }
 for(const e of g.edges){
  if(!ix.has(e.a)||!ix.has(e.b)||e.a===e.b||!['main','tap','drain'].includes(e.port)||!['in','hot'].includes(e.side)||
    !['split','free','fixed'].includes(e.mode)||!num(e.ratio,.000001,20000)||!num(e.mm,20,6000)||!Number.isInteger(e.count)||!num(e.count,1,32)||
    !num(e.k,0,1000)||!num(e.level,-18,130)||!num(e.u,0,50)||!num(e.open,0,1)||typeof e.native!=='string'||e.native.length>70)return false
 }
 return true
}
const pxEmpty=()=>({next:1,nodes:[],edges:[]});
const pxClass=k=>sources.includes(k)?'boiler':turbines.includes(k)?'expand':k==='rh'?'reheat':['cond','pump','open','closed'].includes(k)?k:null;
function pxNode(g,kind,unit,x=0,z=0,y=0){
 const n={id:g.next++,kind,unit,x,z,y,p:kind==='pump'?140:kind==='expand'?3:1,eta:kind==='pump'?.82:.88,
   ttd:3,temp:kind==='reheat'?510:kind==='district'?65:95,duty:20,price:28,auto:true,separate:kind==='separator'};
 if(kind==='district')Object.assign(n,{supplyC:90,returnC:45,secondary:320,maxFlow:2400});
 g.nodes.push(n);return n
}
function pxEdge(g,a,b,port='main',side='in'){
 const demand=port!=='main'||['district','process'].includes(b.kind);
 const e={id:g.next++,a:a.id,b:b.id,port,side,mode:demand?'free':'split',ratio:1,
   mm:port==='drain'?350:demand?500:950,count:1,k:2.7,level:12,u:.55,open:1,native:''};
 g.edges.push(e);return e
}
function pxCapture(b,r){
 if(!r?.solved)return null;
 const lines={},eta={},generator={},banks={};
 for(const [i,t] of r.runs){
  const f=t.flow;if(!t.at)continue;
  if(!f){
   if(t.service==='water'&&b.parts.some(p=>p.k==='geo'))lines[b.links[i].slice(0,4).join(':')]={service:'water',mm:t.id,count:t.count,length:t.len,ref:s(4),dp:0,dh:0,v:.001,geo:true};
   continue
  }
  lines[b.links[i].slice(0,4).join(':')]={service:t.service,mm:t.id,count:t.count,length:t.len,ref:f.mass,dp:t.lastDP??f.dp,dh:t.lastDH??f.dh,v:f.inlet.v,p:f.inlet.p,h:f.inlet.h,exit:f.outlet.p}
 }
 for(const [id,bank]of r.banks)if(bank.liftEfficiency){eta[id]=bank.liftEfficiency;if(b.parts.find(q=>q.id===id)?.bank)banks[id]={d:bank.d,b:bank.b}}
 for(const q of r.machines)for(const p of q.drives)generator[p.id]={id:q.generator.id,eta:q.generator.eta*.01,rating:q.generator.rating||1e5};

 return {geo:b.parts.some(p=>p.k==='geo'),p:s(60),temp:s(61),pc:s(15)*.01,steam:s(58),main:s(4),pump:s(42),reject:s(5),gross:s(3),aux:s(14),top:s(59),genLoss:s(47),circulation:s(40),fan:s(41),
   heatUse:s(78),makeup:s(51),hours:s(49),price:s(50),lines,eta,generator,banks,capacity:r.shell?.epsilon*r.shell?.C||0,
   inlet:r.shell?.entering??0,sink:r.shell?.wetPart??0}
}
function pxImport(g,row){
 const {unit:b,id}=row,ix=new Map(),basis=(row.point||row.value)?.basis;
 if(g.nodes.some(n=>n.unit===id))throw Error('Unit '+id+' is already on the process drawing.');
 if(!basis)throw Error('Commission the local cycle before linking its boundaries.');
 for(const p of b.parts){
  const kind=pxClass(p.k);if(!kind)continue;
  const n=pxNode(g,kind,id);n.part=p.id;
  n.separate=p.k==='hp'&&b.parts.some(x=>x.k==='atom'&&x.variant!==4)&&!g.nodes.some(t=>t!==n&&t.unit===id&&t.separate);
  n.p=p.p;n.temp=p.hot;n.ttd=p.ttd;n.eta=basis.eta[p.id]??p.eta*.01;
  ix.set(p.id,n)
 }
 const cond=[...ix.values()].find(n=>n.kind==='cond');
 for(const l of b.links){
  const a=ix.get(l[0]),b0=ix.get(l[2]);
  if(!a||!b0||!basis.lines[l.slice(0,4).join(':')])continue;
  const e=pxEdge(g,a,b0,l[1]==='b'?'tap':l[1]==='d'?'drain':'main',['t','h'].includes(l[3])?'hot':'in');
  e.native=l.slice(0,4).join(':');
  const ref=basis.lines[e.native];
  e.mm=ref.mm;e.count=ref.count;e.ratio=Math.max(.001,ref.ref);
  if(a.kind==='cond'||e.port!=='main')e.mode='free'
 }
 for(const n of ix.values())if(n.separate){
  const e=pxEdge(g,n,cond,'drain');e.mm=520;e.count=2;e.u=0
 }
 return g
}
function pxPosition(n,rows){
 if(!n.part)return new T.Vector3(n.x,n.y,n.z);
 const p=rows.find(t=>t.id===n.unit)?.unit.parts.find(q=>q.id===n.part);
 if(!p||pxClass(p.k)!==n.kind)return null;
 const [, ,h]=dims(p);return new T.Vector3(p.x,p.y+.58*h,p.z)
}
function pxPath(a,b,e){
 if(!a.pos||!b.pos)return [];
 const point=(n,other,start)=>{
  const p=n.pos.clone();if(!n.item)return p;
  const sockets0=sockets(n.item,n.block.unit.cfg.qty,false);
  const fluid=start?e.port==='tap'?'tap':e.port==='drain'?'drain':null:e.side==='hot'?'tap':null;
  const allowed=sockets0.filter(s=>!!s.out===start&&['tap','water','drain','steam'].includes(s.service));
  const s=allowed.find(x=>x.service===fluid)||allowed.find(x=>x.service==='steam'||x.service==='water');
  if(s)return socketLoc(n.item,s);
  const d=other.pos.clone().sub(p);d.y=0;
  return p.addScaledVector(d.normalize(),1.9)
 };
 const u=point(a,b,true),v=point(b,a,false);
 return cleanBends([u,new T.Vector3(u.x,e.level,u.z),new T.Vector3(v.x,e.level,u.z),new T.Vector3(v.x,e.level,v.z),v])
}
function pxConfigure(g,rows){
 const nodes=g.nodes.map(n=>{
  const block=rows.find(r=>r.id===n.unit),item=block?.unit.parts.find(p=>p.id===n.part),basis=(block?.point||block?.value)?.basis;
  const a={...n,block,item,basis,pos:pxPosition(n,rows),ins:[],outs:[]};
  if(item&&n.auto&&basis)Object.assign(a,{eta:basis.eta[n.part]??item.eta*.01,p:item.p,temp:item.hot,ttd:item.ttd});
  return a
 });
 const index=new Map(nodes.map(n=>[n.id,n]));
 let cost=0;
 const edges=g.edges.map(e=>{
  const a=index.get(e.a),b=index.get(e.b),ref=e.native?a.basis?.lines[e.native]:null;
  const path=pxPath(a,b,e),length=ref?.length??(path.length?polyLength(path):0);
  const w={...e,path,length,ref,dp:ref?.dp||0,dh:ref?.dh||0,mass:ref?.ref||0};
  if(!e.native)cost+=length*e.count*2700*(e.mm/600)**.78+17500;
  if(w.open>0){a.outs.push(w);b.ins.push(w)}
  return w
 });
 for(const n of nodes)if(!n.part)cost+=({expand:9e6,pump:620000,reheat:6.2e6,open:1.7e6,closed:2.1e6,process:450000+n.duty*59000,district:880000+n.duty*74000,separator:850000})[n.kind]||85000;
 return {nodes,edges,cost,index}
}

// Insert an inline device without losing the original line's service.
function pxInsert(g,e,n){
 const a=g.nodes.find(p=>p.id===e.a),b=g.nodes.find(p=>p.id===e.b);
 const left=pxEdge(g,a,n,e.port),right=pxEdge(g,n,b,'main',e.side);
 for(const p of [left,right]){p.mm=e.mm;p.count=e.count;p.level=e.level;p.k=e.k*.5;p.u=e.u}
 left.mode=e.mode;left.ratio=e.ratio;left.open=e.open;
 g.edges.splice(g.edges.indexOf(e),1);
 return [left,right]
}
function pxTakeoff(g,n,kind='district',duty=20){
 const dest=g.nodes.find(o=>o.unit===n.unit&&o.kind==='cond');
 if(!dest)throw Error('Select a return condenser first.');
 const a=pxNode(g,kind,n.unit,clamp(n.x+44,estate.west,estate.east),clamp(n.z+65,estate.north,estate.south),2);
 a.duty=duty;
 const take=pxEdge(g,n,a,'tap'),back=pxEdge(g,a,dest);
 take.mm=600;back.mm=200;back.level=1.1;
 return a
}
