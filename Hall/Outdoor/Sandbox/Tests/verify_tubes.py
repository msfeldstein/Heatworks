"""Independent geometry, Colebrook, HEOS and film resistance tests."""
from pathlib import Path
import subprocess,math,json
from CoolProp.CoolProp import PropsSI
root=Path(__file__).parent
dataset=json.loads(subprocess.check_output(['node','tube_rating.cjs','--raw'],cwd=root))
errors={}
def compare(name,result,ref,limit):
    deviation=abs(result/ref-1)
    errors[name]=max(errors.get(name,0),deviation)
    assert deviation<limit,(row['unit'],name,result,ref,deviation)
for row in dataset['samples']:
    t=row['t']
    od=t['od']/1000
    bore=od-t['wall']/500
    runs=t['passes']*t['zones']
    count=int(t['n']*(100-t['plug'])/(100*runs*t['boxes']))*(t['boxes']-t['out'])
    area=count*runs*math.pi*od*t['length']/1000
    velocity=row['flow']/(count*math.pi*bore**2/4)
    compare('tube area',row['area'],area,1e-9)
    compare('tube velocity',row['velocity'],velocity,1e-9)
    T=row['inlet']+273.15
    def get(key):
        return PropsSI(key,'T',T,'P',101325,'HEOS::Water')
    # Use actual bulk heat capacity and density to estimate temperature.
    massflow=get('D')*row['flow']/row['wetPart']
    T+=row['q']*500000/(massflow*get('C'))
    rho=get('D')
    k=get('CONDUCTIVITY')
    pr=get('PRANDTL')
    re=rho*velocity*bore/get('V')
    assert re>4000
    f=.02
    for _ in range(30):
        f=(-2*math.log10(1.5e-6/(3.7*bore)+2.51/(re*f**.5)))**-2
    K=1.6+1.4*(runs-1)+.5*t['out']
    head=(K+f*runs*t['length']/1000/bore)*velocity**2/(2*9.81)
    compare('head',row['head'],head,.025)
    compare('Re',row['re'],re,.025)
    film=k/bore*(f/8)*(re-1000)*pr/(1+12.7*math.sqrt(f/8)*(pr**(2/3)-1))
    compare('film',row['film'],film,.035)
    wallK=[16,16.4,111,45][t['mat']]
    inside=area*bore/od
    R=1/(9800*area)+(t['fouling']/1e6+1/film)/inside+od*math.log(od/bore)/(2*wallK*area)
    ua=row['clean']/R
    compare('UA',row['ua']*1e6,ua,.022)
    # Independently invert the log mean temperature difference, then use
    # the HEOS saturation pressure at each condensing temperature.
    C=massflow*get('C')
    inlet=row['inlet']+273.15
    for p in row['ps']:
        outlet=inlet+row['q']*1e6/(C*t['zones'])
        lo,hi=outlet,372
        for _ in range(50):
            T=(lo+hi)/2
            duty=ua*(outlet-inlet)/math.log((T-inlet)/(T-outlet))
            if duty>row['q']*1e6:hi=T
            else:lo=T
        sat=PropsSI('P','T',T,'Q',0,'HEOS::Water')/1000
        compare('saturation kPa',p-row['gas'],sat,.025)
        inlet=outlet
print(json.dumps(dict(cases=len(dataset['samples']),checks=dataset['assertions'],maximumRelativeError=errors)))
