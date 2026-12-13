// Optional hall extension. Old 12-field records keep their original price,
// geometry and load. Extended records add ten integers in local coordinates.
// pitch (dm), operating level (dm), floor, lift, air handling banks, tray
// tiers, removable roof bay, hatch state, laydown width (dm), conduit count.
function hallSpec(run){
 const [,, ,,,height,r]=run,w=Math.abs(run[3]-run[1]),d=Math.abs(run[4]-run[2]);
 const length=r%2?d:w,width=r%2?w:d;
 const [pitch,level,floor,lift,vents,trays,hatch,open,store,ducts]=run.slice(12);
 const bays=Math.max(2,Math.round((length-1.28)/Math.max(3,pitch/10)));
 const valid=run.length===22&&run.every(Number.isInteger)&&pitch>=40&&pitch<=200&&
    level>=25&&level<=10*(height-5)&&floor>=0&&floor<=2&&lift>=0&&lift<=1&&
    vents>=0&&vents<=16&&trays>=0&&trays<=5&&hatch>=0&&hatch<=bays&&open>=0&&open<=1&&
    store>=0&&store<=Math.min(250,Math.floor((width-5)*10))&&ducts>=0&&ducts<=8&&(!lift||floor);
 const y=level/10,grid=(length-1.28)/bays;
 const area=(length-2.5)*(width-2.5);
 const steel=(bays+1)*width*(45+2.1*width)+2*(bays+1)*y*91;
 const floorCost=floor?area*(floor===1?accessSteelRate:418)+steel*5.85:0;
 const foundations=(bays+1)*2*5100;
 const services=lift*(104000+y*7700)+vents*38500+length*(trays*265+ducts*74);
 const allowance=floorCost+foundations+services+(hatch?grid*width*92:0)+store*.1*(length-4)*41;
 return {valid,y,bays,grid,floor,lift,vents,trays,hatch,open,store:store/10,ducts,steel,area,allowance,
  ventilationKW:vents*15,cableLength:trays*(length-3),conduitLength:ducts*(length-3)}
}
function equipHall(b,run){
 if(run.length===22)return run.slice();
 const v=houseInfo(run);
 const served=b.parts.filter(p=>[...turbines,'gen'].includes(p.k)&&Math.abs(p.x-v.x)<v.w/2&&Math.abs(p.z-v.z)<v.depth/2);
 const top=served.length?Math.max(...served.map(p=>p.y)):v.h*.48;
 const level=clamp(Math.round(top*10),25,v.h*10-50);
 return run.concat([100,level,1,1,Math.min(16,Math.ceil(v.len/32)),2,0,0,0,3])
}
function hallHatch(v){
 const k=v.fit;if(!k?.hatch)return null;
 const x=-v.len*.5+.64+(k.hatch-.5)*k.grid;
 return [x-k.grid*.5+.47,-v.span*.5+1.6,x+k.grid*.5-.47,v.span*.5-1.6]
}
function hallVentKW(b){
 return shopEntries(b).reduce((sum,q)=>sum+(q.v.fit?.ventilationKW||0),0)
}
function hallLift(v,y=0){return shopLocal(v,-v.len*.5+3,-v.span*.5+3,y)}
function floorAt(b,x,z,from){
 if(!Number.isFinite(from))return null;
 let found=null;
 for(const unit of [b,...(b.district?.others||[]).map(o=>o.unit)]){
  for(const {v} of shopEntries(unit)){
   const k=v.fit;
   if(k?.floor&&Math.abs(from-k.y)<1.3&&Math.abs(x-v.x)<v.w/2-.9&&Math.abs(z-v.z)<v.depth/2-.9)found=k.y
  }
 }
 return found
}
function snapGrid(b,point,limit){
 let best=null,score=limit;
 const consider=(x,z,y,source)=>{
  const distance=Math.hypot(point.x-x,point.z-z);
  if(distance<score){score=distance;best={x,z,y,source}}
 };
 for(const g of b.grades||[])consider(g.x,g.z,g.y,'Foundation');
 for(const {v} of shopEntries(b)){
  const k=v.fit;if(!k)continue;
  const local=shopCoord(v,point);
  const i=clamp(Math.round((local.x+v.len/2-.64)/k.grid),0,k.bays);
  for(const line of [0,-v.span/2+.751,v.span/2-.751]){
   const pos=shopLocal(v,-v.len/2+.64+i*k.grid,line);
   consider(pos.x,pos.z,k.floor?k.y:0,'Grid '+(i+1))
  }
 }
 return best
}
