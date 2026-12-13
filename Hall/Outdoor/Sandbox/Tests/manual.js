{
 clean();const sample=northbank();replace(sample);frame();await pause(320);
 const original=JSON.stringify(model),before=old.length,stored=await disk.readslot(0);
 check(original===stored,'original draft stored');
 const guide=()=>$('guide9').click();
 guide();check($('sdModal').open&&root.querySelector('.sxManual'),'open guide');
 for(let i=0;i<9;i++){
  choose('guidePage',i);
  const art=root.querySelector('.sxManualArt img');
  for(let v=0;v<36&&!art.complete;v++)await pause(120);
  check(art.complete&&art.naturalWidth>1000,'guide picture '+i);
  layout('help '+i);
  if(i===0||i===7||i===8)await shot(364+(i===0?0:i===7?1:2))
 }
 choose('guideGo','atlas');check($('sxTopography'),'navigate to map');choose('closeDialog');
 guide();choose('guidePage',3);choose('guidePreview',7);
 check(S.tour&&live,'preview heavy water');choose('tourEnd');
 guide();choose('guidePage',7);choose('guidePreview',16);
 check(S.stationLive?.total.online===4,'preview station from guide');choose('stationExit');
 guide();choose('guideOriginal');check(files.open,'original key guide');files.close();
 guide();choose('guidePage',4);choose('guideGo','basin');check($('sxBasinStats'),'guide to water');choose('closeDialog');
 guide();choose('guidePage',7);choose('guideGo','units');
 check(S.page==='units','open units');
 choose('campusReport');choose('closeDialog');await pause(290);
 check(JSON.stringify(model)===original&&old.length===before&&await disk.readslot(0)===stored,'no tour or station writes');
 check(!JSON.stringify(model).includes('"value":{'),'no temporary records');
 const data=JSON.parse(await disk.readslot(0));
 check(validBay(data)&&stationReport(data).totals.ready===4,'station disk roundtrip');
 choose('unitFocus',2);choose('unitFocus',4);
 await pause(215);const fresh=JSON.parse(await disk.readslot(0));
 check(fresh.district.focus===4&&stationReport(fresh).totals.ready===4,'saved focus');
 act('undo');act('undo');check(JSON.stringify(model)===original,'every unit restored');
 clean();log('MANUAL DONE')
}
