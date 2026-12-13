"""Compare the game's rectangular Newton solution to an independent
complex-current fixed point iteration. Run after bundling the yard."""
from pathlib import Path
import cmath, json, math, subprocess
here=Path(__file__).resolve().parent
js="""
const {lab}=require('./../../Studio/yard_lab.cjs');
console.log(JSON.stringify(lab(`
const rows=[];
for(let k=0;k<42;k++){
 const nodes=[{id:1,p:0,q:0,fixed:1+.002*(k%7-3)},{id:2,p:80+k*1.2,q:k%2?9:-2},{id:3,p:-20,q:-12},{id:4,p:-5-k,q:1.6}];
 const edge=(a,b,r,x,tap=1)=>({id:a*10+b,a,b,r:r*.0001,x:x*.0001,tap});
 const links=[edge(2,1,1,4),edge(3,2,2,3,.98+.004*(k%11)),edge(3,4,.5,3)];
 if(k%3)links.push(edge(4,1,1,2));
 if(k%4)links.push(edge(2,4,1,5));
 if(k%5)links.push(edge(3,2,4,7));
 if(k%7===0)nodes[3].fixed=1;
 rows.push({nodes,links,actual:acFlow(nodes,links)})
}
return rows
`)))
"""
cases=json.loads(subprocess.check_output(['node','-e',js],cwd=here))
peak=0
def close(a,b,tol):
    global peak
    peak=max(peak,abs(a-b))
    assert abs(a-b)<tol,(a,b,tol)
for case in cases:
    actual=case['actual']
    assert actual['ok'],actual
    nodes={n['id']:n for n in case['nodes']}
    V={i:complex(n.get('fixed',1)) for i,n in nodes.items()}
    def amps(e):
        return (V[e['a']]/e['tap']-V[e['b']])/complex(e['r'],e['x'])
    def balance(i):
        return sum(amps(e)/e['tap'] if e['a']==i else -amps(e) if e['b']==i else 0 for e in case['links'])
    # Nonlinear Gauss-Seidel in complex values. Update each voltage in
    # sequence using the instantaneous currents of all its incident paths.
    for step in range(3000):
        err=0
        for i,n in nodes.items():
            if 'fixed' in n:continue
            old=V[i]
            desired=(complex(n['p'],n['q'])/old).conjugate()
            V[i]=0
            residual=balance(i)
            V[i]=1
            V[i]=(desired-residual)/(balance(i)-residual)
            err=max(err,abs(old-V[i]))
        if err<2e-14:break
    else:raise ValueError('Independent solution did not converge')
    for i,m in enumerate(actual['meters'],1):
        sol=V[i]*balance(i).conjugate()
        close(abs(V[i]),m['pu'],1e-8)
        close(math.degrees(cmath.phase(V[i])),m['angle'],1e-6)
        close(sol,complex(m['p'],m['q']),3e-6)
    for e,f in zip(case['links'],actual['flows'],strict=True):
        close(abs(amps(e))**2*e['r'],f['loss'],1e-6)
        close(V[e['a']]*amps(e).conjugate()/e['tap'],complex(f['p'],f['q']),3e-6)
        close(V[e['b']]*amps(e).conjugate(),complex(f['toP'],f['toQ']),3e-6)
print(f'PASS {len(cases)} independent AC cases, including taps, parallel circuits and multiple grid ties, largest absolute difference {peak:.4g}')
