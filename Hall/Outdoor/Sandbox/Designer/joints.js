function jointMeshes(group,r){
 const cuts=spoolLayout(r);if(!cuts.length)return;
 group.userData.spools=spoolGeometry(r,cuts);
 for(const j of cuts){
  const {p,dir,kind,mm,end,clear}=j,M=mill;
  const before=resizedSection(r.run,mm).diameter,after=resizedSection(r.run,end).diameter,D=Math.max(before,after);
  const ink=clear?M.iron:0xf67548;
  const band=(offset,diam,width,col)=>barrel(group,p,dir,diam,width,col,offset);
  if(kind===0){band(0,D*1.052,Math.max(.036,.04*D),ink);continue}
  if(kind===1){
   band(0,D*1.24,.044,M.seal);
   for(const side of [-1,1])band(side*.075,D*1.36,.1,ink);
   const mount=siteFrame(group,p,dir),n=Math.min(26,Math.max(8,Math.ceil(D*18)));
   for(let i=0;i<n;i++){
    const t=i*Math.PI*2/n;
    cy(M.silver,0,.605*D*Math.cos(t),.605*D*Math.sin(t),Math.min(.08,D*.077),.31,mount).rotation.z=Math.PI/2
   }
  }else if(kind===2){
   for(let i=-5;i<=5;i++)band(i*j.half*.17,D*(i%2?1.19:1.08),j.half*.18,i%2?M.silver:ink);
   for(const sign of [-1,1])band(sign*j.half,D*1.29,.099,M.plate)
  }else if(kind===3){
   const span=j.half*2;
   // Taper on the smaller side so that the installed larger barrel never
   // covers the transition. Terminate with a contrasting weld bead.
   for(let t=0;t<12;t++){
    const q=(t+.5)/12;
    band((before>=after?q:q-1)*span,(before+(after-before)*q)*1.012,span/11.96,clear?M.silver:ink)
   }
   band(0,D*1.07,.065,ink)
  }else{
   band(0,D*1.1,.235,ink);
   const foot=kind===5?p.y+Math.max(2,D*1.3):Math.min(0,p.y-1);
   const top=kind===5?foot:p.y;
   const root=siteFrame(group,p,dir);
   for(const side of [-1,1]){
    const anchor=side*D*.59;
    box(M.plate,0,(foot-p.y)*.5,anchor,.08,Math.abs(foot-p.y),.075,root)
   }
   box(M.iron,0,foot-p.y,0,.42,.15,D*1.6,root);
   box(M.plate,0,0,0,.24,.11,D*1.31,root)
  }
 }
}