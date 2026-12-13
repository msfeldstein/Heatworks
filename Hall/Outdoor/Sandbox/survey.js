// Native elevation survey, sampled directly from the triangles used by UE.
// Positive Z runs down the map, Y is height in metres above plant grade.
const visitBounds=Object.freeze({west:-2260,east:1790,north:-1650,south:1610});
let surveyGrid=null,fetchingGrid=null,walkHeight=1.72,trailInfo=null;
function readSurvey(){
 if(surveyGrid)return Promise.resolve(surveyGrid);
 if(fetchingGrid)return fetchingGrid;
 if(!window.ue?.hall?.survey)return Promise.resolve(null);
 fetchingGrid=window.ue.hall.survey().then(s=>{
  if(!s||s.length>12000000)return null;
  const str=atob(s),bytes=new Uint8Array(str.length);
  for(let i=0;i<str.length;i++)bytes[i]=str.charCodeAt(i);
  const v=new Float32Array(bytes.buffer),[signature,n,m,water]=v;
  if(signature!==5603||n<2||m<2||4+n+m+n*m!==v.length)return null;
  surveyGrid={x:v.subarray(4,4+n),z:v.subarray(4+n,4+n+m),h:v.subarray(4+n+m),water,n,m};
  return surveyGrid
 }).catch(err=>{console.warn('No valley data',String(err));return null}).finally(()=>{fetchingGrid=null});
 return fetchingGrid
}
function cellFloor(axis,x){
 let i=0,k=axis.length-1;
 while(i+1<k){
  const j=(i+k)>>1;
  if(axis[j]>x)k=j;else i=j
 }
 return i
}
function fieldHeight(x,z){
 const v=surveyGrid;
 if(!v)return 0;
 const i=cellFloor(v.x,x),j=cellFloor(v.z,z);
 const dx=clamp((x-v.x[i])/(v.x[i+1]-v.x[i]),0,1),dz=clamp((z-v.z[j])/(v.z[j+1]-v.z[j]),0,1);
 const a=i+j*v.n,k=a+1+v.n;
 if(dx+dz<=1)return (1-dx-dz)*v.h[a]+dx*v.h[a+1]+dz*v.h[a+v.n];
 return (dx+dz-1)*v.h[k]+(1-dx)*v.h[k-1]+(1-dz)*v.h[k-v.n]
}
function inSurvey(x,z){
 return surveyGrid&&x>=visitBounds.west-110&&x<=visitBounds.east+110&&z>=visitBounds.north-104&&z<=visitBounds.south+104
}
function travelHeight(x,z,foot=false){
 if(!surveyGrid)return 0;
 let y=Math.max(surveyGrid.water,fieldHeight(x,z));
 if(x>=estate.west-11&&x<=estate.east+11&&z>=estate.north-11&&z<=estate.south+11)y=Math.max(0,y);
 const dz=Math.abs(z-riverRoad);
 if(x>-1980&&x<1740&&dz<(x>264&&x<570?7.23:5.46)){
  const path=foot&&x>=264&&x<=570&&dz>4.7;
  y=Math.max(y,routeHeight(x)+(path?.24:.02))
 }
 if(Math.abs(z-668)<2.05&&x>-1956&&x<202)y=Math.max(y,.411);
 return y
}
function clearOrbit(pos,lift){
 // Within the survey we know where the ground is. Retain the high
 // background clearance for very distant, unsampled landscape views.
 if(!inSurvey(pos.x,pos.z)||!studio.inSandbox())return Math.max(.4,lift);
 return Math.max(.4,travelHeight(pos.x,pos.z)+.49)
}
function region(){
 return surveyGrid&&studio.inSandbox()?visitBounds:estate
}
function terrainStep(time){
 const dt=Math.min(.075,Math.max(0,(time-walkStamp)*.001));walkStamp=time;
 if(!walkKeys.size||files.open||$('sdModal').open||!walking)return;
 const input=(a,b)=>+walkKeys.has(a)-walkKeys.has(b);
 const f=input('w','s'),r=input('d','a'),y=input('e','q');
 const fast=walkKeys.has('shift');
 const step=dt*(fast?(walkHeight>2?63:12):walkHeight>2?15.7:4.46);
 walkHeight=clamp(walkHeight+y*dt*(fast?37:8.4),1.72,650);
 const B=region(),unit=step/Math.max(1,Math.hypot(f,r));
 placeFeet(clamp(walkPoint.x+unit*(r*Math.cos(angle)-f*Math.sin(angle)),B.west,B.east),
  clamp(walkPoint.z-unit*(r*Math.sin(angle)+f*Math.cos(angle)),B.north,B.south));
 applyCamera()
}
function footClearance(){
 if(surveyGrid&&studio.inSandbox()){
  const at=steppedGround(walkPoint.x,walkPoint.z,trailInfo?.level);
  walkPoint.y=at+walkHeight;
  trailInfo={level:at};
  const badge=$('sxFlight'),sky=walkHeight>1.74;
  if(badge){
   const val=(sky?'Drone':'On foot')+'  ·  '+Math.round(walkPoint.x)+' E   '+Math.round(-walkPoint.z)+' N   ·   '+(walkPoint.y-travelHeight(walkPoint.x,walkPoint.z)).toFixed(1)+' m AGL';
   if(badge.textContent!==val)badge.textContent=val
  }
 }
}


// A deck at +12 m is an overhead obstruction to the ground camera. A foot
// route acquires its elevation from a landing or an explicit Walk here action.
// Limit the stride in steep flights so a slow frame cannot drop a whole stair.
function steppedGround(x,z,from){
 const grade=travelHeight(x,z,true);
 if(!studio.inSandbox()||walkHeight>1.79||!model.sitePlan)return grade;
 const works=raisedWorks(model);
 if(!works.length)return grade;
 const surface=from??grade;
 let height=null,cost=Infinity;
 for(const v of works){
  const y=accessFloor(v,x,z,.048);
  if(y===null||Math.abs(y-surface)>1.36)continue;
  const diff=Math.abs(surface-y);
  if(diff<cost){cost=diff;height=y}
 }
 return height==null?grade:Math.max(height,grade)
}
function placeFeet(x,z){
 const n=Math.max(1,Math.ceil(Math.hypot(x-walkPoint.x,z-walkPoint.z)/.27));
 if(walkHeight>1.79||!model.sitePlan){trailInfo=null;walkPoint.x=x;walkPoint.z=z;return}
 let h=trailInfo?.level??travelHeight(walkPoint.x,walkPoint.z,true);
 const dx=(x-walkPoint.x)/n,dz=(z-walkPoint.z)/n;
 for(let i=0;i<n;i++){
  walkPoint.x+=dx;walkPoint.z+=dz;
  h=steppedGround(walkPoint.x,walkPoint.z,h)
 }
 trailInfo={level:h}
}