"""Publish the QA examples as a self-contained local schematic viewer."""
from pathlib import Path
import json
here=Path(__file__).parent
def read(name):
    return (here/name).read_text(encoding='utf8')
samples=json.loads(read('../Saved/OutdoorQA/Trains.json'))
assert isinstance(samples,list) and len(samples)==6 and 'nodes' in samples[0]
samples[-1]['name']='Closed heater'
page="""<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Heatworks • Process schematics</title><style>body{margin:0;background:#10232f}
"""+read("process.css")+"""
#processY select{font:600 14px 'Segoe UI',sans-serif;color:#c1f2df;border:1px solid #46665e;background:#1a393d;padding:8px 12px;border-radius:6px;max-width:28vw}
</style><dialog id="processY" aria-label="Example plant schematic"></dialog><script>
"""+'\n'.join(read('process-'+suffix+'.js') for suffix in ['layout','symbols','view'])+"""
const sheets="""+json.dumps(samples,ensure_ascii=False).replace('<',r'\u003c')+""";
const host=document.getElementById('processY'),layouts=[];
function show(i){
 const result=processView(host,sheets[i],null,null,layouts[i]);layouts[i]=result.positions;
 const list=document.createElement('select');list.setAttribute('aria-label','Choose a solved example');
 for(const [j,s] of sheets.entries())list.add(new Option(s.name,j,false,i===j));
 list.onchange=()=>{const j=+list.value;host.addEventListener('close',()=>setTimeout(()=>show(j),0),{once:true});host.close()};
 host.querySelector('.pdHead').append(list)
}
show(Math.max(0,Math.min(sheets.length-1,Number(location.hash.slice(1))||0)));
</script></html>"""
(here.parent.parent/'Process schematics.html').write_text(page,encoding='utf8')
