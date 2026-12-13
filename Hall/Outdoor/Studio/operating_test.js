{
 replace(demo());S.labels='none';setPage('inspect');choose('envelope');
 const w=s(0),copy=JSON.stringify(model);
 check(S.sweep.length===18&&S.sweep.filter(q=>q.ready).length===12,'environment sweep 18 points');
 choose('dutyPoint',2100);
 check(JSON.stringify(model)===copy&&s(0)===w&&!S.sweep.at(-1).ready,'heat wave permit rejection and restore');
 choose('govern',1);choose('dutyPoint',75);await snap(76);
 const expected=S.sweep.find(o=>!o.w&&o.pct===75),b=JSON.stringify(model);
 check(expected.ready&&expected.admissionLoss>25&&expected.entropy>0&&model.cfg.governor===1,'governing valve reduces admission');
 choose('tryDuty');
 check(operator?.load===75&&live&&near(expected.net,s(0)),'off-design operator entry');
 await pause(290);opEnd();
 check(JSON.stringify(model)===b&&near(w,s(0))&&!operator,'return to nameplate');
 const probe=demo();storeSpec(probe,probe.links[9],{via:[[52,23,-45],[52,23,2.1]],axis:'yzx'});
 replace(probe);setPage('inspect');
 const issue=solution.faults.find(f=>f.line===9);
 check(issue&&solution.runs.get(9).grade.low.margin<0,'high point blocks circulation');
 choose('grade',9);checkUI('head');await snap(77);choose('gradeLow',9);
 check(line===9&&S.probe.point.y===23,'locate pressure failure');
 choose('pipeTab','shape');choose('autoRun');check(!solution.faults.length,'safe suction after reroute');
 replace(demo());frame();setPage('parts');log('ENVELOPE DONE')
}
