// Bridge methods within projection. Re-key every drive in a compact
// per-unit range so repeated equipment IDs cannot share a native shaft.
  poweredUnit(node,slot,plan,paths,trace){
   const bodies=[],omit=new Set(),motors=rotorPacket(node,plan,omit);
   collect(bodies,node,omit);
   const mapping=new Map(),id=key=>{
    if(!mapping.has(key))mapping.set(key,8000000+slot*1024+mapping.size);
    return mapping.get(key)
   };
   for(let j=0;j<motors.length;j+=18)motors[j+12]=id(motors[j+12]);
   for(let j=0;j<plan.rows.length;j+=6)plan.rows[j]=id(plan.rows[j]);
   for(let j=0;j<plan.sound.length;j+=7)if(plan.sound[j+4]>=0)plan.sound[j+4]=id(plan.sound[j+4]);
   for(let j=0;j<bodies.length;j+=12)if(bodies[j+1]===0x2d797e)bodies[j+1]=0x37c100+slot;
   const cooling=Array.from(plan.cooling);cooling[15]=1;
   return {slot,static:Float32Array.from(bodies),rotors:motors,rows:plan.rows,sound:plan.sound,cooling,paths,trace}
  },
  neighbors(list){
   const peers={motors:[],rows:[],sound:[],water:[],paths:[],trace:[]};
   if(list.length)peers.water=new Array(8*26).fill(0);
   for(const a of list){
    peers.motors=peers.motors.concat(a.rotors);
    peers.rows=peers.rows.concat(a.rows);
    peers.sound=peers.sound.concat(a.sound);
    peers.paths=peers.paths.concat(a.paths);
    peers.trace=peers.trace.concat(a.trace);
    for(let i=0;i<a.cooling.length;i++)peers.water[a.slot*26+i]=a.cooling[i]
   }
   if(list.length||projection.stationFx)send('peerCooling',peers.water);
   projection.stationFx=list.length?peers:null
  },
