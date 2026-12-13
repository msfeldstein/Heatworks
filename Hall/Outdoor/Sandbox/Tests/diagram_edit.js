clean();replace(lakeshore());const prior=JSON.stringify(model),net=s(0);
openProcess();await pause(160);
const toggle=key=>{const b=pdDialog.querySelector('[data-build="'+key+'"]');if(!b||b.disabled)throw Error('No diagram action '+key);b.click()};
const selValue=(id,v)=>{const el=$(id);el.value=String(v);if(!el.value)throw Error('No option '+id+v)};
toggle('mode');pdState.select({edge:1});toggle('unlink');toggle('unlink');
check(model.links.length===18&&!solution.solved,'P&ID open steam line');
pdState.select({node:2});selValue('hwPort','s');toggle('start');pdState.select({node:3});selValue('hwPort','i');
await shot(421);toggle('join');
check(solution.solved&&near(s(0),net)&&model.links.length===19,'diagram reconnect restores duty');
toggle('undo');toggle('undo');check(JSON.stringify(model)===prior,'P&ID history');
pdState.select({node:8});selValue('hwPosz','38');toggle('move');check(find(8).z===38&&objects.get(8).position.z===38,'diagram to 3D coordinates');
toggle('undo');pdState.select({node:8});selValue('hwNew','pump');toggle('add');
const p=model.parts.at(-1);
check(model.parts.length===13&&p.k==='pump'&&objects.has(p.id)&&validBay(model),'diagram adds machine to 3D');
await shot(422);toggle('remove');toggle('remove');check(!find(p.id)&&model.parts.length===12,'diagram removes machine');
toggle('undo');toggle('undo');check(JSON.stringify(model)===prior,'undo restores exact draft');
pdState.close();await pause(120);clean();log('DIAGRAM EDIT DONE')