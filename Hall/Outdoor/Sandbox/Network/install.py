def install_network(name,rep,asset,css):
    def read(path):return asset('Network/'+path)

    if name=='assembly.js':
        rep("function processView(root,d,locate,initial,prior){","function processView(root,d,locate,initial,prior,designer=null,refresh=null){")
        rep("if(n){\n   const incident=conn(n.id);","if(designer)html+=designer.markup(n,e);\n  if(n){\n   const incident=conn(n.id);")
        rep("if(b.dataset.filter){\n   filter=b.dataset.filter;","if(designer&&b.dataset.build)return designer.command(b.dataset.build,selection,select,refresh,root);\n  if(b.dataset.filter){\n   filter=b.dataset.filter;")
        rep("root.classList.toggle('pdShowSide',!!item);","root.classList.toggle('pdShowSide',!!item||!!designer?.enabled);")
        rep("""root.addEventListener("close",()=>{observer.disconnect();if(root.open)return;root.innerHTML='';root.onclick=null;root.onkeydown=null},{once:true});""","""const dispose=()=>{observer.disconnect();root.removeEventListener('close',dispose);if(root.open)return;root.innerHTML='';root.onclick=null;root.onkeydown=null};
 root.addEventListener('close',dispose);""")
        rep("return {positions,lines:()=>lines,select,fit,close}","return {positions,lines:()=>lines,select,fit,close,dispose}")
        rep("function openProcess(){\n if(!active||pdDialog.open||",asset('Network/diagram.js')+"""
function openProcess(event=null){
 const refreshing=!!event?.designer;
 if(!active||pdDialog.open&&!refreshing||""")
        rep(' const snap=processData();',""" const snap=processData();
 const tools=refreshing?event.designer:diagramTools();
 if(refreshing)pdState?.dispose();""")
        rep("},initial,key===pdKey?pdState?.positions:null);","""},refreshing?event.target:initial,key===pdKey?pdState?.positions:null,tools,target=>openProcess({designer:tools,target}));""")
        rep("pair('Inside Ø',(r.run.count>1?r.run.count+' × ':'')+r.run.id+' mm')","pair('Inside Ø',(r.run.count>1?r.run.count+' × ':'')+r.run.id+spoolLayout(r).filter(c=>c.kind===3).map(c=>' → '+c.end).join('')+' mm')")
    if name=='hall.css' and css:
        rep('/* Assembly studio.', '''#processY .hwPd{display:grid;gap:7px;margin:10px 0 14px;padding:10px;background:#172f3b;border:1px solid #325467;border-radius:8px}
#processY .hwPd>div{display:flex;gap:4px;justify-content:space-between}
#processY .hwPd :is(select,input){min-width:0;width:100%;padding:7px;border-radius:5px;border:1px solid #406477;background:#0b1b25;color:#d4ecef;font-size:12px}
#processY .hwPd label{min-width:0;color:#a3cecc;font-size:11px}
#processY .hwPd [data-build]{font-size:12px;display:block;color:#8aefcb;background:#173c40;border-color:#376e6c;padding:7px;flex:1}
#processY .hwPd [data-build]:hover{background:#24615d}
#processY .hwPd [data-build=remove],#processY .hwPd [data-build=unlink]{color:#ffb599;background:#382e2f}
#processY .hwPd p{margin:0;font-size:12px}
#processY .hwPd [role=status]{color:#ffc876}
/* Assembly studio.''')
