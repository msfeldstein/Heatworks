// Optional instrument channels. Sample every source from the same prior
// time slice before advancing any plant to avoid row order dependencies.
const dyPorts=['tx1','tx2','tx3','tx4','tx5','tx6','tx7','tx8'];
for(const [i,k] of dyPorts.entries())dyTags[k]=['TX'+(i+1),'%',0,100];
function dyPort(i,signal=['level','pressure','cond','rpm','net','feed','cwFlow','bus'][i]){
 const [,,lo,hi]=dyTags[signal];
 return {signal,source:0,tag:'TX'+(i+1),lo,hi,bias:0,scale:1,lag:0}
}
function dyPortValid(t,num){
 return t&&dySignal(t.signal)&&!dyPorts.includes(t.signal)&&
  Number.isSafeInteger(t.source)&&t.source>=0&&typeof t.tag==='string'&&/^[A-Za-z0-9 _./-]{1,12}$/.test(t.tag)&&t.tag.trim()&&
  num(t.lo,-100000,99999)&&num(t.hi,-99999,100000)&&t.hi>t.lo&&
  num(t.bias,-10000,10000)&&num(t.scale,.05,5)&&num(t.lag,0,300)
}
function dyInfo(u,key){
 const i=dyPorts.indexOf(key);
 if(i<0)return dyTags[key];
 const t=u.config.ports[i];
 return [t.tag,dyTags[t.signal][1],t.lo,t.hi]
}
function dyReadPorts(d,dt=0){
 for(const u of d.units){
  const missing=[];
  for(const [i,t] of u.config.ports.entries()){
   const k=dyPorts[i],z=u.ports[i]??={};
   const target=t.source?d.units.find(q=>q.id===t.source):u;
   const raw=target?.read[t.signal],lost=!Number.isFinite(raw);
   z.bad=lost;
   if(lost)missing.push(k);
   z.raw=lost?null:raw;
   if(!lost&&!z.frozen){
    z.drift=(z.drift||0)+(z.slope||0)*dt/60;
    const scaled=(z.raw+t.bias+z.drift)*t.scale;
    z.actual=clamp(scaled,t.lo,t.hi);
    z.value=dyLag(z.value??z.actual,z.actual,t.lag,dt)
   }
   u.read[k]=z.value??t.lo;
   dyAlarm(u,k,lost||z.frozen,lost?t.tag+' · source unavailable':t.tag+' · signal frozen');
   if(!dt&&u.samples.at(-1)?.time===u.time)Object.assign(u.samples.at(-1),u.read)
  }
  u.instrumentHold=missing.some(k=>Object.values(u.config.loops).some(p=>p.signal===k&&!p.manual)||
    u.config.rules.some(r=>r.enabled&&(r.tag===k||r.join&&r.join!=='none'&&r.other===k)))
 }
}
function dyResetPort(d,u,i){
 const k=dyPorts[i];
 u.ports[i]={};
 for(const sample of u.samples)delete sample[k];
 for(const [id,p] of Object.entries(u.config.loops))if(p.signal===k)u.loops[id]={pos:u.loops[id].pos};
 for(const [j,r] of u.config.rules.entries())if(r.tag===k||r.other===k)u.logic[j]=undefined;
 dyReadPorts(d,0)
}
function dyCompare(u,tag,op,limit,band,latched){
 const index=dyPorts.indexOf(tag);
 if(index>=0&&u.ports[index]?.bad)return false;
 return (u.read[tag]-limit)*(op==='gt'?1:-1)>(latched?-band:0)
}
function dyAuxCondition(r){
 return !r.join||r.join==='none'||(['and','or'].includes(r.join)&&dySignal(r.other)&&
  ['gt','lt'].includes(r.compare)&&Number.isFinite(r.threshold)&&r.threshold>=-10000&&r.threshold<=25000)
}
