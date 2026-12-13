// Only mark the rotating assembly. Pivots are in equipment coordinates.
// The renderer sends one rest pose per rebuild, then UE advances each drive.
function moving(o,p,slot,axis,pivot){
 o.userData.motion={id:p.id,slot,axis,pivot};
 return o
}
function fanCount(p){
 return p.k==='dry'?15:p.k==='hybrid'||p.k==='wet'&&p.cells?6:0
}
// The station's calibrated fan MW represents normal automatic operation.
// The flow command is a game estimate from heat duty and weather, not a
// manufacturer's fan curve. Aim for at most 87% speed before using the next available cell.
function scheduleFans(p,rejection,rating,weather){
 const count=fanCount(p);
 if(!count)return null;
 const load=rating>0?Math.max(0,rejection/rating):0;
 const demand=count*load*[.81,.62,.96][weather];
 const automatic=Math.min(count,demand>0?Math.ceil(demand/.87):0);
 const enabled=Array.from({length:count},(_,i)=>i).filter(i=>!((p.fanOff||0)&(1<<i)));
 const running=enabled.slice(0,Math.min(automatic,enabled.length));
 const short=demand>running.length+1e-6;
 const speed=running.length?Math.min(1,demand/running.length):0;
 const speeds=Array.from({length:count},(_,i)=>running.includes(i)?speed:0);
 // Equal airflow, fewer cells: n * (flow/n)^3. Cap at full speed on a trip.
 const factor=!automatic?1:running.length*(speed**3)/(automatic*(demand/automatic)**3);
 return {count,speeds,speed,short,automatic,running,load,demand,factor:Math.abs(factor-1)<1e-9?1:factor}
}
function resolveFans(result,cool,fail){
 const fan=scheduleFans(cool,s(5),s(84),model.cfg.weather);
 if(!fan)return;
 result.fans=fan;
 if(fan.factor!==1)game.yardFans(fan.factor);
 if(fan.short)fail('Insufficient fan capacity · restore a fan or increase cooling capacity.',cool)
}
function drivePlan(){
 const rows=[],shaft=new Map(),running=live&&solution.solved&&!solution.faults.length;
 const push=(id,i,speed,up,coast,rated)=>rows.push(id,i,running?speed:0,up,coast,rated);
 for(const train of solution.machines||[]){
  const gen=train.generator;
  // All couplings use the generator's positive axial direction, even on reversed casings.
  for(const p of [gen,...train.drives])shaft.set(p.id,[gen.id,[1,3,-1,-3][gen.r]]);
  push(gen.id,0,train.shaft>0?15:0,5.8,8,15)
 }
 for(const p of model.parts){
  if(p.k==='pump'||p.k==='cw'){
   const bank=solution.banks?.get(p.id),rated=p.k==='cw'?35:52;
   const units=bank?.b.units||p.bank?.units||[{}];
   units.forEach((unit,i)=>{
    const engaged=unit.mode<2&&bank?.ids.includes(i)&&bank.rows.some(r=>r.i===i&&r.q>0);
    push(p.id,i,engaged?rated*unit.speed/100:0,1.65,2.8,rated)
   })
  }
  const rated=p.k==='dry'?63:76;
  for(let i=0;i<fanCount(p);i++)push(p.id,i,(solution.fans?.speeds[i]||0)*rated,3.4,5.4,rated)
 }
 return {rows,shaft,cooling:coolingSignal(running),showStreams:running&&!inspection?.noFlow,streams:cycleStreams}
}
function fanControls(p){
 const n=fanCount(p);
 if(!n)return '';
 const f=solution.solved?solution.fans:null;
 let html=cap('Cooling fans');
 if(f)html+=pair(live?'Running':'Scheduled',f.running.length+' / '+n)+pair('Speed command',Math.round(f.speed*100)+'%')+
   pair('Fan load',fixed(s(41),2)+' MW')+(f.short?'<p class="no9">Insufficient airflow. Restore fan capacity to start.</p>':'');
 html+='<p>Click a fan to isolate it or return it to automatic. Numbers follow local X'+(n===15?' in three rows of five':'')+'.</p><div class="fanBankY">';
 for(let i=0;i<n;i++){
  const off=(p.fanOff||0)&(1<<i);
  html+=button('fan-'+i,'F'+(i+1)+' · '+(off?'Off':!f?'Auto':f.speeds[i]?Math.round(f.speeds[i]*100)+'%':'Idle'),off?'fanOffY':f?.speeds[i]?'fanOnY':'')
 }
 return html+'</div>'+(p.fanOff?button('fan-all','Restore all fans'):'')
}
function applyBankWhileRunning(p,bank){
 const online=live;
 edit(()=>p.bank=bank,'Pump bank saved. Test the plant to check the new operating point.');
 if(!online)return;
 live=solution.solved&&!solution.faults.length;
 display(live?'Pump dispatch updated':'Plant tripped · '+(solution.faults[0]?.msg||'Check pump duty'),true)
}
function switchFan(p,action){
 const i=Number(action.slice(4)),all=action==='fan-all',wasLive=live;
 if(!fanCount(p)||!all&&(!Number.isInteger(i)||i<0||i>=fanCount(p)))return;
 edit(()=>{
  const mask=all?0:(p.fanOff||0)^(1<<i);
  if(mask)p.fanOff=mask;else delete p.fanOff
 },'',true);
 live=wasLive&&!solution.faults.length;
 display(wasLive&&!live?'Plant tripped · '+solution.faults[0].msg:'Fan schedule updated',true)
}

// Single liquid loop, one resolved pump bank. Keep the hydraulic signal
// during isolated inspection, but hide steam from equipment outside the view.
function coolingSignal(running){
 const tower=model.parts.find(o=>coolers.includes(o.k));
 if(!tower||tower.k==='dry')return Array(16).fill(0);
 const pump=model.parts.find(o=>o.k==='cw');
 const bank=pump&&solution.banks?.get(pump.id);
 const q=running&&bank?.flow>0&&bank.ids.length?bank.flow:0;
 const velocity=q/(Math.PI*cwDiameter()**2/4);
 const kind=tower.k==='river'?4:tower.k==='hybrid'?3:tower.cells?2:1;
 const duty=q&&s(84)>0?Math.min(1,s(5)/s(84)):0;
 const cells=Array.from({length:6},(_,i)=>q?solution.fans?.speeds[i]||0:0);
 const visible=(!inspection||inspection.id===tower.id)&&carry?.id!==tower.id;
 return [kind,tower.x,tower.y,tower.z,tower.r,q,velocity,duty,model.cfg.weather,...cells,+visible]
}
