function spoolPanel(r){
 const path=r.run,spec=path.spec,cuts=spoolLayout(r);
 const index=stockSections.findIndex(o=>Math.abs(o.bore-path.id)<.001&&Math.abs(o.wall-path.wall*1000)<.001);
 return section('Steel dimensions',list('fab.stock',index,[[-1,'Custom bore and wall'],...stockSections.map((s,i)=>[i,s.label])])+
 label('Bore · wall',bare(path.id)+' · '+bare(path.wall*1000)+' mm')+
 help('Schedule sets both dimensions. Check flow and the separate wall estimate after changing size.'))+
 section('Fabrication · '+(cuts.length+1)+' pieces',
  row(btn('fabAuto','Welded',0),btn('fabAuto','Flanged',1))+
  field('fab.pitch',S.spoolPitch||12,'Target · m',2,50,.1)+
  help('Auto lay out replaces the joints, aiming for the target length on clear straights. Edit each joint below. The 24-joint limit can leave long pieces.')+
  row(btn('fabAdd','Add joint','','sdGrow','Insert in the longest interval',cuts.length>=24),btn('fabClear','Reset','','','Remove all joints',!cuts.length))+
  (cuts.length?mk('Shop allowance',dollars(solution.bill?.items.get(line)?.shop)):''))+
 cuts.map((j,i)=>section('Spool '+(i+1)+' · '+units(j.at-j.start),label('Bore',bare(j.mm)+' mm')+
  list('fab.type.'+i,j.kind,jointNames.map((name,id)=>[id,name]))+
  field('fab.at.'+i,j.at/r.len*100,'Station · %',.5,99.5,'any')+
  (j.kind===3?field('fab.to.'+i,j.end,'Next ID · mm',25,7500,1):'')+
  (j.clear?'':help('Move joint clear of elbow, fitting or adjacent joint.'))+
  row(btn('fabFrame','Locate',i),btn('fabDelete','Delete',i)))).join('')+
  (cuts.length?section('Last spool',label('Length',units(r.len-cuts.at(-1).at))+label('Bore',bare(cuts.at(-1).end)+' mm')):'')+
  help('Reducers change downstream bore. Steam pressure steps follow the joints. Hangers show connection allowances. Verify attachment to steel visually.')
}
function spoolChange(k,v){
 const [,what,n]=k.split('.'),i=Number(n);
 if(what==='pitch'){S.spoolPitch=+v;return}
 if(what==='stock'){
  const item=stockSections[+v];if(!item){syncUI();return}
  writeSpec(line,s=>{s.id=item.bore;s.wallMM=item.wall},item.label+' fitted.');return
 }
 writeSpec(line,s=>{
  if(!s.joints?.[i])return;
  if(what==='type')s.joints[i][1]=+v;
  if(what==='at')s.joints[i][0]=Math.round(+v*10);
  if(what==='to')s.joints[i][2]=+v;
  s.joints.sort((a,b)=>a[0]-b[0])
 },'Spool layout updated.');syncUI()
}
function spoolCommand(k,v){
 if(!inSandbox()||!k.startsWith('fab'))return false;
 const r=routeAt(line);if(!r?.run)return true;
 if(k==='fabFrame'){
  const joint=spoolLayout(r)[+v];if(joint)moveView(joint.p,Math.max(4,r.diameter*6));return true
 }
 writeSpec(line,s=>{
  const cuts=s.joints??=[];
  if(k==='fabClear')delete s.joints;
  if(k==='fabAuto')s.joints=autoJoints(r,S.spoolPitch||12,+v);
  if(k==='fabDelete')cuts.splice(+v,1);
  if(k==='fabAdd'){
   const marks=[0,...cuts.map(a=>a[0]),1000];
   let best=-1,index=0;
   for(let i=1;i<marks.length;i++)if(marks[i]-marks[i-1]>best){best=marks[i]-marks[i-1];index=i-1}
   cuts.splice(index,0,[Math.round((marks[index]+marks[index+1])/2),0,Math.round(r.run.id)])
  }
  if(!s.joints?.length)delete s.joints
 },'Fabrication updated.');return true
}
