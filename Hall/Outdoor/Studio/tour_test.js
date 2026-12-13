{
 replace(demo());await pause(280);
 const baseline=JSON.stringify(model);
 choose('showcase');await pause(280);check($('sdModal').open,'showcase menu');
 for(let i=0;i<5;i++){
  if(i)command('showcase','');
  choose('tourStart',i);check(S.tour&&validBay(model)&&live&&S.sheet,'live design '+i);
  choose('tourPause');
  check(!S.tour.auto,'pause '+i);
  const shot=async(n,j,light=0,hide=false)=>{
   command('tourPick',String(j));
   for(let k=0;k<4&&S.tour.light!==light;k++)command('tourLamp','');
   if(hide)command('tourHide','');
   await snap(n);
   if(hide)command('tourHide','')
  };
  log('SHOWCASE',i,model.name,s(0),s(1),s(3),s(86),solution.runs.size);
  if(i===0){
   check(solution.units[0].parallel?.length===3,'three terminal LPs');
   await shot(92,2,1);await shot(93,3);await shot(94,9,2);
   await shot(101,2,1,true);
   command('tourPick','3');
   const first=inspection.id;
   choose('tourFlow');check(inspection.noFlow&&$('sdCinema').textContent.includes('MW shaft'),'tour machine data');
   await snap(110);choose('tourMachine');
   check(inspection.id!==first&&inspection.noFlow,'alternate rotor');
   choose('tourFlow');choose('tourPick',7);choose('tourMachine');check(find(inspection.id).k==='pump','feed pump tour');
  }else if(i===1){
   check(solution.units[0].feedAt===1&&solution.runs.get(14).flow.inlet.p>200,'pump supplies HP closed heater');
   await shot(95,6);
   await shot(102,2,2,true)
  }else if(i===2){
   await shot(103,0,0,true)
  }else if(i===3){
   await shot(96,9,0);
   await shot(104,1,1,true);
   await shot(97,8,0)
  }else await shot(105,2,1,true);
  if(i===1){
   command('tourAdopt','');check(!S.tour&&model.name.includes('Summit'),'take over gallery design');
   act('undo')
  }else command('tourEnd','');
  check(!S.tour&&JSON.stringify(model)===baseline,'restore sandbox '+i)
 }
 command('showcase','');await snap(98);
 choose('tourStart',-1);await pause(340);
 window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape',bubbles:true}));
 check(!S.tour,'exit tour with keyboard');
 await pause(260);check(await disk.readslot(0)===baseline,'tour storage isolated');
 replace(demo());frame();log('TOURS DONE')
}
