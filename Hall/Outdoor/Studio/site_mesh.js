// Native landscape additions are batched separately from the equipment.
// The apron, service lane and props are rebuilt only on a site change.
const civMetal=0x374853,civLine=0xebdcb3,civWhite=0xd6dbd8,civZinc=0x81949b,civRubber=0x232c32;
function lanePainter(group,v,order=0){
 const {k,x,z,w,depth,pad,along,length}=v;
 const y=order*.00059;
 const b=(...p)=>box(...p,group);
 if(pad){
  b(0xb0b4ae,x,y-.044,z,w,.078,depth);
  return
 }
 const frame=new T.Group();group.add(frame);
 frame.position.set(x,y,z);
 if(!along)frame.rotation.y=Math.PI/2;
 const line=(...p)=>box(...p,frame);
 const marker=(...p)=>cy(...p,frame);
 const n=(pitch,cb)=>{
  const count=Math.max(1,Math.ceil(length/pitch));
  for(let i=0;i<count;i++)cb(((i+.5)/count-.5)*length,length/count,i)
 };
 if(k===1){
  line(0x515961,0,-.026,0,length,.059,8);
  if(length>4)n(11,(x,gap)=>line(civLine,x,.011,0,Math.min(4,gap*.38),.011,.13));
  for(const sign of [-1,1]){
   line(civWhite,0,.01,3.67*sign,length,.01,.092);
   line(0x9ca4a4,0,-.01,4.11*sign,length,.034,.29);
   line(0x9ca4a4,0,.047,4.31*sign,length,.17,.17)
  }
 }else if(k===2){
  line(0x9ca4a4,0,.025,0,length,.113,2.38);
  for(const sign of [-1,1])line(0xedb345,0,.087,1.1*sign,length,.01,.137);
  n(2.4,(x,gap,i)=>{if(i)line(0x667276,x-gap/2,.082,0,.018,.009,2.12)})
 }else if(k===3){
  for(const h of [.55,1.09])line(gold,0,h,0,length,.073,.074);
  const count=Math.ceil(length/2.2);
  for(let j=0;j<=count;j++){
   const x=(j/count-.5)*length;
   marker(civMetal,x,.09,0,.233,.184);
   marker(gold,x,.612,0,.083,1.083)
  }
 }else if(k===4){
  line(civRubber,0,.003,0,length,.049,.56);
  for(let i=-3;i<=3;i++)line(civZinc,0,.034,i*.077,length,.025,.037);
  n(1.72,x=>line(civMetal,x,.048,0,.08,.023,.54))
 }else if(k===5){
  n(18,x=>{
   marker(civMetal,x,.28,0,.37,.59);
   marker(civZinc,x,4,0,.17,8);
   marker(civMetal,x,6,0,.193,4);
   line(civMetal,x,7.97,0,.16,.17,2.65);
   for(const side of [-1,1]){
    line(civMetal,x,8,side*1.19,.57,.261,1.13);
    line(0xffefc4,x,7.84,side*1.19,.506,.166,1.06);
    beam(frame,civZinc,[x,7.2,0],[x,7.96,side*.99],.078)
   }
  })
 }
}
function inspectionVan(g,x,z,sign,col){
 const root=new T.Group();g.add(root);
 root.position.set(x,0,z);root.rotation.y=sign<0?Math.PI:0;
 const b=(...v)=>box(...v,root),c=(...v)=>cy(...v,root),rod=(...v)=>beam(root,...v);
 const glass=0x294454,paint=0xd9ded6,dark=civRubber,body=0xb5bdbe;
 b(dark,0,.63,0,5.77,.41,2.04);b(paint,-.47,1.077,0,4.96,.68,2.11);
 b(paint,-1.094,1.69,0,3.77,1.91,2.089);
 b(col,-1.11,1.39,0,3.77,.25,2.135);
 b(dark,.98,1.72,0,.65,1.41,1.95);
 b(body,1.02,2.414,0,1.395,.159,2.025);
 b(glass,1.89,1.95,0,.146,.942,1.979).rotation.z=.465;
 b(paint,1.92,1.16,0,1.97,.716,2.044);
 b(paint,2.44,1.49,0,1.021,.161,2.052).rotation.z=-.105;
 b(dark,2.961,1.138,0,.087,.533,1.31);
 for(let h=0;h<4;h++)b(civZinc,3.012,.966+h*.112,0,.032,.047,1.25);
 b(dark,2.87,.737,0,.32,.24,2.21);
 b(dark,-3,.701,0,.19,.226,2.14);
 b(paint,3.04,.785,0,.04,.151,.41);
 for(let j=0;j<2;j++){
  b(civMetal,-1.19,2.734,j?.62:-.62,3.59,.075,.063);
  b(civZinc,j?.18:-2.54,2.706,0,.047,.08,2.15)
 }
 b(civMetal,1.014,2.556,0,.398,.065,1.62);
 for(const s of [-1,1]){
  b(0xffae37,1.014,2.644,s*.507,.326,.151,.506);
  b(glass,1.308,1.93,1.003*s,.98,.828,.077);
  for(const x of [.89,1.496])b(body,x,1.865,s*1.04,.063,1.031,.028);
  rod(paint,[1.731,2.39,1.029*s],[2.151,1.545,1.029*s],.105);
  b(dark,1.718,1.844,s*1.2,.046,.053,.321);b(dark,1.723,1.931,s*1.332,.17,.301,.123);
  b(col,1.364,1.291,s*1.077,1.036,.192,.049);
  b(dark,1.047,1.516,s*1.078,.242,.053,.04);
  b(dark,-2.998,1.633,s*.431,.033,1.677,.82);
  b(paint,-3.016,1.637,s*.43,.038,1.642,.76);
  b(0x9a2d21,-3.016,1.13,s*.918,.063,.394,.149);
  b(0xffefc4,2.97,1.26,s*.827,.071,.214,.321);
  for(const x of [-1.99,1.885]){
   for(const [offset,d,l,color]of [[.991,.928,.354,dark],[1.163,.593,.084,civZinc],[1.212,.46,.041,dark],[1.24,.323,.045,body]])
    c(color,x,.462,s*offset,d,l).rotation.x=Math.PI/2
  }
  b(civZinc,-.915,.74,s*1.076,3.62,.073,.044)
 }
}
function staff(g,x,z,direction){
 const a=new T.Group();a.position.set(x,0,z);a.rotation.y=direction;g.add(a);
 const c=(...v)=>cy(...v,a),b=(...v)=>box(...v,a);
 const boot=0x212831,jeans=0x32475b,vest=0xef672b,cap=0xeab124;
 for(let s of [-1,1]){
  b(boot,s*.119,.085,s*.088+.051,.143,.169,.296);
  beam(a,jeans,[s*.119,.155,s*.088],[s*.091,.953,0],.178,true);
  c(civWhite,s*.118,.305,s*.067,.189,.057);
  beam(a,vest,[s*.18,1.42,0],[s*.279,1.19,s*.06],.149,true);
  beam(a,jeans,[s*.279,1.19,s*.06],[s*.21,.951,.09],.123,true);
  c(boot,s*.21,.947,.09,.109,.146)
 }
 mesh(sphere,jeans,0,.951,0,.41,.321,.282,a);
 mesh(sphere,vest,0,1.22,0,.483,.691,.325,a);
 for(let h of [1.091,1.212]){const band=c(civWhite,0,h,0,.478,.044);band.scale.z=.342}
 c(0x93694c,0,1.617,0,.216,.302);
 b(boot,0,1.666,.092,.197,.062,.063);
 mesh(sphere,cap,0,1.77,0,.286,.213,.286,a);
 c(cap,0,1.736,.028,.313,.038)
}


