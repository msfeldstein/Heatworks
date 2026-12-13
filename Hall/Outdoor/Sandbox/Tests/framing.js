clean();replace(lakeshore());
const original=JSON.stringify(model);
const net=s(0);choose('page','site');choose('shopFit',0);const price=civilCost(model);
choose('kitBuild');const hallNow=()=>shopEntries()[0].v;
check(validBay(model)&&hallNow().fit?.y===27&&civilCost(model)>price,'frame kit and deck');
check(near(net-s(0),hallVentKW(model)/1000,.00001),'ventilation load');
enter('kit.12',12);enter('work.16',7);enter('work.17',3);enter('work.21',5);enter('kit.20',4);
check(near(net-s(0),.105,.00001)&&hallNow().columns===9,'edited grid and demand');
enter('work.18',6);enter('work.19',1);choose('shopFocus');layout('rooftop');await shot(414);
choose('shopSkin',1);choose('shopFocus');await shot(415);choose('shopInterior');await shot(416);
choose('kitRide');check(walking&&near(walkPoint.y,1.72),'lift entered');
tapKey('g','KeyG');check(S.lift?.dest===27,'lift deck selected');
await pause(4400);check(!S.lift&&near(walkPoint.y,28.72,.01),'lift arrived');await shot(417);
tapKey('g','KeyG');await pause(4300);check(!S.lift&&near(walkPoint.y,1.72,.01),'lift returned');
walkMode(false);choose('kitRemove');check(!hallNow().fit&&near(net,s(0))&&near(civilCost(model),price,.01),'restore base services');
act('undo');check(hallNow().fit?.vents===7&&validBay(model),'kit undo');
clean();log('FRAMING DONE')