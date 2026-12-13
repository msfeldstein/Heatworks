function startFlight(sim,views,editor=null){
 if(!views?.length||sim.busy)return;
 sim.drag=null;
 const keep={at:center.clone(),range,angle,elevation,fov:cam.fov,camera:sim.camera,light:sim.light,clean:sim.clean};
 if(inspection)stationApply('unit',false);
 sim.flight={keep,sheet:flightSheet(views),editor,views,elapsed:0,paused:false,hidden:false,
  speed:1,light:-1,last:performance.now(),current:-1};
 stationPanel();flyCamera(performance.now())
}
function stopFlight(sim){
 const {keep,views,editor}=sim.flight;
 sim.flight=null;
 cam.fov=keep.fov;projection.yardLight(keep.light);sim.clean=keep.clean;
 if(editor){
  stationLeave();
  flightEditor(views,editor.index);return
 }
 if(keep.camera==='cut')stationApply('cut',false);
 range=keep.range;angle=keep.angle;elevation=keep.elevation;center.copy(keep.at);
 stationPanel();applyCamera()
}
function flightHUD(host,sim){
 const f=sim.flight;
 if(f.hidden){host.innerHTML='';return}
 const pick=btn('flyPause',f.paused?'Play':'Pause','','sdAccent','Space to pause');
 host.innerHTML='<div class="sxTrackTop"><span>FLYTHROUGH &nbsp; / &nbsp; '+txt(sim.design.name)+'</span><b>'+fmt(sim.total.net,2)+' MW &nbsp; · &nbsp; '+sim.total.online+' / '+sim.rows.length+' online</b></div>'+
  '<div class="sxTrackControl"><div><strong id="sxCueName"></strong><b id="sxCueTime"></b></div>'+
  '<input type="range" id="sxTimecode" min="0" max="'+f.sheet.total+'" step=".01" value="'+f.elapsed+'" aria-label="Playback time">'+
  '<div>'+btn('flyPrev','←')+pick+btn('flyNext','→')+btn('flySpeed',f.speed+'×')+btn('flyHide','Hide · H')+
   btn('flyDone',f.editor?'Back to editor · Esc':'Back to station · Esc')+'</div></div>';
 const bar=$('sxTimecode');
 bar.oninput=()=>{
  f.elapsed=+bar.value;f.paused=true;f.last=performance.now();
  host.querySelector('[data-sd="flyPause"]').textContent='Play';flyCamera(f.last)
 };
 f.current=-1
}
function flyCamera(now){
 const f=S.stationLive?.flight;if(!f)return;
 const dt=clamp((now-f.last)*.001,0,.1);f.last=now;
 if(!f.paused)f.elapsed=(f.elapsed+dt*f.speed)%f.sheet.total;
 const p=flightPose(f.sheet,f.elapsed);
 range=p.range;angle=p.yaw;elevation=p.tilt;center.copy(p.aim);cam.fov=p.lens;
 const lamp=p.light<0?f.keep.light:p.light;
 if(lamp!==f.light){projection.yardLight(lamp);f.light=lamp}
 applyCamera();
 if(!f.hidden){
  const bar=$('sxTimecode');
  if(bar&&bar.valueAsNumber!==f.elapsed)bar.value=f.elapsed;
  if(p.i!==f.current)$('sxCueName').textContent=(p.i+1)+'   /   '+f.views[p.i].name;
  const time=fmt(f.elapsed,1)+' / '+fmt(f.sheet.total,1)+' s';
  const el=$('sxCueTime');if(el.textContent!==time)el.textContent=time
 }
 f.current=p.i
}
function flightAction(sim,k){
 const f=sim.flight;
 if(k==='flyDone'||k==='stationExit'){stopFlight(sim);return true}
 switch(k){
 case 'flyNext':case 'flyPrev':{
  const n=f.views.length;
  const i=(Math.max(0,f.current)+(k==='flyNext'?1:-1)+n)%n;
  f.elapsed=f.sheet.frames[i].start;break
 }
 case 'flyPause':f.paused=!f.paused;break;
 case 'flySpeed':f.speed=({1:2,2:4,4:.25,.25:.5,.5:1})[f.speed];break;
 case 'flyHide':f.hidden=!f.hidden;break;
 default:return true
 }
 f.last=performance.now();stationPanel();flyCamera(f.last);return true
}
