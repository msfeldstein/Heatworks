// Static local guide. Links only navigate or open non-persistent previews.
const guideTopics=[
 ['Start here','Explore a working plant',0,'Station gallery','gallery',[
  'Try a live tour. Pause with Space and step through the machines with the arrow keys. H hides the interface. Esc returns to your yard.',
  'In the gallery, Add unit starts placement alongside your work. Build copy loads a complete editable station. Ctrl + Z reverses the replacement during this session.',
  'Edits update your draft automatically. Use Save as before experimenting if you want a permanent named version.'
 ]],
 ['Parts & pipes','From heat to electricity',15,'Open parts','parts',[
  'Drag a heat source, turbine, condenser and feed pump from Parts. Connect steam to the casing inlet, exhaust to the condenser, and the water outlet to the pump. Return pump discharge to the heat source.',
  'Join the gold turbine shaft to a generator. For water cooling, connect basin to CW pump suction, pump discharge to the condenser and its warm return to the tower.',
  'Select a pipe to Draw path or Find path. Q and E shift drawing height, R changes bend order and Backspace removes a point. Enter applies the preview. Checks explains startup failures.'
 ]],
 ['Layout & plans','Repeat an assembly',4,'Open Layout','layout',[
  'Drag with the left button to orbit, middle to pan and the wheel to zoom. Press O for Orbit and 1 for Move. F frames the selection. Use U for the equipment index.',
  'Shift-click to extend the selection or press B and drag a box. Layout can align two points, fit a shaft, move by exact coordinates, and save a set of parts together.',
  'Ctrl + C copies a selection and its internal connections. Ctrl + V starts a new placement. R turns, Q and E change height, Enter places. For reuse between sessions choose Save blueprint.'
 ]],
 ['Steam supplies','Change the heat source',7,'Nuclear stations','rxLibrary',[
  'Select one of five reactor examples in Plans. Compare steam conditions, available heat, auxiliary loads and levelized costs. Replacing only the heat source can invalidate the turbine or reheater settings.',
  'Inspect the building and open its section. Select the numbered stops to follow the steam path. These are illustrative heat-transfer diagrams in 3D.',
  'Try Solstice for a salt receiver with tracking mirrors and heat storage, Sawmill for a wood-fired boiler or Canyon for a gas combined cycle.'
 ]],
 ['Water & limits','Find the cooling bottleneck',3,'Water budget','basin',[
  'Open Water budget and choose a weather and load cell. Amber shows a water limit. A gray cell has another fault. Empty fields follow the climate defaults and zero applies a hard limit.',
  'River cooling checks flow, temperature rise and the outfall separately. Move inland and look at the length of both conduits and their pumping demand.',
  'On a wet tower, evaporation and makeup differ because blowdown requires replacement water. Change the concentration at the condenser and compare the annual water bill.'
 ]],
 ['Grid & storage','Follow the shaft to the grid',9,'Electrical one-line','oneLine',[
  'In Junction, select the step-up bank and change transformer ratings or take one module offline. Check current, losses and the remaining capacity on the one-line.',
  'Use Route to grid to choose a path for the transmission line. The overhead clearance check can catch a cooling tower in the way.',
  'Storage is a separate daily study. Set the battery power, duration and schedule. Compare charge losses, reserve, available energy and hourly sales.'
 ]],
 ['Site work','Build at walking scale',14,'Open Site','site',[
  'Fit a turbine building around a shaft train. Inspect the openings, move its crane and choose how much of the structure to show.',
  'Draw raised decks, then drag from one edge to the next to add a catwalk or stairs. Match both endpoint elevations. On a pipe rack, choose the line and tier before applying a route.',
  'Connect road finds a path from an existing service lane to the perimeter or another unit. Select a road first to control the starting lane. Natural cover clears space for development.'
 ]],
 ['Station trials','Run multiple units',16,'Open Units','units',[
  'Each unit has its own heat source, condenser and utility connections. Select another unit to edit it. Use Clearances to find contacts between units.',
  'Run station opens a temporary dispatch trial. Press D for the board. Try 975 MW at Northbank, then give the planner a 4,600 m³/h makeup cap. Hold a unit or trip the largest to see the effect.',
  'Test plant operates just the active unit. A dispatch trial can run up to eight. Exit the trial to return to the previous camera and assembly.'
 ]],
 ['Valley & camera','Record a flythrough',13,'Valley survey','atlas',[
  'Press N to open the valley map. Click a location, then choose Orbit, Walk or Drone. Drag to look, use WASD to move, Shift to speed up, Q or E to fly and Space to land.',
  'K adds your current perspective as a shot. Shift + K opens Flythrough. Use Auto flight for a first pass, then adjust the time, lens, lighting and camera move on each shot.',
  'Preview operates the station. Space pauses, arrows change shots and H hides controls. Esc returns to the editor. Save sequence stores the route with this unit.'
 ]]
];
function sandboxGuide(i=0){
 walkKeys.clear();
 const [tag,title,id,action,key,steps]=guideTopics[i],plant=fieldCatalog[id];
 const select=guideTopics.map(([topic],j)=>btn('guidePage',topic,j,i===j?'sdOn':'')).join('');
 const art='<div class="sxManualArt"><img src="Stations/'+id+'.png" alt=""><div>'+txt(plant.name)+'<small>'+txt(plant.tag)+'</small></div></div>';
 const words=steps.map((s,k)=>'<div><b>0'+(k+1)+'</b><p>'+txt(s)+'</p></div>').join('');
 const demo=btn('guidePreview',(id===16?'Run ':'Tour ')+plant.name,id,'','Temporary preview');
 const controls=row(btn('guideGo',action,key,'sdAccent'),demo,btn('guideOriginal','All controls'));
 modal(title,'<div class="sxManual"><div class="sxChapters">'+select+'</div><div>'+art+'<div class="sxSteps">'+words+'</div>'+controls+'</div></div>',
   'Sandbox guide  &nbsp; / &nbsp;  '+(i+1)+' of '+guideTopics.length);
 $('sdModal').scrollTop=0
}
function helpAction(k,v){
 if(k==='guidePage'){sandboxGuide(+v);return true}
 if(k==='guideOriginal'){$('sdModal').close();classicControls();return true}
 if(k==='guidePreview'){
  if(+v===16)stationStart(northbank());else beginTour(+v);
  return true
 }
 if(k!=='guideGo')return false;
 if(v==='gallery'){plantGallery();return true}
 $('sdModal').close();
 if(walking)walkMode(false);
 if(['parts','site','layout','units'].includes(v))setPage(v);
 else command(v,'');
 return true
}
