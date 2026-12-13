"""Build and audit Heatworks for Windows. No publishing or Windows policy changes."""
import argparse, datetime, hashlib, json, os, re, subprocess, sys
from pathlib import Path
from urllib.parse import urlsplit

ROOT=Path(__file__).resolve().parent
WS=ROOT.parent
PROJECT=ROOT/'HeatworksHall.uproject'
DEFAULT_UE=Path(os.environ.get('ProgramFiles',r'C:\Program Files'))/'Epic Games'/'UE_5.9'
if Path(r'F:\Epic Games\UE_5.9\Engine\Build\BatchFiles\Build.bat').is_file():
    DEFAULT_UE=Path(r'F:\Epic Games\UE_5.9')
ENGINE=Path(os.environ.get('HEATWORKS_UE',DEFAULT_UE))/'Engine'
BATCH=ENGINE/'Build'/'BatchFiles'
BIN=ROOT/'Binaries'/'Win64'
EDITOR=BIN/'UnrealEditor-HeatworksHall.dll'
GAME='HeatworksHall-Win64-Shipping.exe'
YARD=ROOT/'Content'/'Controls'/'yard.html'
TOOLS=Path(os.environ.get('ProgramFiles(x86)',r'C:\Program Files (x86)'))/'Windows Kits'/'10'/'bin'
def require(ok,msg):
    if not ok:raise RuntimeError(msg)
def env():
    v=os.environ.copy()
    temp=WS/'Setup'/'BuildTemp'
    temp.mkdir(exist_ok=True,parents=True)
    v.update(TEMP=str(temp),TMP=str(temp),DOTNET_NOLOGO='1',DOTNET_CLI_TELEMETRY_OPTOUT='1')
    v['UE-LocalDataCachePath']=str(WS/'Tools'/'DerivedDataCache')
    return v
def run(*args):
    subprocess.run([str(a) for a in args],env=env(),cwd=ROOT,check=True)
def build(target,config):
    run(BATCH/'Build.bat',target,'Win64',config,'-Project='+str(PROJECT),
        '-WaitMutex','-NoHotReloadFromIDE','-MaxParallelActions=3')
def sha(path):
    with path.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def check_source():
    content=YARD.read_text(encoding='utf-8')
    for key in ['OUTDOOR WORKS','valleyY','processButtonY','waterCut','yardPiping']:
        require(key in content,'Missing outdoor feature '+key)
    require('OUTDOOR REGRESSION DONE' not in content and '/*PROCESS_TESTS*/' not in content,'QA controls in production')
    for name in ('Valley','Current','Cirrus','Forest','Canopy','Paving','EquipmentFinish','PrairiePWR','BankGrass','Drift','FieldMirror','Outcrop','Passage','ReceiverPanel','RidgeTree','Riffle','Terrace','Wildwood'):
        require((ROOT/'Content'/'Heatworks'/('M_'+name+'.uasset')).is_file(),'Missing material '+name)
    require(len(list((ROOT/'Content/Heatworks/Landscape').glob('*.uasset')))>=11,'Missing landscape maps')
    require((ROOT/'Content/Scenery/ValleyStand.bin').is_file(),'Missing valley mesh data')
    for i in range(17):
        require((YARD.parent/'Stations'/f'{i}.png').is_file(),f'Missing station gallery photo {i}')
    print('Outdoor controls, materials and textures present.')
def package():
    require((BIN/GAME).is_file() and EDITOR.is_file(),'Build both Windows targets before cooking')
    folder=WS/'Releases'/datetime.datetime.now().strftime('Windows-%Y%m%d-%H%M%S')
    folder.mkdir(parents=True)
    print('Staging into',folder,flush=True)
    # Never relink the editor DLL between its signature and the cook.
    run(BATCH/'RunUAT.bat','BuildCookRun','-project='+str(PROJECT),'-nop4','-unattended',
        '-platform=Win64','-clientconfig=Shipping','-skipbuild','-skipbuildeditor','-skipbuildclient',
        '-cook','-stage','-pak','-iostore','-package','-prereqs','-nodebuginfo','-archive',
        '-archivedirectory='+str(folder),'-utf8output')
    matches=list(folder.rglob('HeatworksHall.exe'))
    require(len(matches)==1,'Expected one standalone Windows launcher')
    return matches[0].parent
