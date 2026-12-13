try{
 replace(demo());$('unitY').click();
 await snap(62);
 const durations=(v)=>[.5,.95,.99].map(q=>v.slice().sort((a,b)=>a-b)[Math.floor((v.length-1)*q)].toFixed(2)).join('/');
 const ms=[],redraw=[],frames=[];
 const tick=()=>new Promise(r=>requestAnimationFrame(t=>r(t)));
 for(let i=0;i<25;i++){
  const start=performance.now();solution=calculate();ms.push(performance.now()-start);
  const a=performance.now();drawPlant();redraw.push(performance.now()-a);
  await tick()
 }
 let t=await tick();
 for(let i=0;i<150;i++){
  angle+=.006;applyCamera();const next=await tick();frames.push(next-t);t=next
 }
 log('STUDIO timing',durations(ms),durations(redraw),durations(frames));
 log('STUDIO DONE')
}catch(e){console.error('OUTDOOR fail studio '+e.message+' '+e.stack)}
return;
