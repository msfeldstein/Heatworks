// Exercise the actual control templates on solved and incomplete models.
// Native QA handles layout, event dispatch, selection and camera projection.
const {lab,read,cut}=require('./yard_lab.cjs');
const assert=require('node:assert/strict');
const tables=['steam_sheet','grade_sheet','path_sheet','year_sheet','mechanics_ui','operating_sheet','review','tour'];
const code=[
 "const S={},safeText=t=>String(t);",
 cut('const btn=(k,label=', 'const safe=()=>active'),
 cut('const pixelLine=', 'const worldLine='),
 cut('const lineTitle=i=>','function editableLine('),
 "const avWork=null;",
 ...tables.map(k=>read(k+'.js')),
 "const elements={};let html='';const el=k=>elements[k]??={showModal(){},open:true};",
 "const routeAt=i=>route(model.links[i]);",
 "modal=(title,body,context)=>{html=body;assert.ok(html.length>35,title);assert.ok(!/NaN|undefined|Infinity/.test(html),title+' invalid rendering: '+body.match(/.{0,30}(?:NaN|undefined|Infinity).{0,30}/)?.[0])};"
].join('\n').replaceAll("$('sdGrade","el('sdGrade");
lab(code+'\n'+`
let count=0,scenes=0,grades=0;
for(const b of [demo(),...yardCollection.map(t=>t.make())]){
 run(b);const watts=s(0);
 for(const [i,o] of solution.runs.entries()){
  if(o.flow?.profile){
   for(let mode=0;mode<5;mode++){
    steamSheet(i,mode);count++;
    assert.ok(S.steamInspect?.point);
    const chart=el('sdGradeChart');chart.getBoundingClientRect=()=>({left:0,width:930});
    for(const u of [0,320,470,930])chart.onpointermove({clientX:u});
    assert.equal(S.steamInspect.point.x,o.len)
   }
  }
  if(o.grade){gradeSheet(i);grades++}
  if(o.flow&&!o.hood)openPipeStudy(i)
 }
 for(const t of ['power','lines','hx','cost'])openReview(t);
 for(const view of tourScenes()){
  for(const p of view.machines||[]){
   const message=machineCaption(p);
   assert.ok(!/NaN|Infinity|undefined/.test(message),message);scenes++
  }
 }
 S.year={price:65,index:100,plan:2,pick:0};yearSheet(true);
 for(let j=0;j<S.year.rows.length;j++){S.year.pick=j;yearSheet()}
 S.testWeather=0;S.testPct=100;operatingSheet();assert.equal(s(0),watts);
}
for(const b of [blank(),tender(1),tender(0)]){
 run(b);S.year={price:65,index:100,plan:0,pick:0};
 yearSheet(true);operatingSheet();openReview('power');
}
console.log('PASS',count,'steam charts',grades,'liquid profiles',scenes,'machine captions and complete and incomplete design sheets')
`,{assert});
