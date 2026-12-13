const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=p=>fs.readFileSync(path.join(__dirname,p),'utf8');
const {arrangeProcess,pipeDrawing}=new Function(read('process-layout.js')+';return {arrangeProcess,pipeDrawing}')();
const samples=JSON.parse(read('../Saved/OutdoorQA/Trains.json'));
function verify(d){
 const start=performance.now();
 const pos=arrangeProcess(d),lines=pipeDrawing(d,pos);
 assert.equal(pos.size,d.nodes.length);
 assert.equal(new Set([...pos.values()].map(p=>p.x+','+p.y)).size,pos.size,'unique symbol cells');
 assert.equal(lines.length,d.edges.length);
 for(const e of d.edges){
  const pts=lines[e.i];
  for(const [id,[x,y]] of [[e.source,pts[0]],[e.target,pts.at(-1)]]){
   const p=pos.get(id);assert.equal(Math.abs(p.x-x),4);assert(Math.abs(p.y-y)<=3)
  }
  for(let i=1;i<pts.length;i++){
   const [x,y]=pts[i-1],[u,v]=pts[i];assert(x===u||y===v);
   for(const [id,p] of pos){
    if((id===e.source&&i===1)||(id===e.target&&i===pts.length-1))continue;
    assert(!(Math.min(x,u)<=p.x+6&&Math.max(x,u)>=p.x-6&&Math.min(y,v)<=p.y+8&&Math.max(y,v)>=p.y-8),'blocked route '+e.i+' at '+id)
   }
  }
 }
 console.log(d.name,d.nodes.length,'symbols',lines.length,'lines',Math.round(performance.now()-start),'ms')
}
samples.forEach(verify);
const custom={name:'Large custom train layout',qty:3,nodes:[],edges:[]};
function part(k){
 const id=custom.nodes.length+1;custom.nodes.push({k,id});return id
}
function link(a,b,s,o,i){
 custom.edges.push({i:custom.edges.length,service:s,source:a,target:b,out:o,input:i})
}
const source=part('fire'),sink=part('cond'),cw=part('cw'),tower=part('wet');
link(sink,tower,'warm','ret','hot');link(tower,cw,'cool','k','suc');link(cw,sink,'cool','del','c');
for(let j=0;j<3;j++){
 const expansion=[];
 let last=source,driver;
 for(let i=0;i<16;i++){
  const h=part(i<6?'hp':i<13?'ip':'lp');
  if(driver)link(driver,h,'shaft','R','L');driver=h;
  link(last,h,'steam',i?'s':'s'+j,'i');expansion.push(h);last=h;
  if(i<15&&i%2===0){const rh=part('rh');link(last,rh,'steam','s','i');last=rh}
 }
 link(last,sink,'steam','s','i'+j);link(driver,part('gen'),'shaft','R','drive');
 let water=sink;
 for(let i=0;i<12;i++){
  const hx=part(i===6?'open':'closed');link(water,hx,'water',i?'w':'w'+j,'f');
  link(expansion[14-i],hx,'tap','b','t');
  if(i&&i!==6)link(hx,water,'drain','d','h');
  water=hx
 }
 const pump=part('pump');link(water,pump,'water','w','f');link(pump,source,'water','w','f'+j)
}
verify(custom);
while(custom.nodes.length<160)part('closed');
verify(custom);
const broken=structuredClone(samples[0]);broken.name='Missing main pipe';broken.edges.shift();broken.edges.forEach((e,i)=>e.i=i);verify(broken);
