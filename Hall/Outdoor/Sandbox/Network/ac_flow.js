// Balanced AC, rectangular bus voltages (pu), complex three-phase
// injections (MW + j Mvar). Grid ties pin voltage magnitude and phase.
// Values y = 1 / (r+jx) use a 1 MVA base, nominal kV on either end.
function acFlow(nodes,links){
 const N=nodes.length,id=new Map(nodes.map((t,i)=>[t.id,i]));
 const free=[],slot=[],Y=Array.from({length:N},()=>new Map());
 const err=error=>({ok:false,error});
 if(!N||N>96||id.size!==N)return err('Invalid bus list');
 const add=(i,j,g,b)=>{
  const old=Y[i].get(j)||[0,0];Y[i].set(j,[old[0]+g,old[1]+b])
 };
 let v=new Float64Array(2*N);
 for(const [i,t] of nodes.entries()){
  if(!Number.isFinite(t.p)||!Number.isFinite(t.q))return err('Unknown injection at bus '+t.id);
  if(t.fixed==null){slot[i]=free.length;free.push(i)}
  else if(!Number.isFinite(t.fixed)||t.fixed<=0)return err('Invalid reference at bus '+t.id);
  v[2*i]=t.fixed??1
 }
 if(free.length===N)return err('No utility reference in island');
 const branches=[];
 for(const e of links){
  const i=id.get(e.a),j=id.get(e.b),r=e.r,x=e.x,t=e.tap??1;
  const z=r*r+x*x;
  if(i==null||j==null||i===j||!(z>0&&r>=0&&x>=0&&t>0&&Number.isFinite(z+t)))return err('Check impedance and ends of feeder '+e.id);
  const g=r/z,b=-x/z;
  add(i,i,g/t**2,b/t**2);add(i,j,-g/t,-b/t);add(j,i,-g/t,-b/t);add(j,j,g,b);
  branches.push({i,j,t,g,b})
 }
 const m=2*free.length;
 function evaluate(u,derive){
  const F=new Float64Array(m),J=derive?Array.from({length:m},()=>new Float64Array(m)):null;
  let error=0;
  const meters=[];
  for(let i=0;i<N;i++){
   const a=u[2*i],b=u[2*i+1],s=slot[i]*2;
   let re=0,im=0;
   for(const [j,[g,h]] of Y[i]){
    const c=u[2*j],d=u[2*j+1];
    re+=g*c-h*d;im+=h*c+g*d;
    if(derive&&slot[i]!=null&&slot[j]!=null){
     const k=slot[j]*2;
     J[s][k]+=a*g+b*h;J[s][k+1]+=b*g-a*h;
     J[s+1][k]+=b*g-a*h;J[s+1][k+1]-=a*g+b*h
    }
   }
   const p=a*re+b*im,q=b*re-a*im;
   meters.push({p,q,pu:Math.hypot(a,b),angle:Math.atan2(b,a)*180/Math.PI});
   if(slot[i]==null)continue;
   F[s]=nodes[i].p-p;F[s+1]=nodes[i].q-q;
   if(derive){
    J[s][s]+=re;J[s][s+1]+=im;
    J[s+1][s]-=im;J[s+1][s+1]+=re
   }
   error=Math.max(error,Math.abs(F[s]),Math.abs(F[s+1]))
  }
  return {error,J,F,meters}
 }
 let n=0,current;
 for(;n<=26;n++){
  current=evaluate(v,true);
  if(current.error<1e-6)break;
  const step=netLinear(current.J,current.F);
  if(!step)return err('Singular bus network');
  let next=null;
  for(let w=1;w>=1/1024;w/=2){
   const u=v.slice();
   for(const [k,i] of free.entries()){u[2*i]+=w*step[2*k];u[2*i+1]+=w*step[2*k+1]}
   if(evaluate(u,false).error<current.error){next=u;break}
  }
  if(!next)return err('AC balance stalled. Check demand and feeder impedance.');
  v=next
 }
 if(n>26)return err('AC balance iteration limit');
 const flows=branches.map(({i,j,t,g,b})=>{
  const a=v[2*i]/t,c=v[2*j],d=v[2*i+1]/t,f=v[2*j+1];
  const re=g*(a-c)-b*(d-f),im=b*(a-c)+g*(d-f);
  return {p:a*re+d*im,q:d*re-a*im,toP:c*re+f*im,toQ:f*re-c*im,
    loss:g*((a-c)**2+(d-f)**2),ampsPU:Math.hypot(re,im)}
 });
 return {ok:true,iterations:n,residual:current.error,meters:current.meters,flows}
}
