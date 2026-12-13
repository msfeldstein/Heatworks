// Raised works share the existing site history. Coordinates stay in whole
// metres in plan. The two elevations and usable width are in decimetres.
// [kind, x1, z1, x2, z2, y1, y2, width, bay length, sides or tiers, finish]
siteKinds.push(
 {name:'Catwalk',unit:'m²+',rate:261,style:'raised',color:'#99ecc6'},
 {name:'Stairs',unit:'m²+',rate:261,style:'raised',color:'#f1c576'},
 {name:'Deck',unit:'m²+',rate:261,style:'pad',color:'#6ed6ea'},
 {name:'Pipe rack',unit:'m+',rate:430,style:'rack',color:'#b1b9ff'});
const accessKind=k=>k>=16&&k<=19;
const accessSteelRate=97.01/(4*.3048**2);
function accessPatch(k,a,b,datum=60,wide=20){
 const end={x:b.x,z:b.z};
 if(k===19){
  if(Math.abs(end.x-a.x)>=Math.abs(end.z-a.z))end.z=a.z;else end.x=a.x
 }
 const len=Math.hypot(end.x-a.x,end.z-a.z);
 const h=k===17?clamp(Math.round(len*5.64),5,270):datum;
 return [k,a.x,a.z,end.x,end.z,k===17?0:h,h,k===19?Math.max(40,wide):wide,7,k===19?2:0,0]
}
function accessInfo(run){
 const [k,a,b,c,d,from,to,width,pitch,rails,skin]=run;
 const opt=siteKinds[k],deck=k===18,stair=k===17,rack=k===19;
 const rise=(to-from)/10,h=to/10,low=from/10;
 const x=(a+c)*.5,z=(b+d)*.5;
 const len=deck?Math.abs(c-a):Math.hypot(c-a,d-b);
 const ux=deck?1:(c-a)/(len||1),uz=deck?0:(d-b)/(len||1);
 const span=deck?Math.abs(d-b):width/10;
 const w=Math.abs(c-a)+Math.abs(uz)*span,depth=deck?span:Math.abs(d-b)+Math.abs(ux)*span;
 const slope=Math.atan2(rise,len),count=stair?Math.max(1,Math.ceil(Math.abs(rise)/.178)):0;
 const bays=Math.max(1,Math.ceil(len/pitch)),rows=deck?Math.max(1,Math.ceil(span/pitch)):1;
 const flights=stair?Math.ceil(count/18):0;
 const landing=stair&&flights>1?Math.min(1.49,.24*len/(flights-1)):0;
 const tread=count?(len-landing*(flights-1))/count:0;
 const valid=run.length===11&&run.every(Number.isInteger)&&pitch>=3&&pitch<=16&&skin>=0&&skin<=3&&
  width>=10&&width<=(rack?150:55)&&from>=(stair?0:10)&&from<=450&&to>=0&&to<=450&&
  (stair?Math.abs(rise)>=.4&&Math.abs(rise)<=30:rise===0)&&
  (rack?(a===c||b===d)&&rails>=1&&rails<=4:rails>=0&&rails<=3)&&
  len>=(stair?1:2)&&len<=(deck?95:stair?80:250)&&(!deck||span>=2&&span<=95)&&
  parcelFits(x,z,w,depth);
 // Game pricing. A public stock-panel price supplies only the grating;
 // steel, fabrication and erection are explicit adjustable-geometry allowances.
 const area=len*span;
 const sideLength=rack?0:deck?(rails===0?2*(len+span):rails===3?0:2*(rails===1?len:span)):Math.hypot(len,rise)*(rails===0?2:rails===3?0:1);
 const avg=(h+low)*.5;
 const postHeight=Math.max(.55,avg)+(rack?(rails-1)*2.5:0);
 const steelKg=(bays+1)*(rows+1)*postHeight*(rack?54:37)+
  (rack?rails*(2*len*29+span*(bays+1)*42):area*34+(deck?11.5*(len*(rows+1)+span*(bays+1)):len*(rows+1)*23)+sideLength*10)+
  (stair?count*span*12:0);
 const floor=rack?0:area*accessSteelRate*(skin===3?.77:1)*(stair?1.62:1.05);
 const framing=steelKg*5.85*(1+.011*avg+.03*Math.max(0,pitch-7)**2);
 const footings=(bays+1)*(rows+1)*(690+14*postHeight);
 const fittings=sideLength*105+(rack?len*430*rails:stair?count*78:0);
 const cost=framing+floor+footings+fittings;
 return {a,b,c,d,x,z,k,opt,pad:deck,stair,rack,deck,h,low,span,ux,uz,len,length:len,along:b===d,w,depth,
  width:span,pitch,bays,rows,rise,count,flights,landing,tread,slope,rails,skin,valid,cost,steelKg,floor,framing,footings,fittings,area}
}
function accessLocal(v,l,t,h){
 return new T.Vector3(v.x+v.ux*l-v.uz*t,h,v.z+v.uz*l+v.ux*t)
}
function accessCoord(v,x,z){
 const dx=x-v.x,dz=z-v.z;
 return {u:dx*v.ux+dz*v.uz,v:dz*v.ux-dx*v.uz}
}
function accessSteps(v){
 const spans=[];
 let x=-v.len*.5,n=0;
 for(let i=0;i<v.flights;i++){
  const j=Math.round((i+1)*v.count/v.flights);
  const d=v.tread*(j-n),a=v.low+v.rise*n/v.count,h=v.low+v.rise*j/v.count;
  spans.push({x,end:x+d,a,h,n:j-n});
  x+=d;n=j;
  if(i+1<v.flights){spans.push({x,end:x+v.landing,a:h,h,n:0});x+=v.landing}
 }
 return spans
}
function accessLevel(v,u,steps){
 if(!v.stair)return v.h;
 const f=(steps||accessSteps(v)).find(v=>u<=v.end+.00001);
 if(!f)return v.h;
 return f.n?f.a+(f.h-f.a)*clamp((u-f.x)/(f.end-f.x),0,1):f.h
}
function accessFloor(v,x,z,pad=.02){
 if(!v.valid||v.rack)return null;
 const p=accessCoord(v,x,z);
 if(Math.abs(p.v)>v.span*.5+pad||Math.abs(p.u)>v.len*.5+pad)return null;
 return accessLevel(v,p.u)
}


