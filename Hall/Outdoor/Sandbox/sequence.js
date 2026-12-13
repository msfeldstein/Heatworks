// The shot list is carried by the assembly's existing bookmarks. Individual
// shots retain legacy view semantics. Playback always uses perspective.
const flightModes=['Arc','Dolly','Fly over','Orbit','Cut'];
function validShot(v){
 const r=v.ride;
 return r===undefined||r&&Number.isInteger(r.mode)&&r.mode>=0&&r.mode<=4&&
  Number.isInteger(r.light)&&r.light>=-1&&r.light<=3&&
  [r.hold,r.time,r.lens,v.range,v.yaw,v.tilt].every(Number.isFinite)&&
  r.hold>=0&&r.hold<=30&&r.time>=1&&r.time<=120&&r.lens>=18&&r.lens<=82
}
function flightSpec(v){
 return v.ride||{mode:0,light:-1,time:8,hold:1,lens:36}
}
function shotVector(yaw,tilt){
 return new V(Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),Math.cos(yaw)*Math.cos(tilt))
}
function flightSheet(views){
 let total=0;
 const frames=views.map((v,i)=>{
  const r=flightSpec(v);
  const start=total;
  total+=r.time+r.hold;
  return {...r,view:v,i,start,end:total,at:new V(...v.at),
   eye:new V(...v.at).addScaledVector(shotVector(v.yaw,v.tilt),v.range)}
 });
 return {frames,total}
}
function flightPose(sheet,seconds){
 const {frames,total}=sheet;
 const t=clamp(seconds,0,total);
 const a=frames.find(o=>o.end>t)||frames[frames.length-1],b=frames[(a.i+1)%frames.length];
 const dt=clamp((t-a.start-a.hold)/a.time,0,1);
 const smooth=dt*dt*(3-2*dt),u=a.mode===4||a.mode===3?0:smooth;
 const blend=(a,b)=>a+(b-a)*u;
 const range=Math.exp(blend(Math.log(a.view.range),Math.log(b.view.range)));
 const dy=b.view.yaw-a.view.yaw;
 const yaw=a.view.yaw+Math.atan2(Math.sin(dy),Math.cos(dy))*u+(a.mode===3?Math.PI*2*smooth:0);
 const tilt=blend(a.view.tilt,b.view.tilt);
 const aim=a.at.clone().lerp(b.at,u);
 const back=shotVector(yaw,tilt);
 const eye=aim.clone().addScaledVector(back,range);
 if(a.mode===1||a.mode===2){
  eye.copy(a.eye).lerp(b.eye,u);
  if(a.mode===2){
   const lift=clamp(a.eye.distanceTo(b.eye)*.33,18,261);
   eye.y+=lift*4*u*(1-u)
  }
  aim.copy(eye).addScaledVector(back,-range)
 }
 return {i:a.i,eye,aim,range,tilt,yaw,lens:blend(a.lens,b.lens),light:a.light}
}
// Generate a short route on the local equipment geometry. All generated
// views can be re-aimed, reordered or replaced just like handmade shots.
function autoFlight(b){
 const records=[];
 const shots=(title,parts,angle,tilt,scale,mode,time,light=-1)=>{
  if(!parts.length)return;
  const bounds=layoutBounds(parts),at=bounds.getCenter(new V()),span=bounds.getSize(new V());
  const d=clamp(Math.max(12,span.x,span.z,span.y)*scale,17,5700);
  records.push({name:title,at:at.toArray(),yaw:angle,tilt,range:d,ortho:false,ride:{mode,time,light,hold:.8,lens:36}})
 };
 const all=unitEntries(b).flatMap(r=>r.unit.parts);
 const group=keys=>b.parts.filter(p=>keys.includes(p.k));
 const main=group(sources),sink=group(coolers),train=group([...turbines,'gen']);
 shots('Over the valley',all,.92,.73,1.43,0,10,0);
 shots('Plant approach',b.parts.filter(p=>p.k!=='mirror'),.42,.284,1.12,4,1);
 shots('Heat source',main,-.63,.24,2.06,0,6);
 shots('Heat source · far side',main,.79,.29,1.82,4,1);
 shots('Along the shaft',train,1.03,.17,1.01,0,9);
 shots('Generator deck',train,-.73,.24,1.02,4,1);
 shots('Cooling system',sink,.83,.24,2.48,0,9,1);
 shots('Golden hour',all,-.2,.23,1.28,4,3,1);
 if(records.length)records.at(-1).ride.mode=4;
 return records
}
