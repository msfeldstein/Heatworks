clean();replace(lakeshore());sdLine(1);
const initial=JSON.stringify(model),waitRoute=async()=>{for(let i=0;i<140&&S.bench.busy;i++)await pause(90)};
choose('benchTrace');await waitRoute();choose('comparePaths');await waitRoute();
let bench=S.bench;
check(bench.alternatives?.length>=2&&bench.summary,'ranked route alternatives');
check(initial===JSON.stringify(model),'alternatives preserve design');
const cheapest=bench.chosenPath;enter('bench.objective','dp');
check(bench.chosenPath.dp<=cheapest.dp&&bench.chosenPath.price>=cheapest.price,'price and pressure trade');
enter('bench.objective','service');choose('candidatePath',0);choose('benchFrame');layout('route options');await shot(418);
const candidate=bench.chosenPath;choose('benchApply');
check(!S.bench&&near(solution.paths.get(lineTag(model.links[1])).len,candidate.length,.001),'installed candidate matches preview');
act('undo');check(JSON.stringify(model)===initial,'revert route comparison');clean();log('ROUTE CHOICES DONE')