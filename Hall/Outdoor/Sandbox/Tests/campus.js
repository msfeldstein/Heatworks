{
 clean();const baseline=JSON.stringify(model),net=s(0);
 const stampAt=async(x,z,pose=0)=>{
  check(S.stamp?.unit,'unit preview');
  for(const t of root.querySelectorAll('[data-coordinate="plan"]'))t.value=({x,z,y:0})[t.dataset.dim];
  choose('stampMove');if(pose){choose('stampFocus');await shot(pose)}
  choose('stampCommit');
  check(!S.stamp&&model.district&&validBay(model),'planted unit')
 };
 choose('page','units');
 check($('sxMap')&&S.report.totals.ready===1,'single unit map');
 $('sxNewUnit').value=1;choose('campusAdd');
 await stampAt(-425,-45,121);
 check(model.district.focus===2&&s(0)>1045&&S.report.totals.ready===2,'two generators');
 check(near(S.report.totals.net,net+s(0))&&near(S.report.totals.gross-S.report.totals.aux,S.report.totals.net),'summed exports');
 choose('campusFit');layout('dual');await shot(122);
 choose('campusReport');layout('report');await shot(123);choose('closeDialog');
 const dual=JSON.stringify(model);
 choose('unitInclude',2);check(near(S.report.totals.net,net)&&S.report.totals.capital>9000,'exclude forecast retains plant capital');
 act('undo');check(JSON.stringify(model)===dual,'undo standby');
 choose('campusClone');await stampAt(-760,-180);
 choose('campusFit');await shot(124);
 choose('unitDetails',3);$('sxLabel').value='West Unit';choose('unitRename');
 check(model.district.label==='West Unit','unit label');
 choose('campusSurvey');await shot(125);
 check(cam.isOrthographicCamera,'survey');
 choose('unitFocus',1);check(near(s(0),net)&&model.district.focus===1,'focus old unit');
 choose('unitDetails',3);choose('unitDropAsk');choose('unitDrop');
 check(unitEntries(model).length===2,'retire west unit');
 choose('campusClone');await stampAt(-425,-45);
 check(S.report.conflicts.items.length>0&&S.report.totals.blocked>=2,'overlap blocks station');
 choose('campusReport');await shot(126);choose('closeDialog');act('undo');
 choose('campusBlank');check(!model.parts.length&&model.district.others.length===2,'empty site');
 act('undo');const snapshot=JSON.stringify(model);
 choose('unitFocus',2);sdSelect([1]);choose('page','parts');choose('page','layout');choose('jog','y+');
 check(unitEntries(model)[0].unit.parts[0].y===0,'independent machine IDs');
 act('undo');act('undo');check(JSON.stringify(model)===snapshot,'undo across units');
 const decoded=JSON.parse(snapshot);check(validBay(decoded),'station save');
 decoded.district.others[0].unit.district=decoded.district;check(!validBay(decoded),'no nested station saves');
 clean();check(JSON.stringify(model)===baseline,'baseline intact');
 log('CAMPUS DONE')
}
