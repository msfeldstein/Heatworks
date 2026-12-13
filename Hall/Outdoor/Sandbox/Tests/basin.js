{
 clean();choose('page','units');const original=JSON.stringify(model);
 const setWater=(k,v)=>{
  const t=root.querySelector('[data-basin="'+k+'"]');check(!!t,'water field '+k);
  t.value=String(v);check(t.reportValidity(),'valid '+k);t.dispatchEvent(new Event('change',{bubbles:true}))
 };
 const ready=n=>root.querySelectorAll('#sxBasinStats .sxWithin').length===n;
 choose('basin');layout('water budget');choose('basinPoint','2:5');
 check(ready(12)&&$('sxBasinPoint').textContent.includes('Evaporation'),'hot weather limit');await shot(330);
 setWater('use',480);setWater('rate',2.75);
 check(ready(18)&&JSON.stringify(model)===original,'water preview');
 choose('basinPoint','2:5');await shot(331);choose('basinApply');
 check(near(s(67),480)&&near(s(39)*1e6,s(51)*2.75*s(49),.02),'makeup charge');
 act('undo');check(JSON.stringify(model)===original,'water restore');
 choose('basin');setWater('use',0);choose('basinApply');
 check(!s(76)&&!!solution.faults.length,'zero allowance');
 choose('basin');choose('basinClear');choose('basinApply');
 check(s(76)&&!model.cfg.basin,'restore defaults');
 const b=cascades();b.cfg.weather=2;replace(b);choose('page','units');choose('basin');
 check($('sxBasinPoint').textContent.includes('Outfall'),'river permit diagnostics');await shot(332);
 setWater('draw',7);setWater('inlet',13);
 choose('basinApply');
 check(!solution.faults.length&&near(s(27),13)&&near(s(30),7)&&near(s(28),13+s(5)/(4.18*s(29))),'river balance');
 const west=layoutPlan(b,{x:-1340,z:202,y:0},0);replace(west);
 const run=shorePath(model.parts.find(p=>p.k==='river'));
 check(s(34)>2500&&near(s(34),run.total)&&s(40)>2.6,'long river works');
 replace(northbank());choose('page','units');const before=JSON.stringify(model);
 choose('basin');setWater('use',70);choose('basinAll');
 check(unitEntries(model).every(r=>r.unit.cfg.basin.use===70)&&stationReport(model).totals.blocked>=3,'station allocation');
 act('undo');check(JSON.stringify(model)===before,'restore campus');
 clean();log('BASIN DONE')
}
