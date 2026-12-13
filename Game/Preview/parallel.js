const size8=642,letters8='ABC',bm8=game.branchMetric;
const count8=()=>bm8(0,4,4,0);
const data8=b=>Array.from({length:size8},(_,i)=>game.branchGet(b,i));
const branches8=()=>Array.from({length:count8()},(_,i)=>i);
const extra8=()=>branches8().slice(1).map(b=>[Math.round(100*bm8(b,4,0,0)),data8(b)]);
function load8(o){
 const valid=data=>Array.isArray(data)&&[114,size8].includes(data.length)&&data.every(x=>Number.isInteger(x)&&x>=0&&x<=160000);
 if(o.train!=null&&!valid(o.train))return false;
 const extra=o.train==null?[]:(o.extra??[]);
 if(!Array.isArray(extra)||extra.length>2||!extra.every(u=>Array.isArray(u)&&u.length===2&&Number.isInteger(u[0])&&u[0]>0&&u[0]<100&&valid(u[1])))return false;
 for(let i=0;i<size8;i++)game.planPut(i,o.train?.[i]??0);
 for(let b=1;b<3;b++){
  const [share,arr]=extra[b-1]||[0,[]];
  game.splitPut(b,share);
  for(let i=0;i<(share?size8:2);i++)game.branchPut(b,i,arr[i]??0);
 }
 return true
}
function decode8(a,share=0){
 const blocks=(n,offset)=>Array.from({length:n},(_,i)=>a.slice(offset+4*i,offset+4*i+4));
 return {share,t:blocks(a[0],2),h:blocks(a[1],66),blades:Array.from({length:a[0]},(_,i)=>blocks(a[114+33*i],115+i*33))}
}
function init8(u){
 return {share:u.share||0,t:u.t,h:u.h,blades:u.blades||u.t.map(()=>[])}
}
function validTrain8(a){
 const valid=(rows,max,limits)=>Array.isArray(rows)&&rows.length<=max&&rows.every(r=>Array.isArray(r)&&r.length===4&&r.every((x,i)=>Number.isInteger(x)&&x>=limits[i][0]&&x<=limits[i][1]));
 return valid(a?.t,16,[[0,160000],[1,1000],[0,750],[1,3]])&&a.t.length&&valid(a.h,12,[[0,a.t.length],[0,1],[0,800],[0,a.h.length]])&&
  (!a.blades||Array.isArray(a.blades)&&a.blades.length===a.t.length&&a.blades.every(b=>valid(b,8,[[0,160000],[1,1000],[1,1000],[0,1000]])))
}
function validEntry8(a){
 return typeof a?.name==='string'&&a.name.length<=36&&validTrain8(a)&&(!a.parallel||Array.isArray(a.parallel)&&a.parallel.length<=2&&a.parallel.every(u=>validTrain8(u)&&Number.isInteger(u.share)&&u.share>0&&u.share<100))
}
const total8=k=>branches8().reduce((x,b)=>x+game.branchGet(b,k),0);
function locate8(k,i){
 for(const b of branches8()){
  const len=game.branchGet(b,k);
  if(i<len)return [b,i];
  i-=len
 }
 return [0,-1]
}
function heaterField8(i,j){
 const [b,h]=locate8(1,i);
 return game.branchGet(b,66+4*h+j)
}
function outlet8(i){
 const [b,h]=locate8(1,i),tap=game.branchGet(b,66+4*h);
 let offset=0;
 for(let j=0;j<b;j++)offset+=game.branchGet(j,0);
 return tap?tap-1+offset:-1
}
function branchBar8(units,active,bad){
 const tabs=units.map((u,b)=>{
  const f=bm8(b,4,0,0),name='Train '+letters8[b];
  return '<div class="branch8 '+(b===active?'chosen8':'')+'"><button data-unit="'+b+'">'+name+'<span>'+(bad?'—':fixed(f*s(4),1)+' kg/s · '+fixed(bm8(b,4,1,0)*s(4)*f/1000,2)+' MW shaft')+'</span></button>'+
   (b?'<label><input aria-label="'+name+' share" type="number" required min="1" max="99" data-share="'+b+'" value="'+u.share+'"> %</label>':'<b id="rest8">'+Math.round(100*f)+'%</b>')+'</div>'
 }).join('');
 return '<div id="branch8">'+tabs+'<div class="group"><button id="add8" '+(units.length>=3?'disabled':'')+'>+ Parallel train</button>'+(active?'<button id="drop8">Remove '+letters8[active]+'</button>':'')+'</div></div>'
}
function hardware8(bad){
 if(bad)return 'Repair the train to estimate hardware.';
 return '<span>'+ (project()?'New build':'Retrofit')+' · hardware change</span> Turbine & rows <b>'+money(s(90))+'</b> &nbsp; Reheat <b>'+money(s(91))+'</b> &nbsp; O&M <b>'+money(s(92))+'/yr</b> &nbsp; Capital recovery <b>'+money(s(96)*recovery)+'/yr</b>'
}
function bladePanel8(d,k,b,bad,number){
 if(k<0||k>=d.t.length)return '';
 const rows=d.blades[k],mass=bm8(b,1,k,0)*bm8(b,4,0,0)*s(4);
 const rowHTML=rows.map(([p,nozzle,wheel,r],j)=>{
  const input=(c,v,lo,hi,step,title)=>number('r'+j+'-'+c,v,lo,hi,step,title);
  const q=c=>bm8(b,5,k*8+j,c),fmt=(c,x=1)=>bad?'—':fixed(q(c)*x,2);
  return '<tr><th>S'+(j+1)+'</th><td>'+input(1,nozzle/10,.1,100,.1,'Stator efficiency')+'</td><td>'+fmt(1)+'</td><td>'+fmt(3)+'</td><th>R'+(j+1)+'</th><td>'+input(2,wheel/10,.1,100,.1,'Rotor efficiency')+'</td><td>'+input(3,r/10,0,100,.1,'Reaction')+'</td><td>'+(j===rows.length-1?(k===d.t.length-1?s(15)/100:d.t[k][0]/1000)+' auto':input(0,p/1000,.05,160,.001,'Rotor exit pressure'))+'</td><td>'+fmt(4)+'</td><td>'+fmt(2,mass/1000)+'</td><td><button data-cut="'+j+'" title="Remove stage">×</button></td></tr>'
 }).join('');
 const sketch=rows.map((a,j)=>'<g transform="translate('+(16+90*j)+' 0)"><path d="M1 5Q1 25 25 34Q10 17 9 5Z" fill="#82caff"/><path d="M48 5Q48 25 25 34Q38 17 40 5Z" fill="#6fe2bc"/><text x="11" y="48">S'+(j+1)+'</text><text x="40" y="48">R'+(j+1)+'</text><path d="M52 21h24l-5 -4m5 4l-5 4" fill="none" stroke="#8aaab5"/></g>').join('');
 return '<div id="blades8"><div class="row"><h2>Train '+letters8[b]+' / T'+(k+1)+' · Blade rows</h2><div class="group"><button id="pair8" '+(rows.length>=8?'disabled':'')+'>+ Stator & rotor</button><button id="clear8">Use section η</button><button id="close8">Done</button></div></div>'+
 '<div class="sub7">Add up to 8 pairs. Each stator converts steam energy to jet speed. Its rotor supplies shaft power. Row efficiencies replace the section setting. Losses in kJ/kg.</div>'+
 (rows.length?'<svg height="52" width="'+(rows.length*90+10)+'" aria-label="Stators and rotors in flow order">'+sketch+'</svg><table><thead><tr><th>Fixed</th><th>η · %</th><th>Jet m/s</th><th>Loss</th><th>Wheel</th><th>η · %</th><th>Reaction %</th><th>Out · bar</th><th>Loss</th><th>MW</th><th></th></tr></thead><tbody>'+rowHTML+'</tbody></table>':'<p>Section efficiency applies until a pair is added.</p>')+'</div>'
}
