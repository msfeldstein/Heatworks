// Physics and costs come from the active simulator. Construct on first use
// so the Workshop remains accessible until the solver has loaded.
const reactorModels=[
 {id:'pwr',tag:'PWR',name:'Pressurized water',loop:'Steam generators',envelope:[68,56,59],port:22,
  plan:'Lakeshore',main:'Indirect · saturated',cycle:'Four primary loops supply steam generators. Water returns from the feed pumps on the secondary side.',rating:1400,cw:25,hp:11,ip:4.5,frame:165},
 {id:'abwr',tag:'ABWR',name:'Advanced boiling water',loop:'Direct steam',envelope:[78,62,62],port:28,
  plan:'Estuary',main:'Direct · saturated',cycle:'Steam separates above the boiling region and passes through a dryer before it reaches the turbine. Feedwater returns directly to the vessel.',rating:1550,cw:29,hp:12,ip:4,frame:165},
 {id:'small',tag:'SMR',name:'Compact boiling water',loop:'Natural circulation',envelope:[43,36,36],port:15,
  plan:'Willow',main:'Direct · saturated',cycle:'Density differences circulate water inside the vessel. The smaller steam supply needs a correspondingly smaller turbine and cooling circuit.',rating:350,cw:8,hp:12,ip:4,frame:100},
 {id:'heavy',tag:'PHWR',name:'Pressurized heavy water',loop:'Steam generators',envelope:[66,54,47],port:20,
  plan:'North Channel',main:'Indirect · saturated',cycle:'Horizontal pressure tubes transfer heat through a separate circuit to steam generators. Part of the reactor heat is rejected outside the turbine cycle.',rating:810,cw:18,hp:10,ip:3,frame:125},
 {id:'agr',tag:'AGR',name:'Advanced gas cooled',loop:'CO₂ and boilers',envelope:[72,63,63],port:30,
  plan:'High Moor',main:'Indirect · superheated',cycle:'Hot carbon dioxide passes through boiler banks. The high-temperature steam train runs with conventional reheat and no automatic moisture separation.',rating:780,cw:16,hp:32,ip:6,frame:125}
];
const supplyCache=new Map();
function sourceSpecs(index=0){
 if(supplyCache.has(index))return supplyCache.get(index);
 const data={};
 ['thermal','steam','bar','temp','rh','rated','kw','annual','variable','sink','river','primary','air','cleanup','services','flow','bore'].forEach((name,j)=>data[name]=game.yardSource(index,j));
 const spec=Object.freeze({...reactorModels[index],...data,index});
 supplyCache.set(index,spec);return spec
}
function reactorFor(p){return sourceSpecs(p?.variant||0)}
function plantSupply(b=model){
 const p=b.parts.find(p=>p.k==='atom');return reactorFor(p)
}
function validSupply(p){
 return p.variant===undefined||p.k==='atom'&&Number.isInteger(p.variant)&&p.variant>=0&&p.variant<reactorModels.length
}
function supplyLabel(p){
 return p.k==='atom'&&p.variant?reactorModels[p.variant].tag:card(p.k)
}
function adaptReactor(plant,index,prepare=false){
 const b=clone(plant),d=sourceSpecs(index);
 for(const p of b.parts){
  if(p.k==='atom'){
   if(index)p.variant=index;else delete p.variant
  }
  if(!prepare)continue;
  if(p.k==='rh')p.hot=d.rh;
  if(p.k==='hp')p.p=d.hp;
  if(p.k==='ip')p.p=d.ip;
  if(p.k==='gen')p.rating=d.rating;
  if(p.k==='cw')p.rating=d.cw
 }
 return b
}
