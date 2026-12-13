clean();replace(lakeshore());choose('page','layout');sdSelect([2,4,5,12,10]);
choose('focusSelection');const origin=JSON.stringify(model),net=s(0),prior=solution;
choose('designOpen');choose('designAxis','z');
const slide=(k,value)=>{
 const el=root.querySelector('[data-inspect="'+k+'"]');el.value=value;
 el.dispatchEvent(new Event('input',{bubbles:true}))
};
check(S.reviewCAD&&studio.inspectionCAD.mode==='section','cut plane');
slide('slide',1.25);slide('pitch',10);slide('yaw',83);
check(studio.inspectionCAD.pitch===10&&studio.inspectionCAD.slide===1.25,'angled plane');
layout('slice');await pause(1200);await shot(407);
choose('designFlip');choose('designMode','ghost');slide('fade',12);await pause(1000);await shot(408);
choose('designMode','apart');slide('gap',9);await pause(190);choose('designFrame');
check(studio.inspectionCAD.poses.size===5&&objects.size===5&&pipes.children.length===0,'spread isolated');
check(objects.get(4).position.x!==find(4).x&&solution===prior,'spread visual only');await shot(409);
tapKey('Escape','Escape');check(!S.reviewCAD&&objects.size===12&&pipes.children.length>0&&near(find(4).x,objects.get(4).position.x),'reassemble');
check(JSON.stringify(model)===origin&&s(0)===net,'preserve duty');
clean();log('INSPECTION DONE')