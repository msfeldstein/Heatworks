// All user dimensions are physical. Frame normalization applies only to the render proxy.
const msLimits={shells:[1,6],length:[4,30],diam:[1400,6800],stages:[1,2],tubes:[50,12500],od:[16,54],capture:[0,100],drain:[40,600],foul:[0,90],source:[90,1000],steam:[0,1]};
function msValid(p){
 const t=p.msr;
 return t===undefined||p.k==='rh'&&!!t&&Object.entries(msLimits).every(([k,[a,b]])=>Number.isInteger(t[k])&&t[k]>=a&&t[k]<=b)
}
function msInitial(){
 const steam=model.parts.some(p=>p.k==='atom'&&p.variant!==4);
 return steam?{shells:2,length:13,diam:4300,stages:2,tubes:2600,od:28,capture:99,drain:290,foul:4,source:Math.max(90,Math.round(s(61)||273)),steam:1}:
 {shells:1,length:10,diam:3200,stages:1,tubes:1550,od:35,capture:0,drain:150,foul:4,source:760,steam:0}
}
function msShape(p){
 const t=p.msr,k=1/(p.fabrication||1),r=t.diam*.0005*k,l=t.length*k,step=2*r+1.16*k;
 const y=r+2.12*k,width=l+2.4*r+3.2*k,height=y+r+1.45*k,depth=step*t.shells+.8*k;
 return {k,r,l,step,y,width,depth,height,z:i=>(i-(t.shells-1)/2)*step}
}
function msArea(t){return Math.PI*.001*t.od*t.length*t.tubes*t.shells}
function msCost(p){
 const t=p.msr;
 return t?(175000*t.shells*(t.diam/3200)**1.5+msArea(t)*340+110000*t.shells*(t.stages-1)+90000*t.shells*(t.capture/100)**2):0
}
function msDrop(t,w,flow){
 const area=t.shells*Math.PI*(t.diam*.0005)**2*.48;
 const speed=flow*w.v/area,K=1.4+.74*t.stages+1.9*(t.capture*.01)**2;
 return {speed,dp:K*speed**2/(2*w.v*1e5)}
}
// March along equal enthalpy increments so latent evaporation at constant
// temperature and terminal superheating use their own driving differences.
function msDuty(t,w,m,drain,out,T){
 const {speed,dp}=msDrop(t,w,m),liquid=waterPH(w.p,game.lineWater(w.p,0,2,2)),forward=m-drain;
 const h0=(w.h*m-liquid.h*drain)/forward,heat=forward*(out.h-h0)*.001;
 const capacity=3*t.shells*Math.PI*(t.drain*.0005)**2/liquid.v,area=msArea(t);
 const u=(t.steam?1550:310)*(1-t.foul*.01),hot=t.steam?Math.min(T,t.source):t.source;
 const cross=t.tubes*(t.od*1.27)**2/(Math.PI*(t.diam/2)**2),zones=[];
 let needed=0;
 for(let i=0;i<t.stages;i++){
  const inlet=i/t.stages,exit=(i+1)/t.stages;
  let ua=0;
  for(let j=0;j<16;j++){
   const h=h0+(out.h-h0)*(inlet+(j+.5)/(16*t.stages));
   const delta=hot-waterPH(out.p,h).t;
   ua+=delta>0?heat*1e6/(delta*16*t.stages):Infinity
  }
  needed+=ua/u;
  zones.push({t:waterPH(out.p,h0+(out.h-h0)*exit).t,area:ua/u,heat:heat/t.stages})
 }
 const margin=hot-out.t;
 const fault=margin<=0?'Heating temperature must exceed the steam target.':
  cross>.60?'Tube bundle does not fit. Increase shell diameter or remove tubes.':
  drain>capacity?'Drain flooded. Increase drain bore or shell count.':
  speed>65?'Excessive separator velocity. Increase flow area.':
  needed>area?'Reheat area is too small. Add tubes, clean the bundle or lower the target.':'';
 return {m,drain,forward,w,out,h0,heat,dp,speed,capacity,area,u,hot,needed,margin,zones,fault}
}
function msRegister(r,fail){
 r.vessels=new Map();
 for(const [id,[b,type,i]]of r.assign){
  if(type!==3)continue;
  const p=find(id);
  if(!p.msr)continue;
  if(!game.reheatVessel(b,i,p.msr.capture*10,0)){fail('Cannot assign this reheater.',p);return false}
  r.vessels.set(id,{b,i,dp:0})
 }
 if(r.vessels.size)game.reheatSolve();
 return true
}
function msRate(r,fail){
 let error=0;
 for(const [id,last] of r.vessels){
  const {b,i}=last,p=find(id),t=p.msr,read=j=>game.reheatReading(b,i,j);
  const mass=s(4)*bm8(b,4,0,0),m=mass*(bm8(b,1,i,0)-bm8(b,1,i,2));
  const inlet=waterPH(read(1),read(2)),out=waterPH(read(4),read(5));
  const q=msDuty(t,inlet,m,mass*read(0),out,s(61));
  r.vessels.set(id,{b,i,...q});
  if(!(q.dp<inlet.p-.05)||!game.reheatVessel(b,i,10*t.capture,q.dp)){
   fail('Reheater choked. Increase shell count or diameter.',p);return -1
  }
  error=Math.max(error,Math.abs(q.dp-last.dp)/Math.max(.01,q.dp))
 }
 return error
}
// Retain pipe IDs and user routing when moving the standard drain to a new vessel.
function msChange(b,p,t){
 const g=b.processNet,unit=b.district?.focus||1;
 const n=g?.nodes.find(n=>n.unit===unit&&n.part===p.id);
 if(n&&!!t!==!!p.msr){
  const cold=b.links.find(l=>l[2]===p.id&&l[3]==='i'),hp=g.nodes.find(a=>a.unit===unit&&a.part===cold?.[0]);
  const legacy=b.parts.some(x=>x.k==='atom'&&x.variant!==4)&&b.parts.find(x=>x.id===cold?.[0])?.k==='hp';
  const dest=g.nodes.find(a=>a.unit===unit&&a.kind==='cond');
  const drains=o=>g.edges.filter(e=>e.a===o?.id&&e.port==='drain');
  if(t){
   if(hp?.separate&&legacy){
    hp.separate=false;for(const e of drains(hp))e.a=n.id
   }else if(dest&&!drains(n).length){
    Object.assign(pxEdge(g,n,dest,'drain'),{mm:520,count:2,u:0})
   }
   n.separate=true
  }else if(legacy&&hp){
   hp.separate=true;n.separate=false;for(const e of drains(n))e.a=hp.id
  }else{
   const remove=drains(n);g.edges=g.edges.filter(e=>!remove.includes(e));n.separate=false
  }
 }
 if(t)p.msr=t;else delete p.msr
}
function msDrain(p){
 const q=msShape(p);return {x:-q.l*.29,y:q.k*.67,z:q.depth/2}
}
