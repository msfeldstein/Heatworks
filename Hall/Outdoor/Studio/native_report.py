"""Generate a compact QA record from isolated Outdoor logs. Do not publish raw logs."""
import hashlib, json, re, statistics, sys
from pathlib import Path

root = Path(__file__).resolve().parent
hall = root.parents[1]
logs = hall.parent / 'Setup'
suites = {
    'StudioFinish': ['ECONOMICS','PATHS','GESTURES','STUDIO'],
    'StudioFinalCareer': ['SHIFT', 'UTILITY SIM', 'UTILITY'],
    'StudioMechanical': ['LP HEADER', 'PROCESS FLOW', 'WATER FX', 'MOTION', 'ALL PLANT SUITES'],
    'StudioCertification': ['ECONOMICS','PATHS','ENVELOPE','PROJECTS','CIVIL','CONNECTIONS','TOURS','GESTURES','STUDIO']
}

def read_log(name):
    return (logs/(name+'.log')).read_text(encoding='utf-8-sig', errors='replace')

def report(name, markers, require_exit=True):
    s = read_log(name)
    required = ['PROCESS CHECKS', 'REGRESSION', *markers]
    missing = [k for k in required if 'OUTDOOR '+k+' DONE' not in s]
    errors = re.findall(r'OUTDOOR fail[^\n]*|Uncaught \w+Error[^\n]*|Fatal error[^\n]*',s)
    resolution = re.search(r'-ResX=(\d+) -ResY=(\d+)',s).groups()
    assert not errors, (name,errors[:2])
    assert not missing, (name, missing)
    assert not require_exit or 'LogExit: Exiting.' in s, name+' has not exited'
    assert '-HallQA' in s and '-Outdoor' in s
    entry = dict(size=' × '.join(resolution), suites=required, passMessages=s.count('OUTDOOR pass '))
    # Include periods with uploads, image captures, tours and camera movement.
    pattern = r'Yard frames (\d+) wall fps ([\d.]+) median ([\d.]+) p95 ([\d.]+) max ([\d.]+) ms, (\d+) uploads ([\d.]+) ms mean'
    batches = [list(map(float, m)) for m in re.findall(pattern,s)]
    if batches:
        uploads = sum(m[5] for m in batches)
        mid = lambda j: statistics.median(m[j] for m in batches)
        entry['offscreen'] = dict(windows=len(batches), frames=int(sum(m[0] for m in batches)),
           medianWindowFPS=mid(1), medianWindowP50ms=mid(2), medianWindowP95ms=mid(3),
           worstFrameMs=max(m[4] for m in batches), uploads=int(uploads),
           meanUploadMs=round(sum(m[5]*m[6] for m in batches)/max(uploads,1),3))
    if name=='StudioFinish':
        assert s.count('OUTDOOR pass cost preview unobstructed ')==3
    if name=='StudioCertification':
        timing=re.search(r'OUTDOOR STUDIO timing ([\d./]+) ([\d./]+) ([\d./]+)',s)
        assert timing
        entry['p50_p95_p99_ms'] = dict(zip(['solve','describeScene','cameraInterval'], [list(map(float,a.split('/'))) for a in timing.groups()]))
        entry['syntheticPointerMs'] = {a:[float(b),float(c)] for a,b,c in re.findall(r'OUTDOOR MOVE ([\w:]+) p50 ([\d.]+) p95 ([\d.]+)',s)}
        assert len(entry['syntheticPointerMs'])>=3
        assert len(re.findall('OUTDOOR SHOWCASE ',s)) == 5
        for case in ['P&ID locates fitting','steam profile to 3D','identify throttle loss','tour machine data',
            'alternate rotor','feed pump tour','sloped leg unchanged when pinned','invalidate moved frame',
            'annual study restored original','resume accepted project','career isolated']:
            assert 'OUTDOOR pass '+case in s, case
    return entry

def filehash(file):
    data=(hall/file).read_bytes()
    return hashlib.sha256(data).hexdigest()

if __name__=='__main__':
    if len(sys.argv)>1:
        for key in sys.argv[1:]:
            print(key, report(key,suites[key],False))
    else:
        result={k:report(k,v) for k,v in suites.items()}
        result['sha256']={name:filehash(name) for name in [
            'Outdoor/sim.wasm','Content/Controls/yard.html','Binaries/Win64/UnrealEditor-HeatworksHall.dll']}
        page=(hall/'Content/Controls/yard.html').read_text(encoding='utf8')
        assert all(x in page for x in ['function steamSheet(', 'function pathChoices(', 'function yearSheet(', 'function machineCaption('])
        assert all(x not in page for x in ['OUTDOOR pass', 'TOURS DONE','STUDIO DONE','ALL PLANT SUITES DONE'])
        (root/'native_results.json').write_text(json.dumps(result,indent=2,ensure_ascii=False),encoding='utf8')
        print(json.dumps(result,indent=2))
