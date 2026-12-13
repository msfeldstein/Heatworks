"""Run from Hall with the bundled controls built. Only --draft reads the
local draft. Never reads career data or writes to the game's save slots."""
import hashlib, json, os, subprocess, sys, argparse
from pathlib import Path

here=Path(__file__).resolve().parent
hall=here.parents[2]
yard=hall/'Content/Controls/yard.html'
def digest(f):
    with f.open('rb') as stream:
        return hashlib.file_digest(stream,'sha256').hexdigest()
def main():
    args=argparse.ArgumentParser()
    args.add_argument('--draft',action='store_true',help='Also check a copy of this computer’s current draft')
    cfg=args.parse_args()
    env=dict(os.environ,PYTHONIOENCODING='utf8')
    thermo=hall.parent/'Tools'/'steamdeps'
    if thermo.is_dir():
        env['PYTHONPATH']=os.pathsep.join([str(thermo),env.get('PYTHONPATH','')])
    draft=hall/'Saved/OutdoorDesigns/Draft.json'
    before=digest(draft) if cfg.draft else None
    build=digest(yard)
    checks={}
    for f in ['test_navigation.cjs','test_models.cjs','test_process.cjs','test_streams.cjs',
        'Studio/checks.cjs','Studio/panels.cjs','Studio/verify_physics.py','Sandbox/Tests/verify_moisture.py',
        *['Sandbox/Tests/'+n for n in ('balance.cjs','manifold.cjs','switchyard.cjs','verify_ac.py','process_net.cjs','verify_process.py','dynamics.cjs','verify_tubes.py','verify_rotor.py','driving.cjs','organization.cjs','earth.cjs','framing.cjs','fabrication.cjs','grid_balance.cjs','thermal_balance.cjs','fleet_balance.cjs',
            'estate_balance.cjs','verify_supply.py','verify_stations.py')]]:
        run=sys.executable if f.endswith('.py') else 'node'
        optional=['--draft'] if cfg.draft and f=='Studio/checks.cjs' else []
        proc=subprocess.run([run,'Outdoor/'+f,*optional],cwd=hall,env=env,capture_output=True,encoding='utf8',errors='replace')
        if proc.returncode:
            print((proc.stdout+proc.stderr)[-1800:])
            raise SystemExit(f+' failed')
        lines=proc.stdout.strip().splitlines()
        checks[f]=dict(exit=proc.returncode,output=lines)
        print('PASS',f,flush=True)
    assert build==digest(yard)
    if cfg.draft:
        assert digest(draft)==before
    for n in range(17):
        png=yard.parent/'Stations'/f'{n}.png'
        assert png.stat().st_size>50000 and png.read_bytes()[:8]==b'\x89PNG\r\n\x1a\n'
    assert (hall/'Content/Scenery/ValleyStand.bin').stat().st_size>300000
    (here.parent/'Checks.json').write_text(json.dumps(dict(productionSHA256=build,readOnlyDraft=cfg.draft,checks=checks),
        ensure_ascii=False,indent=2)+'\n',encoding='utf8')

if __name__=='__main__':
    main()
