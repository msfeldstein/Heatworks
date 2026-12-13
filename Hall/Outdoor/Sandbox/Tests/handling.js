clean();replace(lakeshore());sdSelect([6]);choose('page','site');choose('soilFit');choose('soilApply');
const price=civilCost(model),checkAccess=()=>serviceStudy(model,find(6),solution.paths);
check(checkAccess().obstructions.some(o=>o.note==='Retaining wall'),'wall blocks tube pull');
choose('serviceOpen');choose('serviceFrame');layout('service');await shot(412);
choose('serviceDir',-1);check(checkAccess().direction===-1,'choose end');
choose('serviceDir',1);choose('serviceExtend');
check(S.exc&&S.exc.g.w>model.grades[0].w,'proposed extension');
choose('soilApply');check(civilCost(model)>price&&!checkAccess().obstructions.length,'clear tube pull');
await shot(413);enter('servicePick',10);
check(S.maintenance===10&&serviceStudy(model,find(10),solution.paths).label==='Rotor pull','generator pull');
choose('serviceClose');clean();log('HANDLING DONE')