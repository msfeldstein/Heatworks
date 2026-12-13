{
 const fire=(target,type,x,y,extras={})=>target.dispatchEvent(new PointerEvent(type,
   {clientX:x,clientY:y,button:0,buttons:type==='pointerup'?0:1,pointerId:548,pointerType:'mouse',isPrimary:true,bubbles:true,cancelable:true,...extras}));
 const drag=async(name,dx,dy,save,shot=0)=>{
  const t=root.querySelector('[data-grip="'+name+'"] circle');
  if(!t)throw Error('Missing '+name+' active '+active+' mode '+mode+' '+S.page+' tool '+S.tool);
  const r=t.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
  const hit=document.elementFromPoint(x,y);
  log('GRIP',name,Math.round(x),Math.round(y),hit?.tagName,hit?.closest('[data-grip]')?.dataset?.grip);
  check(hit?.closest('[data-grip]')?.dataset.grip===name,'axis receives pointer · '+name);
  const keep=JSON.stringify(model),before=old.length;
  const times=[];
  fire(hit,'pointerdown',x,y);
  for(let j=1;j<=28;j++){
   const at=performance.now();
   fire(root,'pointermove',x+dx*j/28,y+dy*j/28);
   times.push(performance.now()-at);
   await pause(16)
  }
  times.sort((a,b)=>a-b);
  await pause(420);
  check(!$('sdStatus').getClientRects().length&&!$('sdReadout').hidden,'cost preview unobstructed '+name);
  log('MOVE',name,'p50',times[14].toFixed(2),'p95',times[26].toFixed(2),'estimate',S.drag?.estimate);
  check(S.drag?.started&&S.drag?.estimate&&JSON.stringify(model)===keep,'live geometry trial without commit');
  if(shot)await snap(shot);
  fire(root,save?'pointerup':'pointercancel',x+dx,y+dy);
  await pause(260);
  log('EDIT',name,before,old.length,'changed',JSON.stringify(model)!==keep,'last',JSON.stringify(old.at(-1))===keep);
  check(!S.drag&&old.length===Math.min(60,before+Number(save))&&(!save||JSON.stringify(old.at(-1))===keep)&&(JSON.stringify(model)!==keep)===save,'drag '+(save?'accept':'cancel')+' is atomic')
 };
 replace(demo());frame();S.labels='none';setPage('layout');sdSelect([2,4,5,10]);
 center.set(-10,13,1);angle=.37;elevation=.36;range=73;applyCamera();await pause(350);
 await drag('part:y',0,-86,true,74);
 const rise=find(2).y-12;
 check(rise>2&&find(10).y===find(2).y,'world Y displacement constrained');
 act('undo');sdSelect([2,4,5,10]);await pause(240);
 await drag('part:x',86,0,false);
 check(find(2).x===-22,'cancel restores coordinates');
 sdSelect([2,4,5,10]);choose('frameClass',125);
 check(find(2).frameSize===125&&find(10).frameSize===125,'multi equipment frames');
 act('undo');
 sdLine(2);choose('pipeTab','shape');choose('pin');choose('pickBend',1);choose('lookBend');await pause(390);
 await drag('via:y',0,-70,true,75);
 choose('autoRun');check(!pipeSpec(model.links[2]).via,'reroute after dragging pinned corner');
 replace(demo());setPage('layout');sdSelect([]);
 center.set(-4,8,0);angle=0;elevation=1.57078;range=90;applyCamera();
 choose('projection');choose('box');await pause(250);
 const bounds=stage.getBoundingClientRect();
 const point=v=>{const q=screen(v);return [q.x+bounds.left,q.y+bounds.top]};
 const first=point(new V(-29,13,-5)),last=point(new V(21,13,5));
 fire(surface,'pointerdown',...first);fire(root,'pointermove',...last);fire(root,'pointerup',...last);
 check(S.ids.includes(2)&&S.ids.includes(10)&&!S.ids.includes(1),'box tracks top view');
 choose('tape');await pause(270);
 for(const v of [new V(-30,0,24),new V(-20,0,24)])fire(surface,'pointerdown',...point(v));
 check(model.dimensions?.length===1,'measure and pin');
 const m=model.dimensions[0],distance=new V(...m.a).distanceTo(new V(...m.b));
 check(Math.abs(distance-10)<.6,'metric scale on survey');
 choose('projection');replace(demo());frame();setPage('parts');log('GESTURES DONE')
}
