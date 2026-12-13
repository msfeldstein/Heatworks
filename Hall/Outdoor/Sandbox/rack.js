function rackItems(){
 return [...Object.keys(types),'burn5','burn6',...reactorModels.slice(1).map((_,i)=>'rx'+(i+1))]
}
function rackPart(k){
 if(k.startsWith('burn'))return {...make('fire',0,0,1),furnace:Number(k.slice(4))};
 if(k==='mirror')return {...make('mirror',0,0,1),field:{rows:3,cols:3},thumbnail:true};
 if(k.startsWith('rx'))return {...make('atom',0,0,1),variant:Number(k.slice(2))};
 return make(k,0,0,1)
}
function sandboxRack(q,groups){
 const reactors=reactorModels.map((m,i)=>({m,key:i?'rx'+i:'atom'}));
 const tile=(k,t,hint=t)=>'<button data-part="'+k+'" title="Place '+txt(hint)+'"><img draggable="false" alt="" src="'+thumbnails.get(k)+'">'+txt(t)+'</button>';
 const cards=keys=>'<div class="cards9">'+keys.join('')+'</div>';
 const choices=reactors.filter(({m})=>['nuclear','reactor',m.tag,m.name,m.main,m.loop,m.plan,m.id].join(' ').toLowerCase().includes(q));
 return groups.map((title,index)=>{
  const rows=Object.keys(types).filter(k=>k!=='atom'&&types[k][4]===title&&
   (card(k)+' '+title+' '+k+' '+({fire:'coal',geo:'geothermal',gas:'natural gas combined cycle',mirror:'solar field csp mirrors',cw:'circulating cooling water pump'}[k]||'')).toLowerCase().includes(q));
  const green=index?'':[['burn5','Wood BFB','Biomass wood chips fluidized bed boiler'],['burn6','Salt tower','Thermal solar CSP tower and tanks']].filter(([k,n,d])=>(n+' '+d).toLowerCase().includes(q)).map(t=>tile(...t)).join('');
  const block=rows.length||green?cap(title)+'<div class="cards9">'+rows.map(k=>tile(k,card(k))).join('')+green+'</div>':'';
  const nuclear=!index&&choices.length?'<div class="sxNuclearHead">'+cap('Nuclear')+'<button data-sd="rxLibrary">Plants ↗</button></div>'+
   cards(choices.map(({m,key})=>tile(key,m.tag==='SMR'?'BWR · SMR':m.tag,m.name+' · '+m.plan))):'';
  return block+nuclear
 }).join('')||'<p>No matching parts</p>'
}
function preparePart(k){
 if(k.startsWith('burn'))return {...freshMachine('fire'),furnace:Number(k.slice(4))};
 if(k.startsWith('rx'))return {...freshMachine('atom'),variant:Number(k.slice(2))};
 const p=freshMachine(k),source=model.parts.find(o=>sources.includes(o.k));
 if(source?.furnace){
  const wood=source.furnace===5;
  if(canFrame(p))p.frameSize=wood?80:65;
  if(k==='cw')p.rating=wood?2:1;
  if(k==='gen')p.rating=wood?70:26;
  if(k==='hp')p.p=wood?24:27;if(k==='ip')p.p=5;
 }
 if(source?.variant){
  const d=reactorFor(source);
  if(k==='cw')p.rating=d.cw;
  if(k==='gen')p.rating=d.rating;
  if(k==='hp')p.p=d.hp;if(k==='ip')p.p=d.ip;
  if(k==='rh')p.hot=d.rh;
  if(canFrame(p)&&d.frame!==100)p.frameSize=d.frame
 }
 return p
}
