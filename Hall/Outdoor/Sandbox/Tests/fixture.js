{
 clean();const before=JSON.stringify(model);
 choose('page','layout');sdSelect([10]);choose('datum');
 enter('datum.sourceKey','sdrive');enter('datum.targetId',5);enter('datum.targetKey','sR');
 enter('datum.gap',1.5);choose('datumFace');choose('datumLink');
 check(S.datum?.trial?.b&&near(S.datum.trial.shift.x,-.5)&&JSON.stringify(model)===before,'fixture trial');
 choose('datumFocus');layout('mount');await shot(135);tapKey('Enter','Enter');
 check(!S.datum&&JSON.stringify(model)!==before&&solution.solved&&!solution.faults.length,'align generator');
 act('undo');check(JSON.stringify(model)===before,'align undo');
 sdSelect([2]);choose('shaftLayout');enter('datum.gap',2.2);choose('datumFocus');
 check(S.datum.trial.ids.length===4,'full shaft');await shot(136);
 choose('datumApply');check(model.links.filter(isShaft).every(l=>near(route(l).len,2.2)&&route(l).straight),'equal coupling gaps');
 act('undo');sdSelect([4,5,10]);choose('datum');tapKey('r','KeyR');tapKey('Escape','Escape');
 check(!S.datum&&JSON.stringify(model)===before&&S.ids.length===3,'fixture cancel');
 clean();replace(lakeshore());sdSelect([2]);choose('page','layout');choose('shaftLayout');choose('datumFocus');
 check(S.datum.trial.ids.length===5,'triple LP shaft fit');
 choose('datumApply');check(solution.solved&&!solution.faults.length,'fitted power');
 clean();log('FIXTURE DONE')
}
