"""Shared radial sections (radius, axial distance) and finish swatches."""
import json, math
from pathlib import Path
# Paint in sRGB, followed by perceptual roughness, metallic fraction, and weathering strength.
finishes={
    "enamel":  ("236c71",.36,.035,.28),
    "lip":     ("3e8886",.31,.04,.17),
    "deep":    ("15434d",.46,.04,.28),
    "lag":     ("c3c9c5",.45,.48,.31),
    "zinc":    ("84949c",.44,.61,.34),
    "silver":  ("c9d2d5",.23,.86,.12),
    "black":   ("202c34",.57,.31,.26),
    "iron":    ("44545c",.59,.42,.48),
    "joint":   ("121c22",.84,.0,.19),
    "gen":     ("d39a3e",.39,.03,.25),
    "ocher":   ("99642e",.49,.12,.34),
    "ivory":   ("d5d8cd",.35,.04,.17),
    "blue":    ("396582",.42,.035,.36),
    "tide":    ("26485f",.52,.045,.42),
    "bronze":  ("c28c51",.31,.74,.28),
    "tube":    ("adbac1",.27,.74,.16),
    "safety":  ("c4442b",.36,.06,.21),
    "rubber":  ("283032",.86,0,.21),
    "plinth":  ("939690",.92,0,.57)
}
# The shaft is Y locally before rotation onto X. Tool and renderer use identical sections.
profiles={
    'hp':(56,[(0,-3.22),(.86,-3.22),(1.13,-3.12),(1.28,-3.0),(1.46,-2.74),(1.54,-2.53),(1.56,-2.35),(1.56,-1.47),(1.61,-1.25),(1.68,-1.1),(1.84,-.88),(1.95,-.6),(2.02,-.32),(2.05,.1),(2.05,1.8),(2.01,2.05),(1.91,2.36),(1.69,2.62),(1.29,2.9),(.91,3.07),(0,3.07)]),
    'ip':(56,[(0,-3.36),(.94,-3.36),(1.16,-3.22),(1.69,-2.94),(1.91,-2.74),(2,-2.55),(2.02,-2.37),(2.02,-1.26),(2.1,-1.0),(2.31,-.54),(2.46,-.11),(2.53,.24),(2.54,1.97),(2.51,2.22),(2.42,2.46),(2.27,2.67),(2,2.89),(1.53,3.08),(1.01,3.25),(0,3.25)]),
    'hood':(64,[(0,0),(1.95,0),(1.98,.72),(2.07,.93),(2.42,1.17),(2.96,1.52),(3.22,1.75),(3.34,1.96),(3.39,2.17),(3.39,3.29),(3.35,3.54),(3.22,3.75),(2.94,3.97),(2.54,4.12),(1.82,4.19),(1.35,4.22),(0,4.22)]),
    'stator':(64,[(0,-4.21),(1.53,-4.21),(1.77,-4.16),(2.18,-3.94),(2.36,-3.78),(2.45,-3.61),(2.48,-3.44),(2.48,3.44),(2.45,3.61),(2.36,3.78),(2.18,3.94),(1.77,4.16),(1.53,4.21),(0,4.21)]),
    'nut':(6,[(0,-.5),(.48,-.5),(.5,-.38),(.5,.32),(.42,.5),(0,.5)]),
    'wheel':(32,[(.447+.053*math.cos(t*math.pi/8),.052*math.sin(t*math.pi/8)) for t in range(17)]),
    'reducer':(40,[(0,-.5),(.49,-.5),(.5,-.46),(.5,-.34),(.48,-.28),(.33,.26),(.32,.33),(.32,.5),(0,.5)]),
    'dish':(40,[(0,-.5),(.5,-.5),(.5,-.15),(.487,.03),(.445,.18),(.36,.32),(.26,.43),(.13,.49),(0,.5)]),
    'band':(56,[(.463,-.49),(.495,-.49),(.5,-.41),(.5,.41),(.495,.49),(.463,.49),(.463,-.49)]),
}
# PWR shell profiles, in metres. One uniform UV strip wraps the full drum
# and one wraps the corrugated skirt. The shadow soffit is separate.
profiles.update({
    'pwrDrum': (192,[(22.4,0),(22.4,45.6)]),
    'pwrCrown':(192,[(25.6,45.35),(25.6,55.65)]),
    'pwrEave': (192,[(22.32,45.44),(25.3,45.44),(25.3,45.24),(25.61,45.24),(25.61,45.38)]),
    'pwrHead': (192,[(25.61,55.56),(25.61,55.69),(25.54,55.78),(25.18,55.78),(25.12,55.69),(25.12,54.77),(19.6,54.77)]+
        [(19.6*(1-i/28),54.77+1.88*(1-(1-i/28)**2)) for i in range(1,29)]),
    'pwrRim': (192,[(.489,-.5),(.5,-.5),(.5,.5),(.489,.5),(.489,-.5)]),
})
# Separate building shader with deterministic material IDs.
architectural={
    'castDrum': ('b5b1a7',.88,.015,1),
    'bronzeCrown': ('805f50',.53,.28,2),
    'castBay': ('a6a197',.86,.015,3),
    'darkClad': ('735448',.53,.24,4),
    'paleClad': ('dccba6',.62,.12,4),
    'ashClad': ('a4a7a3',.66,.18,4),
    'roofSkin': ('a9abad',.72,.13,5),
    'felt': ('686966',.90,.02,5)
}
# Preserve the Hendrina control dimensions with a smooth two-branch hyperbola.
def tower_radius(height):
    top=height>85
    end,length=(28.15,30) if top else (39.4,77)
    return math.sqrt(25.65**2+(end**2-25.65**2)*((height-85)/length)**2)
