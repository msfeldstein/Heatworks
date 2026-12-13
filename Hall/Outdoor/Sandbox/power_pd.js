function addElectricalSymbols(nodes,edges){
 if(!model.parts.some(electricalItem))return;
 const by=id=>nodes.find(n=>n.id===id);
 for(const p of model.parts){
  const type=powerTarget(p);
  if(type==null)continue;
  const target=powerDestination(model,p),q=by(p.id);
  q.ports.push({key:'send',out:true,required:p.k!=='bess'||!!model.parts.some(p=>p.k==='bay'),service:'electric',name:card(type)});
  if(!target)continue;
  const port='receive'+p.id;
  by(target.id).ports.push({key:port,out:false,required:true,service:'electric',name:title(p)});
  const route=powerRoute(p,target),wire=solution.grid?.devices.get(p.id)?.out;
  const data=[['Circuit',p.k==='gsu'?(powerSpec(p).duct?'Cable duct bank':'High-voltage span'):p.k==='bess'?'Storage feeder':'Generator leads'],['Length',polyLength(route).toFixed(1)+' m']];
  if(wire?.volts!=null)data.push(['Voltage',wire.volts+' kV'],['Current',wire.amps.toFixed(1)+' A'],['Loss',(wire.loss*1000).toFixed(1)+' kW']);
  if(wire)data.push(['Installed','$'+Math.round(wire.price).toLocaleString('en-US')]);
  edges.push({i:edges.length,source:p.id,target:target.id,service:'electric',out:'send',input:port,issues:solution.grid?.issues.filter(e=>e.id===p.id).map(e=>e.msg)||[],data,accessories:[]})
 }
}
