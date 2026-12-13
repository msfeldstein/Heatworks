{
 const send=(kind,pt)=>{
  const rect=stage.getBoundingClientRect(),loc=screen(new V(pt[0],0,pt[1]));
  surface.dispatchEvent(new PointerEvent(kind,{pointerType:'mouse',pointerId:425,clientX:rect.left+loc.x,clientY:rect.top+loc.y,button:0,bubbles:true,cancelable:true}))
 };
 replace(demo());S.labels='none';setPage('site');center.set(0,1,0);range=235;choose('bearing','plan');await pause(260);
 const base=s(8);
 const draw=(i,a,b)=>{
  if(S.tool!=='civil'||S.brush!==i)choose('brush',i);
  send('pointerdown',a);send('pointermove',b);send('pointerup',b)
 };
 draw(1,[-68,14],[54,14]);
 check(model.sitePlan?.runs.length===1&&siteConflicts(model,solution.paths).length>2,'Site access collisions');
 check(near(s(8)-base,civilCost(model)*1e-6),'Site cost included once');
 act('undo');check(!model.sitePlan&&s(8)===base,'undo service road');
 center.set(33,0,-14);range=181;applyCamera();await pause(230);
 draw(0,[49,-14],[105,16]);draw(1,[61,-26],[61,39]);draw(2,[50,12],[101,12]);
 draw(3,[56,9],[27,9]);draw(4,[73,-18],[73,14]);draw(5,[42,-22],[42,25]);
 check(model.sitePlan.runs.length===6,'all site tools draw');choose('endBrush');
 checkUI('site');await snap(82);
 choose('projection');center.set(15,6,0);range=121;angle=1.01;elevation=.32;applyCamera();await snap(83);
 await pause(120);check(JSON.stringify(JSON.parse(await disk.readslot(0)))===JSON.stringify(model),'civil plan round-trip');
 choose('apron');choose('props');check(!model.sitePlan.props&&!model.sitePlan.auto,'bare site selected');
 replace(demo());frame();setPage('parts');
 command('photo','');
 const capture=async(n,x,y,z,r,a,t,m=0)=>{
  center.set(x,y,z);range=r;angle=a;elevation=t;command('light',String(m));applyCamera();await snap(n)
 };
 await capture(84,-2,11,0,82,.57,.25);
 await capture(85,23,1.38,21.3,14,-.5,.108);
 await capture(86,5,11,0,80,-.59,.21,2);
 replace(profile9('atom'));if(!S.sheet)command('photo','');
 await capture(87,-23,13,4,174,-.51,.285,1);
 await capture(88,-19,27,-13,269,.54,.48);
 replace(demo());if(S.sheet)command('photo','');setPage('parts');frame();log('CIVIL DONE')
}
