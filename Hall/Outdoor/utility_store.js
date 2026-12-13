// Alternating, checksummed generations. Never write into the assembly slots.
// Validate the payload even when the checksum matches.
function avHash(s){
 let v=2166136261;
 for(let i=0;i<s.length;i++)v=Math.imul(v^s.charCodeAt(i),16777619);
 return (v>>>0).toString(16)
}
function avValid(c){
 const int=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max;
 const num=n=>Number.isFinite(n)&&Math.abs(n)<1e13;
 return !!(c&&c.v===1&&int(c.storage,avBattery.max)&&int(c.release,2)&&typeof c.strict==='boolean'&&int(c.month,12)&&int(c.k,1)&&num(c.cash)&&int(c.offer,avOffers.length-1)&&
  Array.isArray(c.fleet)&&c.fleet.length===5&&c.fleet[0]&&c.fleet.every((u,i)=>u===null||
   (int(u.h,100)&&int(u.mode,2)&&typeof u.service==='boolean'&&validBay(u.b)&&u.b.parts.some(p=>p.k===avSites[i].src)))&&
  Array.isArray(c.lines)&&c.lines.length===2&&c.lines.every(v=>int(v,2))&&
  Array.isArray(c.ledger)&&c.ledger.length===c.month&&c.ledger.every((r,i)=>r.month===i&&int(r.offer,avOffers.length-1)&&
   ['sold','required','generated','charged','released','lineLoss','curtailed','revenue','penalty','spill','fuel','om','water','rent','service','bonus','margin','cash','cost','reliability'].every(k=>num(r[k]))&&
   Array.isArray(r.units)&&r.units.length===5&&r.units.every(u=>!u||[u.mw,u.mwh,u.days,u.health].every(num)))&&
  Array.isArray(c.journal)&&c.journal.every(e=>int(e.m,11)&&num(e.cost)&&typeof e.reason==='string'))
}
function avPack(c,g){
 if(!avValid(c))throw Error('Invalid career. Last checkpoint kept.');
 const data=JSON.stringify(c);
 return JSON.stringify({g,data,hash:avHash(g+'|'+data)})
}
function avUnpack(raw,slot){
 try{
  const {g,data,hash}=JSON.parse(raw);
  if(!Number.isSafeInteger(g)||g<1||typeof data!=='string'||hash!==avHash(g+'|'+data))return null;
  const c=JSON.parse(data);
  return avValid(c)?{g,c,slot}:null
 }catch{return null}
}
async function avRead(d){
 const raw=await Promise.all([d.readslot(5),d.readslot(6)]);
 const good=raw.map((s,i)=>avUnpack(s,5+i)).filter(Boolean).sort((a,b)=>b.g-a.g);
 return {...(good[0]||{g:0,slot:6,c:null}),damaged:good.length<raw.filter(Boolean).length}
}
async function avWrite(d,prev,c){
 const g=prev.g+1,slot=prev.slot===5?6:5,packet=avPack(c,g);
 if(!await d.writeslot(slot,packet)||await d.readslot(slot)!==packet)throw Error('Checkpoint failed. Check free space and try again. No changes committed.');
 return {c,slot,g,damaged:false}
}
