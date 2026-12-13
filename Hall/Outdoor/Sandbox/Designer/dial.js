// Quarter turns preserve discrete socket and pipe directions. A drag on the
// brass arc uses screen angle so it remains usable in plan or elevation.
function turnDial(p){
 if(!inSandbox()||!drawingsAllowed()||S.tool!=='select'||!p||S.drag&&S.drag.k!=='yaw')return '';
 const c=projected(new V(p.x,p.y+size(p)[2]*.55,p.z));if(!c)return '';
 const [x,y]=c;
 const active=S.drag?.k==='yaw',ink=active?'#83f1cf':'#ffcc72';
 return '<g transform="translate('+x+' '+y+')" data-grip="part:yaw" class="sdGrip"><title>Drag around the centre to turn · 90° increments</title>'+
  '<path d="M 35 -59 A 69 69 0 0 1 68 -11" stroke="transparent" stroke-width="19" fill="none" pointer-events="stroke"/>'+
  '<path d="M 35 -59 A 69 69 0 0 1 68 -11" fill="none" stroke="#10222c" stroke-width="6"/>'+
  '<path d="M 35 -59 A 69 69 0 0 1 68 -11" fill="none" stroke="'+ink+'" stroke-width="2.5"/>'+
  '<path d="M 27 -64 l14 0 -6 10 Z M 69 -5 l-8 -11 12 -2 Z" fill="'+ink+'" stroke="#152730"/>'+
  '<circle cx="57" cy="-40" r="10" stroke="'+ink+'" fill="#0d212e"/><text x="57" y="-36" text-anchor="middle" fill="'+ink+'">↻</text></g>'+
  (active?chip(c,'Turn '+(S.drag.degrees||0)+'°',ink,38):'')
}
function turnGripStart(e,origin){
 const c=screen(origin),p=stagePoint(e);
 S.drag={kind:'part',k:'yaw',pointer:e.pointerId,start:p,origin,center:c,initial:Math.atan2(p.y-c.y,p.x-c.x),objects:selected(),degrees:0};
 if(e.isTrusted)root.setPointerCapture(e.pointerId);
 e.stopPropagation();e.preventDefault();markLayer()
}
function turnGripMove(g,pt){
 const c=g.center,theta=Math.atan2(pt.y-c.y,pt.x-c.x)-g.initial;
 const turns=Math.round(Math.atan2(Math.sin(theta),Math.cos(theta))/(Math.PI/2));
 g.degrees=turns*90;
 const turn=(turns+4)%4;
 if(g.move?.turn===turn)return;
 g.move=checkMove(g.objects,new V(),turn,null,true);updatePreview(g);markLayer()
}
function poseTrial(g){
 const changed=[];
 try{
  for(const p of g.move.trial){
   const n=objects.get(p.id);if(!n||!g.saved.nodes.includes(n))continue;
   n.visible=true;pose(n,p);changed.push(n)
  }
  projection.startDrag(changed);projection.translate(new V())
 }finally{for(const n of changed){n.visible=false;pose(n,find(n.userData.id))}}
}
