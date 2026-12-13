// Components of the optional switchyard. Terminations share one coordinate
// source with the one-line, AC loss estimates, selection and cable geometry.
function yardPowerEquipment(p,g){
 const F=finishColors,e=powerSpec(p),[w,d,h]=gridSize(p);
 const {plinth,ashClad,zinc,lag,blue,tube,silver,greyCast,ivory,safety,gen,bronze,black,iron,joint,enamel}=F;
 const {b,c,spin,rod,pipe,chiller,group,mark,lamp,louvre,rail,signage}=civilKit(g);
 const detail=model.parts.length<65||!!inspection;
 const por=0x7e533e;
 function insulator(x,y,z,l,D=.31,porcelain=por){
  c(iron,x,y+.089,z,D*1.5,.18);
  c(porcelain,x,y+l*.49,z,D*.676,l*.93);
  const n=detail?Math.ceil(l/.169):7;
  for(let j=0;j<n;j++){
   const yy=y+.177+(l-.344)*(j+.5)/n;
   c(porcelain,x,yy,z,D*(j%2?.95:1.13),Math.min(.098,l/n*.46))
  }
  c(iron,x,y+l-.112,z,D*1.16,.194);
  c(silver,x,y+l,z,D*.764,.152)
 }
 function truss(x,y,z,height,width=.66){
  const r=width*.5;
  for(let i of [-r,r])for(const j of [-r,r])b(zinc,x+i,y+height/2,z+j,.096,height,.096);
  const steps=Math.ceil(height/1.66);
  for(let k=0;k<steps;k++){
   const base=y+height*k/steps,top=base+height/steps;
   for(const side of [-1,1]){
    rod(iron,[x-r,base,z+r*side],[x+r,top,z+r*side],.052,false);
    rod(iron,[x+r,base,z+r*side],[x-r,top,z+r*side],.052,false);
    rod(iron,[x+r*side,base,z-r],[x+r*side,top,z+r],.053,false);
    rod(iron,[x+r*side,base,z+r],[x+r*side,top,z-r],.053,false)
   }
  }
  b(greyCast,x,.41,z,width+.57,.61,width+.57);
  b(black,x,.737,z,width+.32,.132,width+.32)
 }
 function bridge(x,y,z,len){
  for(const a of [-1,1])for(const b0 of [-1,1])b(zinc,x+.32*a,y+b0*.48,z,.107,.124,len);
  const count=Math.ceil(len/1.49);
  for(let i=0;i<count;i++){
   const za=z+(i/count-.5)*len,zb=za+len/count;
   for(const a of [-1,1])rod(zinc,[x+.32*a,y+(i%2?.48:-.48),za],[x+.32*a,y+(i%2?-.48:.48),zb],.077,false)
  }
 }
 function feeder(a,m,b0,dia=.093){
  let v=a;
  for(let j=1;j<=9;j++){
   const t=j/9,s=1-t;
   const q=v.map((_,i)=>a[i]*s*s+2*t*s*m[i]+t*t*b0[i]);
   rod(black,v,q,dia);v=q
  }
 }
 function post(x,y,z,height){
  b(iron,x,height*.5+y,z,.18,height,.18);
  b(greyCast,x,.338,z,.61,.49,.63);
  b(black,x,y+height,z,.52,.112,.49)
 }
 if(p.k==='gsu'){
  const pitch=8.2,rc=e.mva>600?1.106:e.mva<180?.887:1,D=d*.5-.36;
  // Curb, containment grate and a paired foundation for each transformer.
  b(iron,0,.194,0,10.59,.191,d-.79);
  for(const side of [-1,1]){
   b(ashClad,0,.344,D*side,10.92,.409,.24);
   b(greyCast,5.34*side,.344,0,.23,.41,d-.54);
   truss(6.39*side,.68,D*side*.922,8.68,.59);
   bridge(6.39*side,9.31,0,d-.71)
  }
  for(let i=0;i<e.count;i++){
   const z=(i-(e.count-1)/2)*pitch,energized=i<Math.max(0,e.count-e.off);
   const skin=energized?F.tide:iron;
   if(i>0)b(greyCast,0,3.33,z-pitch*.5,10.34,6.5,.24);
   for(const sign of [-1,1]){
    b(black,sign*1.73,.51,z,.62,.55,6.01);
    b(zinc,sign*1.73,.82,z,.69,.113,6.08)
   }
   const ht=3.97*rc;
   b(skin,0,.892+ht*.5,z,4.95*rc,ht,5.83);
   for(const y of [.941,ht+.749,ht+.889])b(iron,0,y,z,5.36*rc,.14,6.19);
   b(lag,0,ht+1.017,z,5.28*rc,.152,6.07);
   for(let j=0;j<8;j++){
    const along=z-2.7+j*.77;
    for(const s of [-1,1]){
     b(zinc,2.54*rc*s,ht*.5+.88,along,.19*rc,ht,.116);
     if(detail)spin('nut',black,2.553*rc*s,ht+1.119,along,.089,.091)
    }
   }
   spin('machineCan',lag,-1.1,ht+1.82,z-2.13,.98,4.61).rotation.z=Math.PI/2;
   for(const s of [-1,1])spin('trimBand',zinc,-1.1+s*1.72,ht+1.82,z-2.13,1.033,.156).rotation.z=Math.PI/2;
   pipe(iron,[[1.33,ht+1.81,z-2.13],[2.02,ht+1.81,z-2.13],[2.02,ht+.82,z-2.13]],.183);
   for(const s of [-1,1]){
    const xx=s*3.614*rc;
    for(let j=0;j<3;j++){
     const zz=z+1.945*(j-1);
     b(black,xx,ht*.5+.952,zz,1.08,ht-.5,1.74);
     for(const y of [1.35,ht+.59])rod(zinc,[s*2,y,zz],[xx+s*.52,y,zz],.18);
     const count=detail?16:6;
     for(let a=0;a<count;a++)b(zinc,xx,ht*.5+.98,zz+(a/(count-1)-.5)*1.658,1.385,ht-.6,.061);
     for(const y of [1.292,ht+.682])b(iron,xx,y,zz,1.46,.17,1.78);
     // Vertical-axis fan and a fixed guard above each radiator bank.
     const y=ht+.99;
     c(joint,xx,y-.17,zz,1.359,.124);spin('lockRing',iron,xx,y,zz,1.442,.268);
     if(detail)for(let f=0;f<5;f++){
      const a=f*2*Math.PI/5;
      const rotor=b(silver,xx+Math.sin(a)*.318,y,zz+.318*Math.cos(a),.218,.049,.513);
      rotor.rotation.y=a;rotor.rotateZ(.22);
      moving(rotor,p,2*i+(s>0?1:0),2,[xx,y,zz])
     }
     c(skin,xx,y+.048,zz,.284,.196);
     for(let f=-2;f<=2;f++)b(black,xx,y+.153,zz+f*.204,Math.sqrt(.44-f*f*.0416)*2,.039,.031)
    }
   }
   for(let j=-1;j<=1;j++){
    const y=ht+1.133,zz=z+j*1.49+.389;
    for(const s of [-1,1]){
     const xx=s*1.52*rc,hh=s>0?2.9:1.332;
     insulator(xx,y,zz,hh,s>0?.427:.353,s>0?por:ivory);
     const tx=s*6.39,ty=s>0?9:6.25,zt=(s>0?2.29:1.72)*j;
     feeder([xx,y+hh,zz],[tx*.69,Math.max(ty,y+hh)+.82,zz],[tx,ty,zt]);
     b(zinc,tx,ty,zt,.3,.27,.38)
    }
   }
   b(iron,-.67,2.19,z+3.174,1.32,2.36,.369);
   b(lag,-.67,2.19,z+3.379,1.159,2.18,.071);
   for(const s of [-1,1])b(energized?lamp:safety,-.67+.176*s,2.76,z+3.43,.1,.124,.077);
   b(black,-.67,2.39,z+3.445,.628,.277,.063)
  }
  for(let j=-1;j<=1;j++){
   for(const side of [-1,1]){
    const z=(side>0?2.29:1.72)*j,x=side*6.39,h=side>0?9:6.25;
    if(h<8.99)rod(iron,[x,h,z],[x,9,z],.112);
    c(zinc,x,h,z,.48,.249)
   }
  }
  if(detail){post(.56,0,d/2-.33,2.35);signage(.56,2.38,d/2-.25,p.id,.35)}
 }


 if(p.k==='bay'){
  const spans=[-6.65,9.82];
  for(const x of spans){
   for(const z of [-8,8]){
    truss(x,.49,z,14.9,.861);
    c(zinc,x,15.91,z,.132,1.84);c(0xff5222,x,16.87,z,.168,.194)
   }
   bridge(x,15.06,0,16.92)
  }
  for(let j=-1;j<=1;j++){
   const z=j*3.5;
   for(const x of spans){
    insulator(x,13.77,z,.87,.35);
    rod(silver,[x,13.75,z-.26],[x,13.75,z+.26],.099)
   }
   for(let n=0;n<3;n++){
    const x=-4.5+n*5.26;
    post(x,.47,z,2.14);
    spin('machineCan',zinc,x,3,z,1.19,1.39);
    insulator(x,3.57,z,2.47,.509);
    spin('lockRing',silver,x,6.04,z,.88,.161);
    b(black,x,6.28,z,.619,.278,.36);
    if(n>0){
     const start=x-5.26;
     const open=n===2&&!e.closed;
     const arm=rod(open?safety:silver,[start,6.28,z],[open?start+3.78:x,open?9.43:6.28,z],.166);
     b(iron,x,5.88,z,.572,.165,.28)
    }
   }
   feeder([-6.65,13.8,z],[-5.34,8.72,z],[-4.5,6.31,z],.122);
   feeder([6.02,6.31,z],[9.43,7.56,z],[9.82,13.8,z],.122);
   for(const x of [-8.93,8.87]){
    post(x,.41,z,2.54);insulator(x,3.06,z,3.1,.315,ivory);
    feeder([x,6.16,z],[x,7.12,z],[x>0?6.02:-4.5,6.33,z],.062)
   }
   if(e.paths>1){
    const zz=z*.86-8.65;
    post(-1.96,.47,zz,2.16);insulator(-1.96,2.63,zz,3.5,.392);
    feeder([-6.65,13.8,z],[-5.01,7.31,zz],[-1.96,6.14,zz]);
    feeder([-1.96,6.14,zz],[8.48,7.71,zz],[9.82,13.8,z])
   }
  }
  for(const side of [-1,1]){
   b(greyCast,2.2,.209,side*12.39,16,.18,1.66);
   for(let i=0;i<8;i++)b(iron,(i-3.5)*2+2.2,.314,side*12.39,.016,.04,1.65)
  }
  b(ashClad,0,1.546,9,7.8,2.78,3.47);b(iron,0,2.975,9,8.2,.267,3.8);
  for(let i=-3;i<=3;i++){
   b(black,i,1.467,10.76,.948,2.47,.11);b(lag,i,1.467,10.844,.857,2.39,.103);
   b(e.closed?lamp:safety,i,2.226,10.934,.432,.124,.13)
  }
  signage(4.91,1.73,10.76,p.id,.47);
  post(4.91,.14,10.72,1.68)
 }
 if(p.k==='bess'){
  const lay=storageLayout(p),{packs,columns,rows}=lay;
  for(let j=0;j<packs;j++){
   const x=5.02+((j%columns)-(columns-1)*.5)*8.45;
   const z=(Math.floor(j/columns)-(rows-1)*.5)*4.35;
   b(iron,x,.398,z,6.044,.37,2.395);
   b(F.chalkSkin,x,1.954,z,6.1,2.8,2.48);
   b(zinc,x,3.41,z,6.23,.135,2.52);
   for(const s of [-1,1]){
    b(black,x+2.982*s,1.963,z,.154,2.89,2.552);
    b(blue,x,3.232,z+s*1.26,6,.183,.073);
    if(detail||j%columns===0){
     for(let f=-2;f<=2;f++){
      const u=x+1.154*f;
      b(F.cloudSkin,u,1.83,z+1.26*s,1.11,2.44,.074);
      b(black,u+.381,1.84,z+1.332*s,.051,.421,.074);
      b(mark,u-.226,2.36,z+1.316*s,.21,.184,.042)
     }
    }
   }
   if(detail&&packs<=64)louvre(x+3.13,1.87,z,1.91,1.92,Math.PI*.5);
   else b(zinc,x+3.086,1.821,z,.1,1.934,2.04);
   b(black,x-3.31,1.813,z,.45,2.32,1.51);
   b(ashClad,x-3.49,1.792,z,.21,2.117,1.357)
  }
  const left=-w*.5+4.55;
  for(let j=0;j<Math.max(1,Math.ceil(rows/3));j++){
   const z=clamp(-d*.5+6.83+j*11.8,-d*.5+4.15,d*.5-4.15);
   b(plinth,left,.319,z,5.05,.389,7.97);b(blue,left,1.718,z,3.95,2.56,6.74);
   b(black,left,3.119,z,4.36,.239,7.15);
   for(const s of [-1,1])louvre(left,1.854,z+s*3.42,3.22,1.77,s===1?0:Math.PI);
   for(let i=-1;i<=1;i++)b(zinc,left-2.04,1.81,z+i*2.13,.145,2.06,1.97)
  }
  b(zinc,-w*.5+1.47,1.1,d*.32,1.49,1.91,1.43);
  for(let i=-1;i<=1;i++)b(iron,-w*.5+1.33,2.09,d*.32+i*.31,.48,.162,.11);
  for(const x of [-w/2+.6,w/2-.6])for(let j=0;j<=Math.floor(d/8);j++){
   const z=(j/Math.floor(d/8)-.5)*(d-1.4);c(mark,x,.676,z,.131,1.12);c(black,x,1.074,z,.145,.19)
  }
 }
}


