// Run only via -HallQA with the isolated QA store and native screenshot sink.
let photo=0;
for(const [kind,yaw,tilt,cut=false] of [
 ['wet',-.57,.208],['cells',-.51,.48],['hybrid',-.48,.36],
 ['dry',-.65,.45],['river',.85,.54],
 ['fire',.68,.285],['atom',.53,.175],['gas',-.71,.34],['geo',.46,.39],
 ['hp',-.63,.32],['ip',.52,.31],['lp',-.54,.35],['gen',.655,.296],['rh',.58,.28],
 ['cond',.88,.33],['pump',-.535,.347],['cw',.92,.39],['open',.48,.305],['closed',.61,.363],
 ['hp',-.34,.42,true],['ip',.38,.47,true],['lp',.28,.41,true],['gen',.49,.53,true],['rh',.21,.28,true],
 ['cond',.52,.37,true],['pump',-.159,.244,true],['cw',.409,.244,true],['open',.21,.21,true],['closed',.314,.244,true],
 ['bank',.55,.44]
]){
 const sample=blank(),k=kind==='bank'?'cw':kind==='cells'?'wet':kind;
 const part=make(k,0,0,1);
 if(kind==='cells')part.cells=true;
 if(kind==='bank'){
  projects();$('reserve12').click();act('move');
  part.bank=clone(find(11).bank);
  check(part.bank.units.length===3,'three configured pumps')
 }
 sample.parts=[part];sample.next=2;
 check(validBay(sample),'valid '+kind+' sample');
 replace(sample);
 choosePart(1);act('inspect');
 check(inspection?.id===1&&find(1).k===k&&!!find(1).cells===!!part.cells,'inspect '+kind);
 if(cut){act('waterCut');check(inspection.section,'section '+kind)}
 angle=yaw;elevation=tilt;frameEquipment(find(1),true);
 await snap(++photo);
 act('inspect')
}
replace(demo());frame();log('rack views done',photo);return;
