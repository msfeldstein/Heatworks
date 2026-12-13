// Detailed surface condenser option. All bundle dimensions entered in
// millimetres, water flow in m3/s, pressures in kPa, conductance in MW/K.
// Legacy percentage-based condensers retain their original performance.
const hxAlloys=[
 ['316L stainless',16,1.18,8000],['Titanium Gr 2',16.4,8.98/4.22,4510],
 ['Admiralty brass',111,1,8530],['90/10 Cu-Ni',45,1.35,8940]
];
const hxLimits={n:[100,160000,1],od:[15,45,.01],wall:[.3,2.5,.01],length:[3000,28000,10],
 pitch:[1.18,1.8,.01],plug:[0,100,.1],zones:[1,3,1],passes:[1,4,1],mat:[0,3,1],
 boxes:[1,2,1],out:[0,1,1],fouling:[0,1000,1],air:[0,3,1],leak:[0,500,1],well:[5,1000,1]};
function hxValidBundle(p){
 const t=p.tubePack;
 if(t===undefined)return true;
 return p.k==='cond'&&!!t&&Object.entries(hxLimits).every(([k,[lo,hi,step]])=>{
  const a=t[k];return Number.isFinite(a)&&a>=lo&&a<=hi&&Math.abs(Math.round(a/step)-a/step)<1e-6
 })&&[1,2,4].includes(t.passes)&&!(t.out&&t.boxes===1)
}
function hxInitial(p,ref=solution?.shell){
 const f=frameFactor(p),length=Math.round(985*f)*10,od=f>1.4?31.75:25.4,wall=.7;
 const area=ref?.area||hxDesignDuty()*27;
 const n=Math.round(area/(Math.PI*.000001*od*length)/8)*8;
 const velocity=(ref?.flow||hxDesignDuty()/41.8)*4/(Math.PI*n*((od-2*wall)*.001)**2);
 return {n:clamp(n,104,160000),length,od,wall,pitch:1.28,plug:0,zones:1,
  passes:velocity>1.65?1:2,mat:0,boxes:2,out:0,fouling:35,air:1,leak:15,well:Math.round(45*f**3)}
}
function hxShape(p){
 const t=p.tubePack,f=frameFactor(p),fabric=p.fabrication||1;
 const L=t.length*.001/fabric,D=t.od*.001/fabric;
 const height=4.08*f,packing=.75;
 const core=t.n*(D*t.pitch)**2*.8660254/(packing*height);
 const depth=Math.max(7.2*f,core+(1.16+.36*(t.zones-1))*f,t.well/fabric**3/(L*1.42*.86)+.55*f);
 return {L,depth,width:L+4.15*f,height:11*f,zone:depth/t.zones,core,
  returnSide:(t.zones*t.passes)%2?-1:1}
}
function hxPort(p,v){
 const a=hxShape(p),t=p.tubePack;
 if(v.service==='steam')return {...v,x:clamp(v.x,-.4*a.L,.4*a.L),y:11,z:0};
 if(v.service==='water')return {...v,x:-a.width*.5,y:1.35,z:clamp(v.z,-a.depth*.3,a.depth*.3),axis:[-1,0,0]};
 const exit=v.key==='ret',side=exit?a.returnSide:1;
 return {...v,x:side*a.width*.5,y:4.2,z:(exit?-1:1)*a.depth*(t.zones>1?(t.zones-1)/(2*t.zones):.22),axis:[side,0,0]}
}
function hxTubes(t,flow,temperature,clean=.9){
 const od=t.od*.001,id=od-.002*t.wall,L=t.length*.001;
 const [alloy,k,price,density]=hxAlloys[t.mat];
 const lanes=t.passes*t.zones*t.boxes,each=Math.floor(t.n/lanes*(1-t.plug*.01)+1e-9);
 const count=each*t.passes*t.zones*(t.boxes-t.out);
 const bore=count/(t.passes*t.zones)*Math.PI*id*id/4;
 const area=od*Math.PI*t.n*L,active=od*Math.PI*count*L;
 const weight=density*t.n*Math.PI*(od*od-id*id)*L/4;
 const velocity=bore>0?flow/bore:0;
 const temp=clamp(temperature,1,89);
 const props=fluidPoint(i=>game.lineWater(1.01325,temp,1,i));
 const rho=1/props.v,mu=props.mu,kw=.561+.0019*temp-.000006*temp*temp;
 const re=rho*velocity*id/mu,pr=4180*mu/kw;
 const friction=darcyFactor(re,1.5e-6/id);
 const turbulent=friction/8*Math.max(0,re-1000)*pr/(1+12.7*Math.sqrt(friction/8)*(pr**(2/3)-1));
 const nu=3.66+(Math.max(3.66,turbulent)-3.66)*clamp((re-2300)/1700,0,1);
 const film=nu*kw/id;
 const wall=od*Math.log(od/id)/(2*k);
 const outside=1/9800;
 const resistance=outside+wall+od/id*(1/film+t.fouling*1e-6);
 const U=clean/resistance;
 const path=L*t.passes*t.zones;
 const kMinor=1.6+1.4*(t.passes*t.zones-1)+.5*t.out;
 const head=(kMinor+friction*path/id)*velocity*velocity/19.62;
 const drop=head*rho*.00981;
 return {alloy,od,id,L,area,active,weight,price,bore,count,each,velocity,rho,mu,re,pr,kw,friction,film,nu,wall,head,drop,U,
  ua:U*active*1e-6}
}
function hxPackDuty(x,rejection,flow,refC,C,ua0){
 const t=x.pack;
 const passing=hxTubes(t,flow,x.entering+.5*rejection/C,x.clean);
 const {ua,area}=passing;
 const rise=rejection/C,outlet=x.entering+rise;
 const epsilon=-Math.expm1(-ua/C);
 const epsZ=-Math.expm1(-ua/(C*t.zones));
 const airCap=[0,60,120,200][t.air];
 const gas=airCap?.24*(t.leak/airCap)**1.6:50;
 const zones=[];
 for(let i=0;i<t.zones;i++){
  const inlet=x.entering+i*rise/t.zones;
  const terminal=inlet+rise/(t.zones*epsZ);
  const pressure=terminal>=99?101.325:vapor12(terminal)+gas;
  zones.push({inlet,outlet:inlet+rise/t.zones,terminal,pressure})
 }
 const required=zones.reduce((s,z)=>s+z.pressure,0)/t.zones;
 const terminal=zones.at(-1).terminal,limit=Math.max(5,required);
 const fault=!passing.count?'All tube lanes blocked. Restore a waterbox or clear plugs.':
  !t.air||t.leak>airCap?'Air removal cannot keep up with leakage. Increase vacuum capacity.':
  passing.velocity>5.5?'Tube velocity exceeds 5.5 m/s. Change tube count, passes or flow.':
  !Number.isFinite(terminal)||terminal>=82||zones.at(-1).pressure>50?'Condenser surface cannot reject the load. Add tubes or clean the bundle.':'';
 // Compare incremental premiums only. The base plant already includes
 // a surface condenser. Area scaling is inherited from the yard.
 const baseArea=ua0*1e6/2800,scale=area/baseArea;
 const retube=3e6*(area/30000)**.85;
 const premium=retube*(passing.price-1)+240000*(t.boxes-1)+410000*(t.zones-1)+155000*(t.air-1);
 const cost=x.heat*1e6*.047*Math.max(0,scale**.72-1)+Math.max(0,premium)+
   (x.wet?x.heat*34000*Math.max(0,(6/x.approach)**1.25-1):0);
 const airMW=[0,.055,.11,.2][t.air];
 return {...x,flow,C,refC,area,ua,ua0,epsilon,rise,outlet,terminal,limit,required,cost,
  passing,zones,airMW,airCap,gas,retube,scale,fault}
}
