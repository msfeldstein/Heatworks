"""Cross-check the explicit thermodynamic rows in the bundled game.
HEOS uses the sampled inlet, row efficiencies and downstream pressures.
It does not calibrate the game's empirical seal and exhaust factors.
"""
import math,json,subprocess
from pathlib import Path
import CoolProp as cp

src=Path(__file__).parent
result=json.loads(subprocess.check_output(['node','rotor_rating.cjs','--raw'],cwd=src))
water=cp.AbstractState('HEOS','Water')
errors={}
def close(label,a,b,tolerance):
    delta=abs(a/b-1)
    errors[label]=max(delta,errors.get(label,0))
    assert delta<tolerance,(label,a,b,delta)

pairs=0
for r in result['data']:
    t=r['t']
    h=r['h']*1000
    water.update(cp.HmassP_INPUTS,h,r['pin']*1e5)
    for i,(dest,stator,rotor,reaction) in enumerate(r['rows']):
        pressure=(r['pex']*1e5 if i==len(r['rows'])-1 else dest*100)
        entropy=water.smass()
        water.update(cp.PSmass_INPUTS,pressure,entropy)
        ideal=h-water.hmass()
        fixed=ideal*(1-reaction/1000)
        wheel=ideal-fixed+fixed*stator/1000
        h-=wheel*rotor/1000
        water.update(cp.HmassP_INPUTS,h,pressure)
        pairs+=1
    kW=r['kg']*(r['h']-h/1000)
    close('shaft kW',r['kw'],kW,.012)
    root=t['hub']/2000
    tip=root+t['span']/1000
    annulus=math.pi*(tip**2-root**2)*t['flows']*(1-t['block']/100)
    close('axial speed',r['axial'],r['kg']/water.rhomass()/annulus,.014)
    omega=r['rpm']*math.tau/60
    close('tip speed',r['tip'],omega*tip,1e-10)
    shaft=t['bore']/2000
    J=math.pi*shaft**4/2
    close('shaft shear',r['stress'],(kW*1000/omega)*shaft/J/1e6,.012)
print(json.dumps(dict(checks=result['assertions'],cases=len(result['data']),pairs=pairs,maximumRelativeError=errors,
    maxConnectedMW=result['worstPower'])))