function powerLines(target,elements,visible=()=>true){
 const {iron,zinc}=finishColors;
 for(const p of elements){
  if(p.k==='bay'&&visible(p))transmissionArt(p,target);
  const end=powerDestination(model,p);
  if(!end||!visible(p)||!visible(end))continue;
  const high=p.k==='gsu',gen=generatorKinds.includes(p.k);
  const buried=high&&powerSpec(p).duct;
  const bundle=new T.Group();target.add(bundle);
  for(let phase=-1;phase<=1;phase++){
   const path=powerRoute(p,end,phase);
   const d=high?(buried?.227:.079):gen?.49:.145;
   const col=high?finishColors.joint:gen?finishColors.lag:finishColors.blue;
   for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i];
    if(a.y<0&&b.y<0)continue;
    const dir=b.clone().sub(a),length=dir.length();if(length<.001)continue;
    dir.normalize();
    beam(bundle,col,a.toArray(),b.toArray(),d,true);
    if(i>1&&(!high||buried))mesh(sphere,col,a.x,a.y,a.z,d,d,d,bundle);
    if(gen&&length>1){
     const m=Math.max(1,Math.ceil(length/3.47));
     for(let j=0;j<m;j++){
      const v=a.clone().lerp(b,(j+.5)/m);
      cy(iron,v.x,v.y,v.z,d*1.212,.119,bundle).quaternion.setFromUnitVectors(up,dir)
     }
    }
   }
  }
  if(buried)for(const [o,dist,height] of [[p,8.24,9],[end,-8.32,13.8]]){
   const [dx,dz]=offset(o,dist,0),[x,z]=[o.x+dx,o.z+dz],az=o.r%2,h=o.y+height;
   const len=o===p?5.85:8.36;
   box(iron,x,.21,z,az?len:1.19,.46,az?1.19:len,bundle);
   for(let i=1;i<5;i++)box(zinc,x,h*i*.194,z,az?len:.3,.21,az?.3:len,bundle);
   for(const s of [-1,1]){
    const [ux,uz]=offset(o,0,s*len*.489);
    box(iron,x+ux,h*.434,z+uz,.23,h*.868,.23,bundle)
   }
  }
  if(gen){
   const [a,r]=powerRoute(p,end);
   const span=a.distanceTo(r),size=p.r%2;
   box(iron,a.x,a.y,a.z,size?1.34:2.91,1.01,size?2.91:1.34,bundle);
   box(iron,r.x,.86,r.z,size?.55:2.83,1.47,size?2.83:.55,bundle);
   for(const side of [-1,1]){
    const x=r.x+(size?0:1.44*side),z=r.z+(size?1.44*side:0);
    if(r.y>=1.96)box(zinc,x,r.y*.5,z,.13,r.y,.157,bundle);
    box(zinc,x,.38,z,.67,.465,.573,bundle)
   }
   if(r.y>=1.26)box(iron,r.x,r.y-.46,r.z,size?.412:3.19,.21,size?3.19:.412,bundle)
  }
 }
}
