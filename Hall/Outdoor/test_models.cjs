// Geometry-only test, run after bundling. No WebGL, disk slots or running UE required.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const T=require("../../Game/Preview/build/three.min.js");
const html=fs.readFileSync(path.join(__dirname,"../Content/Controls/yard.html"),"utf8").replaceAll("\r","");
function between(start,end){
 const i=html.indexOf(start),j=html.indexOf(end,i);
 assert(i!==-1&&j>i,start);return html.slice(i,j)
}
const src=[
 'const V=T.Vector3, up=new V(0,1,0),letters8=["A","B","C"];let model,cutShell=false,solution=null,inspection=null;',
 between('const cube=new T.BoxGeometry()', 'const box=(...a)=>mesh(cube'),
 between('const box=(...a)=>mesh(cube',';\n')+';',
 between('// Physical assembly data.', 'function fromSite9()'),
 between('const iron=0x324556','const rings='),
 between('function beam(root,color','function batch(root)'),
 between('const finishColors=', '// Removable cladding'),
 between('function rotorPacket(models,plan,exclude)', 'let lastDrives=null;'),
 `
 model=demo();
 const totals={};
 function emit(out){out.push(...Array(12).fill(1))}
 for(const k of ['pump','cw','lp','gen','dry','hybrid'])for(let r=0;r<4;r++){
  const p=make(k,3,7,1,1,r);inspection={id:1,section:true};
  const g=module9(p);
  g.position.set(p.x,p.y,p.z);g.rotation.y=-r*Math.PI/2;
  const exclude=new Set(),shaft=new Map(),data=rotorPacket(g,{shaft},exclude);
  assert.equal(data.length,18*exclude.size);
  assert(exclude.size>20);
  const axis=k==='cw'?[3,-1,-3,1][r]:fanCount(p)?2:[1,3,-1,-3][r];
  for(let j=0;j<data.length;j+=18){
   assert.equal(data[j+14],axis);
   if(!fanCount(p)){
    assert.equal(data[j+15],p.x);
    assert.equal(data[j+17],p.z);
    assert.equal(data[j+16],p.y+(k==='cw'?3.183:k==='pump'?portAt(p,'f').y:4))
   }
  }
  if(k==='gen'||k==='lp'){
   shaft.set(p.id,[23,-3]);
   const backwards=rotorPacket(g,{shaft},new Set());
   assert.equal(backwards[12],23);assert.equal(backwards[14],-3);
   const stationaries=g.children.filter(m=>!exclude.has(m));
   assert(stationaries.length>100)
  }
 }
 inspection=null;
 for(const k of ['wet','hybrid','dry']){
  const p={k,cells:true};
  const basic=scheduleFans(p,1,1,0),cold=scheduleFans(p,1,1,1),hot=scheduleFans(p,1,1,2);
  assert(cold.demand<basic.demand&&basic.demand<hot.demand);
  assert.equal(basic.factor,1);
  p.fanOff=1;
  if(basic.automatic<basic.count){
   const standby=scheduleFans(p,1,1,0);
   assert.equal(standby.speed,basic.speed);
   assert.equal(standby.factor,1)
  }
  p.fanOff=(1<<(basic.count-basic.automatic+1))-1;
  const one=scheduleFans(p,1,1,0);
  assert(!one.short&&one.speed>basic.speed&&one.speeds[0]===0);
  assert(Math.abs(one.speed*one.running.length-basic.demand)<1e-8);
  assert(Math.abs(one.factor-(basic.automatic/(basic.automatic-1))**2)<1e-8);
  p.fanOff=(1<<basic.count)-1;
  assert(scheduleFans(p,1,1,0).short);
  assert(!scheduleFans(p,0,1,0).short)
 }
 console.log('PASS 24 rotated assemblies, reversed shafts, fan staging and isolation');
 for(const qty of [1,2,3])for(const kind of ['wet','cells','hybrid','dry','river','fire','gas','geo','rh']){
  model.cfg.qty=qty;
  const p=make(kind==='cells'?'wet':kind,0,0,1);
  if(kind==='cells')p.cells=true;
  const g=module9(p);
  checkPorts(p,g);
  const bounds=new T.Box3().setFromObject(g),[w,d,h]=dims(p);
  for(const mesh of g.children)assert(mesh.matrixWorld.elements.every(Number.isFinite)&&mesh.scale.toArray().every(x=>x>0),kind+' scale');
  assert(bounds.min.y>=-.01&&bounds.max.y<=h+.01&&bounds.min.x>=-w/2-.01&&bounds.max.x<=w/2+.01&&bounds.min.z>=-d/2-.01&&bounds.max.z<=d/2+.01,kind+' '+JSON.stringify(bounds));
  assert.equal(g.children.filter(c=>c.userData.fan).length,kind==='dry'?105:kind==='cells'||kind==='hybrid'?48:0);
  if(qty===1)console.log(kind,g.children.length)
 }
 for(const k of turbines)for(let n=0;n<=8;n++){
  const p=make(k,0,0,1);
  p.rows=Array.from({length:n},()=>[2000,910,900,500]);
  inspection={id:1,section:true};
  const g=module9(p);
  assert.equal(g.children.filter(m=>m.userData.rotorRow).length,(n||sampleRows(k))*(k==='lp'?2:1))
 }
 inspection=null;
 console.log('PASS 27 rotor arrangements and 27 heat / cooling layouts in four rotations');
 const reactor=make('atom',0,0,1);
 for(const q of [1,2,3]){
  model.cfg.qty=q;
  const g=module9(reactor),bounds=new T.Box3().setFromObject(g);
  for(const key of ['pwrDrum','pwrCrown','pwrHead','pwrEave'])assert(g.children.some(c=>c.geometry===section(key)),key);
  for(const o of g.children)assert(o.matrixWorld.elements.every(Number.isFinite));
  const [w,d,h]=dims(reactor);
  for(const r of [0,1,2,3]){
   const unit={...reactor,r};g.rotation.y=-r*Math.PI/2;
   const bb=new T.Box3().setFromObject(g),[W,D,H]=size(unit);
   assert(bb.min.x>=-W/2-.01&&bb.min.z>=-D/2-.01&&bb.min.y>=-.01&&bb.max.x<=W/2+.01&&bb.max.z<=D/2+.01&&bb.max.y<=H+.01,JSON.stringify(bb));
   for(const v of sockets(unit)){
    const expect=socketLoc(unit,v).sub(new V(unit.x,unit.y,unit.z));
    const tip=g.children.find(o=>o.position.clone().applyAxisAngle(up,-r*Math.PI/2).addScaledVector(direction(unit,v),o.scale.y*.5).distanceTo(expect)<.0001);
    assert(tip,'missing reactor coupling '+v.key+' at '+r)
   }
  }
  console.log('PWR',q,'trains',g.children.length,'pieces',bounds.getSize(new V()).toArray())
 }
 model=demo();
 function checkPorts(p,group){
  // The contact plane of every gasket must land on the saved centreline,
  // including rotations and off-axis branch connections.
  for(const v of sockets(p)){
   const face=group.children.find(o=>o.userData.nozzle===v.key);
   assert(face,p.k+' has no gasket for '+v.key);
   for(let r=0;r<4;r++){
    const q={...p,r},dir=direction(q,v);
    const centre=face.position.clone().applyAxisAngle(up,-r*Math.PI/2);
    centre.add(new V(q.x,q.y,q.z)).addScaledVector(dir,face.scale.y*.5);
    assert(centre.distanceTo(socketLoc(q,v))<.00001,p.k+' port '+v.key+' misses gasket at rotation '+r)
   }
  }
 }
 for(let q=1;q<=3;q++)for(const cut of [false,true])for(const y of [0,12])for(const k of ['hp','ip','lp','gen','cond','cw','pump','open','closed']){
  cutShell=cut;model.cfg.qty=q;
  const p=make(k,0,0,1,y),group=new T.Group();
  inspection=cut?{id:1,section:true}:null;plantEquipment(p,group);
  if(!cut&&isWaterEquipment(p))checkPorts(p,group);
  const bounds=new T.Box3().setFromObject(group),n=group.children.length;
  assert(n>40&&n<1100,k+' instance count '+n);
  for(const part of group.children){
   assert(part.matrixWorld.elements.every(Number.isFinite));
   assert(Object.values(finishColors).includes(part.material.color.getHex())||part.material.color.getHex()===ice||part.material.color.getHex()===iron||part.userData.pumpNumber&&[0x71838b,0x15bf9b,gold].includes(part.material.color.getHex()), k+' missing finish '+part.material.color.getHex().toString(16));
  }
  const tag=k+((k==='cond'||isWaterEquipment(p))&&cut?'_open':'');
  totals[tag]=n;
  if(q===1&&y===12&&(!cut||k==='cond'||isWaterEquipment(p)))console.log(tag,n,bounds.min.toArray().map(a=>a.toFixed(2)),bounds.max.toArray().map(a=>a.toFixed(2)));
  for(const v of sockets(p)){
   if(cut&&isWaterEquipment(p))continue;
   // In a rotor exhibition the steam chest and the exhaust hood are lifted off.
   if(cut&&turbines.includes(k)&&v.service!=='shaft')continue;
   if(cut&&k==='cond'&&v.service==='steam')continue;
   const pos=new V(v.x,v.y,v.z);
   assert(bounds.distanceToPoint(pos)<.17,tag+' port '+v.key+' outside bounds')
  }
 }
 inspection=null;
 for(const k of ['pump','cw'])for(let n=2;n<=6;n++){
  const p=make(k,0,0,1),group=new T.Group();
  p.bank={units:Array.from({length:n},(_,i)=>({mode:i%4,stages:i+1}))};
  plantEquipment(p,group);group.updateMatrixWorld();
  checkPorts(p,group);
  assert.deepEqual(group.children.filter(c=>c.userData.pumpNumber).map(c=>c.userData.pumpNumber),p.bank.units.map((_,i)=>i+1));
  assert(group.children.every(c=>c.matrixWorld.elements.every(Number.isFinite)&&c.scale.toArray().every(s=>s>0)));
  assert(group.children.length<1050)
 }
 for(let n=1;n<=40;n++){
  const p=make('pump',0,0,1),group=new T.Group();
  inspection={id:1,section:true};
  p.bank={units:[{mode:0,stages:n}]};plantEquipment(p,group);
  const discs=group.children.filter(m=>m.geometry===section('dish')&&m.material.color.getHex()===finishColors.bronze);
  assert.equal(discs.length,n)
 }
 console.log('PASS 40 impeller counts and gasket centres in all four rotations');
 console.log('PASS 108 geometry, coating and port cases plus 10 parallel pump arrangements');`
].join('\n');
new Function("T","assert",src)(T,assert);
