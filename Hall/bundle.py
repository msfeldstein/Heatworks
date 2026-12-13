"""Compile the shared Heatworks controls and solver into offline CEF resources."""
from pathlib import Path
import base64, sys
here = Path(__file__).resolve().parent
src = here.parent/'Game'/'Preview'
out = here/'Content'/'Controls'
out.mkdir(parents=True, exist_ok=True)
outdoor='--outdoor' in sys.argv
if outdoor:
    from Outdoor.build import adapt
def text(name, root=src):
    if outdoor and root in (src,here/'Controls'):
        return adapt(name,(root/name).read_text(encoding='utf8'))
    return (root/name).read_text(encoding='utf-8')
def local(name):
    return text(name, here/'Controls')
def change(s, old, new):
    if s.count(old)!=1:
        raise ValueError('Check controls hook '+old)
    return s.replace(old,new)
page=text('index.html')
for tag,name in [('DIAGRAM_CSS','diagrams.css'),('WORKSHOP_CSS','workshop.css'),('HALL9','hall.css'),('DIAGRAM_JS','diagrams.js')]:
    page=change(page,'/*'+tag+'*/',text(name))
page=change(page,'<!--HALL9-->',text('hall.html'))
page=change(page,'</style>',local('hall.css')+'</style><div id="loading">HEATWORKS &nbsp; / &nbsp; PREPARING ASSEMBLY HALL</div>')
runtime='/*\n'+text('LICENSE')+'\n*/\n'+text('build/three.min.js')
page=change(page,'/*THREE*/',runtime)
storage=local('storage.js')
if outdoor:
    storage=change(storage,'for(const data of slots)if(data)JSON.parse(data);',
        '''for(const [i,data] of slots.entries())if(data){
 try{JSON.parse(data)}catch(e){
  if(i!==1)throw e;
  console.warn('Named assemblies could not be decoded. Saving named copies is disabled until recovery.')
 }
}''')
page=change(page,"const wasm='",storage+"\nconst wasm='")
export_line=next(line for line in page.splitlines() if 'link.href=URL.createObjectURL(new Blob([csv]' in line)
page=change(page,export_line,'  saveStates(csv);')
page=change(page,'__WASM__',base64.b64encode(((here/'Outdoor' if outdoor else src)/'sim.wasm').read_bytes()).decode('ascii'))
page=change(page,'<script type="module">','''<script>
function report(e){console.error(String(e?.stack||e));const o=document.getElementById("loading");if(o)o.textContent="Assembly error · "+(e?.message||e)}
window.addEventListener("error",e=>report(e.error||e.message));window.addEventListener("unhandledrejection",e=>report(e.reason));
</script><script type="module">''')
client=change(text('game.js'),'/*ENGINEERING*/',text('engineering.js'))
client=change(client,'/*WORKSHOP*/',text('parallel.js')+'\n'+text('workshop.js'))
client=change(client,'const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,preserveDrawingBuffer:true});',local('bridge.js')+'\nconst renderer=viewportStub();')
client=change(client,'function build(){','function build(){projection.changed();')
client=change(client,';animate(0);',';requestAnimationFrame(animate);')
client=change(client,'renderer.render(scene,camera);','projection.render(false,view,camera,world,plant,null,[],anim.map(a=>a.ball),plume,hover,fans);')
page=change(page,'/*CLIENT*/',client)
scene=change(text('assembly-world.js'),'const gpu=new T.WebGLRenderer({canvas:surface,antialias:true,alpha:true,preserveDrawingBuffer:true});','const gpu=viewportStub();')
scene=change(scene,'root.userData.id=p.id;',local('equipment.js')+'\nroot.userData.id=p.id;')
# Replace the stepped proxy used by the preview with the native casing.
scene=scene[:scene.index('  for(let j=0;j<10;j++){\n   const rad=1.38')]+scene[scene.index('  b(shade,0,2,0,w*.76'):]
if not outdoor:scene=change(scene,'const walls=[];',"""for(let i=-23;i<=23;i++){
  const co=i%4===0?0x596d79:0x697c87;
  b(co,2*i,.001,0,.018,.008,64);
  if(Math.abs(i)<16)b(co,0,.001,2*i,96,.008,.018)
 }
 for(let x=-30;x<=30;x+=4)for(let z=-16;z<=16;z+=4){
  b(0x9caeb9,x,.007,z,.32,.009,.031);b(0x9caeb9,x,.007,z,.031,.009,.32)
 }
 const walls=[];""")
