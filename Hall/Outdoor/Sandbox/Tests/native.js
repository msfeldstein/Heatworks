try{
 const {S,command,sdLine,sdSelect,setPage,screen,shiftParts}=studio;
 const choose=(key,v=null)=>{
  const visible=[...root.querySelectorAll('[data-sd="'+key+'"]')].filter(x=>x.getClientRects().length>0&&!x.disabled);
  const item=visible.find(o=>v===null||o.dataset.val===String(v));
  if(!item)throw Error('Missing control '+key+' '+v+' on '+S.page+' / '+visible.map(q=>q.dataset.val));
  item.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}))
 };
 const enter=(key,v)=>{
  const t=root.querySelector('[data-sdfield="'+key+'"]');
  if(!t)throw Error('Missing field '+key);
  t.value=String(v);
  if(!t.reportValidity())throw Error('Invalid '+key+' '+v);
  t.dispatchEvent(new Event('change',{bubbles:true}))
 };
 const near=(a,b,t=.0005)=>Math.abs(a-b)<t;
 const fire=(target,type,x,y,extras={})=>target.dispatchEvent(new PointerEvent(type,{
   clientX:x,clientY:y,button:0,buttons:type==='pointerup'?0:1,pointerId:548,pointerType:'mouse',isPrimary:true,bubbles:true,cancelable:true,...extras}));
 const tapKey=(key,code,extra={})=>window.dispatchEvent(new KeyboardEvent('keydown',{key,code,bubbles:true,cancelable:true,...extra}));
 const clean=()=>{if($('sdModal').open)$('sdModal').close();if(files.open)files.close();resetPick();studio.projectionMode(false);
  S.labels='none';setPage('parts');S.tool='select';replace(demo());frame()};
 const shot=async(n)=>{await pause(220);await snap(n)};
 const layout=(tag)=>{
  const list=[...['bar9','sdPage','panel9','stock9','sdModal'].map($)].filter(q=>q.clientWidth);
  const deltas=list.map(q=>q.id+' '+(q.scrollWidth-q.clientWidth));
  log('SX fit',tag,deltas.join(' / '));
  check(list.filter(q=>q.id!=='bar9').every(q=>q.scrollWidth-q.clientWidth<5),'fit '+tag)
 };
 clean();
 check(validBay(model)&&!solution.faults.length,'base design');
 // NATIVE BLOCKS
 log('SANDBOX DONE')
}catch(e){console.error('OUTDOOR fail sandbox '+e.message+' '+e.stack)}
await window.ue.hall.push('sandboxVerified','');
return;
