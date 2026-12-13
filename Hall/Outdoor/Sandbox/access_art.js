// Clear-span steelwork. Braced bents, landing stringers, kick plates and
// handrail openings use the same endpoints as the walkable surface graph.
function buildRaised(owner,works){
 const joins=accessJoins(works);
 const simple=works.reduce((sum,v)=>sum+v.bays*(v.rows+1)+v.count/3,0)>330;
 for(const work of works)steelBridge(owner,work,joins.cuts.get(work.i),simple)
}
function steelBridge(owner,v,cuts,simple){
 const {iron,silver,darkClad,joint,lag,blue,zinc,safety,greyCast,tide}=finishColors;
 const root=new T.Group();root.position.set(v.x,0,v.z);root.rotation.y=-Math.atan2(v.uz,v.ux);owner.add(root);
 const {b,c,rod}=civilKit(root);
 const rail=[0xebb837,silver,0xf0b849,0xe7c748][v.skin],post=[iron,zinc,tide,blue][v.skin];
 const plate=v.skin===3?0x70adbb:0x70adba;
 const L=v.len*.5,D=v.span*.5;
 const steps=v.stair?accessSteps(v):[],height=u=>accessLevel(v,u,steps);
 const run=(x,y,z,X,Y,Z,t,co=post,round=false)=>rod(co,[x,y,z],[X,Y,Z],t,round);
 // Rolled section detail is concentrated at the walking plane.
 function joist(a,h0,d,H,z,width=.201){
  if(simple){run(a,h0,z,d,H,z,width,post);return}
  const pitch=Math.atan2(H-h0,d-a),length=Math.hypot(H-h0,d-a);
  for(const dy of [-.129,.129]){
   const beam=b(post,(a+d)/2,(h0+H)*.5+dy,z,length,.031,width);
   beam.rotation.z=pitch
  }
  b(post,(a+d)/2,(h0+H)*.5,z,length,.258,.039).rotation.z=pitch
 }
 function support(x,z,h){
  if(h<.295)return;
  b(greyCast,x,.152,z,.72,.331,.743);
  b(iron,x,.342,z,.483,.062,.521);
  b(post,x,(h+.36)/2,z,.213,Math.max(.14,h-.339),.215);
  if(!simple&&v.bays*v.rows<50)for(const sign of [-1,1])for(const f of [-1,1]){
   c(silver,x+.162*f,.391,z+.183*sign,.041,.093)
  }
 }
 function railing(a,d,z,H0,H1,across=false){
  if(d-a<.085)return;
  const p=(u,y)=>across?[z,y,u]:[u,y,z];
  for(const [dy,width] of [[.584,.045],[1.114,.059]]){
   rod(rail,p(a,H0+dy),p(d,H1+dy),width,!simple)
  }
  if(!v.stair){
   const where=p((a+d)/2,H0+.087);
   b(post,...where,across?.065:d-a,.174,across?d-a:.065)
  }
  const n=Math.max(1,Math.ceil((d-a)/(simple?3:1.835)));
  for(let i=0;i<=n;i++){
   const pt=p(a+(d-a)*i/n,H0+(H1-H0)*i/n+.504);
   b(rail,...pt,.046,1.204,.05);
   if(!simple)b(post,pt[0],pt[1]-.404,pt[2],.09,.248,.093)
  }
 }
 function bend(x,h){
  for(let j=0;j<=v.rows;j++){
   const z=(j/v.rows-.5)*(v.span-.239);
   support(x,z,h+(v.rack?(v.rails-1)*2.5+.178:-.148));
   if(h>2.3){
    for(const s of [-1,1]){
     if(j===0&&s<0||j===v.rows&&s>0)continue;
     run(x,h-1.627,z,x,h-.17,z+s*Math.min(1.317,D/v.rows),.098)
    }
   }
  }
  for(let j=0;j<(v.rack?v.rails:1);j++){
   // Beam top coincides with the nominal rack level. Saddles on a
   // selected line add their own seat and insulation thickness.
   const h0=h+j*2.5;
   if(h0<.25)continue;
   b(post,x,h0-(v.rack?.164:.291),0,.212,.324,v.span+.067);
   if(!simple)b(zinc,x,h0-(v.rack?.014:.148),0,.28,.034,v.span+.092);
   if(v.rack)for(const sign of [-1,1])b(post,x,h0+.131,sign*(D-.103),.162,.36,.161)
  }
 }
 if(v.stair){
  for(const f of steps){
   const span=f.end-f.x;
   if(!f.n){
    b(plate,(f.end+f.x)*.5,f.h-.035,0,span,.07,v.span);
    bend(f.x+span/2,f.h)
   }else for(let j=0;j<f.n;j++){
    const h=f.a+(f.h-f.a)*(j+(v.rise>=0?1:0))/f.n;
    const x=f.x+(j+.5)*v.tread;
    b(plate,x,h-.033,0,v.tread+.023,.066,v.span);
    b(rail,x-.5*v.tread*Math.sign(v.rise),h-.036,0,.055,.083,v.span+.024)
   }
   for(const s of [-1,1]){
    joist(f.x,f.a-.13,f.end,f.h-.13,s*(D-.058),.117);
    if(v.rails===0||v.rails===(s===1?1:2))railing(f.x,f.end,s*D,f.a,f.h)
   }
  }
  bend(v.rise>0?L-.172:-L+.172,Math.max(v.low,v.h));
  batch(root);return
 }
 const tiers=v.rack?v.rails:1;
 const bay=(v.len-.302)/v.bays;
 for(let j=0;j<=v.bays;j++)bend((j-v.bays*.5)*bay,v.h);
 for(let j=0;j<tiers;j++)for(let n=0;n<=v.rows;n++){
  const z=(n/v.rows-.5)*(v.span-.14),h=v.h+j*2.5;
  joist(-L,h-.189,L,h-.189,z);
  if(v.h>3.7&&(n===0||n===v.rows)&&j===0){
   for(let k=0;k<v.bays;k++){
    const u=(k-v.bays*.5)*bay;
    if(k%3===0&&v.rack){
     for(const t of [-1,1])run(u,t>0?.58:h-.48,z,u+bay,t>0?h-.48:.58,z,.112)
    }else for(const t of [-1,1]){
     const x=t===1?u:u+bay;
     run(x,h-1.779,z,x+t*Math.min(1.33,bay*.39),h-.22,z,.112)
    }
   }
  }
 }
 if(!v.rack){
  b(plate,0,v.h-.046,0,v.len,.092,v.span);
  for(const s of [-1,1]){
   if(!v.rails||v.rails===(v.deck?1:s>0?1:2))for(const [a,d] of accessIntervals(v.len,2*s,cuts))railing(a,d,s*D,v.h,v.h);
   if(v.deck&&(!v.rails||v.rails===2))for(const [a,d] of accessIntervals(v.span,s,cuts))railing(a,d,s*L,v.h,v.h,true)
  }
  for(let j=0;j<v.bays;j++){
   const x=(j+.5-v.bays*.5)*bay;
   if(!simple)b(iron,x,v.h-.154,0,.126,.187,v.span);
   if(j%2===1){
    b(iron,x,v.h-.359,D-.42,.641,.196,.263);
    b(0xffefc4,x,v.h-.474,D-.42,.567,.056,.222)
   }
  }
 }
 batch(root)
}