def inspect(root):
    launcher=root/'HeatworksHall.exe'
    game=root/'HeatworksHall'/'Binaries'/'Win64'/GAME
    ui=root/'HeatworksHall'/'Content'/'Controls'/'yard.html'
    require(launcher.is_file() and game.is_file(),'Missing launcher or Shipping game')
    require(ui.is_file() and sha(ui)==sha(YARD),'Staged outdoor controls are absent or stale')
    for i in range(17):
        image=ui.parent/'Stations'/f'{i}.png'
        require(image.is_file() and sha(image)==sha(YARD.parent/'Stations'/image.name),f'Stale station gallery photo {i}')
    require(not list(root.rglob('yard-test.html')),'Unexpected QA bundle')
    require(any(root.rglob('libcef.dll')),'Missing Unreal embedded UI runtime')
    require(any(root.rglob('*.utoc')) and any(root.rglob('*.ucas')),'Missing cooked game content')
    require((root/'Engine/Extras/Redist/en-us/vc_redist.x64.exe').is_file() or any(root.rglob('UE*Prereq*x64.exe')),'Missing Windows runtime prerequisites')
    return [launcher,game]
def sign_tool():
    choices=[p for p in TOOLS.glob('*/x64/signtool.exe') if re.fullmatch(r'\d+(\.\d+)+',p.parents[1].name)]
    require(choices,'Windows SDK x64 SignTool missing')
    return max(choices,key=lambda p:tuple(map(int,p.parents[1].name.split('.'))))
def verify(file):
    run(sign_tool(),'verify','/pa','/all','/v',file)
def sign(file,opts):
    require(opts.metadata and opts.dlib,'Supply --metadata and --dlib to sign with a Public Trust profile')
    meta=opts.metadata.resolve()
    lib=opts.dlib.resolve()
    require(lib.name.lower()=='azure.codesigning.dlib.dll' and lib.is_file(),'Supply the Microsoft x64 Artifact Signing client library')
    data=json.loads(meta.read_text(encoding='utf-8-sig'))
    url=urlsplit(data.get('Endpoint',''))
    require(url.scheme=='https' and (url.hostname or '').endswith('.codesigning.azure.net'),'Expected an Azure public signing endpoint')
    for key in ('CodeSigningAccountName','CertificateProfileName'):
        require(re.fullmatch('[A-Za-z0-9-]+',data.get(key,'')),'Supply '+key)
    verify(lib)
    run(sign_tool(),'sign','/v','/fd','SHA256','/tr','http://timestamp.acs.microsoft.com','/td','SHA256',
        '/dlib',lib,'/dmdf',meta,file)
    verify(file)
def audit(root):
    files=inspect(root)
    for item in files:verify(item)
    report=[]
    for item in sorted(root.rglob('*')):
        if not item.is_file() or item.suffix.lower() not in ('.exe','.dll'):continue
        ok=subprocess.run([sign_tool(),'verify','/pa',str(item)],capture_output=True).returncode==0
        report.append(dict(path=item.relative_to(root).as_posix(),sha256=sha(item),signature_verified=ok))
    dest=root.parent/'windows-signature-audit.json'
    dest.write_text(json.dumps(report,indent=2),encoding='utf-8')
    print('Signature inventory:',dest)
    require(all(r['signature_verified'] for r in report),'Review unverified dependencies with their publisher before release.')
def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('action',choices=['check','build','sign-editor','package','sign-package','audit'])
    parser.add_argument('--dlib',type=Path)
    parser.add_argument('--metadata',type=Path)
    parser.add_argument('--folder',type=Path)
    opts=parser.parse_args()
    if opts.action=='build':
        run(ROOT/'Outdoor'/'solver.cmd')
        run(sys.executable,ROOT/'bundle.py','--outdoor')
        check_source()
        build('HeatworksHallEditor','Development')
        build('HeatworksHall','Shipping')
        return
    check_source()
    if opts.action=='check':
        print('Windows SDK:',sign_tool())
        for item in (EDITOR,BIN/GAME):
            print(item.name,sha(item) if item.is_file() else 'not built')
    if opts.action=='sign-editor':sign(EDITOR,opts)
    if opts.action=='package':
        root=package()
        inspect(root)
        print('Staged (pending signature checks):',root)
    if opts.action in ('audit','sign-package'):
        require(opts.folder,'Specify --folder pointing to the staged Windows directory')
        root=opts.folder.resolve()
        require(root.is_relative_to((WS/'Releases').resolve()),'Expected a Heatworks release directory')
        if opts.action=='sign-package':
            for item in inspect(root):sign(item,opts)
        audit(root)
if __name__=='__main__':
    try:main()
    except (RuntimeError,OSError,ValueError,subprocess.CalledProcessError) as err:
        sys.exit(str(err))
