if(p.rotor&&turbines.includes(p.k)&&a){
  const base=frameBase(p),q=rtShape(base),t=p.rotor,N=q.pairs;
  const inlet=port('i'),exit=port('s'),rate=a.inlet/t.flows;
  for(const sign of t.flows===2?[-1,1]:[1])for(let strand=0;strand<7;strand++){
   const phi=(strand-3)*.4,tracePoints=[inlet,[inlet[0]+sign*.12,inlet[1]-.35,phi*.28]];
   for(let j=0;j<N;j++){
    const span=rtBlade(p,j).span*q.scale*.001;
    for(let i=0;i<5;i++){
     const x=sign*(q.left+q.space*(j+.2*i+.1));
     const radius=q.hub+span*(.72+.16*Math.sin(phi))+.029;
     const angle=phi+.085*Math.sin((i+.2)*Math.PI*.4);
     tracePoints.push([x,q.shaft+radius*Math.cos(angle),radius*Math.sin(angle)])
    }
   }
   const last=tracePoints.at(-1),end=sign*(q.left+q.arc+.34);
   tracePoints.push([end,last[1],last[2]]);
   if(exit[1]===0)tracePoints.push([end,q.shaft,q.tip*Math.sin(phi)],[end,.93,phi*.6]);
   else if(exit[2]<0)tracePoints.push([end,q.shaft+.27*phi,-q.radius*.77]);
   else tracePoints.push([end,q.height-.4,phi*.47]);
   tracePoints.push(exit);
   const smooth=soften(tracePoints);
   trace(steam,q.lp?.056:.041,rate,smooth);
   if(strand%2)trace(steam,q.lp?.33:.22,rate,smooth,4)
  }
  if(a.bleed>0){const out=port('b');trace(tap,.12,a.bleed,[[out[0],q.shaft,q.tip],[out[0],out[1],out[2]-.3],out])}
 }else 