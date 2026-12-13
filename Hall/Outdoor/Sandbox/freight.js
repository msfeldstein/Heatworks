// Freight transfer. The wheel centre is .994 m above the ballast datum.
// Independent vehicle model groups are drawn once, moved natively.
function districtEngine(root,x,reverse){
 const {joint,iron,silver,black,zinc,ivory,felt,gen,safety,tide}=finishColors;
 const {group}=civilKit(root);
 const engine=group(x,0,0,reverse?Math.PI:0),{b,c,rod}=civilKit(engine);
 const body=0x2c5364,band=0xba672a;
 b(black,0,1.335,0,18.962,.385,2.71);
 b(body,0,1.682,0,18.784,.428,3.132);
 b(safety,0,1.892,0,18.801,.135,3.17);
 b(black,-.162,.864,0,5.029,.721,2.44);
 b(body,-1.704,3.231,0,13.446,2.724,1.883);
 b(band,-1.811,4.534,0,13.244,.274,1.968);
 b(body,6.268,2.686,0,3.19,1.68,3.14);
 b(joint,6.22,4.033,0,3.129,1.242,3.002);
 b(body,6.106,4.713,0,3.714,.261,3.276);
 b(iron,6.246,4.889,0,3.971,.182,3.423);
 b(body,8.176,2.493,0,1.584,1.429,1.589);
 b(band,8.821,2.84,0,.427,.64,1.617);
 b(ivory,9.009,2.398,0,.102,.431,1.607);
 for(const k of [-1,1]){
  b(joint,k*9.567,1.278,0,.628,.367,.434);
  b(body,k*9.063,1.052,0,.333,.663,2.987);
  for(let j=0;j<3;j++){
   const a=k*(5.935+(j-1)*1.73);
   for(const s of [-1,1]){
    c(black,a,1.008,s*.744,.951,.205).rotation.x=Math.PI/2;
    c(zinc,a,1.008,s*.893,.803,.083).rotation.x=Math.PI/2;
    c(iron,a,1.008,s*1.127,.479,.338).rotation.x=Math.PI/2;
    for(const sign of [-1,1])c(black,a+sign*.422,1.148,s*1.08,.178,.462)
   }
  }
  for(const s of [-1,1]){
   b(iron,k*5.903,1.05,s*1.084,5.071,.307,.252);
   b(safety,k*8.985,1.636,s*1.411,.3,.388,.17);
   b(0xffefc4,k*9.313,1.61,s*1.044,.231,.174,.285);
   const x=k*8.644;
   for(let j=0;j<4;j++)b(zinc,x,.677+j*.29,s*1.21,.756,.056,.542);
   for(const d of [-1,1])c(silver,x+d*.374,1.87,s*1.491,.065,1.892)
  }
  const z=1.514*k;
  b(band,6.139,2.72,z,3.232,.412,.114);
  b(ivory,6.232,3.062,z,3.151,.112,.148);
  b(0x466072,6.231,4.12,z,2.141,.742,.057);
  b(body,6.126,4.049,z,.146,1.232,.128);
  for(const a of [4.781,7.674])b(body,a,4.027,z,.224,1.235,.201);
  b(0x597988,7.811,4.011,k*.852,.114,.691,.957).rotation.z=-.191;
  b(band,-1.81,2.754,k*.943,13.242,.42,.131);
  b(ivory,-1.81,3.068,k*.938,13.339,.112,.132);
  b(iron,-5.238,3.803,k*.994,5.92,.96,.104);
  for(let j=0;j<13;j++)b(body,-8.107+j*.465,3.803,k*1.059,.12,1.046,.107);
  for(let j=0;j<7;j++)b(iron,-1.711+j*.978,3.241,k*.972,.049,2.396,.096);
  for(let j=0;j<12;j++)c(silver,-8.256+j*1.112,2.413,z,.057,1.067);
  rod(silver,[-8.229,2.947,z],[4.282,2.947,z],.066);
  b(0xffefc4,9.074,2.81,k*.255,.104,.279,.245)
 }
 for(let j=0;j<3;j++){
  c(iron,-7.161+j*1.83,4.72,0,1.593,.175);
  c(black,-7.161+j*1.83,4.849,0,1.381,.126);
  c(iron,-7.161+j*1.83,4.957,0,.497,.13)
 }
 c(black,-.69,4.796,0,.64,.484);
 batch(engine)
}
function districtTrain(){
 const g=new T.Group();
 for(let i=0;i<14;i++)wagon(g,(i-6.5)*15.714,0,[0,1,2,4,3,2,0][i%7],i%6!==4,i%3===0);
 for(const k of [-1,1])districtEngine(g,k*(6.5*15.714+17.631),k<0);
 batch(g);return g
}


