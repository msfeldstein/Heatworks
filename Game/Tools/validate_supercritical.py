"""Compare IF97 and HEOS water properties under identical cycle assumptions."""
from itertools import product
from source_cycles import solve

def efficiency(kind,inputs,fluid):
    q,h,i,l,p,*_=solve(kind,*inputs,fluid=fluid)
    return 100*(h+i+l-p)/q

for kind in (4,5):
    differences=[]
    for inputs in product([0,1],[0,1,5],[20,50],[4,10],[5,18],[86,90],[88,92],[84,88]):
        differences.append(abs(efficiency(kind,inputs,'IF97::Water')-efficiency(kind,inputs,'HEOS::Water')))
    print(kind,len(differences),'cases. Max absolute efficiency difference (percentage points)',max(differences))
    assert max(differences)<.005