hall=text('assembly.js')
for tag,data in [('MODEL9',text('assembly-model.js')),('PUMPS12',text('pumps.js')),('WORLD9',scene)]:
    hall=change(hall,'/*'+tag+'*/',data)
hall=hall[:hall.index(' function icons(){')]+local('icons.js')+'\n'+hall[hall.index(' function catalog(){'):]
hall=change(hall,'gpu.render(bayScene,cam);','projection.render(true,stage,cam,hall,rig,pipes,[cover,ghost,pencil],glints.map(a=>a.dot),puffs,null,[]);')
if outdoor:hall=change(hall,'puffs,null,[]);','puffs,null,[],drivePlan());')
hall=change(hall,'const rad=diameter;', 'const rad=diameter;group.userData.route={c,pts,diameter};')
hall=change(hall,'beam(group,c,a.toArray(),b.toArray(),rad,true);','beam(group,c,a.toArray(),b.toArray(),rad,true).userData.pickOnly=true;')
hall=change(hall,'rad*1.01,rad*1.01,rad*1.01,group);','rad*1.01,rad*1.01,rad*1.01,group).userData.pickOnly=true;')
for hook in ['function drawPlant(){','function clearCarry(){','ghost=module9(p);']:
    hall=change(hall,hook,hook+'projection.changed();')
hall=change(hall,"$('autosave9').textContent=write(key9,model)?'Draft saved locally':'Browser storage unavailable'","$('autosave9').textContent=write(key9,model)?'Draft saved locally':'Storage unavailable'")
if outdoor:
    hall=change(hall,'group.userData.route={c,pts,diameter};',"group.userData.route={c:line===i&&['warm','cool'].includes(service)?0xffef94:c,pts,diameter};")
page=change(page,'/*ASSEMBLY*/',hall)
page=page.replace('in this browser','on this computer').replace('Browser storage unavailable','Storage unavailable')
target=out/('yard.html' if outdoor else 'index.html')
if outdoor:
    page=page.replace('PREPARING ASSEMBLY HALL','PREPARING OUTDOOR SITE')
def check_module(html):
    # Validate the assembled JS too. Template substitutions can break a
    # syntactically valid fragment. Keep the last working UI on failure.
    import shutil, subprocess
    node=shutil.which('node')
    if not node:return
    js=html.split('<script type="module">')[-1].split('</script>')[0]
    run=subprocess.run([node,'--input-type=module','--check'],input=js.encode('utf8'),capture_output=True)
    if run.returncode:
        err=run.stderr.decode('utf8','replace').splitlines()
        raise ValueError('Invalid assembled JavaScript\n'+'\n'.join(x[:240] for x in err[:10]))
