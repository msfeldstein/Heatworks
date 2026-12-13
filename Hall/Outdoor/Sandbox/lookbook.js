// A lab of reference stations. Tours work on copies, while Add unit opens
// placement on the current yard and Build is one undoable replacement.
const fieldManual=[
 ['Nuclear','Lakeshore','US pressurized water','One HP casing feeds three LP casings through a shared reheater. Compare the steam split and individual shaft power.',lakeshore],
 ['Steam','Summit','Supercritical steam','Trace the feed pump, the open mixer and the high-pressure closed heater with cascading drains.',summit],
 ['Steam','Canyon','Gas combined cycle','Explore the heat recovery steam generator, reheated steam train and hybrid heat sink.',canyon],
 ['Renewables','Cascades','Geothermal flash','Follow two separate conduits to the river. Move the station inland to test pumping demand.',cascades],
 ['Steam','Twin flow','Parallel trains','Two turbine trains run at different pressures and drive separate generators into one condenser.',twin9],
 ['Nuclear','Estuary','Advanced boiling water','See how a direct saturated-steam supply changes cycle conditions and the auxiliary budget.',estuary],
 ['Nuclear','Willow','Compact boiling water','A smaller natural-circulation example. Compare its simplified island with the larger boiling-water unit.',willow],
 ['Nuclear','North Channel','Heavy water','Trace an indirect steam cycle from the horizontal pressure-channel illustration to the turbine.',northChannel],
 ['Nuclear','High Moor','Gas-cooled nuclear','High-temperature, superheated steam in an advanced gas-cooled reactor example.',highMoor],
 ['Electrical','Junction','Battery storage','Explore transformer losses, storage duration and the hourly value of shifting delivery.',intertie],
 ['Electrical','Crossroads','Split electrical network','Two generator groups, independent transformers and separately rated export connections.',doubleNetwork],
 ['Renewables','Sawmill','Biomass boiler','A wood-chip boiler feeds compact steam equipment and a configurable mechanical-draft bank.',sawmill],
 ['Renewables','Solstice','Solar thermal','An adjustable heliostat field supplies a salt receiver. Compare storage hours and the daily heat budget.',helios],
 ['Construction','Mill Creek','Industrial rail yard','A fitted turbine hall, freight siding and service roads around a complete biomass station.',railMill],
 ['Construction','High Line','Walkable turbine gallery','Climb from grade to a 12.2 m deck, inspect the machines on foot and move a live feedwater run between rack tiers.',highLine],
 ['Steam','Riverbend','Coal steam plant','Start with a condensing reheat cycle. Change heaters, draw pipe corridors and resize the cooling loop.',demo],
 ['Construction','Northbank','Four-unit station','Dispatch nuclear, solar, biomass and steam units together. Trip a unit and match demand with the rest.',northbank]
];
const fieldCatalog=fieldManual.map(([section,name,tag,text,make],i)=>({section,name,tag,text,make,i}));
function referenceSummary(item){
 if(item.sample)return item.sample;
 const b=item.make();
 return item.sample=fleetScope(()=>{
  if(b.district){
   const t=stationReport(b).totals;
   return {net:t.net,eff:t.eff,parts:unitEntries(b).reduce((sum,r)=>sum+r.unit.parts.length,0),multi:true}
  }
  const m=trialReading(b,b.cfg.weather,100);
  return {net:m.net,eff:m.eff,parts:b.parts.length,multi:false}
 })
}
function plantGallery(active='All'){
 if(S.job||operator||avWork||grab||S.drag||carry||pending||S.tour||S.stationLive)return;
 if(files.open)files.close();
 const category=['All','Nuclear','Steam','Renewables','Electrical','Construction'];
 const categories=category.map(word=>btn('fieldSection',word,word,word===active?'sdOn':'')).join('');
 const order=[16,14,0,12,13,9,5,6,7,8,2,1,3,4,10,11,15];
 const entries=order.map(i=>fieldCatalog[i]).filter(item=>active==='All'||item.section===active);
 const cards=entries.map(item=>{
  const {i,name,tag,text}=item,record=referenceSummary(item);
  const {net,eff,multi}=record;
  return '<article class="sxStationCard"><button class="sxArt" data-sd="'+(multi?'fieldTrial':'tourStart')+'" data-val="'+i+'">'+
   '<img src="Stations/'+i+'.png" alt=""><span class="sxPlaceTitle"><small>'+tag+'</small><b>'+name+'</b></span>'+
   '<span class="sxEnter">▶ &nbsp; '+(multi?'Run preview':'Live tour')+'</span></button>'+
   '<div class="sxSpecification"><b>'+fmt(net,1)+' MW</b><span>'+fmt(eff,2)+'% net</span><span>'+record.parts+' parts</span></div>'+
   '<p>'+txt(text)+'</p><div class="sxExhibitActions">'+
    btn(multi?'fieldTrial':'tourStart',multi?'Run station':'Tour',i)+
    (multi?'':btn('fieldPlace','Add unit',i,'','Preview placement in this yard',unitEntries(model).length>=unitLimit))+
    btn('fieldBuild','Build copy',i,'sdAccent','Open an editable copy of '+name)+'</div></article>'
 }).join('');
 const intro='<div class="sxGalleryHead"><div>'+categories+'</div>'+btn('tourStart','Tour my plant',-1,'','Show the active draft',!model.parts.length)+'</div>';
 modal('Station gallery',intro+'<div class="sxGallery">'+cards+'</div>'+
   help('Net performance uses each sample’s design conditions. Tours and previews return to your current assembly. Add unit starts placement. Build copy replaces the current draft and can be undone.'),
   'Outdoor Works   /   '+entries.length+' designs');
 $('sdModal').scrollTop=0
}
function showField(k,v){
 if(!inSandbox()||S.stationLive)return false;
 if(k==='fieldSection'){plantGallery(v);return true}
 if(k==='fieldTrial'){stationStart(fieldCatalog[+v].make());return true}
 if(k==='fieldPlace'){beginStamp(fieldCatalog[+v].make(),true);return true}
 if(k!=='fieldBuild')return false;
 const item=fieldCatalog[+v],b=item.make();
 $('sdModal').close();if(walking)walkMode(false);
 if(inspection)endInspection();
 if(cutShell)setCut(false);
 showHouse=false;$('houseY').classList.remove('on9');
 projectionMode(false);setPage('parts',false);replace(b);
 if(b.district){setPage('units');campusFit()}
 else if(item.i===14){setPage('site');S.patch=0;viewShop(patchInfo(b.sitePlan.runs[0]));syncUI()}
 else{angle=.55;elevation=.271;frame()}
 inform('Editing '+item.name+' · Ctrl + Z restores your previous design.');
 return true
}
