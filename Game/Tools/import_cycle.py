"""Recreate the shared heat balance table from the verified offline Cycle Lab."""
from pathlib import Path
import sys, json, itertools
root=Path(__file__).resolve().parents[1]
lab=Path(sys.argv[1]).read_text(encoding="utf-8-sig")
db=json.JSONDecoder().raw_decode(lab.split("const db=",1)[1])[0]
assert len(db)==4608
rows=[]
for case in itertools.product(range(2),range(6),[20,30,40,50],[4,7,10],[5,8,12,18],[86,90],[88,92],[84,88]):
    row=db['-'.join(map(str,case))]
    q,h,i,l,p,reject,r,y,x,sh,z,ports=row
    assert abs(q+p-h-i-l-reject)<1e-5
    rows.append([q,h,i,l,p,reject,r,y,x if x is not None else -sh,z])
out=root/'Source'/'Heatworks'/'Data'
out.mkdir(parents=True,exist_ok=True)
(out/'SteamTable.inl').write_text(''.join('{'+','.join(map(str,row))+'},\n' for row in rows))
print('Verified and indexed',len(rows),'IF97 steam paths')