levels=sorted(set([8,85,115]+list(range(9,115,2))))
profiles.update({
 'stackShell':(192,[(tower_radius(h),h) for h in levels]),
 'stackLining':(144,[(tower_radius(h)-.33,h) for h in reversed(levels)]),
 'stackFoot':(192,[(38.53,8),(38.55,7.19),(38.9,6.98),(39.82,6.98),(40,7.18),(40,7.73),(39.4,8.02)]),
 'stackLip':(192,[(28.145,114.96),(28.5,115.29),(28.5,115.86),(28.41,116),(27.56,116),(27.47,115.87),(27.47,115.52),(27.82,115)]),
 'towerPool':(160,[(0,0),(.494,0),(.5,.1),(.5,.92),(.498,1),(.485,1),(.482,.83),(.482,.4),(0,.4)]),
 'fanBell':(80,[(.499,.5),(.495,.44),(.458,.11),(.453,-.20),(.463,-.31),(.49,-.5),(.5,-.5),(.471,-.29),(.461,-.2),(.466,.10),(.5,.43),(.504,.5),(.499,.5)]),
 'fanCollar':(72,[(.493,-.5),(.50,-.5),(.50,.5),(.493,.5),(.493,-.5)]),
 'chimney':(88,[(.5,0),(.495,.08),(.38,.48),(.33,.82),(.325,.999),(.298,1),(.297,.90),(0,.90)]),
 'separator':(72,[(0,-.5),(.15,-.49),(.29,-.46),(.44,-.421),(.499,-.362),(.50,.367),(.49,.417),(.449,.45),(.342,.48),(.22,.497),(0,.50)]),
 'machineCan':(64,[(0,-.5),(.43,-.5),(.477,-.492),(.5,-.46),(.5,.46),(.477,.492),(.43,.5),(0,.5)]),
 'lockRing':(48,[(.437,-.5),(.484,-.5),(.499,-.38),(.499,.39),(.484,.5),(.437,.5),(.437,-.5)])
})
architectural.update({
 'towerCast':('aeaead',.87,.016,6),
 'basinBlue':('2d797e',.29,.12,7),
 'coolingFin':('586670',.58,.41,8)
})
if __package__:
    from .Sandbox.lathe import include, sweep
else:
    from Sandbox.lathe import include, sweep
include(profiles,architectural)

def js():
    data={k:[i,n,points,sweep(k)] for i,(k,(n,points)) in enumerate(profiles.items(),10)}
    return 'const finishColors='+json.dumps({k:int(v[0],16) for k,v in (finishes|architectural).items()})+',machineSections='+json.dumps(data)+';\n'
def generate():
    root=Path(__file__).resolve().parents[1]/'Source'/'HeatworksHall'
    def write(name,lines):
        path=root/name
        data='// Generated by Outdoor/sections.py\n'+'\n'.join(lines)+'\n'
        if not path.exists() or path.read_text()!=data:path.write_text(data)
    write("EquipmentSections.inl",["Shapes.Add(Turn({"+",".join("{%.8f,%.8f}"%tuple(p) for p in points)+"},"+str(n)+(",true" if k in ("stackShell","stackLining") else ",false,"+str(sweep(k)) if sweep(k)!=1. else "")+")); // "+k for k,(n,points) in profiles.items()])
    write("ReactorFinishes.inl",["case 0x%s: R=%.3ff; Metal=%.3ff; Age=%.3ff; Building=true; break;"%(c,r,m,a) for c,r,m,a in architectural.values()])
    write("EquipmentFinishes.inl",["case 0x%s: R=%.3ff; Metal=%.3ff; Age=%.3ff; break; // %s"%(c,r,m,a,k) for k,(c,r,m,a) in finishes.items()])
if __name__=='__main__':generate()