// Connection graph over end landings. The viewer can also move under a
// gallery. Only the closest reachable surface is taken as standing height.
function raisedWorks(b){
 return (b.sitePlan?.runs||[]).flatMap((a,i)=>accessKind(a[0])?[{...accessInfo(a),i}]:[])
}
function accessJoins(works){
 const attached=new Map(),links=new Map(),cuts=new Map();
 for(const w of works){links.set(w.i,new Set());cuts.set(w.i,[]);attached.set(w.i,[false,false])}
 for(const v of works){
  if(v.deck||v.rack)continue;
  for(const dir of [-1,1]){
   const h=dir<0?v.low:v.h,p=accessLocal(v,dir*v.len*.5,0,h);
   for(const w of works){
    if(w===v||w.rack)continue;
    const at=accessFloor(w,p.x,p.z,.15);
    if(at===null||Math.abs(at-h)>.14)continue;
    links.get(w.i).add(v.i);links.get(v.i).add(w.i);attached.get(v.i)[dir<0?0:1]=true;
    const q=accessCoord(w,p.x,p.z);
    const side=Math.abs(q.u)-w.len/2>Math.abs(q.v)-w.span/2;
    const face=side?(q.u>=0?1:-1):(q.v>=0?2:-2);
    const cross=side?Math.abs(w.ux*v.ux+w.uz*v.uz):Math.abs(w.ux*v.uz-w.uz*v.ux);
    if(!w.deck&&side)attached.get(w.i)[q.u<0?0:1]=true;
    cuts.get(w.i).push({face,where:side?q.v:q.u,width:(v.span+.15)/Math.max(.47,cross)})
   }
  }
 }
 const reached=new Set(),queue=works.filter(v=>v.stair&&Math.min(v.low,v.h)<.16).map(v=>v.i);
 while(queue.length){
  const k=queue.pop();
  if(reached.has(k))continue;
  reached.add(k);
  for(const peer of links.get(k))queue.push(peer)
 }
 return {links,cuts,reached,attached}
}
function accessProblems(b,paths){
 const works=raisedWorks(b);
 if(!works.length)return [];
 const checks=[],graph=accessJoins(works);
 for(const v of works){
  const point=accessLocal(v,0,0,(v.h+v.low)*.5);
  const note=(text,pt=point,line=null)=>checks.push({idx:v.i,label:v.opt.name+' '+(v.i+1)+' · '+text,point:pt,...(line===null?{}:{line})});
  if(!v.rack){
   if(!graph.reached.has(v.i))note('No connected stair to grade');
   if(v.stair&&(v.tread<.219||Math.abs(v.slope)>1))note('Steep flight. Try a longer run.');
   if(!v.deck&&graph.attached.get(v.i).some((a,i)=>!a&&(i?v.h:v.low)>.17))note('Open end above grade');
  }
  const segs=v.stair?accessSteps(v):[];
  const bandCount=v.stair?Math.min(60,Math.ceil(v.len/1.1)):1;
  const zones=[];
  for(let j=0;j<bandCount;j++){
   const u=(j/bandCount-.5)*v.len,o=((j+1)/bandCount-.5)*v.len;
   const y1=accessLevel(v,u,segs),y2=accessLevel(v,o,segs);
   const lo=Math.min(y1,y2)-.37,hi=Math.max(y1,y2)+(v.rack?(v.rails-1)*2.5+1.95:2.19);
   zones.push(new T.Box3(new T.Vector3(u,lo,-v.span/2),new T.Vector3(o,hi,v.span/2)))
  }
  const local=p=>{const c=accessCoord(v,p.x,p.z);return new T.Vector3(c.u,p.y,c.v)};
  for(const p of b.parts){
   const box=workBounds(p);
   if(box.max.x<v.x-v.w/2||box.min.x>v.x+v.w/2||box.max.z<v.z-v.depth/2||box.min.z>v.z+v.depth/2)continue;
   const q=accessCoord(v,p.x,p.z),a=(box.max.x-box.min.x)*.5,d=(box.max.z-box.min.z)*.5;
   const w=a*Math.abs(v.ux)+d*Math.abs(v.uz),s=a*Math.abs(v.uz)+d*Math.abs(v.ux);
   const envelope=new T.Box3(new T.Vector3(q.u-w,box.min.y,q.v-s),new T.Vector3(q.u+w,box.max.y,q.v+s));
   if(zones.some(o=>o.intersectsBox(envelope)))note('Near '+title(p),new T.Vector3(p.x,p.y,p.z))
  }
  if(paths&&!v.rack)for(const [index,l] of b.links.entries()){
   const r=paths.get(lineTag(l));if(!r?.run)continue;
   const margin=r.diameter*.5+.07;
   const pts=r.pts.map(local);
   let crossing=null;
   for(let k=1;k<pts.length&&!crossing;k++){
    for(const z of zones){
     const at=intersectsBox(pts[k-1],pts[k],z.clone().expandByScalar(margin));
     if(at){crossing=at;break}
    }
   }
   if(crossing)note('Line '+(index+1)+' crosses the walking envelope',accessLocal(v,crossing.x,crossing.z,crossing.y),index)
  }
 }
 return checks
}
function accessIntervals(length,face,cuts){
 let open=[[-length/2,length/2]];
 for(const q of cuts)if(q.face===face){
  const a=q.where-q.width/2,b=q.where+q.width/2;
  open=open.flatMap(([x,z])=>b<=x||a>=z?[[x,z]]:[[x,Math.min(z,a)],[Math.max(x,b),z]].filter(([u,v])=>v-u>.18))
 }
 return open
}

function highLine(){
 const b=demo();b.name='High Line · Elevated works';b.sitePlan={auto:true,props:false,runs:[
 [16,-30,7,22,7,122,122,21,8,0,0],
 [18,-36,3,-30,12,122,122,20,7,0,0],
 [17,-33,35,-33,12,0,122,19,7,0,1],
 [18,22,3,30,12,122,122,20,7,0,0],
 [17,45,31,26,12,0,122,21,7,0,0],
 [19,-52,17,-34,17,72,72,40,7,2,2]
 ]};
 storeSpec(b,b.links[7],{via:[[-33,7.523,17],[-53,7.523,17]],axis:'yzx'});
 b.views=[
  {name:'Operating gallery',at:[-4,15,2],range:38,yaw:.86,tilt:.173,ortho:false},
  {name:'Stair landing',at:[26,9,11],range:34,yaw:1.049,tilt:.239,ortho:false},
  {name:'Feedwater rack',at:[-43,7.03,17],range:26,yaw:-.828,tilt:.22,ortho:false}
 ];
 return b
}