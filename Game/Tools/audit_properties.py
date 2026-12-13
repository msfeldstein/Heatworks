"""Cross-check steam properties against CoolProp HEOS with the same design model.
Separate from the first-law and graph tests. Does not certify real equipment."""
from itertools import product
from source_cycles import solve
def trial(kind, inputs):
    def eff(model):
        q,h,i,l,p,*_=solve(kind,*inputs,fluid=model)
        return (h+i+l-p)/q*100
    return abs(eff('IF97::Water')-eff('HEOS::Water'))

for source,name in enumerate(['Coal','Nuclear','Gas','Flash','SC','USC']):
    mid,low={1:([8,17],[2,5]),3:([2,4],[.6,1.2])}.get(source,([20,50],[4,10]))
    tests={1:[],2:[],3:[]}
    for k,eta in product([5,18,100,300,500],[84,86,88,90,92]):
        tests[1].append((0,0,k/100,k/100,k,eta,90,90))
    for r,n,k,front,last in product([0] if source==3 else [0,1],[0] if source==3 else [0,1,5],[5,18],[86,90],[84,88]):
        tests[2].extend((r,n,p,p,k,front,90,last) for p in mid+low)
        tests[3].extend((r,n,u,v,k,front,ip,last) for u,v,ip in product(mid,low,[88,92]))
    for groups,cases in tests.items():
        diffs=[trial(source,case) for case in cases]
        print(name,groups,len(cases),round(max(diffs),6))
        assert max(diffs)<0.05

