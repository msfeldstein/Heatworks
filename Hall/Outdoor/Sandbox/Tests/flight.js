{
 clean();replace(lakeshore());choose('page','units');
 const start=JSON.stringify(model),before=model.views?.length||0;
 tapKey('k','KeyK');
 check(model.views.length===before+1,'capture');
 act('undo');check(JSON.stringify(model)===start,'undo shot');
 tapKey('K','KeyK',{shiftKey:true});check(!!$('sxShotLine'),'flythrough editor');
 const change=(k,v)=>{$('sxView_'+k).value=v};
 choose('flightAuto');layout('auto flight');
 check($('sxShotLine').children.length===before+8,'eight generated views');
 change('name','The approach');change('mode',2);change('lens',49);change('hold',1.25);change('time',17);
 choose('flightMove',-1);choose('flightMove',1);await shot(340);
 const first=cam.position.clone();
 choose('flightPlay');const h=S.stationLive,f=h?.flight;
 check(f&&h.total.online===1&&f.views[before].ride.mode===2&&f.views[before].ride.time===17&&validBay(model),'editor preview');
 tapKey(' ','Space');check(f.paused,'pause flight');
 const seek=v=>{
  const a=$('sxTimecode');a.value=v;a.dispatchEvent(new Event('input',{bubbles:true}))
 };
 seek(f.sheet.frames[before].start+.5);
 check(f.current===before&&near(cam.fov,49,.01),'lens');
 layout('playing');await shot(341);
 seek(f.sheet.frames[before].start+9.75);
 const p=flightPose(f.sheet,f.elapsed);
 check(cam.position.distanceTo(p.eye)<.02,'camera relates to timeline');
 tapKey('ArrowRight','ArrowRight');check(f.current===before+1,'next shot');
 tapKey('h','KeyH');check(!$('sxTimecode'),'hide HUD');await shot(342);
 tapKey('h','KeyH');choose('flyPrev');choose('flySpeed');check(f.speed===2,'double speed');
 choose('flyPause');const t=f.elapsed;await pause(390);
 check(f.elapsed>t+.21,'time advances');
 tapKey('Escape','Escape');
 check(!S.stationLive&&$('sxView_name').value==='The approach'&&JSON.stringify(model)===start,'temporary playback returns to editor');
 check(cam.position.distanceTo(first)<.05&&near(cam.fov,36),'camera restored');
 choose('flightSave');check(validBay(model)&&model.views[before].name==='The approach','persist flight');
 choose('stationStart');choose('stationFly');
 check(S.stationLive.flight?.views.length===before+8,'station sequence');
 choose('flyDone');check(S.stationLive&&!S.stationLive.flight,'return to dispatch');
 choose('stationExit');act('undo');check(JSON.stringify(model)===start,'undo sequence');
 tapKey('n','KeyN');await pause(270);choose('atlasStop',1);
 tapKey('e','KeyE');await pause(500);window.dispatchEvent(new KeyboardEvent('keyup',{key:'e'}));
 const at=cam.position.clone(),height=walkHeight;
 check(walking&&height>4,'drone start');
 tapKey('k','KeyK');tapKey('K','KeyK',{shiftKey:true});choose('flightSelect',before);
 choose('flightPlay');choose('flyPause');choose('flyDone');
 check(walking&&cam.position.distanceTo(at)<.04&&near(walkHeight,height)&&near(cam.fov,65),'restore drone altitude');
 choose('flightSave');walkMode(false);act('undo');
 check(JSON.stringify(model)===start,'undo drone');
 clean();replace(northbank());choose('page','units');choose('flight');choose('flightAuto');
 const count=$('sxShotLine').children.length;choose('flightPlay');choose('flyPause');
 const sim=S.stationLive,fl=sim.flight;
 check(sim.total.online===4,'operating flythrough');
 for(let j=count-8;j<count;j++){
  const a=fl.sheet.frames[j];
  seek(a.start+a.hold+a.time*.53);choose('flyHide');await shot(343+j-(count-8));tapKey('h','KeyH')
 }
 choose('flyDone');$('sdModal').close();
 clean();log('FLIGHT DONE')
}
