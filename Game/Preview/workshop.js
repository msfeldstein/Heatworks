// A train is a set of turbine sections and water-side components. Each tap
// and drain follows its original component when another row is inserted.
const custom7=()=>game.planGet(0)>0,metric7=game.planMetric;
const heater7=()=>custom7()?total8(1):single6()?0:get(1);
const open7=i=>custom7()?heaterField8(i,1):i===0;
const group7=i=>{if(!custom7())return route6()[i];const [b,j]=locate8(0,i);return game.branchGet(b,5+j*4)};
const port7=i=>custom7()?outlet8(i):i?route6().length-1:route6().length-2;
const gap7=()=>Math.min(1.65,8.3/Math.max(1,heater7()));
const reheat7=()=>custom7()?branches8().some(b=>Array.from({length:game.branchGet(b,0)},(_,i)=>game.branchGet(b,4+i*4)).some(Boolean)):get(0)&&!single6();
const plan7=()=>custom7()?data8(0):null;
const broken7=()=>custom7()&&metric7(0,0,0);
const button7=()=>'<button id="train7">'+(custom7()?'Edit custom train':'Build turbine & heaters')+' ↗</button>';
const desc7=()=>(count8()>1?count8()+' trains · ':'')+total8(0)+' sections · '+heater7()+' heaters';
function issue7(){
 const b=bm8(0,4,3,0),pre=count8()>1?'Train '+letters8[b]+' / ':'',i=metric7(0,1,0),t=pre+'T'+i+' · ',h=pre+'H'+i+' · ';
 return [null,[t+'Casing order','Run from HP to IP to LP. Repeat or skip groups as needed.'],
 [t+'Pressure cannot expand','Use descending absolute pressures. Each intermediate outlet must be above exhaust and below its inlet.'],
 [t+'Unavailable reheat','Reheat belongs between sections. Stay within the source temperature limit. Flash has no reheater.'],
 [t+'Reheater too cold','Raise the target above the incoming steam temperature or set it to zero.'],
 [pre+'No feedwater circuit','Flash steam goes to reinjection. Remove the heaters or change source.'],
 [h+'No extraction steam','Choose an intermediate section outlet. Split a section to add a tap.'],
 [h+'Mixer pressure falls','Open heaters need increasing pressure from the hotwell to the boiler.'],
 [h+'Feedwater would boil','Increase the approach or move this closed heater after the next mixer.'],
 [h+'No temperature rise','Use a hotter bleed, decrease approach, or move this heater earlier in the water path.'],
 [h+'Drain cannot flow','Route to the return or an earlier heater at lower shell pressure.'],
 [h+'Impossible bleed duty','The drain heat or required steam exceeds the heater balance. Change its drain network or tap.'],
 [t+'Steam exhausted','Not enough steam remains after extraction. Reduce the heater demand.'],
 [pre+'Mass balance failed','Check the heater and steam paths.'],[t+'Rotor '+bm8(b,4,2,0)+' pressure','Set descending rotor pressures inside the section. Check the final exhaust limit.'],['No steam left for A','Reduce the other train shares. Together B and C must be below 100%.']][broken7()]||['Train unavailable','Review the custom design.']
}
function expand7(){
 const a=plan7();
 if(a)return decode8(a);
 const tr=route6(),last=tr.length-1;
 const t=tr.map((g,i)=>[i===last?0:Math.round(s(71+g)*1000),[0,860,880,840][g]+40*get(4+g),i===0&&last?s(62):0,g]);
 const h=[];
 if(heater7()){
  const ports=Array.from({length:game.samples(10)},(_,i)=>game.sample(10,i,0)).sort((a,b)=>a-b);
  for(const p of [...ports].reverse())t.splice(t.length-1,0,[Math.round(p*1000),t.at(-1)[1],0,t.at(-1)[3]]);
  ports.forEach((p,i)=>h.push([t.length-1-i,0,30,i]));
  h.push([last,1,0,0]);
 }
 return {t,h}
}
function encode7(d){
 const data=Array(size8).fill(0);
 data[0]=d.t.length;data[1]=d.h.length;
 for(const [arr,offset] of [[d.t,2],[d.h,66]])arr.forEach((row,i)=>row.forEach((x,j)=>data[offset+i*4+j]=x));
 d.blades.forEach((rows,i)=>{data[114+33*i]=rows.length;rows.flat().forEach((v,j)=>data[115+33*i+j]=v)});
 return data
}
function diagram7(d,selected){
 const n=d.t.length,m=d.h.length,W=Math.max(850,108*Math.max(n,m)+36);
 const x=i=>W*(i+.5)/n,y=i=>W*(m-i-.5)/Math.max(m,1);
 let v='<svg viewBox="0 0 '+W+' 186" style="min-width:'+W+'px" aria-label="Steam moves right. Feedwater returns left.">'+
 '<path d="M12 37H'+(W-12)+'M'+(W-20)+' 31l8 6 -8 6" stroke="#65e4bf" stroke-width="2" fill="none"/>'+
 '<path d="M'+(W-12)+' 143H12l8 -6m-8 6l8 6" stroke="#77cbee" stroke-width="2" fill="none"/>';
 d.h.forEach(([tap,open,ttd,drain],i)=>{
   if(tap&&tap<n)v+='<path d="M'+x(tap-1)+' 54V64 C'+x(tap-1)+' 97 '+y(i)+' 78 '+y(i)+' 118v6l-4 -6m4 6l4 -6" stroke="'+(tap===selected?'#fff0ab':'#e7a458')+'" stroke-width="2" fill="none"/>';
   if(!open&&drain&&drain<=m)v+='<path d="M'+y(i)+' 161v13H'+y(drain-1)+'v-12l-4 6m4 -6l4 6" stroke="#9dc1ff" stroke-dasharray="4 2" fill="none"/>';
 });
 d.t.forEach(([p,e,r,g],i)=>{
  const ink=selected===i+1?'#fff0ab':'#66ebc3';
  v+='<g data-port="'+(i+1)+'" transform="translate('+x(i)+' 37)"><path d="M-43 -14L43 -24V24L-43 14Z" fill="#124048" stroke="'+ink+'" stroke-width="1.6"/><text y="-1" fill="'+ink+'">T'+(i+1)+' · '+['','HP','IP','LP'][g]+'</text><text y="13">'+(i===n-1?'Exhaust':p/1000+' bar')+'</text>'+(r?'<text y="-24" fill="#ffb062">↻ '+r+' °C</text>':'')+'</g>'
 });
 if(!m)v+='<text x="'+(W/2)+'" y="133">No heaters · direct return</text>';
 d.h.forEach(([tap,open],i)=>{
  v+='<g data-receive="'+i+'" transform="translate('+y(i)+' 143)"><rect x="-45" y="-18" width="90" height="36" rx="'+(open?17:4)+'" fill="#1a3549" stroke="'+(tap&&tap<n?'#80cbff':'#ff966e')+'"/><text y="-2">H'+(i+1)+' · '+(open?'Open':'Closed')+'</text><text y="12" fill="#ffc07b">'+(tap?'From T'+tap:'No tap')+'</text></g>'
 });
 return v+'</svg>'
}
const library7='heatworks.trains.1';
function shelf7(){
 try{
  const arr=JSON.parse(localStorage.getItem(library7)||'[]');
  return Array.isArray(arr)?arr.filter(validEntry8):[]
 }catch{return []}
}
function editor7(){
 const base=snapshot(),dlg=$('builder7'),undo=[],initial=s(0),initialResult=s(9);
 let units=[init8(expand7()),...extra8().map(([share,arr])=>decode8(arr,share))],active=0,blade=-1;
 let d=units[0],selected=0,rewire=false,lastField=null;
 const mainP=s(60);
 const library=shelf7();
 const sample={t:[[40000,900,540,1],[12000,915,490,2],[6000,900,0,2],[2000,870,0,3],[500,870,0,3],[0,850,0,3]],h:[[5,0,30,0],[4,0,30,1],[3,1,0,0],[2,0,40,3],[1,0,40,4]]};
 let name='',pick='',notice='Saved trains keep their pressure settings when you change source.';
 const number=(id,x,min,max,step,label)=>'<input aria-label="'+label+'" type="number" required min="'+min+'" max="'+max+'" step="'+step+'" value="'+x+'" data-field="'+id+'">';
 const select=(id,x,choices,label)=>'<select data-field="'+id+'" aria-label="'+label+'">'+choices.map(([v,name])=>'<option value="'+v+'" '+(v===x?'selected':'')+'>'+name+'</option>').join('')+'</select>';
 const actions=(k,i,l)=>[['up','↑','Move up',i===0],['down','↓','Move down',i===l-1],...(k==='t'?[['split','+','Split section',l===16]]:[]),['delete','×','Remove',k==='t'&&l===1]].map(([f,icon,text,off])=>'<button title="'+text+'" aria-label="'+text+' '+(i+1)+'" data-action="'+k+i+'-'+f+'" '+(off?'disabled':'')+'>'+icon+'</button>').join('');
 function preview(){
  const r=routes6.findIndex(list=>list.join()===[...new Set(units.flatMap(u=>u.t.map(a=>a[3])))].sort().join());
  const v=base.v.slice();v[23]=r;
  if(!restore({v,existing:base.existing,train:encode7(units[0]),extra:units.slice(1).map(u=>[u.share,encode7(u)]),scenario:base.scenario}))throw Error('Invalid workshop draft');
  if(rewire)game.wire(r)
 }
 const save=()=>{undo.push([structuredClone(units),rewire,active,blade]);if(undo.length>80)undo.shift()};
 function finish(apply){
  if(!apply)restore(base);
  else{record(base);first=-1}
  dlg.close();refresh(apply?'Custom design applied. Use Test to check your piping and equipment.':'Restored previous design.')
 }
 function render(live=false){
  const sx=$('net7')?.scrollLeft||0,sy=$('mid7')?.scrollTop||0;
  preview();
  const n=d.t.length,m=d.h.length,bad=broken7(),metric=(k,i,j)=>bm8(active,k,i,j),what=warnings6()[0],flow=s(4)*bm8(active,4,0,0);
  const delta=(x,unit)=> (Math.abs(x)<.005?'0.00':(x>0?'+':'')+fixed(x,2))+unit;
  const tr=d.t.map(([p,e,r,g],i)=>{
   const id='t'+i+'-',f=col=>metric(1,i,col);
   return '<tr><th>T'+(i+1)+'</th><td>'+select(id+3,g,[[1,'HP'],[2,'IP'],[3,'LP']],'Casing')+'</td><td>'+(i===n-1?fixed(s(15)/100,3)+' auto':number(id+0,p/1000,.05,160,.001,'Outlet bar'))+'</td><td>'+(d.blades[i].length?'By row':number(id+1,e/10,.1,100,.1,'Efficiency'))+'</td><td>'+number(id+2,r,0,750,1,'Reheat to °C')+'</td><td>'+(bad?'—':fixed(f(0)*flow,2))+'</td><td>'+(bad?'—':fixed(f(1)*flow/1000,2))+'</td><td>'+(bad?'—':fixed(f(2)*flow,2))+'</td><td>'+(bad?'—':f(4)<0?fixed(f(3),1)+' °C':fixed(f(4)*100,1)+'% dry')+'</td><td>'+'<button data-blade="'+i+'">'+(d.blades[i].length?d.blades[i].length*2+' ':'')+'Rows</button>'+actions('t',i,n)+'</td></tr>'
  }).join('');
  const hr=d.h.map(([tap,open,ttd,drain],i)=>{
   const id='h'+i+'-',f=col=>metric(2,i,col);
   return '<tr><th>H'+(i+1)+'</th><td>'+select(id+1,open,[[0,'Closed'],[1,'Open']],'Heater type')+'</td><td>'+select(id+0,tap,[[0,'None'],...d.t.map((a,j)=>[j+1,'T'+(j+1)+(j===n-1?' · exhaust':' · '+a[0]/1000+' bar')])],'Steam from')+'</td><td>'+(open?'Mix':number(id+2,ttd/10,0,80,.1,'Approach K'))+'</td><td>'+(open?'In line':select(id+3,drain,[[0,'Return'],...d.h.map((a,j)=>[j+1,'H'+(j+1)])],'Drain to'))+'</td><td>'+(bad?'—':fixed(f(0)*100)+'%')+'</td><td>'+(bad?'—':fixed(f(0)*flow,2))+'</td><td>'+(bad?'—':fixed(f(2),1))+'</td><td>'+(bad?'—':fixed(f(3)*flow/1000,2))+'</td><td>'+actions('h',i,m)+'</td></tr>'
  }).join('');
  const header=names=>'<thead><tr>'+names.split('|').map(name=>'<th>'+name+'</th>').join('')+'</tr></thead>';
  const btn=(id,title,off)=>'<button id="'+id+'" '+(off?'disabled':'')+'>'+title+'</button>';
  const chips=[['Net electric',mw(s(0)),delta(s(0)-initial,' MW')],['Net efficiency',fixed(s(1))+'%',fixed(s(2))+'% steam cycle'],['Heater bleed',fixed(s(7))+'%',fixed(s(7)*s(4)/100)+' kg/s'],['Heater capital',money(s(70)),money(s(55))+' upkeep / yr'],['Annual result',money(s(9)),delta(s(9)-initialResult,'M USD')]];
  const html='<div class="row"><div><h2>Steam train workshop</h2><div class="sub7">'+titles[source()]+' · '+mainP+' bar / '+fixed(s(61),1)+' °C &nbsp; → &nbsp; '+s(15)+' kPa exhaust · estimates vs entry design</div></div><div class="group">'+btn('blank7','Start empty')+btn('undo7','Undo edit',!undo.length)+btn('cancel7','Cancel')+'<button class="main" id="apply7">Apply design</button></div></div>'+
   '<div id="metrics7">'+chips.map(([label,v,change])=>'<div><small>'+label+'</small><strong>'+(bad?'—':v)+'</strong><span>'+(bad?'No solution':change)+'</span></div>').join('')+'</div>'+
   '<div id="mid7"><div class="row shelf7"><div class="group"><select id="shelf7" aria-label="Saved trains"></select>'+btn('use7','Load train',!pick)+'</div><span class="sub7" id="note7"></span><div class="group"><input id="name7" aria-label="Name this train" maxlength="36" placeholder="Train name">'+btn('keep7','Save copy')+'</div></div>'+branchBar8(units,active,bad)+'<div id="money8">'+hardware8(bad)+'</div><div class="row"><b>Train '+letters8[active]+' · Steam → &nbsp; <span class="good">Turbine outlets</span> &nbsp; / &nbsp; <span class="warn">Bleeds</span> &nbsp; / &nbsp; ← Feedwater</b><span class="sub7">'+(selected?'Tap T'+selected+' selected · click a heater to connect':'Choose a turbine, then click or add a heater to connect')+'</span></div><div id="net7">'+diagram7(d,selected)+'</div>'+
   '<div class="row"><h2>Turbine sections &nbsp; <small>'+n+' / 16</small></h2>'+btn('plus7','+ Split final section',n>=16)+'</div>'+
   '<div class="sub7">Split any section with + to create a new outlet. Reheat after bleed, before the next section. Enter 0 for no reheat.</div>'+
   '<div class="table7"><table>'+header('ID|Casing|Out · bar abs|η · %|Reheat · °C|In · kg/s|Shaft MW|Bleed kg/s|Exit|Edit')+'<tbody>'+tr+'</tbody></table></div>'+
   bladePanel8(d,blade,active,bad,number)+'<div class="row"><h2>Feedwater heaters &nbsp; <small>'+m+' / 12</small></h2><div class="group">'+btn('closed7','+ Closed heater',m>=12)+btn('open7','+ Open mixer',m>=12)+'</div></div>'+
   '<div class="sub7">Cold to hot. Closed outlets target saturation minus approach. Drains can flow to the return or a lower-pressure upstream heater. Pumps follow mixers automatically.</div>'+
   (m?'<div class="table7"><table>'+header('ID|Type|Steam from|Approach K|Drain to|Bleed %|kg/s|Out °C|MWth|Edit')+'<tbody>'+hr+'</tbody></table></div>':'<p>No heaters installed. Select an intermediate turbine outlet and add a heater.</p>')+
   '<div class="sub7">Shaft and heater results use interpolated steam properties. Cost includes each open and closed heater. Hardware changes are scenario estimates. Finance shows the cost basis. Dashed lines show cascaded drains.</div></div>'+
   '<div class="row foot7"><div class="'+(what?'warn':'good')+'">'+(what?'<b>'+what[0]+'</b> · '+what[1]:'✓ Equipment and routing pass · '+status6())+'</div><label><input type="checkbox" id="rewire7" '+(rewire?'checked':'')+'> Rewire site to '+settings[23][get(23)+1]+'</label></div>';
  if(live){
   const tmp=document.createElement('div');tmp.innerHTML=html;
   for(const selector of ['#metrics7','#net7','.foot7>div','#money8','#rest8',...units.map((_,i)=>'[data-unit="'+i+'"] span')]){
    dlg.querySelector(selector).innerHTML=tmp.querySelector(selector).innerHTML
   }
   const rows=tmp.querySelectorAll('tbody tr');
   dlg.querySelectorAll('tbody tr').forEach((row,i)=>{
    for(let j=1;j<row.cells.length-1;j++){
     const c=row.cells[j];if(!c.querySelector('input')&&c.innerHTML!==rows[i].cells[j].innerHTML)c.innerHTML=rows[i].cells[j].innerHTML
    }
   });
   $('undo7').disabled=!undo.length;$('net7').scrollLeft=sx;
   return
  }
  lastField=null;dlg.innerHTML=html;
  $('mid7').scrollTop=sy;$('net7').scrollLeft=sx;
  const shelf=$('shelf7');
  shelf.add(new Option('Train library',''));
  shelf.add(new Option('Example · double reheat coal','sample'));
  library.forEach((z,i)=>shelf.add(new Option(z.name,String(i))));
  shelf.value=pick;$('note7').textContent=notice;$('name7').value=name;
  shelf.onchange=()=>{pick=shelf.value;$('use7').disabled=!pick};
  $('name7').oninput=e=>{name=e.target.value};
  $('keep7').onclick=()=>{
    if(!name.trim()||library.some(z=>z.name===name.trim())){$('note7').textContent='Enter a unique name for this copy.';$('name7').focus();return}
    if(dlg.querySelector('input:invalid')){$('note7').textContent='Correct the highlighted number first.';return}
    const entry={name:name.trim(),...structuredClone(units[0]),parallel:structuredClone(units.slice(1))};
    try{localStorage.setItem(library7,JSON.stringify([...library,entry]))}catch{$('note7').textContent='Browser storage unavailable.';return}
    pick=String(library.length);library.push(entry);name='';notice='Train saved locally. The plant save is unchanged.';render()
  };
  $('use7').onclick=()=>{
    const z=pick==='sample'?sample:library[+pick];if(!z)return;
    save();units=[z,...(z.parallel||[])].map(u=>init8(structuredClone(u)));active=0;d=units[0];blade=-1;selected=0;notice='Loaded onto the current site. Check steam and piping limits.';render()
  };
  $('apply7').onclick=()=>finish(true);$('cancel7').onclick=()=>finish(false);
  $('undo7').onclick=()=>{[units,rewire,active,blade]=undo.pop();d=units[active];selected=0;render()};
  $('blank7').onclick=()=>{save();active=0;blade=-1;selected=0;d=init8({t:[[0,880,0,3]],h:[]});units=[d];render()};
  function openBranch(index){active=index;d=units[index];selected=0;blade=-1;render()}
  dlg.querySelectorAll('[data-unit]').forEach(el=>el.onclick=()=>openBranch(+el.dataset.unit));
  $('add8').onclick=()=>{
   save();const copy=structuredClone(d);
   copy.share=Math.max(1,Math.floor((100-units.slice(1).reduce((z,v)=>z+v.share,0))/2));
   units.push(copy);openBranch(units.length-1)
  };
  if($('drop8'))$('drop8').onclick=()=>{save();units.splice(active,1);openBranch(0)};
  const showRows=()=>{render();$('blades8')?.scrollIntoView({block:'nearest'})};
  dlg.querySelectorAll('[data-blade]').forEach(el=>el.onclick=()=>{blade=+el.dataset.blade;showRows()});
  if($('pair8')){
   const rows=d.blades[blade];
   $('pair8').onclick=()=>{
    save();
    if(rows.length){
     const high=rows.length>1?rows.at(-2)[0]:blade?d.t[blade-1][0]:mainP*1000;
     const low=blade===d.t.length-1?s(15)*10:d.t[blade][0];
     rows.at(-1)[0]=Math.min(160000,Math.round(Math.sqrt(high*low)))
    }
    rows.push([0,960,Math.min(1000,Math.round(d.t[blade][1]/.98)),500]);showRows()
   };
   $('clear8').onclick=()=>{save();d.blades[blade]=[];render()};
   $('close8').onclick=()=>{blade=-1;render()};
   dlg.querySelectorAll('[data-cut]').forEach(el=>el.onclick=()=>{save();rows.splice(+el.dataset.cut,1);render()})
  }
  $('plus7').onclick=()=>edit('t',n-1,'split');
  $('closed7').onclick=()=>add(0);$('open7').onclick=()=>add(1);
  function add(open){
   save();
   const used=d.h.map(a=>a[0]).filter(Boolean);
   let tap=selected||(used.length?Math.max(0,Math.min(...used)-1):n-1);
   d.h.push([tap,open,open?0:30,open?0:m]);selected=0;render();$('mid7').scrollTop=$('mid7').scrollHeight
  }
 }
 function edit(k,i,action){
  save();
  const arr=d[k],old=arr.slice(),a=arr[i],last=d.t.at(-1);
  if(action==='split'){
   const high=i?arr[i-1][0]:mainP*1000,low=i===arr.length-1?s(15)*10:a[0];
   arr.splice(i,0,[Math.min(160000,Math.round(Math.sqrt(high*low))),a[1],0,a[3]])
  }else if(action==='delete')arr.splice(i,1);
  else {const j=i+(action==='up'?-1:1);[arr[i],arr[j]]=[arr[j],arr[i]]}
  if(k==='t'&&last!==d.t.at(-1)&&d.t.includes(last)&&!last[0])last[0]=d.t.at(-1)[0];
  if(k==='t'){d.blades=arr.map(x=>d.blades[old.indexOf(x)]||[]);blade=-1}
  const field=k==='t'?0:3;
  for(const h of d.h)if(h[field])h[field]=arr.indexOf(old[h[field]-1])+1;
  selected=0;render()
 }
 dlg.onfocusout=()=>{lastField=null};
 dlg.oninput=e=>{if(e.target.type==='number')dlg.onchange(e)};
 dlg.onchange=e=>{
  const el=e.target;
  if(el.id==='rewire7'){save();rewire=el.checked;render();return}
  if(!el.dataset.field&&!el.dataset.share)return;
  $('apply7').disabled=!!dlg.querySelector('input:invalid');
  if(!el.checkValidity()){if(e.type==='change')el.reportValidity();return}
  if(el.dataset.share){
   const u=units[+el.dataset.share];if(u.share===+el.value)return;
   if(lastField!==el)save();lastField=el;u.share=+el.value;render(true);return
  }
  const id=el.dataset.field,k=id[0],[i,j]=id.slice(1).split('-').map(Number);
  const row=k==='r'?d.blades[blade][i]:d[k][i];
  const val=Math.round(+el.value*(k==='r'?[1000,10,10,10]:k==='t'?[1000,10,1,1]:[1,1,10,1])[j]);
  if(val===row[j])return;
  if(lastField!==el)save();lastField=el;row[j]=val;
  if(k==='h'&&j===1&&+el.value===0&&!d.h[i][2])d.h[i][2]=30;
  if(el.type==='number'){render(true);return}
  render();
  const next=dlg.querySelector('[data-field="'+id+'"]');if(next&&e.target.tagName==='SELECT')next.focus({preventScroll:true})
 };
 dlg.onclick=e=>{
  const el=e.target.closest('[data-port],[data-receive],[data-action]');if(!el)return;
  if(el.dataset.action){const [id,action]=el.dataset.action.split('-');edit(id[0],+id.slice(1),action)}
  else if(el.dataset.port){selected=selected===+el.dataset.port?0:+el.dataset.port;render()}
  else if(selected){save();d.h[+el.dataset.receive][0]=selected;selected=0;render()}
 };
 dlg.oncancel=e=>{e.preventDefault();finish(false)};
 render();dlg.showModal()
}

