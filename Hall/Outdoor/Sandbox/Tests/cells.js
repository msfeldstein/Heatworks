{
 clean();choosePart(9);choose('cellEnable');
 const tower=()=>find(9);
 check(tower().modules&&!solution.faults.length,'fit on fresh build');
 choose('cellSize',1);check(cellSettings(tower()).duty-s(5)>cellSettings(tower()).perCell-.1,'automatic spare');
 const spare=cellSpec(tower());log('SX sized',spare.wide,spare.deep,solution.faults[0]?.msg);
 const b=demo();Object.assign(b.parts.find(o=>o.k==='wet'),{x:110,z:-52,cells:true,modules:{wide:5,deep:2}});
 replace(b);choosePart(9);layout('cell rack');check(solution.solved&&!solution.faults.length&&near(s(84),301.0504,.01),'2-row duty');
 const fan=s(41),net=s(0),capital=s(35);
 enter('bank9.control',2);check(s(41)>fan&&s(0)<net,'fixed-speed penalty');
 enter('bank9.control',0);
 act('inspect');$('test9').click();check(live&&drivePlan().cooling.length===26,'extended plume signal');
 await pause(1150);await shot(199);
 act('fan-1');check(!live&&solution.faults.length,'insufficient airflow trips');
 act('fan-all');enter('bank9.wide',6);check(s(41)<fan&&s(35)>capital,'added cells have cost');
 $('test9').click();check(live,'recommission');act('fan-0');
 check(live&&!solution.faults.length&&solution.fans.running.length===5,'isolate column');
 await shot(200);
 $('test9').click();act('inspect');
 choosePart(9);choose('cellDisable');check(!tower().modules&&fanCount(tower())===6,'restore allowance');act('undo');
 check(tower().modules.wide===6&&validBay(model),'count undo');clean();
 log('CELLS DONE')
}
