{
 clean();const saved=JSON.stringify(model),before=old.length;
 choose('page','plans');choose('showcase');layout('gallery');
 await pause(360);const pictures=()=>Array.from(root.querySelectorAll('.sxArt img'));
 for(let q=0;q<48&&pictures().some(p=>!p.complete);q++)await pause(80);
 check(pictures().length===17&&pictures().every(x=>x.complete&&x.naturalWidth>=1000),'native gallery assets');
 check(JSON.stringify(model)===saved&&near(s(0),180.587,.02),'gallery no draft change');
 await shot(320);choose('fieldSection','Nuclear');layout('nuclear shelf');
 check(pictures().length===5,'nuclear subset');await shot(321);
 choose('tourStart',7);check(S.tour&&live&&model.parts.some(p=>p.variant===3),'CANDU tour');
 choose('tourPause');choose('tourPick',S.tour.scenes.length-1);
 check(inspection?.section&&find(inspection.id)?.k==='atom','nuclear section in tour');await shot(322);
 choose('tourEnd');check(JSON.stringify(model)===saved&&old.length===before,'preview restored');
 command('showcase','');choose('fieldTrial',16);
 check(S.stationLive?.total.online===4&&model.district,'temporary four unit preview');
 await shot(323);choose('stationExit');
 check(!model.district&&JSON.stringify(model)===saved&&old.length===before,'station preview restored');
 command('showcase','');choose('fieldPlace',6);
 check(S.stamp?.unit&&S.stamp.plan.parts.some(p=>p.variant===2),'add from gallery');await shot(324);
 choose('stampCancel');check(JSON.stringify(model)===saved,'cancel new unit placement');
 command('showcase','');choose('fieldBuild',16);check(model.district&&S.page==='units','build campus');act('undo');
 check(JSON.stringify(model)===saved,'undo campus adoption');command('showcase','');
 choose('fieldBuild',14);check(S.page==='site'&&S.patch===0&&live===false,'build gallery');
 act('undo');check(JSON.stringify(model)===saved,'undo high line');
 for(const id of [5,6,8,9,10,11,12,13,14,15]){
  command('showcase','');choose('tourStart',id);
  check(S.tour&&live&&validBay(model),'preview '+id);
  choose('tourPick',S.tour.scenes.length-1);
  await pause(130);choose('tourEnd');
  check(JSON.stringify(model)===saved,'no preview write '+id)
 }
 clean();log('EXHIBITS DONE')
}
