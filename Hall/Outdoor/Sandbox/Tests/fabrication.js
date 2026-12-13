clean();replace(lakeshore());const base=JSON.stringify(model);
sdLine(1);choose('pipeTab','spools');
const start=solution.runs.get(1).flow.dp;
choose('fabAdd');enter('fab.at.0',22);enter('fab.type.0',3);enter('fab.to.0',1120);
check(solution.solved&&solution.runs.get(1).flow.dp>start&&solution.bill.items.get(1).shop>0,'reducer and price');
check(solution.runs.get(1).flow.profile.some(p=>p.name==='Reducer'),'local reducer event');
choose('fabFrame',0);layout('spools');await shot(419);
for(const code of [1,2,4,5,0]){
 enter('fab.type.0',code);check(validBay(model)&&solution.solved,'mounted joint '+code)
}
enter('fab.pitch',10);choose('fabAuto',1);
check(pipeSpec(model.links[1]).joints.length>2,'flange layout');
choose('fabClear');check(!pipeSpec(model.links[1]).joints&&near(solution.runs.get(1).flow.dp,start,.00001),'restore pressure');
clean();sdLine(0);choose('pipeTab','spools');enter('fab.stock',16);
const sec=runSection(model.links[0],'steam');
check(near(sec.id,381)&&near(sec.wall,.0127,.00001),'NPS16 wall and bore');
act('undo');check(validBay(model),'schedule undo');
clean();replace(lakeshore());sdLine(9);choose('pipeTab','shape');enter('fab.grade',1.5);choose('fabFall');
check(validBay(model)&&gravitySummary(route(model.links[9])).climb<.001&&pipeSpec(model.links[9]).axis==='direct','graded fall');act('undo');
clean();log('FABRICATION DONE')