clean();replace(lakeshore());choose('page','units');choose('stationStart');choose('dyOpen');choose('dyDesk');
const cameraShot=async(n,at,a,e,d)=>{
 center.set(...at);angle=a;elevation=e;range=d;applyCamera();await pause(580);await shot(n)
};
const station=S.stationLive,d=station.dynamic;
enter('dy.speed',10);choose('dyPause');
await cameraShot(446,[3,48,-18],.36,.288,382);
await cameraShot(447,[-17,30,-12],-.67,.2,253);
await cameraShot(448,[0,28,0],.76,.243,151);
choose('dyPause');choose('dySteady');choose('stationLight');choose('dyOpen');choose('dyDesk');choose('dyPause');
await cameraShot(449,[0,47,-14],.53,.255,387);
choose('dyExit');
clean();replace(northbank());choose('page','units');choose('cwPanel');choose('cwAuto');choose('cwExit');choose('acPanel');choose('acAuto');choose('acExit');
choose('stationStart');choose('stationUnit',1);choose('dyOpen');
const f=S.stationLive,trial=f.dynamic;
check(trial.total.online===4&&near(trial.total.net,f.total.net,.001),'live Northbank');
enter('dy.unit',3);check(f.watch===3,'switch watch');
choose('dyTab','layout');enter('dy.meter.5','aux');choose('dyTab','plant');
enter('dy.load',74);
for(let t=0;t<580;t++)dyStep(trial);
choose('dyDesk');choose('dyPause');
await cameraShot(450,[-26,45,-17],.47,.264,421);
await cameraShot(451,[-14,25,-20],-.45,.31,280);
choose('dyPause');choose('dyDesk');choose('dySave');
check(model.district.others.find(r=>r.id===3)?.unit.operations.instruments[5]==='aux','retain peer instruments');
act('undo');clean();
log('LIVE PHOTOS DONE');