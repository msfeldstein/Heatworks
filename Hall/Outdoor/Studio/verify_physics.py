"""Compare the live WASM with HEOS, implicit Colebrook and worked examples.
Run with the project steamdeps on PYTHONPATH. This does not certify equipment.
"""
from pathlib import Path
import json, math, subprocess
from CoolProp.CoolProp import PropsSI
root=Path(__file__).parent
data=json.loads(subprocess.check_output(['node',str(root/'reference_samples.cjs')],cwd=root))
errors={}
def close(label,value,ref,tol):
    assert math.isfinite(value) and math.isfinite(ref)
    error=abs(value-ref)/abs(ref)
    errors[label]=max(error,errors.get(label,0))
    if error>tol: raise AssertionError(f'{label}: {value} expected {ref}, {error:.6g} vs {tol}')
def prop(k,p,field,x):
    return PropsSI(k,'P',p*1e5,field,x,'HEOS::Water')
def colebrook(re,e):
    if re<2000:return 64/re
    lo,hi=.005,.20
    for _ in range(75):
        f=(lo+hi)/2
        if 1/math.sqrt(f)+2*math.log10(e/3.7+2.51/(re*math.sqrt(f)))>0: lo=f
        else: hi=f
    return (lo+hi)/2
for a in data['points']:
    p,k=a['p'],a['kind']
    x=a['quality'] if k=='Q' else a['t']+273.15
    for label,output,v,tol in [('enthalpy','H',a['h']*1000,.003),('entropy','S',a['s']*1000,.003),
                               ('density','D',1/a['v'],.003),('viscosity','VISCOSITY',a['mu'],.012)]:
        close('HEOS '+label,v,prop(output,p,k,x),tol)
for f in data['factors']:
    close('friction',f['f'],colebrook(f['re'],f['rough']),.04)
# DOE Steam Tip Sheet 2, 4 in, 150 psig at 75 F, per 100 ft per year.
bare=data['bare']*30.48*8760*3600/1.05505585e9
close('DOE bare line',bare,850,.25)
assert .80<1-data['insulated']/data['bare']<.99
# Spirax Sarco 10.2.4 gives 130 mm at 7 bar gauge, 5000 kg/h and 25 m/s.
close('Spirax sizing (saturated)',data['saturated'],.130,.02)
# Independently solve the conditions from 10.2.6, 30 t/h at 50 bar gauge and 450 C for a 50 m/s limit.
close('HEOS sizing (superheated)',data['example'],math.sqrt(4*(30000/3600)/(math.pi*50*prop('D',51.01325,'T',723.15))),.003)
def sat(p):return prop('H',p,'Q',0)/1000
def superheat(p,T):return prop('H',p,'T',T+273.15)/1000
def expand(a,b,h,eta):
    s=prop('S',a,'H',h*1000)
    return h-eta*(h-prop('H',b,'S',s)/1000)
def lift(a,b):
    return 100*(b-a)/prop('D',a,'Q',0)/.82
