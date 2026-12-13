"""Summarise completed QA logs. Reads test output only, never player files."""
from pathlib import Path
import json, re
base=Path(__file__).resolve().parents[2]
folder=base.parents[1]/'Setup'
suites={
 'SandboxFinishEdit':'PARCEL,PLANS,FIXTURE,CORRIDORS,INDEX,GROW,CAMPUS,COORDINATION,SANDBOX',
 'SandboxFinishSources':'SUPPLIES,SECTIONS,GRID,BATTERY,EXPORT,CELLS,SOLAR,SANDBOX',
 'SandboxFinishLive':'EXHIBITS,ACCESS,FLEET,ATLAS,BASIN,SANDBOX',
 'SandboxFinishStudio':'ECONOMICS,PATHS,ENVELOPE,CIVIL,CONNECTIONS,TOURS,GESTURES,STUDIO',
 'SandboxFinishMachines':'LP HEADER,PROCESS FLOW,WATER FX,MOTION,ALL PLANT SUITES',
 'SandboxFullSize':'SCALE,CAMPUS,COORDINATION,FLIGHT,SANDBOX',
 'SandboxTerrain2':'ATLAS,MILL,SANDBOX',
 'SandboxPortfolio2':'PROFILES,MANUAL,WHOLE,SANDBOX',
 'SandboxFinalSave':'NAMED,WHOLE,MANUAL,EXHIBITS,FLIGHT,SANDBOX',
 'SandboxFinalSmall':'GROUNDS,MANUAL,WHOLE,PLANS,SHOP,YARD,EXHIBITS,SANDBOX'
}
def checked(name,markers):
    text=(folder/(name+'.log')).read_text(encoding='utf-8-sig',errors='replace')
    expected=['PROCESS CHECKS','REGRESSION']+markers.split(',')
    for k in expected:
        if 'OUTDOOR '+k+' DONE' not in text:
            raise ValueError((name,'missing completion marker',k))
    for k in ['OUTDOOR fail ','Fatal error:','Unhandled Exception:', 'Assertion failed:', 'Uncaught ReferenceError:','Uncaught TypeError:','Uncaught SyntaxError:']:
        if k in text:
            raise ValueError((name,k))
    if 'LogExit: Exiting.' not in text or 'Hall equipment online:' not in text:
        raise ValueError((name,'unverified startup or shutdown'))
    images=re.findall(r'Tracing Screenshot "Outdoor(\d+)" taken with size: (\d+) x (\d+)',text)
    sizes=sorted(set((int(w),int(h)) for _,w,h in images))
    entry=dict(resolutions=sizes,suites=expected,passMessages=text.count('OUTDOOR pass '),captures=len(images))
    if name=='SandboxFullSize':
        trial=text.split('OUTDOOR SX eight steady')[1].split('OUTDOOR SX eight done')[0]
        # Discard the interval containing the pre-trial screenshot.
        pattern=r'Yard frames (\d+) wall fps ([\d.]+) median ([\d.]+) p95 ([\d.]+) max ([\d.]+) ms'
        ticks=re.findall(pattern,trial)
        if len(ticks)<3:raise ValueError('Need two complete 480-frame intervals')
        entry['orbit']=[dict(frames=int(n),fps=float(f),medianMS=float(med),p95MS=float(p95),maxMS=float(hi))
            for n,f,med,p95,hi in ticks[1:]]
        q=re.search(r'OUTDOOR SX eight done (\d+) ([\d.]+) ([\d.]+) ([\d.]+)',text)
        entry['camera']={k:round(float(x),3) for k,x in zip(['count','medianMS','p95MS','maxMS'],q.groups())}
    if name=='SandboxFinishStudio':
        q=re.search(r'OUTDOOR STUDIO timing ([\d./]+) ([\d./]+) ([\d./]+)',text)
        entry['timings_ms_p50_p95_p99']={k:[float(t) for t in s.split('/')] for k,s in zip(['solve','reuseDraw','controls'],q.groups())}
    return entry
if __name__=='__main__':
    rows={name:checked(name,blocks) for name,blocks in suites.items()}
    result=base/'Sandbox'/'Native.json'
    result.write_text(json.dumps(rows,indent=2)+'\n',encoding='utf8')
    print('PASS',len(rows),'native Unreal runs,',sum(v['captures'] for v in rows.values()),'captures,',sum(v['passMessages'] for v in rows.values()),'pass messages with repeated smoke tests')
