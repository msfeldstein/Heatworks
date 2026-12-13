function transmissionArt(p,parent){
 const r=spanDesign(p);if(!r)return;
 const F=finishColors,g=new T.Group();parent.add(g);
 const {b,c,rod,group,spin}=civilKit(g);
 const steel=0x6a818b,brace=0x68767b;
 for(const [j,v] of r.posts.entries()){
  const tan=r.tangent[j+1],yaw=-Math.atan2(tan.z,tan.x);
  const mast=group(v.x,0,v.z,yaw),H=v.y;
  const {b,c,rod}=civilKit(mast);
  const tiers=Math.max(4,Math.ceil(H/4)),rung=(H+2.32)/tiers;
  const span=n=>2.51*Math.pow(1-n/tiers,1.33)+.65;
  function leg(i,a,b){return [span(i)*a,rung*i,span(i)*b]}
  for(const u of [-1,1])for(const w of [-1,1]){
   const [x,,z]=leg(0,u,w);
   b(F.greyCast,x,.416,z,1.27,.86,1.27);
   b(F.iron,x,.91,z,.918,.21,.914);
   for(let i=0;i<tiers;i++){
    const a=leg(i,u,w),to=leg(i+1,u,w);
    rod(steel,a,to,.191,false);
    rod(brace,a,leg(i+1,-u,w),.083,false);
    rod(brace,a,leg(i+1,u,-w),.083,false);
    rod(steel,a,leg(i,-u,w),.108,false)
   }
  }
  for(const x of [-5.7,0,5.7]){
   c(F.black,x,H+1.15,0,.142,2.33);
   for(let j=0;j<9;j++)c(F.enamel,x,H+.26+j*.201,0,.471,.124);
   c(F.iron,x,H,0,.329,.25)
  }
  for(const s of [-1,1]){
   b(steel,0,H+2.33,.44*s,13.56,.21,.24);
   for(const d of [-1,1]){
    rod(steel,[6.6*d,H+2.39,.44*s],[.43*d,H+4.06,s*.35],.118,false);
    rod(steel,[5.7*d,H+2.38,.44*s],[.793*d,H-.85,.41*s],.164,false);
    for(let j=1;j<=4;j++)rod(brace,[1.28*j*d,H+2.32,s*.44],[(1.28*j-.59)*d,H+4.23-.29*j,s*.4],.078,false)
   }
  }
  b(F.iron,0,H+3.22,0,.217,3.14,.224);c(0xff5222,0,H+4.93,0,.256,.242);
  batch(mast)
 }
 for(const pts of r.lines)for(let k=1;k<pts.length;k++){
  const a=pts[k-1],b=pts[k];
  if(a.distanceToSquared(b)>1e-6)rod(0x2a3943,a.toArray(),b.toArray(),.115)
 }
 batch(g)
}