def cycle(a):
    # Independent one-open-heater balance. Only pressure boundaries, heat
    # leaks, efficiencies and geometry come from the routing calculation.
    r={v['tag']:v for v in a['lines']}
    main,cold,hot,ip,neck,cond,suction,feed,tap=[r[k] for k in [
        '1.s0>2.i','2.s>3.i','3.s>4.i','4.s>5.i','5.s>6.i0','6.w0>7.f',
        '7.w>8.f','8.w>1.f0','4.b>7.t']]
    hp,mid,last=a['sections']
    p0=a['cond']
    p1=a['bar']
    p2=hp[0]/1000
    p3=mid[0]/1000
    shell=p3-tap['dp']
    hm=superheat(p1,a['T'])
    ha=hm-main['dh']
    hb=expand(p1-main['dp'],p2,ha,hp[1]/1000)
    rhp=p2-cold['dp']
    hc=superheat(rhp,hp[2])
    hd=hc-hot['dh']
    he=expand(rhp-hot['dp'],p3,hd,mid[1]/1000)
    hf=he-ip['dh']
    hg=expand(p3-ip['dp'],p0+neck['dp'],hf,last[1]/1000)
    first=lift(p0,shell+cond['dp'])
    second=lift(shell,p1+feed['dp']+suction['dp'])
    h0=sat(p0)
    ff=h0+first-cond['dh']
    bleed=(sat(shell)-ff)/(he-tap['dh']-ff)
    hwater=sat(shell)+second-feed['dh']-suction['dh']
    heat=hm-hwater+hc-(hb-cold['dh'])
    mass=450000/heat
    work=(ha-hb+hd-he+(hf-hg)*(1-bleed))*mass/1000
    feedMW=(second+first*(1-bleed))*mass/.96/1000
    reject=(1-bleed)*mass*(hg-h0)/1000
    gross=work*a['gen']/100
    cw=1000*9.81*a['q']*a['head']/(1e4*a['eta'])
    net=gross*(1-(4.39+12.64+4.77+3.25+2.15)/686)-feedMW-cw
    # Cross-check the condenser in the log-mean formulation rather than
    # using the effectiveness equation in the dispatch implementation.
    T=prop('T',p0,'Q',0)-273.15
    dt1=T-a['hx']['entering']
    dt2=T-a['hx']['outlet']
    transfer=a['hx']['ua']*(dt1-dt2)/math.log(dt1/dt2)
    close('condenser LMTD',transfer,a['qout'],.001)
    close('mass',a['mass'],mass,.002)
    close('extraction',a['bleed'],bleed*100,.003)
    close('feed work',a['feed'],feedMW,.002)
    close('CW duty',a['cw'],cw,.00001)
    close('condenser duty',a['qout'],reject,.002)
    close('gross',a['gross'],gross,.002)
    close('net',a['net'],net,.002)
    close('efficiency',a['eff'],net/5,.002)
    assert abs(a['balance'])<1e-6
    # Recheck the inlet drop against implicit friction at inlet density.
    v=4*main['q']/main['n']/math.pi/main['d']**2
    re=v*main['rho']*main['d']/main['mu']
    f=colebrook(re,main['eps']/main['d'])
    dp=(main['k']+f*main['l']/main['d'])*v*v*main['rho']/2e5
    close('steam pressure drop',main['dp'],dp,.03)
for a in data['cycles']:cycle(a)
# Separate stage state checks at supplied branch boundaries.
for row in data['split']:
    work=0
    assert abs(row['balance'])<1e-7
    for c in row['lp']:
        h=expand(c['p'],c['p2'],c['h'],c['eta'])
        w=(c['h']-h)*c['kg']/1000
        close('HEOS individual LP work',c['work'],w,.002)
        work+=w
    close('HEOS combined LP work',row['total'],work,.002)
    close('LP share',row['lp'][0]['kg']/sum(u['kg'] for u in row['lp']),row['share']/100,1e-7)
for row in data['valves']:
    n=row['nom']
    assert abs(row['balance'])<1e-7
    # Evaluate the pressure-flow relation at the predicted valve outlet
    # using HEOS density. Full-load inlet volume is the calibration datum.
    rho=prop('D',row['p'],'H',row['h']*1000)
    ratio=row['p']/n['p']*rho*n['v']*(1-(row['out']/row['p'])**2)/(1-(n['back']/n['p'])**2)
    close('Governor flow',row['kg'],n['kg']*math.sqrt(ratio),.002)
close('Free growth mm',data['free'],330,.06)
result={'splitCases':len(data['split']),'governorCases':len(data['valves']),'growthMM':data['free'],'properties':len(data['points']),'frictionCases':len(data['factors']),'cycles':len(data['cycles']),
        'maxRelativeErrors':errors,'bareMMBtu':bare,'insulationSavings':1-data['insulated']/data['bare'],
        'saturatedBoreMM':data['saturated']*1000,'superheatedBoreMM':data['example']*1000}
(root/'verification.json').write_text(json.dumps(result,indent=2))
print(json.dumps(result,indent=2))
