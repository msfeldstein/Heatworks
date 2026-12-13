// Grade is Y=0. Keep the 1800 x 1200 m parcel separate from the river and distant scenery.
function backdrop(){
 hall.userData.yard=true;
 const b=(...args)=>box(...args,hall),c=(...args)=>cy(...args,hall),rod=(...args)=>beam(hall,...args);
 // The surrounding river valley is generated in Valley.cpp.
 const road=0x515961,slab=0xb0b4ae;
 for(const f of [-1,1]){
  b(road,estate.mid,-.035,f*606,1822,.04,10);b(road,estate.mid+905*f,-.034,0,9,.04,1208);
  b(cream,estate.mid,-.01,600*f,1800,.02,.22);b(cream,estate.mid+900*f,-.01,0,.22,.02,1200)
 }
 // Adaptive apron and tool-placed site works are batched independently.
 const crew=new T.Group();hall.add(crew);hall.userData.courtyard=crew;
 // Switchyard and overhead lines outside the construction boundary.
 b(slab,10,-.05,-644,130,.16,58);
 for(let i=-2;i<=2;i++){
  const x=i*24;
  b(0x697e85,x,3,-633,11,6,7);
  for(let j=-4;j<=4;j++)b(iron,x+j,3,-629,.5,5,1.7);
  for(let j=-1;j<=1;j++){
   const u=x+j*5;
   c(steel,u,7,-633,.8,4);c(iron,u,9,-633,1.35,1);
   b(steel,u,7,-661,.55,14,.55);rod(ink,[u,9,-633],[u,14,-661],.13)
  }
  b(iron,x,14,-661,18,.6,.65)
 }
 // Double circuit line, with a longer span across the channel.
 const towers=[-1536,-1394,-1252,-1110,-968,-826,-684,-542,-400,-258,-116,26,168,310,550];
 towers.forEach((x,j)=>{
  const z=-707,post=(a,d,i)=>[x+a*(4.6-.58*i),6*i,z+d*(4.6-.58*i)];
  for(const a of [-1,1])for(const d of [-1,1]){
   const [u,,v]=post(a,d,0);
   b(slab,u,.17,v,2.3,.66,2.3);
   rod(iron,post(a,d,0),post(a,d,7),.39);
   for(let i=0;i<7;i++){
    rod(steel,post(a,d,i),post(-a,d,i+1),.16);
    rod(steel,post(a,d,i),post(a,-d,i+1),.16)
   }
  }
  for(let i=0;i<3;i++){
   const h=28+i*6,span=11-i*1.57;
   b(iron,x,h,z,.64,.48,span*2.1);
   for(const sign of [-1,1]){
    const v=z+span*sign;
    rod(steel,[x,h,v],[x,h+3.6,z],.27);
    c(ink,x,h-1.28,v,.24,2.55);
    for(let k=0;k<6;k++)c(0x547f78,x,h-.27-k*.38,v,.51,.23);
    if(j===0)continue;
    const length=x-towers[j-1];
    const line=t=>[x-length*t,h-2.56-length*.159*t*(1-t),v];
    for(let k=0;k<10;k++)rod(ink,line(k/10),line((k+1)/10),.105)
   }
  }
 });
 batch(hall);
 const grid=new T.Group();hall.add(grid);grid.visible=false;
 for(let i=-180;i<=180;i++){
  const bold=i%10===0,w=bold?.19:.066,col=bold?0x586b76:0xc5dcce;
  box(col,estate.mid+i*5,.025,0,w,.022,1200,grid);
  if(Math.abs(i)<=120)box(col,estate.mid,.024,i*5,1800,.024,w,grid)
 }
 batch(grid);return ()=>{grid.visible=showGrid;crew.visible=!inspection}
}
