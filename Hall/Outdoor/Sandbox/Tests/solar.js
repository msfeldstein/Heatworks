{
 clean();
 check($('catalog9').querySelector('[data-part=burn6]')&&$('catalog9').querySelector('[data-part=mirror]'),'solar rack');
 choose('page','plans');choose('saltWood');
 check(solution.solved&&!solution.faults.length&&near(s(0),49.629,.01),'sawmill');
 choosePart(1);act('inspect');layout('BFB');await shot(188);
 act('inspect');const net=s(0),price=s(10);
 enter('heat.water',55);
 check(s(10)>price&&s(0)<net,'moisture priced');enter('heat.tonne',32);
 check(s(10)<price,'lower unit cost');
 choose('page','plans');choose('saltShow');check(validBay(model)&&!solution.faults.length&&near(s(0),19.113,.01),'solstice');
 log('SX collectors',model.parts.length,s(0),s(49));
 await shot(189);choosePart(1);act('inspect');layout('tower');await shot(190);
 choose('saltHead');await shot(191);
 act('inspect');choose('saltDay');layout('salt');
 const forecast=()=>S.heatStudy.solved.r;
 check(near(forecast().use+forecast().leak+forecast().waste,forecast().heat)&&near(forecast().initial,forecast().end),'storage closes');
 await shot(192);
 enter('thermal.store',0);check(forecast().hours<14,'no inventory');
 enter('thermal.sun',2);await shot(193);choose('saltCommit');
 check(s(49)<4000&&fieldOptions(find(1)).store===0,'limited sunlight constrains hours');
 act('undo');check(near(s(49),5840),'restore storage');
 choosePart(1);choose('saltTrace');await shot(194);
 choose('saltTrace');choosePart(31);choose('saltPanel');await shot(195);
 enter('heat.track',0);check(!solution.green.m.find(x=>x.id===31).noon,'stow isolating');
 const b=helios();b.parts=b.parts.filter(q=>q.k!=='mirror');delete b.groups;
 replace(b);check(solution.faults.some(o=>o.msg.includes('solar field')),'no heliostats');
 choosePart(1);choose('saltFill');enter('array.count',16);layout('solar grid');await shot(196);
 choose('saltPlant');check(solution.solved&&!solution.faults.length&&solution.green.m.length===16,'auto lay out');
 check(!projection.badMeshes(),'field meshes finite');await shot(197);
 openProcess();check(pdDialog.open,'solar P&ID');await shot(198);pdDialog.close();
 clean();log('SOLAR DONE')
}
