function prairieFrame(b){
 for(const p of b.parts)if(canFrame(p))p.frameSize=165;
 positionSet(b,{1:[-94,-8],2:[-36,0,20],3:[-36,-29,7],4:[-18,0,20],5:[1,0,20],6:[1,0],7:[-16.15,33],8:[-45,33],9:[125,-54],10:[22,0,20],11:[57,1]});
 b.parts[3].p=4.5;
 storeSpec(b,b.links[5],{via:[[-15,2.2275,0],[-15,2.2275,21],[-4.75,2.2275,21],[-4.75,4.62,33]],axis:'zyx'});
 return b
}
function twinFrame(b){
 b.parts[1].frameSize=125;
 positionSet(b,{1:[-87,-2],2:[-3,0],3:[101,-48],4:[-16,-11,21],5:[-15,-29,8],6:[-3,-11,21],7:[-16,11,21],8:[-3,11,21],9:[-23,27],10:[-44,28],11:[-43,42],12:[10,-11,21],13:[10,11,21],14:[42,1]});
 storeSpec(b,b.links[10],{via:[[-88.45,8,28]],axis:'yzx'});
 return b
}

function lakeshore(){
 const b=profile9('atom');b.name='Lakeshore · triple LP';
 delete b.pipework;

 const lp=b.parts[4];b.parts[3]={...clone(lp),id:4};
 b.parts.push({...clone(lp),id:b.next++});
 positionSet(b,{1:[-107,-9],2:[-43,0,27],3:[-39,-34,8],4:[-25,0,27],5:[-5,0,27],12:[15,0,27],6:[-5,0],7:[-28,32],8:[-49,32],9:[140,-52],10:[36,0,27],11:[67,2]});
 b.links=[[1,'s0',2,'i'],[2,'s',3,'i'],...[4,5,12].map(id=>[3,'s',id,'i']),...[4,5,12].map(id=>[id,'s',6,'i0']),[6,'w0',7,'f'],[7,'w',8,'f'],[8,'w',1,'f0'],[2,'b',7,'t'],[9,'k',11,'suc'],[11,'del',6,'c'],[6,'ret',9,'hot'],[2,'R',4,'L'],[4,'R',5,'L'],[5,'R',12,'L'],[12,'R',10,'drive']];
 b.cfg.governor=1;
 storeSpec(b,b.links[11],{id:850,items:[[0,68,0]]});
 storeSpec(b,b.links[10],{items:[[1,21,0],[4,48,0],[0,70,0]]});
 storeSpec(b,b.links[0],{items:[[0,56,0]]});
 b.groups=[{name:'Turbine deck',ids:[2,4,5,12,10]},{name:'Circulating water',ids:[6,11,9]}];
 b.views=[{name:'Three LP casings',at:[-2,31,0],range:105,yaw:-.53,tilt:.17,ortho:false},
  {name:'Water boxes',at:[4,5,-1],range:41,yaw:1.03,tilt:.09,ortho:false}];
 b.sitePlan={auto:true,props:true,runs:[[2,-67,42,49,42],[3,-22,39,38,39],[5,-64,40,36,40]]};
 return b
}
function summit(){
 const b=demo();b.name='Summit · supercritical';b.cfg.steam=1;b.cfg.governor=1;
 b.parts[5].areaPct=122;
 const p=make('closed',-36,16,b.next++);
 b.parts.push(p);
 b.parts.find(q=>q.k==='pump').x=-23;
 b.links=b.links.filter(l=>!(l[0]===8&&l[1]==='w'));
 b.links.push([8,'w',p.id,'f'],[2,'b',p.id,'t'],[p.id,'w',1,'f0'],[p.id,'d',7,'h']);
 return b
}
// Examples are constructed on demand, separately from user assemblies.
function canyon(){
 const b=profile9('gas'),prev=model;
 try{model=b;switch11(b.parts.find(p=>p.k==='wet'),'hybrid')}
 finally{model=prev}
 b.name='Canyon · combined cycle';b.cfg.governor=1;
 b.parts.find(p=>p.k==='cond').cycles=6;
 return b
}
function cascades(){
 const b=profile9('geo'),prev=model;
 try{model=b;switch11(b.parts.find(p=>p.k==='wet'),'river')}
 finally{model=prev}
 positionSet(b,{9:[286,-22],11:[262,1]});
 b.name='Cascades · flash steam';b.cfg.governor=1;
 return b
}
const yardCollection=[
 {make:lakeshore,name:'Lakeshore',tag:'PWR  /  Triple LP',photo:'lake',text:'A single HP casing supplies a reheater and three LP casings on the same shaft.'},
 {make:summit,name:'Summit',tag:'Supercritical  /  Regeneration',photo:'summit',text:'An open mixer, a feed pump and a high-pressure closed heater with cascading drains.'},
 {make:canyon,name:'Canyon',tag:'Combined cycle  /  Hybrid',photo:'canyon',text:'A gas turbine with heat recovery, steam reheat and a hybrid heat sink.'},
 {make:cascades,name:'Cascades',tag:'Geothermal  /  River',photo:'cascades',text:'Flashed steam and a once-through river circuit with an intake and outfall.'},
 {make:twin9,name:'Twin flow',tag:'Parallel  /  Two generators',photo:'twin',text:'Two steam trains operate at different pressures with one common condenser.'}
];