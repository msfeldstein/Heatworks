// Save slots are fixed inside the Unreal project. No browser path can reach disk.
const storageKeys=['heatworks.bay.1','heatworks.shelf.1','heatworks.riverbend.1','heatworks.trains.1'];
for(let i=0;i<120&&!window.ue?.hall?.readslot;i++)await new Promise(resolve=>setTimeout(resolve,50));
if(!window.ue?.hall?.readslot)throw Error('The Unreal project bridge is unavailable');
const disk=window.ue.hall,slots=await Promise.all(storageKeys.map((_,i)=>disk.readslot(i)));
const isTest=location.pathname.endsWith('/test.html');
if(isTest)slots.fill('');
for(const data of slots)if(data)JSON.parse(data);
const localStorage={
 getItem(key){return slots[storageKeys.indexOf(key)]||null},
 setItem(key,value){
  const i=storageKeys.indexOf(key);
  if(i<0||value.length>8000000)throw Error('Unknown project type or file too large');
  slots[i]=value;
  disk.writeslot(i,value).then(ok=>{if(!ok)throw Error('Save failed')}).catch(e=>{
   console.error(String(e));document.getElementById('autosave9').textContent='Save failed · Check disk space'
  })
 }
};
async function saveStates(csv){
 const button=document.getElementById('csv5');
 const result=await disk.exportstates(csv);
 button.textContent=result?'Saved to Hall / Saved / Exports':'Export failed';
 button.title=result||'Check disk space';
 if(isTest)console.log('CSV export '+result)
}
