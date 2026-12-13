function plaque(j,caption){
 return '<div class="sdProjectView" style="background-image:linear-gradient(0deg,#071823f7,transparent 80%),url(Studio/'+j.photo+'.png)">'+
 '<div><small>'+j.code+'   /   '+j.discipline+'</small><strong>'+j.name+'</strong><span>'+caption+'</span></div></div>'
}
async function commissionBoard(){
 if(S.job){jobBrief();return}
 if(avWork||operator||carry||grab||S.drag||pending){inform('Finish the current operation first.');return}
 await writes;
 const rows=commissions.map((j,i)=>{
  const data=portfolio.data.sites[i];
  const heading=data?.best?'✓ Accepted':data?'Resume':'Begin';
  return btn('startJob',plaque(j,j.target)+'<div><b>'+heading+'</b><span>'+
  (data?.best?fmt(data.best.net,1)+' MW':seasons[j.weather])+'   ↗</span></div>',i,'sdProjectCard',j.name,!!portfolio.locked)
 });
 const completed=Object.values(portfolio.data.sites).filter(o=>o.best).length;
 rows.push('<div class="sdNotes"><small>YARD RECORD</small><strong>'+completed+' / '+commissions.length+'</strong><span>Commissions accepted</span><p>Each project has its own draft. Return to the sandbox at any time or save a separate assembly copy.</p>'+btn('showcase','Plant tours →')+'</div>');
 modal('Commissioning desk',(portfolio.problem?'<p class="sdWarn">'+txt(portfolio.problem)+'</p>':'')+'<div class="sdProjects">'+rows.join('')+'</div>','Outdoor Works   /   Engineering contracts')
}
function assessment(r){
 const rows=r.metrics.map(o=>'<div class="'+(o.ok?'sdPass':'sdMiss')+'"><span>'+(o.ok?'✓':'·')+'</span><span>'+txt(o.label)+'</span><b>'+txt(o.reading)+'</b></div>').join('');
 const first=r.full.issue||r.second.issue;
 return '<div class="sdChecklist">'+rows+'</div>'+(first?'<p class="sdWarn">'+txt(first)+'</p>':'')
}
function jobBrief(){
 if(!S.job)return;
 const job=S.job,i=job.i,j=commissions[i],record=portfolio.data.sites[i];
 const proof=job.proof??=dutyProof(i,model);
 const done=job.latest&&proof.passed,high=record.best;
 const report=done?'<p class="sdAward">✓ Commission accepted · '+fmt(proof.full.net,2)+' MW at full load</p>':
  '<p>'+j.brief+'</p>';
 const note='<div class="sdGoalButtons">'+j.actions.map(([label,k])=>btn('hint',label,k)).join('')+
   btn('hint','Checks','checks')+'</div>';
 const action=done?btn('copyJob','Save a copy','','sdAccent'):btn('prove','Run acceptance test','','sdAccent');
 const foot=row(btn('leaveJob','Back to sandbox'),btn('restartJob','Reset project'),high?btn('bestJob','Restore best'):'',action);
 modal(done?'Acceptance report':j.name,'<div class="sdBrief"><section>'+plaque(j,j.target)+report+note+
  '<details '+(job.latest&&!done?'open':'')+'><summary>Engineering hint</summary><p>'+j.help+'</p></details></section><section>'+
  row('<strong>'+proof.count+' / '+proof.metrics.length+' checks</strong>','<span>'+record.edits+' edits</span>')+assessment(proof)+
  help('The test uses '+seasons[j.weather].toLowerCase()+' weather at 100% and '+j.second+'% heat input. Governing and the financial assumptions are standardized for comparison.')+
  (high?help('Best weighted output per $1M installed · '+fmt(high.score/100,3)+' MW'):'')+
  (portfolio.failed?btn('retryJob','Retry saving','','sdDanger'):'')+'</section></div><div class="sdProjectFoot">'+foot+'</div>',
   'Commission '+j.code+'   /   '+j.discipline);
 jobRibbon()
}
function prove(){
 const job=S.job;
 if(!job||operator||carry||grab)return;
 const r=job.proof=dutyProof(job.i,model);job.latest=true;
 const record=portfolio.data.sites[job.i];
 if(r.passed){
  if(!record.best||record.best.score<r.score)record.best={design:clone(model),score:r.score,net:r.full.net};
  checkpoint()
 }
 jobBrief()
}
function goToJobIssue(key){
 const d=$('sdModal');d.close();
 if(key==='range'){dutyAction('envelope','');return}
 if(key==='checks'){setPage('inspect');return}
 if(key==='low'||key==='suction'){
  const i=model.links.findIndex(l=>l[3]==='suc');
  if(i>=0){
   if(key==='low'&&solution.runs?.get(i)?.grade){gradeSheet(i);return}
   sdLine(i);S.pipeTab='shape';focusLine(i);syncUI();return
  }
 }
 if(key==='shaft'){
  const idx=model.links.findIndex(l=>isShaft(l)&&!route(l).straight);
  if(idx>=0){sdLine(idx);focusLine(idx);return}
 }
 const p=model.parts.find(o=>({branch:o.k==='lp',source:sources.includes(o.k),pump:o.k==='cw',sink:coolers.includes(o.k),shell:o.k==='cond',shaft:o.k==='gen'})[key]);
 if(p){sdSelect([p.id]);fitParts([p]);setPage('layout')}
 else{setPage('parts');inform('The design is missing this component. Add it from Parts.','warn')}
}
function jobAction(k,v){
 if(k==='commissions'){commissionBoard();return true}
 if(k==='startJob'){enterCommission(+v);return true}
 if(!S.job)return false;
 const {i}=S.job,d=$('sdModal');
 switch(k){
 case 'prove':prove();break;
 case 'brief':jobBrief();break;
 case 'leaveJob':leaveCommission();break;
 case 'copyJob':d.close();projects(true);break;
 case 'hint':goToJobIssue(v);break;
 case 'restartJob':d.close();replace(tender(i));jobBrief();break;
 case 'retryJob':checkpoint().then(jobBrief);break;
 case 'bestJob':d.close();replace(clone(portfolio.data.sites[i].best.design));jobBrief();break;
 default:return false
 }
 return true
}
