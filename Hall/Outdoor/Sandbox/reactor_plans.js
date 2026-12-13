function estuary(){
 const b=adaptReactor(lakeshore(),1,true);b.name='Estuary · ABWR';
 b.cfg.capital=1;b.cfg.duty=2;
 const l=b.links.find(l=>l[1]==='b');storeSpec(b,l,{id:1050,items:[[0,68,0]]});
 b.parts.find(p=>p.k==='cond').areaPct=118;
 b.sitePlan.runs.push([5,-145,-48,-62,-48],[1,-174,55,198,55]);
 return b
}
function willow(){
 const b=demo();b.parts[0].k='atom';b.parts[0].x=-62;b.parts[0].z=-4;
 b.cfg.governor=1;b.cfg.capital=1;b.cfg.duty=2;
 b.name='Willow · Compact BWR';
 b.parts.find(p=>p.k==='wet').cells=true;
 positionSet(b,{9:[102,-16],11:[40,1]});
 b.parts.find(p=>p.k==='cond').cycles=5;
 b.sitePlan={auto:true,props:true,runs:[[1,-96,29,163,29],[2,-78,20,37,20],[5,-46,-29,46,-29]]};
 return adaptReactor(b,2,true)
}
function northChannel(){
 const b=adaptReactor(profile9('atom'),3,true);
 b.name='North Channel · PHWR';b.cfg.duty=2;b.cfg.capital=1;b.cfg.governor=1;
 b.parts[3]={...clone(b.parts[4]),id:4};
 b.links=b.links.filter(l=>!['4.s>5.i','4.b>7.t'].includes(lineTag(l)));
 b.links.push([3,'s',5,'i'],[4,'s',6,'i0'],[2,'b',7,'t']);
 b.parts[3].lpWeight=48;b.parts[4].lpWeight=52;
 b.parts[1].y=b.parts[3].y=b.parts[4].y=b.parts[9].y=24;
 positionSet(b,{4:[-17.85,0,24],5:[1.62,0,24],10:[21.75,0,24]});
 storeSpec(b,b.links.find(l=>l[1]==='b'),{id:850});
 b.parts[5].areaPct=110;
 b.sitePlan={auto:true,props:true,runs:[[1,-152,51,170,51],[2,-51,44,29,44],[5,-77,42,32,42]]};
 b.groups=[{name:'Twin LPs',ids:[4,5]}];
 return b
}
function highMoor(){
 const b=adaptReactor(profile9('atom'),4,true);
 b.name='High Moor · Gas cooled';b.cfg.duty=2;b.cfg.capital=1;b.cfg.governor=1;
 b.parts[0].x=-106;
 b.parts[1].eta=86;b.parts[3].eta=88;b.parts[4].eta=84;
 b.parts[2].hot=500;
 b.sitePlan={auto:true,props:true,runs:[[1,-162,58,169,58],[5,-130,54,57,54],[2,-35,44,29,44]]};
 b.parts[5].flowPct=96;
 return b
}
function reactorPlan(i){
 return [lakeshore,estuary,willow,northChannel,highMoor][i]()
}
