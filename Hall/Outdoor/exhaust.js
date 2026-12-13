// LP casings in one steam train share a crossover and condenser, not
// necessarily a shaft. Each casing is still a placed, editable machine.
const maxLP=16;
function splitFeed(p){return p&&['hp','ip','rh'].includes(p.k)}
function lpPeers(source){
 if(!splitFeed(source))return [];
 return used(source.id,'s').map(l=>find(l[2])).filter(p=>p?.k==='lp')
}
function feeding(p){
 if(p?.k!=='lp')return null;
 const id=used(p.id,'i')[0]?.[0],src=find(id);
 return splitFeed(src)?src:null
}
function canRepeat(v,link,lookup){
 const a=lookup(link[0]),b=lookup(link[2]);
 if(v.key==='s')return splitFeed(a)&&b?.k==='lp';
 return /^i[012]$/.test(v.key)&&b?.k==='cond'&&a?.k==='lp'
}
function keepSocket(old,next,out){
 const j=out?0:2;
 if(old[j]!==next[j]||old[j+1]!==next[j+1])return true;
 if(isShaft(next))return false;
 if(next[j+1]===(out?'b':'h'))return true;
 const v={key:next[j+1]};
 return canRepeat(v,next,find)&&canRepeat(v,old,find)
}
function acceptBranch(v){
 const links=used(v.id,v.key);
 return links.length<maxLP&&links.every(l=>canRepeat(v,l,find))
}
function lpFraction(p,bank){
 const total=bank.reduce((m,u)=>m+(u.lpWeight||1),0);
 return (p.lpWeight||1)/total
}
function setPortion(p,pct){
 const bank=lpPeers(feeding(p));
 if(bank.length<2||!(pct>0&&pct<100))return;
 const others=bank.filter(q=>q.id!==p.id);
 const previous=others.map(q=>lpFraction(q,others));
 others.forEach((q,i)=>q.lpWeight=previous[i]*(100-pct));
 p.lpWeight=pct
}
function terminalBank(src,sink,j,owner,fail){
 const links=used(src.id,'s'),bank=lpPeers(src);
 if(links.length!==bank.length||bank.length<2||bank.length>maxLP){
  fail('A crossover can feed up to 16 parallel terminal LP turbines.',src);return null
 }
 for(const lp of bank){
  const exhaust=used(lp.id,'s');
  if(owner.has(lp.id)||exhaust.length!==1||exhaust[0][2]!==sink.id||exhaust[0][3]!=='i'+j){
   fail(title(lp)+' must exhaust directly to condenser inlet '+letters8[j]+' on this shared steam train.',lp);return null
  }
  owner.add(lp.id)
 }
 return bank
}
function registerExhaust(units,fail){
 for(const [b,unit] of units.entries())if(unit.parallel){
  for(const [slot,p] of unit.parallel.entries()){
   if(!game.exhaustLP(b,slot,lpFraction(p,unit.parallel),Math.round(p.eta*10))||
      p.rows.some(row=>!game.exhaustRow(b,slot,...row))){
    fail('Invalid LP casing or blade row settings.',p);return false
   }
  }
 }
 return true
}
function sectionMetric(a,col){
 return a[3]===undefined?bm8(a[0],a[1],a[2],col):bm8(a[0],7,a[3],col)
}
function lpPanel(p){
 const upstream=feeding(p),src=upstream||p,bank=lpPeers(src);
 if(!bank.length)return splitFeed(src)?'<p>Connect this exhaust to several LP inlets to split the same steam train.</p>':'';
 const canAdd=bank.length<maxLP&&bank.every(q=>find(used(q.id,'s')[0]?.[2])?.k==='cond');
 let view=cap('LP crossover');
 if(bank.length>1){
  if(upstream)view+=num('Steam share %','lpPercent',Number((100*lpFraction(p,bank)).toFixed(3)),.001,99.999,.001);
  const total=bank.reduce((v,q)=>{const a=solution.assign.get(q.id);return v+(a?.[3]!==undefined?sectionMetric(a,0)*s(4)*bm8(a[0],4,0,0):0)},0);
  if(solution.solved){
   view+=pair('Header flow',fixed(total,2)+' kg/s');
   if(upstream){
    const a=solution.assign.get(p.id);
    if(a?.[3]!==undefined){
     const d=k=>sectionMetric(a,k);
     view+=pair('Casing inlet',fixed(d(6),3)+' bar(a)')+pair('Hood pressure',fixed(d(5)*100,3)+' kPa(a)')+
      pair('Enthalpy drop',fixed(d(7)-d(8),2)+' kJ/kg')
    }
   }
  }
  for(const q of bank){
   const a=solution.assign.get(q.id);
   const rate=solution.solved&&a?.[3]!==undefined?' · '+fixed(sectionMetric(a,0)*s(4)*bm8(a[0],4,0,0),1)+' kg/s':'';
   view+=button('gen-'+q.id,title(q)+' · '+fixed(lpFraction(q,bank)*100,2)+'%'+rate)
  }
  view+=button('equalLP','Equalize shares')+'<p>Editing one share redistributes the rest proportionally. All casings exhaust at condenser pressure. The cycle chart shows the mixed exhaust.</p>'
 }
 if(canAdd)view+=button('addLP','＋ Add parallel LP','mint9');
 return view
}
function addParallelLP(p){
 const src=feeding(p)||p,bank=lpPeers(src),base=feeding(p)?p:bank[0];
 if(!base||bank.length>=maxLP||model.parts.length>158){notice('No room for another LP and generator.');return}
 const exhaust=used(base.id,'s')[0];
 if(find(exhaust?.[2])?.k!=='cond'){notice('Connect the first LP to the condenser.');return}
 const lp={...clone(base),id:model.next},source=model.parts.find(q=>sources.includes(q.k));
 const gen=genPart(lp.id+1,0,0,lp.y,lp.r,source.k);
 const [dx,dz]=offset(lp,12.4,0);
 for(let i=1;i<32;i++)for(const sign of [1,-1]){
  const [mx,mz]=offset(lp,0,i*17*sign);
  lp.x=base.x+mx;lp.z=base.z+mz;gen.x=lp.x+dx;gen.z=lp.z+dz;
  if(![lp,gen].every(q=>insideSite(q)&&!model.parts.some(o=>hit(q,o))))continue;
  endInspection();
  edit(()=>{
   lp.lpWeight=bank.reduce((n,q)=>n+(q.lpWeight||1),0)/bank.length;
   model.parts.push(lp,gen);model.next+=2;
   model.links.push([src.id,'s',lp.id,'i'],[lp.id,'s',exhaust[2],exhaust[3]],[lp.id,'R',gen.id,'drive'])
  });
  choosePart(lp.id);fitParts([...bank,lp,gen,src]);notice('Added an LP turbine with its own generator. Adjust its steam share or reconnect the shaft.');return
 }
 notice('No free parallel bay. Place an LP manually and connect it to the same exhaust and condenser.')
}
function splitExample(){
 const b=demo();
 b.name='One HP · two LP turbines';
 // Two exhaust hoods straddle a shared neck. One feed pump, boiler and shaft.
 b.parts=[make('fire',-59,-5,1),make('hp',-13,0,2,15),make('lp',-1,0,3,15),make('lp',11,0,4,15),
  make('cond',5,0,5),make('open',-11,16,6),make('pump',-29,16,7),make('wet',97,-48,8),
  genPart(9,23.4,0,15,0,'fire')];
 b.parts[1].p=7;
 b.next=10;
 b.links=[[1,'s0',2,'i'],[2,'s',3,'i'],[2,'s',4,'i'],[3,'s',5,'i0'],[4,'s',5,'i0'],
  [5,'w0',6,'f'],[6,'w',7,'f'],[7,'w',1,'f0'],[2,'b',6,'t']];
 loop11(b,b.parts[7],b.parts[4],pump11(b,42,2));
 connectShaft(b,b.parts.slice(1,4),b.parts[8]);
 return b
}

