clean();replace(lakeshore());choose('page','units');choose('stationStart');await pause(500);choose('stationClean');
const captureView=async(n,at,a,e,d)=>{
 center.set(...at);angle=a;elevation=e;range=d;applyCamera();await pause(540);await shot(n)
};
await captureView(800,[18,53,-16],.46,.304,355);
await captureView(801,[-2,26,1],-.63,.248,103);
await captureView(802,[-3,29,0],.81,.166,89);
await captureView(803,[7,29,0],-.91,.168,68);
tapKey('l','KeyL');await pause(650);
await captureView(804,[22,55,-22],-.28,.257,358);
await captureView(805,[-11,28,0],-.61,.168,103);
await captureView(806,[-21,30,0],.68,.165,96);
await captureView(807,[4,38,-12],.68,.26,272);
tapKey('l','KeyL');await pause(540);
await captureView(808,[-1,26,1],-.664,.19,111);
tapKey('l','KeyL');await pause(490);
await captureView(809,[-2,26,1],-.62,.25,101);
tapKey('l','KeyL');await pause(470);
for(let j=0;j<6;j++){
 tapKey('c','KeyC');await pause(370);
 if(!inspection)break;
 const part=find(inspection.id);log('PHOTO',810+j,part.k);
 if(!['lp','hp','atom','cond'].includes(part.k))continue;
 range*=.855;applyCamera();await shot(810+j)
}
tapKey('h','KeyH');choose('stationExit');
clean();replace(northbank());choose('page','units');choose('stationStart');await pause(450);choose('stationBridge');choose('stationLight');choose('stationWind');choose('stationClean');await pause(1750);await shot(816);
await captureView(817,[-517,68,-67],.98,.38,1260);
tapKey('h','KeyH');choose('stationExit');clean();log('PHOTOS DONE')