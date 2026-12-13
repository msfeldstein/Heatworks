// Independent engineering commissions. Each criterion is measured on
// the player's assembled plant, including its actual links and pipe sizes.
const commissions=[
 {code:'01',name:'Over the crest',discipline:'Hydraulics',photo:'cooling',source:'fire',weather:0,second:75,
  brief:'A temporary suction main rises above the turbine deck. The pump has enough head at its inlet but the water column breaks upstream. Get the unit back on the grid without losing the tower.',
  target:'180 MW · 3 m minimum margin',
  help:'Follow the pressure chart to the low margin. Edit the suction route and lower its high points. Automatic routing is another way to establish a baseline.',
  actions:[['Locate low pressure','low'],['Edit suction','suction']]},
 {code:'02',name:'Two paths to vacuum',discipline:'Turbine layout',photo:'twin',source:'fire',weather:0,second:55,
  brief:'One HP casing supplies two parallel LP casings. The generator has shifted off its shaft and the crossover is badly biased. Realign the drive and share the steam.',
  target:'170 MW · two balanced LP paths',
  help:'Inspect the broken shaft or match the generator Z and deck elevation to its neighbor. Select an LP casing to set its percent of the steam. Both outlets must feed one condenser.',
  actions:[['Locate drive','shaft'],['Inspect LP','branch']]},
 {code:'03',name:'Heatwave dispatch',discipline:'Water & cooling',photo:'tower',source:'gas',weather:2,second:75,
  brief:'A gas combined-cycle unit has a summer delivery contract. Full output on a wet tower exceeds the site permit. Reduce dependence on water without sacrificing too much power.',
  target:'638 MW · ≤ 250 m³/h makeup',
  help:'Compare the dry and hybrid heat sinks at the same weather setting. A larger condenser can recover output, but watch the budget. Check all three climates before the acceptance test.',
  actions:[['Inspect sink','sink'],['Operating range','range']]},
 {code:'04',name:'The last megawatt',discipline:'Cycle economics',photo:'deck',source:'fire',weather:0,second:75,
  brief:'A rebuild has a firm installed-capital ceiling. Raise efficiency at full power and keep the unit competitive at three-quarter load. A hotter steam supply is only one lever.',
  target:'189 MW · ≤ $720M installed',
  help:'Inspect the boiler to compare steam classes. Check the condenser surface and steam-line losses. The highest temperature option may exceed the full installed budget.',
  actions:[['Inspect boiler','source'],['Condenser','shell']]},
 {code:'05',name:'Prairie reserve',discipline:'Reliability',photo:'prairie',source:'atom',weather:0,second:75,
  brief:'The station has two large circulating pumps. The spare is isolated. Deliver rated power after the loss of any one duty pump and demonstrate turndown without losing suction margin.',
  target:'1,060 MW · N+1 circulation',
  help:'Open the CW pump bank. Check P2 mode, enable automatic standby and review the outage calculation. The spare must carry the duty on its own, including installed line losses.',
  actions:[['Inspect pump','pump'],['Operating range','range']]}
];
function tender(i){
 const j=commissions[i],b=i===1?splitExample():profile9(j.source);
 b.name=j.name;b.cfg.governor=1;b.cfg.weather=j.weather;
 const get=id=>b.parts.find(p=>p.id===id);
 if(i===0)storeSpec(b,b.links[9],{via:[[52,23,-45],[52,23,2.1]],axis:'yzx'});
 if(i===1){get(9).z=4;get(3).lpWeight=3}
 if(i===4){
  const bank=auto12({q:53.69438,h:21.64801,pipe:{head:.87876},limit:25,eta:80});
  bank.units.push({...clone(bank.units[0]),mode:2});bank.secure=true;get(11).bank=bank
 }
 return b
}
function terminalShares(b){
 const lp=b.parts.filter(o=>o.k==='lp');
 if(lp.length!==2)return 0;
 const inputs=lp.map(p=>b.links.find(l=>l[2]===p.id&&l[3]==='i'));
 if(!inputs[0]||inputs[0][0]!==inputs[1]?.[0]||b.parts.find(q=>q.id===inputs[0][0])?.k!=='hp')return 0;
 return 100*Math.min(lp[0].lpWeight||1,lp[1].lpWeight||1)/((lp[0].lpWeight||1)+(lp[1].lpWeight||1))
}
function dutyProof(i,b){
 const j=commissions[i],copy=clone(b);
 Object.assign(copy.cfg,{duty:1,tariff:3,fuel:1,capital:0,allowance:0,governor:1});
 const [full,second]=evaluatePoints(copy,[[j.weather,100,true],[j.weather,j.second]]);
 const metrics=[],n=(v,u,d=1)=>Number.isFinite(v)?v.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d})+u:'—';
 const add=(label,reading,ok)=>metrics.push({label,reading,ok:!!ok});
 const enough=(label,v,limit,unit,d=1)=>add(label+' ≥ '+n(limit,unit,d),n(v,unit,d),v>=limit);
 const cap=(label,v,limit,unit,d=1)=>add(label+' ≤ '+n(limit,unit,d),n(v,unit,d),v<=limit);
 const site=b.parts.find(o=>sources.includes(o.k))?.k===j.source&&b.cfg.weather===j.weather;
 add('Site · '+seasons[j.weather],site?'Matched':'Check',site);
 add('Both operating points',full.ready&&second.ready?'Ready':'Blocked',full.ready&&second.ready);
 enough('Full power',full.net,[180,170,638,189,1060][i],' MW');
 enough(j.second+'% heat',second.net,[131,87,470,139,755][i],' MW');
 if(i===0){
  const cw=b.parts.find(p=>p.k==='cw');
  const suction=b.links.findIndex(l=>l[2]===cw?.id&&l[3]==='suc');
  const margin=full.suction;
  enough('Suction margin',margin,3,' m');
  add('Retain wet tower',suction>=0&&b.parts.some(p=>p.k==='wet')?'Yes':'No',suction>=0&&b.parts.some(p=>p.k==='wet'));
  cap('Piping extras',full.piping/1e6,2.15,' M$',2)
 }else if(i===1){
  enough('Smaller LP share',terminalShares(b),40,'%');
  cap('Installed capital',full.installed,622,' M$')
 }else if(i===2){
  cap('Tower makeup',full.makeup,250,' m³/h');
  cap('New river intake',full.limit,0,' m³/s');
  cap('Retrofit',full.budget,47,' M$')
 }else if(i===3){
  enough('Net efficiency',full.eff,37.8,'%',2);
  cap('Installed capital',full.installed,720,' M$');
  cap('Levelized cost',full.lcoe,141,' $/MWh',2)
 }else{
  add('Single outage · full',full.reserve?'Covered':'Uncovered',full.reserve);
  add('Single outage · part',second.reserve?'Covered':'Uncovered',second.reserve);
  cap('CW drive load',full.cwp,17,' MW',2)
 }
 const issues=full.clashes;
 add('Hard route conflicts',Number.isFinite(issues)?String(issues):'—',issues===0);
 const count=metrics.filter(o=>o.ok).length;
 return {i,full,second,metrics,count,passed:count===metrics.length,
  score:Math.round((full.net*.7+second.net*.3)*100/Math.max(.1,full.installed)*1000)/1000}
}
