{
 const initial=demo();
 check(!insideSite(make('wet',-1461,0,80))&&insideSite(make('wet',-1460,0,81)),'new west limit');
 const west=layoutPlan(initial,{x:-1320,y:0,z:325},1);
 check(west&&validBay(west),'rotate and relocate west');
 replace(west);frame();log('SX relocated',solution.faults.map(a=>a.msg).join(','),s(0));
 check(solution.solved&&s(0)>170,'far west cycle');
 await shot(111);$('wideY').click();await shot(112);clean();frame();await shot(113);$('unitY').click();await shot(114);
 log('PARCEL DONE')
}