if outdoor:check_module(page)
target.write_text(page,encoding='utf8')
if '--test' in sys.argv and outdoor:
    hook=' return {enter:enter9,render:render9,'
    test=change(page,hook,text('test.js',here/'Outdoor')+'\n'+hook)
    test=change(test,'/*PROCESS_TESTS*/',text('process-tests.js',here/'Outdoor'))
    if '--sandbox-test' in sys.argv:
        tests=here/'Outdoor'/'Sandbox'/'Tests'
        suite=text('native.js',tests)
        blocks=[a[5:] for a in sys.argv if a.startswith('--sx-')]
        for key in blocks:
            if not key.replace('_','').isalnum():raise ValueError('Bad sandbox test name')
        suite=change(suite,'// NATIVE BLOCKS','\n'.join('{\n'+text(key+'.js',tests)+'\n}' for key in blocks))
        test=change(test,'/*WATER_SHOTS*/',suite)
    elif '--studio-tests' in sys.argv or '--studio-baseline' in sys.argv:
        suite='native_before.js' if '--studio-baseline' in sys.argv else 'native_tests.js'
        studio_test=text(suite,here/'Outdoor'/'Studio')
        if '--studio-duty' in sys.argv:
            studio_test=change(studio_test,'// ADD_NATIVE',text('operating_test.js',here/'Outdoor'/'Studio')+'\n // ADD_NATIVE')
        if '--studio-projects' in sys.argv:
            studio_test=change(studio_test,'// ADD_NATIVE',text('commission_test.js',here/'Outdoor'/'Studio')+'\n // ADD_NATIVE')
        if '--studio-site' in sys.argv:
            studio_test=change(studio_test,'// ADD_NATIVE',text('site_test.js',here/'Outdoor'/'Studio')+'\n // ADD_NATIVE')
        if '--studio-wires' in sys.argv:
            studio_test=change(studio_test,'// ADD_NATIVE',text('connection_test.js',here/'Outdoor'/'Studio')+'\n // ADD_NATIVE')
        if '--studio-tours' in sys.argv:
            studio_test=change(studio_test,'// ADD_NATIVE',text('tour_test.js',here/'Outdoor'/'Studio')+'\n // ADD_NATIVE')
        if '--studio-input' in sys.argv:
            studio_test=change(studio_test,'// ADD_NATIVE',text('gestures_test.js',here/'Outdoor'/'Studio')+'\n // ADD_NATIVE')
        if '--studio-timing' in sys.argv and suite=='native_tests.js':
            timing=text('native_before.js',here/'Outdoor'/'Studio')
            timing=timing[timing.index(' replace(demo());'):timing.index(" log('STUDIO DONE')")]
            studio_test=change(studio_test,'// ADD_NATIVE','{\n'+timing+'\n}\n // ADD_NATIVE')
        if '--studio-views' in sys.argv:
            studio_test=change(studio_test,'// VISUAL_TESTS',text('visual_tests.js',here/'Outdoor'/'Studio'))
        if '--exit-on-qa' in sys.argv:
            studio_test=studio_test.rstrip().removesuffix('return;')+"\n await window.ue.hall.push('sandboxVerified','');return;"
        test=change(test,'/*WATER_SHOTS*/',studio_test)
    elif '--plant-regression' in sys.argv:
        suites=['exhaust_tests.js','stream_tests.js','cooling_tests.js','motion_tests.js']
        next_test='\n replace(demo());frame();\n'.join(text(k,here/'Outdoor').rstrip().removesuffix('return;') for k in suites)
        end="await window.ue.hall.push('sandboxVerified','');" if '--exit-on-qa' in sys.argv else ''
        test=change(test,'/*WATER_SHOTS*/',next_test+'\n log("ALL PLANT SUITES DONE");'+end+'return;')
    elif '--career-tests' in sys.argv:
        extra=text('utility_tests.js',here/'Outdoor')
        if '--shift-tests' in sys.argv:
            extra=text('shift_tests.js',here/'Outdoor').rstrip().removesuffix('return;')+'\n'+extra
        test=change(test,'/*WATER_SHOTS*/',extra)
    elif '--shift-tests' in sys.argv:
        test=change(test,'/*WATER_SHOTS*/',text('shift_tests.js',here/'Outdoor'))
    if '--lp-tests' in sys.argv:
        test=change(test,'/*WATER_SHOTS*/',text('exhaust_tests.js',here/'Outdoor'))
    if '--stream-tests' in sys.argv:
        test=change(test,'/*WATER_SHOTS*/',text('stream_tests.js',here/'Outdoor'))
    if '--cooling-tests' in sys.argv:
        test=change(test,'/*WATER_SHOTS*/',text('cooling_tests.js',here/'Outdoor'))
    if '--motion-tests' in sys.argv:
        test=change(test,'/*WATER_SHOTS*/',text('motion_tests.js',here/'Outdoor'))
    if '--rack-shots' in sys.argv:
        test=change(test,'await pause(1100);','await pause(870);')
        test=change(test,'await pause(500)','await pause(350)')
        test=change(test,'/*WATER_SHOTS*/',text('rack_shots.js',here/'Outdoor'))
    if '--reactor-shots' in sys.argv:
        test=change(test,'/*WATER_SHOTS*/',text('reactor_shots.js',here/'Outdoor'))
    if '--valley-shots' in sys.argv:
        test=change(test,'/*VALLEY_SHOTS*/',text('valley_shots.js',here/'Outdoor'))
    if '--water-shots' in sys.argv:
        test=change(test,'/*WATER_SHOTS*/',text('water_shots.js',here/'Outdoor'))
    check_module(test)
    (out/'yard-test.html').write_text(test,encoding='utf8')
elif '--test' in sys.argv:
    # Keep every regression run isolated from real projects, including site and library.
    tests=text('test_hall.js',src.parent/'Tools')
    test=change(page,' return {enter:enter9,render:render9,',tests+"""
 setTimeout(()=>{verify9();console.log('HALL REGRESSION '+document.body.dataset.hall+' '+(document.querySelector('[style*="777"]')?.textContent||''))},1500);
 return {enter:enter9,render:render9,""")
    test=change(test,'verify9();console.log(','''verify9();disk.readslot(0).then(s=>console.log('NATIVE SAVE '+(JSON.parse(s).parts.length===11?'pass':'fail')));
 saveStates('State,Location,Pressure_bar_abs,Temperature_C\\r\\n1,Test,1,100');
 console.log(''')
    (out/'test.html').write_text(test,encoding='utf8')
print('Hall controls compiled', target.stat().st_size,'bytes')