function routeTruck(root,dir,id){
 const {joint,black,iron,ivory,zinc,blue,lag,silver,safety}=finishColors;
 const {group}=civilKit(root);
 const g=group(0,0,0,dir<0?Math.PI:0),{b,c}=civilKit(g);
 const co=[blue,0x834134,ivory,0x587987][id%4];
 b(black,0,.895,0,11.761,.384,1.004);
 b(co,4.575,1.478,0,3.184,1.461,2.452);
 b(joint,4.222,2.48,0,2.173,1.273,2.337);
 b(co,4.103,3.151,0,2.56,.36,2.449);
 b(co,5.721,1.971,0,1.423,.671,2.124);
 b(silver,6.439,1.706,0,.103,.839,1.39);
 b(iron,6.436,1.743,0,.125,.686,1.255);
 b(zinc,6.481,.819,0,.253,.434,2.418);
 b(black,-1.794,1.178,0,9.42,.28,2.561);
 if(id%2){
  c(ivory,-1.78,2.576,0,2.45,8.574).rotation.z=Math.PI/2;
  for(let t=0;t<5;t++)c(zinc,-5.7+t*1.953,2.576,0,2.498,.168).rotation.z=Math.PI/2;
  b(iron,-1.731,3.78,0,8.337,.127,.768)
 }else{
  b(ivory,-1.841,2.665,0,9.261,2.73,2.57);
  for(const a of [-1,1]){
   b(co,-1.88,2.447,a*1.286,9.139,.713,.048);
   for(let t=0;t<5;t++)b(safety,-4.91+t*.338,3.16,a*1.297,.152,.836,.037).rotation.z=.32;
   for(const k of [-1,1])b(iron,-1.85+4.554*k,2.63,a*1.302,.134,2.751,.053)
  }
 }
 for(const s of [-1,1]){
  b(co,4.061,2.56,1.174*s,.227,.977,.057);
  b(iron,5.009,2.571,s*1.317,.188,.389,.368);
  b(0xfaf2d9,6.43,1.429,s*.901,.171,.282,.459);
  b(0xff5222,-6.529,1.154,s*1.093,.127,.208,.34);
  b(silver,2.88,1.029,s*1.134,.308,.237,.346);
  for(const t of [-5.535,-4.269,2.247,5.178]){
   c(black,t,.527,s*1.056,1.052,.472).rotation.x=Math.PI/2;
   c(silver,t,.527,s*1.302,.54,.084).rotation.x=Math.PI/2;
   c(iron,t,.527,s*1.353,.293,.065).rotation.x=Math.PI/2
  }
 }
 batch(g)
}
function districtFleet(){
 const fleet=[];
 for(const dir of [-1,1])for(let i=0;i<12;i++){
  const body=new T.Group();
  if((i+(dir===1?1:2))%3===0)routeTruck(body,dir,i);
  else{
   yardCar(body,0,0,dir*Math.PI/2,(dir===1?i:3+i)%9);
   for(const f of [-1,1])for(const k of [-1,1])box(f>0?0xffefc4:0xff5222,dir*f*2.275,.752,.626*k,.041,.154,.416,body)
  }
  fleet.push([dir*(i+1),body])
 }
 return fleet
}