clean();replace(lakeshore());
const placeCam=async(n,at,a,e,d)=>{
 center.set(...at);angle=a;elevation=e;range=d;applyCamera();await pause(560);await shot(n)
};
await placeCam(820,[7,35,-14],.58,.32,285);
choosePart(4);await placeCam(821,[-9,24,0],-.68,.235,125);
choosePart(10);await placeCam(822,[14,24,0],.87,.22,113);
resetPick();choose('page','layout');sdSelect([4,5,12]);choose('focusSelection');choose('cadToggle');choose('cadFit');await placeCam(823,[7,28,0],.42,.346,125);choose('cadToggle');
clean();replace(lakeshore());sdLine(1);
choose('benchTrace');const waitRoute=async()=>{for(let i=0;i<140&&S.bench.busy;i++)await pause(90)};
await waitRoute();choose('comparePaths');await waitRoute();choose('benchFrame');await pause(800);
await shot(824);choose('benchApply');
clean();replace(lakeshore());choosePart(2);openProcess();await pause(200);await shot(825);
for(let i=0;i<2;i++)pdDialog.querySelector('[data-ui="plus"]').click();await shot(826);pdState.close();await pause(200);
resetPick();$('test9').click();check(live,'Lakeshore at power');
await placeCam(827,[12,48,-14],-.29,.25,365);
choosePart(4);act('inspect');act('waterCut');await pause(480);await shot(828);
act('inspect');choosePart(1);choose('rxInspect');await pause(450);await shot(829);act('inspect');$('test9').click();
clean();replace(lakeshore());choose('page','site');choose('shopFit',0);choose('kitBuild');choose('shopSkin',1);choose('shopFocus');
await placeCam(830,[0,27,-1],-.78,.49,186);
choose('shopInterior');await pause(550);await shot(831);if(walking)walkMode(false);
clean();replace(northbank());choose('page','units');choose('cwPanel');choose('cwAuto');choose('cwExit');choose('acPanel');choose('acAuto');choose('acExit');
choose('stationStart');choose('stationUnit',1);choose('stationLight');
await placeCam(832,[-6,49,-20],.47,.234,362);
choose('stationTable');
choose('stationBreaker',6);choose('stationBreaker',6);choose('stationBreaker',4);choose('stationBreaker',4);
check(S.stationLive.total.online===4,'live station');await shot(833);choose('stationBack');choose('stationExit');
clean();log('PLAY SHOTS DONE')