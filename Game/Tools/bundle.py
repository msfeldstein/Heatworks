from pathlib import Path
import base64
root=Path(__file__).resolve().parents[1]
p=root/'Preview'
s=(p/'index.html').read_text(encoding='utf8')
s=s.replace('/*DIAGRAM_CSS*/',(p/'diagrams.css').read_text(encoding='utf8')).replace('/*DIAGRAM_JS*/',(p/'diagrams.js').read_text(encoding='utf8'))
s=s.replace('/*WORKSHOP_CSS*/',(p/'workshop.css').read_text(encoding='utf8'))
assembly=(p/'assembly.js').read_text(encoding='utf8')
for tag,file in [('PUMPS12','pumps.js'),('MODEL9','assembly-model.js'),('WORLD9','assembly-world.js')]:
    assembly=assembly.replace('/*'+tag+'*/',(p/file).read_text(encoding='utf8'))
s=s.replace('/*ASSEMBLY*/',assembly).replace('<!--HALL9-->',(p/'hall.html').read_text(encoding='utf8')).replace('/*HALL9*/',(p/'hall.css').read_text(encoding='utf8'))
runtime=(p/'build/three.min.js').read_text(encoding='utf8')
license=(p/'LICENSE').read_text(encoding='utf8')
client=(p/'game.js').read_text(encoding='utf8').replace('/*ENGINEERING*/',(p/'engineering.js').read_text(encoding='utf8'))
client=client.replace('/*WORKSHOP*/',(p/'parallel.js').read_text(encoding='utf8')+'\n'+(p/'workshop.js').read_text(encoding='utf8'))
s=s.replace('/*THREE*/','/*\n'+license+'\n*/\n'+runtime).replace('__WASM__',base64.b64encode((p/'sim.wasm').read_bytes()).decode('ascii')).replace('/*CLIENT*/',client)
(root.parent/'Play Heatworks.html').write_text(s,encoding='utf8')

