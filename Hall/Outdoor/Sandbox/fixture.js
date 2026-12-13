// Rigid alignment uses the same local nozzle planes as the working fluid
// solver. A coupling is a geometric constraint, not a phantom transmission.
function shaftLayout(b,start,gap){
 const driven=new Set([start]),result=clone(b),by=id=>result.parts.find(p=>p.id===id);
 const shaft=b.links.filter(isShaft);
 if(!by(start)||!shaft.some(l=>l[0]===start||l[2]===start))return {error:'Select a coupled turbine or generator.'};
 const pending=[start];
 while(pending.length){
  const pivot=by(pending.shift());
  for(const l of shaft){
   const i=l[0]===pivot.id?0:l[2]===pivot.id?2:-1;
   if(i<0)continue;
   const member=by(l[2-i]);
   if(driven.has(member.id))continue;
   const from=portAt(member,l[3-i]),to=portAt(pivot,l[i+1]);
   const mate=matePlan({parts:[member]},from,pivot,to,0,gap);
   if(!mate)return {error:'Shaft faces cannot be aligned.'};
   const pose={...member,...mate.origin,r:(member.r+mate.turn)%4};
   if(member.fixed&&['x','y','z','r'].some(k=>Math.abs(pose[k]-member[k])>.0001))
    return {error:title(member)+' is locked. Use it as the anchor or unlock it.'};
   Object.assign(member,pose);driven.add(member.id);pending.push(member.id)
  }
 }
 if(!validBay(result))return {error:'At least one casing would lie outside the site.'};
 const prev=model;
 try{
  model=result;
  for(const l of shaft){
   if(!driven.has(l[0]))continue;
   if(!shaftFits(portAt(by(l[0]),l[1]),portAt(by(l[2]),l[3])))return {error:'An obstruction or a closed shaft loop prevents alignment.'}
  }
 }finally{model=prev}
 return {b:result,ids:[...driven]}
}
function fixtureMarks(p){
 const [w,d,h]=size(p),center=new T.Vector3(p.x,p.y,p.z),mid=center.clone().setY(p.y+h/2);
 const ref=(key,name,where,normal)=>({key,name,p,where,normal});
 return [
  ...sockets(p).map(v=>({...ref('s'+v.key,v.label,socketLoc(p,v),direction(p,v)),v})),
  ref('base','Base center',center,new T.Vector3(0,-1,0)),
  ref('middle','Body center',mid,null),
  ref('top','Top center',center.clone().setY(p.y+h),new T.Vector3(0,1,0)),
  ...[['x',1,'East'],['x',-1,'West'],['z',-1,'North'],['z',1,'South']].map(([k,dir,name])=>{
   const n=new T.Vector3();n[k]=dir;
   return ref('face'+name,name+' face',mid.clone().addScaledVector(n,(k==='x'?w:d)*.5),n)
  })
 ]
}
function fixturePlacement(b,c){
 const {ids,sourceKey,targetKey,sourceId,targetId,slide,turn=0,gap=0,axes='xyz',link,face}=c;
 const by=id=>b.parts.find(o=>o.id===id);
 if(!ids.length||!by(sourceId)||!by(targetId)||ids.includes(targetId))return {error:'Choose a fixed reference outside the selection.'};
 const source=fixtureMarks(by(sourceId)).find(q=>q.key===sourceKey);
 const target=fixtureMarks(by(targetId)).find(q=>q.key===targetKey);
 if(!source||!target)return {error:'Pick two reference points.'};
 const anchor=by(sourceId),desired=target.where.clone().add(slide);
 if(target.normal)desired.addScaledVector(target.normal,gap);
 let angle=turn;
 if(face&&source.normal&&target.normal){
  const found=[0,1,2,3].find(j=>source.normal.clone().applyAxisAngle(new T.Vector3(0,1,0),-j*Math.PI/2).dot(target.normal)<-.9999);
  if(found==null)return {error:'These faces cannot oppose each other. Use point alignment instead.'};
  if(!source.normal.y)angle=found
 }
 const touch=rigidMove(anchor,new T.Vector3(),angle)(source.where);
 const shift=new T.Vector3(...['x','y','z'].map(k=>axes.includes(k)?desired[k]-touch[k]:0));
 const transform=rigidMove(anchor,shift,angle),result=clone(b);
 if(!changeLayout(result,ids,transform))return {error:'Target outside the site or height range.'};
 if(link){
  const pair=join(source.v,target.v);
  if(!pair)return {error:'The chosen ports cannot connect. Turn off coupling to align positions only.'};
  if(!result.links.some(l=>lineTag(l)===lineTag(pair)))result.links.push(pair)
 }
 if(!validBay(result))return {error:'Check occupied sockets and pinned routes.'};
 return {b:result,ids,source,target,shift,angle,where:transform(source.where)}
}
