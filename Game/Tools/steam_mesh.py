"""Generate IF97 point samples in metric units for steady-state trajectories.
T, h, s, v, viscosity: deg C, kJ/kg, kJ/kg/K, m3/kg, Pa s.
Specific volume rather than density interpolates linearly across the wet region.
Mixture viscosity in wet steam remains an engineering approximation.
"""
from pathlib import Path
import CoolProp.CoolProp as cp
water = cp.AbstractState('IF97', 'Water')
def fmt(*vals):
    return ','.join(f'{x:.10g}' for x in vals)
def point(p,t=None,q=None):
    if t is None:
        water.update(cp.PQ_INPUTS,p*1e5,q)
    else:
        water.update(cp.PT_INPUTS,p*1e5,t+273.15)
    return '{'+fmt(water.T()-273.15, water.hmass()/1e3, water.smass()/1e3, 1/water.rhomass(), water.viscosity())+'}'
pressures=sorted({round(.05*3200**(i/440),8) for i in range(441)} | {float(i) for i in range(161, 301)} | {.08,.12,.18,.6,.9,1,1.2,2,2.5,3,4,5,6,7,8,10,11,14,17,20,30,40,50,57.6,140,172.4,241,276})
with (Path(__file__).resolve().parents[1]/'Source/Heatworks/Data/Water.inl').open('w') as f:
    for p in pressures:
        if p<220.64:
            liq=point(p,q=0)
            ts=water.T()-273.15
            rho=water.rhomass()
            vap=point(p,q=1)
        else:
            ts=375
            rho=0  # no saturated liquid above critical
            liq=vap=point(p,ts)
        pts=[point(p,5+(ts-5)*i/80) for i in range(80)]+[liq,vap]+[point(p,ts+(790-ts)*j/144) for j in range(1,145)]
        f.write('{'+fmt(p,rho)+',{'+','.join(pts)+'}},\n')
