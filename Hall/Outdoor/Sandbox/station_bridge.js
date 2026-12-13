bake(node){
   const out=[];collect(out,node);return Float32Array.from(out)
  },
  station(buffers){
   const total=buffers.reduce((n,b)=>n+b.length,0);
   let at=0;
   const joined=new Float32Array(total);
   for(const batch of buffers){joined.set(batch,at);at+=batch.length}
   // 16 MiB base64 cap. Retain full-size members first in very large yards.
   if(total<=12*260000)send('station',joined);
   else{
    const key=i=>Math.max(joined[i+9],joined[i+10],joined[i+11]);
    const pick=Array.from({length:total/12},(_,i)=>12*i).sort((a,b)=>key(b)-key(a));
    const trimmed=new Float32Array(12*260000);
    for(let i=0;i<260000;i++)trimmed.set(joined.subarray(pick[i],pick[i]+12),12*i);
    send('station',trimmed)
   }
  },
