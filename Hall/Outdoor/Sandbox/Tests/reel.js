{
 // Frame-stepped flythrough capture. The host stores one image per capture.
 const opt={station:'Lakeshore',fps:30,seconds:0,speed:1,hud:false,auto:false,design:null,...(window.heatworksReel||{})};
 const {fieldCatalog,flyCamera}=studio;
 const item=fieldCatalog.find(q=>q.name.toLowerCase()===String(opt.station).toLowerCase());
 const design=opt.design&&upgrade11(opt.design);
 check(design?validBay(design):!!item,'reel station '+(design?.name||opt.station));
 clean();replace(design||item.make());frame();
 choose('page','units');choose('flight');
 if(opt.auto)while($('sxShotLine').children.length)choose('flightRemove');
 if(!$('sxShotLine').children.length)choose('flightAuto');
 choose('flightPlay');
 const f=S.stationLive?.flight;
 check(!!f&&f.sheet.total>0,'reel playback');
 f.paused=true;
 if(!opt.hud)choose('flyHide');
 const length=opt.seconds>0?Math.min(opt.seconds,f.sheet.total/opt.speed):f.sheet.total/opt.speed;
 const count=Math.max(1,Math.round(length*opt.fps));
 log('REEL',(design?.name||item.name),f.views.length+' shots',f.sheet.total.toFixed(1)+' s sequence',count+' frames',opt.fps+' fps');
 for(let i=0;i<count;i++){
  f.elapsed=(i*opt.speed/opt.fps)%f.sheet.total;f.last=performance.now();flyCamera(f.last);
  const bytes=new Uint8Array(new Float32Array([i]).buffer);
  await window.ue.hall.push('capture',btoa(String.fromCharCode(...bytes)))
 }
 if(f.hidden)tapKey('h','KeyH');
 choose('flyDone');$('sdModal').close();
 clean();log('REEL DONE '+count)
}
