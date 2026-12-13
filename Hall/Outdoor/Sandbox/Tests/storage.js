{
 clean();replace(intertie());const prior=JSON.stringify(model),net=s(0);
 choose('oneLine');choose('storageLab');layout('battery');
 const r=()=>S.market.result;
 check(r().charge>0&&near(.85*r().charge,r().discharge)&&near(r().initial,r().hours.at(-1).stored),'round trip');
 check(r().hours.every(t=>t.stored>=20&&t.stored<=200&&t.exported<=265.001&&t.exported>=0),'physical constraints');
 check(r().annual<0,'low spread uneconomic');await shot(177);
 enter('market.shape',1);check(r().annual>0,'negative price scenario');enter('market.profile',2);await shot(178);
 enter('market.shape',3);check(!r().charge&&!r().discharge&&r().margin===0,'no arbitrage');
 enter('market.focus',18);enter('market.price',300);enter('market.reserve',65);
 check(r().hours[18].discharge&&r().hours.every(h=>h.stored>=130)&&near(r().hours.at(-1).stored,r().initial),'custom peak and reserve');
 choose('closeDialog');check(near(s(0),net)&&JSON.stringify(model)===prior,'study leaves design');
 log('SX badMeshes',projection.badMeshes());
 clean();log('BATTERY DONE')
}