// The tile editor represents each bank by one equivalent final expansion.
// Keep this as a one-way copy, never rewrite the outdoor draft.
function equivalentSite(result){
 const copy=clone(result.draft);
 result.units.forEach((u,b)=>{
  if(!u.parallel)return;
  const train=b?copy.extra[b-1][1]:copy.train;
  train[2+4*(u.t.length-1)+1]=Math.max(1,Math.min(1000,Math.round(bm8(b,7,-2,0)*1000)))
 });
 return copy
}
// Multiple socket-to-socket routes can occupy one straight header. Count
// each occupied interval once within that header for length and pricing.
function installedLength(l,path,spans){
 const [from,key,to,dest]=l;
 const header=key!=='s'?null:splitFeed(find(from))&&used(from,key).length>1?'out'+from:
  find(to)?.k==='cond'&&used(to,dest).length>1?'in'+to+dest:null;
 if(!header)return path.len;
 let length=0;
 for(let i=1;i<path.pts.length;i++){
  const a=path.pts[i-1],b=path.pts[i],delta=b.clone().sub(a);
  const axis=['x','y','z'].filter(k=>Math.abs(delta[k])>1e-6);
  let lo=0,hi=delta.length(),tag=header;
  if(axis.length===1){
   const k=axis[0];
   tag+=':'+k+':'+['x','y','z'].filter(j=>j!==k).map(j=>a[j].toFixed(4)).join(',');
   lo=Math.min(a[k],b[k]);hi=Math.max(a[k],b[k])
  }else{
   tag+=':'+ [a,b].map(v=>v.toArray().map(x=>x.toFixed(4)).join(',')).sort().join('/')
  }
  const old=spans.get(tag)||[],merged=[];
  length+=hi-lo;
  for(const [x,y] of old){
   if(y<lo||x>hi){merged.push([x,y]);continue}
   length-=Math.min(hi,y)-Math.max(lo,x);
   lo=Math.min(lo,x);hi=Math.max(hi,y)
  }
  merged.push([lo,hi]);spans.set(tag,merged)
 }
 return length
}
