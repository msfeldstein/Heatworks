// Runs only in the isolated HallQA fixture. Store the solved example for offline review.
async function processChecks(){
 replace(demo());act('move');
 const snapshot=JSON.stringify(model),power=s(0),q=s=>pdDialog.querySelector(s);
 const openSheet=()=>{$('processButtonY').click();check(pdDialog.open&&q('.pdCanvas')?.clientWidth>0,'P&ID opens')};
 const closeSheet=async()=>{if(pdDialog.open)pdDialog.close();await pause(65)};
 const samples=[];
 openSheet();
 check(pdDialog.querySelectorAll('[data-node]').length===11&&pdDialog.querySelectorAll('[data-edge]').length===model.links.length,'P&ID built from real parts and links');
 const firstTag=q('.pdTag'),bbox=firstTag.getBoundingClientRect(),symbol=q('.pdPiece').getBoundingClientRect();
 check(bbox.width>0&&bbox.top>=symbol.top&&bbox.bottom<=symbol.bottom+1,'equipment labels stay inside symbol');
 samples.push(processData());
 q('[data-ui="labels"]').click();check(q('.pdCanvas.pdLabels')&&pdDialog.querySelectorAll('.pdLineId').length===model.links.length,'process line identifiers');
 const canvas=q('.pdCanvas'),oldX=pdState.positions.get(1).x;
 const zoom=Number.parseInt(q('[data-ui="zoom"]').textContent)/100;
 const skip=canvas.setPointerCapture;canvas.setPointerCapture=()=>{};
 q('[data-ui="move"]').click();
 canvas.onpointerdown({button:0,target:q('[data-node="1"]'),pointerId:1,clientX:200,clientY:200});
 canvas.onpointermove({pointerId:1,clientX:200+240*zoom,clientY:200});
 canvas.onpointerup({pointerId:1,clientX:200+240*zoom,clientY:200});
 canvas.setPointerCapture=skip;
 check(pdState.positions.get(1).x!==oldX&&JSON.stringify(model)===snapshot,'move symbol without editing equipment');
 q('[data-ui="reset"]').click();check(pdState.positions.get(1).x===oldX,'reset automatic layout');
 q('[data-filter="Cooling"]').click();check(q('[data-edge="0"]').classList.contains('pdDim'),'circuit filter');
 q('[data-ui="read"]').click();check(q('.pdCanvas').classList.contains('noRead'),'hide instrument values');
 pdState.select({node:11});check(q('[data-ui="side"]').textContent.includes('Total head'),'pump readings');
 q('[data-ui="locate"]').click();await closeSheet();
 check(sel===11&&panel==='part'&&!pdDialog.open,'locate pump in 3D');
 openSheet();pdState.select({edge:0});q('[data-ui="locate"]').click();await closeSheet();
 check(line===0&&panel==='pipe'&&JSON.stringify(model)===snapshot&&s(0)===power,'locate line without changing design');
 for(const m of [twin9(),profile9('atom'),profile9('gas'),profile9('geo')]){
  replace(m);const d=processData(),pos=arrangeProcess(d),routes=pipeDrawing(d,pos);
  check(pos.size===m.parts.length&&routes.length===m.links.length&&routes.every(t=>t.length>1),'process graph '+m.name);
  samples.push(d)
 }
 const closed=demo();closed.parts[6].k='closed';replace(closed);
 check(processData().edges.filter(e=>e.implicit).length===1,'default hotwell drain');samples.push(processData());
 for(const k of ['hybrid','river','dry']){
  replace(demo());edit(()=>switch11(find(9),k));
  const d=processData();check(d.edges.some(e=>e.service===(k==='dry'?'air':'warm'))&&d.nodes.some(n=>n.k===k),'process sink '+k);
 }
 projects();$('reserve12').click();const multi=processData().nodes.find(n=>n.k==='cw');
 check(multi.bank.length===3&&multi.bank[2].status==='Standby','parallel pumps in drawing');
 const open=demo();open.links.shift();replace(open);openSheet();
 check(!processData().solved&&processData().nodes.every(n=>!n.reading)&&q('.warning'),'open circuit and no stale readings');
 await closeSheet();
 replace(blank());openSheet();check(!q('.pdEmpty').hidden,'empty drawing');await closeSheet();
 replace(demo());frame();
 await disk.writeslot(3,JSON.stringify(samples));
 log('PROCESS CHECKS DONE')
}
await processChecks();
