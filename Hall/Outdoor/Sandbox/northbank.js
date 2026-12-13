// Optional showcase campus. Each plant remains fully editable and has
// an independent balance. No sample is assigned to a player slot at launch.
function railMill(){
 const b=sawmill();b.name='Mill Creek · Rail yard';
 b.sitePlan={auto:true,props:true,runs:[
  [6,-30,-12,21,17,40,0,4,1,2,2,66],
  [7,-117,-142,-117,83],[8,-110,-86,-110,71],
  [14,-106,-66,-93,70],[1,-99,71,119,71],[1,119,-78,119,71],[1,-99,-42,-99,71],
  [1,26,26,26,71],[1,-64,26,-64,71],
  [9,-51,38,9,63],[10,-86,39,-74,63],
  [4,-87,20,110,20],[2,-51,32,18,32],[2,20,15,20,62],[5,-54,34,10,34],
  [5,38,-34,110,-34],[15,-53,64,9,64],
  [12,37,61,109,61],[12,-117,89,114,89],
  [11,-91,-70,108,-70],[11,112,-63,112,-31],[11,-104,79,112,79],
  [13,-91,-64,9,-42],[13,59,16,105,47],
  [3,-30,22,15,22]
 ]};
 b.views=[{name:'Turbine building',at:[-5,16,3],range:101,yaw:.48,tilt:.25,ortho:false},
  {name:'Unload siding',at:[-106,3.1,-7],range:39,yaw:-.36,tilt:.143,ortho:false},
  {name:'Crew lot',at:[-25,2,55],range:33,yaw:1.18,tilt:.05,ortho:false}];
 return b
}
function northbank(){
 const reactor=lakeshore(),join=doubleNetwork(),mill=railMill(),sun=helios();
 const shift=(p,x,z)=>layoutPlan(p,{x:p.parts[0].x+x,y:0,z:p.parts[0].z+z},0);
 reactor.cfg.capital=1;
 reactor.sitePlan.runs.push([6,-56,-14,52,14,53,0,0,2,1,2,63],
   [9,-124,69,-34,114],[10,-175,66,-139,115],[1,-155,55,-155,-121],
   [1,-155,-121,214,-121],[1,214,-121,214,55],[1,-212,55,214,55],
   [12,-139,-110,157,-110],[12,-183,123,181,123],
   [13,41,74,156,112],[14,-218,-127,-169,39],
   [11,-144,61,172,61],[11,-164,-131,189,-131]);
 join.sitePlan.runs.push([6,-26,-21,22,22,47,0,2,1,1,0,67],[8,-189,-146,-189,201],
   [7,-197,-162,-197,178],[9,-121,141,-31,170],[12,-126,183,84,183],
   [1,-130,-122,-130,174],[13,-171,-90,-153,71],[10,77,126,131,164]);
 join.parts.find(m=>m.id===18).electrical.span=255;
 sun.sitePlan.runs.push([6,-632,-16,-590,14,30,0,1,1,0,0,70]);
 const south=shift(mill,-37,353);
 const west=shift(sun,-182,0),north=shift(join,-21,-318);
 const entries=[reactor,north,south,west].map((unit,j)=>({unit,include:true,id:j+1}));
 return stationAssembly('Northbank Works',entries,1,5)
}
