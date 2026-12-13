{
 clean();replace(intertie());choosePart(13);const base=s(0),cost=s(63);
 choose('spanEdit');check(S.span.result.issues.some(msg=>msg.includes('tower')),'straight crossing marked');
 layout('route');await shot(179);
 const gridPt=new DOMPoint(189,-28).matrixTransform($('sxTraceMap').getScreenCTM());
 for(const action of ['pointerdown','pointerup'])fire($('sxTraceMap'),action,gridPt.x,gridPt.y);
 check(S.span.points.length===1&&!S.span.result.issues.length,'angled span clears');
 enter('span.x',189);enter('span.z',-28);enter('span.height',38);
 choose('spanUndo');check(S.span.e.height===32,'undo mast height');choose('spanRedo');check(S.span.e.height===38,'redo mast height');
 await shot(180);choose('spanApply');
 check(solution.solved&&!solution.faults.length&&s(0)<base&&s(63)>cost&&near(solution.grid.net,s(0))&&near(solution.grid.loss,s(47)),'cost and loss on network');
 check(validBay(model)&&find(13).rightOfWay[0][0]===189,'persist point');
 await shot(181);choose('spanPlan');await shot(182);choose('spanFrame');
 choose('spanVisit','13,1');check(!S.powerMarks&&S.spanAt[1]===1,'inspect support');await shot(184);
 choose('spanFrame');
 choose('spanEdit');choose('spanReset');choose('spanSearch');check(!S.span.result.issues.length,'shortcut search');
 choose('spanApply');act('undo');check(find(13).rightOfWay[0][0]===189,'undo on campus');
 const d=processData();check(d.edges.filter(e=>e.service==='electric').length===3,'one-line on schematic');
 openProcess();pdDialog.querySelector('[data-filter=Electrical]').click();await shot(183);
 pdDialog.querySelector('[data-edge="'+d.edges.find(e=>e.service==='electric').i+'"]').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));
 pdDialog.querySelector('[data-ui=locate]').click();
 check(sel===10&&S.powerMarks&&!pdDialog.open,'locate electrical line in 3D');
 choose('oneLine');choose('gridSplit');
 check(solution.solved&&!solution.faults.length&&solution.grid.devices.size===6,'split unit');
 choose('oneLine');await shot(187);choose('closeDialog');
 check(!projection.badMeshes(),'all geometry finite');
 clean();log('EXPORT DONE')
}