function yardFurniture(park,pad,b){
 const {a,b:n,c,d,w,depth,x}=pad;
 const parts=b.parts.map(p=>workBounds(p,1));
 const obstacles=(b.sitePlan?.runs||[]).map(patchInfo).filter(o=>o.k!==0);
 function clear(x,z,w=2,depth=2){
  if(Math.abs(x)>295||Math.abs(z)>195)return false;
  const bounds=new T.Box3(new V(x-w/2,0,z-depth/2),new V(x+w/2,3,z+depth/2));
  if(parts.some(q=>bounds.intersectsBox(q)))return false;
  if(obstacles.some(o=>Math.abs(x-o.x)<(w+o.w)/2&&Math.abs(z-o.z)<(depth+o.depth)/2))return false;
  return true
 }
 const lane=(...p)=>box(...p,park);
 for(let k=0;k<2;k++){
  const f=k===0?-1:1,cx=x+w*.309*f,z=d-2.78;
  if(!clear(cx,z,14,4.4))continue;
  inspectionVan(park,cx,z,f,k?0x247c85:0xeab047);
  staff(park,cx-4*f,z-.57,-f*1.2);
  if(!k)staff(park,cx-4.8*f,z+.29,f*.84);
  for(const s of [-1,1]){
   lane(civWhite,cx,.026,z+s*1.69,8.6,.016,.12);
   lane(civWhite,cx+s*4.26,.026,z,.11,.016,3.45);
   const u=cx+s*5.23;
   for(const sign of [-1,1]){
    const v=z+sign*1.49;
    lane(civRubber,u,.09,v,.38,.148,.38);
    for(let j=0;j<5;j++)cy(j%2?civRubber:gold,u,.174+j*.24,v,.193,.262,park)
   }
  }
 }
 for(const k of [-1,1]){
  const q=x+w*.34*k;
  if(clear(q,n+3,7,4)){
   // Toolbox and loading position along the maintenance aisle.
   lane(civMetal,q,.178,n+3,6.1,.34,2.44);
   lane(0x386979,q,1.36,n+3,6.05,2.52,2.42);
   lane(civZinc,q,2.67,n+3,6.14,.16,2.49);
   for(let l=0;l<23;l++)for(const s of [-1,1])lane(0x3b7886,q-2.83+l*.255,1.39,n+3+s*1.21,.083,2.24,.094);
   for(let j=0;j<4;j++)lane(civZinc,q+3.058,1.33,n+2.2+j*.54,.063,2.17,.065)
  }
 }
 const crew=b.parts.find(o=>o.k==='lp');
 if(crew){
  const [offsetX,offsetZ]=offset(crew,3.55,9.99*frameFactor(crew));
  const px=crew.x+offsetX,pz=crew.z+offsetZ;
  if(clear(px,pz,3,3)){staff(park,px,pz,Math.PI);staff(park,px-1.28,pz+.08,1.99)}
 }
}
function groundWorks(){
 const deck=hall.userData.courtyard;
 const config=model.sitePlan||{auto:true,props:true,runs:[]};
 const pad=config.auto?plantApron(model):null;
 const cache=JSON.stringify([config,pad,config.props&&model.parts.map(o=>[o.k,o.x,o.z,o.r,o.frameSize])]);
 if(hall.userData.yardKey===cache)return;
 hall.userData.yardKey=cache;deck.clear();
 hall.userData.serial=(hall.userData.serial||0)+1;
 const b=(...a)=>box(...a,deck);
 if(pad){
  const {a,b:n,c,d,x,z,w,depth}=pad;
  b(0xb0b4ae,x,-.039,z,w,.067,depth);
  for(const s of [-1,1]){
   b(0x8b9190,x,-.011,z+depth*.5*s,w+.2,.06,.31);
   b(0x8b9190,x+w*.5*s,-.011,z,.31,.06,depth+.2)
  }
  // Drain grates on the service side, with grated cross joints.
  lanePainter(deck,patchInfo([4,a+1,d-5,c-1,d-5]));
  const hasLane=d<estate.south-11,hasSide=a>estate.west+11;
  if(hasLane){
   const road=d+7;
   lanePainter(deck,patchInfo([1,Math.max(estate.west,a-36),road,Math.min(estate.east,c+54),road]));
   if(w>36){
    const cx=hasSide?a+17:x;
    b(0x515961,cx,.001,d+2,10,.064,4.9);
    for(let step=-5;step<=5;step++)b(civLine,cx+step*.77,.052,d+1,.42,.02,2.5);
    if(w>64){
     b(0x515961,c-16,.001,d+2,10,.064,4.9);
     for(let step=-5;step<=5;step++)b(civLine,c-16+step*.77,.052,d+1,.42,.02,2.5)
    }
   }
  }
  if(hasSide)lanePainter(deck,patchInfo([1,a-7,Math.max(estate.north,n-36),a-7,Math.min(estate.south,d+42)]),5);
  if(hasSide&&hasLane){
   b(0x515961,a-7,.021,d+7,9.52,.073,9.52);
   for(const s of [-1,1])b(civWhite,a-7+s*6.3,.035,d+7+s*1.86,.275,.028,3.43)
  }
  if(config.props)yardFurniture(deck,pad,model)
 }
 for(const [j,p] of config.runs.entries())lanePainter(deck,patchInfo(p),9+j);
 batch(deck)
}