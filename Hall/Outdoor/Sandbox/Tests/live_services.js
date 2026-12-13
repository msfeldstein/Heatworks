clean();const example=northbank();replace(example);choose('page','units');
choose('cwPanel');choose('cwAuto');choose('cwExit');choose('acPanel');choose('acAuto');choose('acExit');
const priorDesign=JSON.stringify(model);
choose('stationStart');choose('dyOpen');choose('dyTab','utility');
const sim=S.stationLive,d=sim.dynamic,station=d.services;
const fit=()=>{for(const el of $('sxDispatch').querySelectorAll('.dyTop,.dyMain,.dyCtrl,.dyDesk,.dySidebar,.dyDock,.dyTabs')){
 check(el.scrollWidth-el.clientWidth<5,'operator width '+el.className+' '+(el.scrollWidth-el.clientWidth))
}};
fit();check(near(d.total.net,sim.total.net),'same grid export');
const panel=$('sxDispatch').querySelector('.dyCtrl');panel.scrollTop=405;
await shot(452);choose('dyWire',8);
check(d.total.online===3&&d.total.unserved>5,'isolated feeder trips only one');
enter('dy.unit',3);check(station.ac.blocked.has(3)&&dyUnit(3).blackout,'dead bus');
function dyUnit(id){return d.units.find(u=>u.id===id)}
check(!dyReset(dyUnit(3)),'reset refused');choose('dyWire',8);choose('dyStep');
check(!dyUnit(3).blackout&&dyUnit(3).tripped,'supply restoration requires reset');
enter('dy.unit',1);choose('dyLine',11);choose('dyStep');
check(dyUnit(1).read.cwFlow<.01&&dyUnit(1).read.cond>10&&dyUnit(1).breaker,'vacuum response');
choose('dyLine',11);choose('dyStep');check(dyUnit(1).read.cwFlow>40,'valve restoration');
for(let j=0;j<100;j++)dyStep(d);
choose('dyWire',13);
check(d.total.transfer===0&&d.total.online===3,'lost transfer motor first');
for(let j=0;j<32;j++)dyStep(d);
choose('dyTab','alarms');check(!d.total.online&&dyUnit(1).reason==='Vacuum lost','shared failure after vacuum decay');
await shot(453);fit();choose('dyDesk');fit();choose('dyExit');
check(JSON.stringify(model)===priorDesign,'trial switches and transients discarded');
log('DYNAMIC SERVICES DONE');