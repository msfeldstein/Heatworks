// Screen-level model in SI. Absolute pressure in bar, specific enthalpy in
// kJ/kg and viscosity in Pa s. Computed Darcy factors, never Fanning factors.
const lineGravity=9.80665;
function darcyFactor(re,rel){
 if(!(re>0))return 0;
 if(re<=2000)return 64/re;
 const turbulent=r=>.25/Math.log10(rel/3.7+5.74/Math.pow(r,.9))**2;
 if(re>=4000)return turbulent(re);
 const u=(re-2000)/2000,s=u*u*(3-2*u);
 return (1-s)*64/re+s*turbulent(re)
}
function friction(run,q,rho,mu){
 const velocity=q/run.area,re=Math.abs(velocity)*run.bore*rho/mu;
 const factor=darcyFactor(re,run.finish.rough*.001/run.bore);
 const dynamic=velocity*velocity/(2*lineGravity);
 const pipe=factor*run.len/run.bore*dynamic;
 const minor=run.closed?0:dynamic*run.k;
 const head=pipe+minor;
 return {velocity,re,factor,pipe,minor,head,dp:head*rho*lineGravity/100000}
}
// Per metre of each parallel barrel. Outer surface temperature is solved
// iteratively because the radiation coefficient depends on that temperature.
function shellTransfer(run,t,ambient,film=7){
 const inner=run.bore,steel=run.outer,outer=run.od;
 const rWall=Math.log(steel/inner)/(2*Math.PI*43);
 const rIns=Math.log(outer/steel)/(2*Math.PI*run.lag.k);
 const rInner=1/(900*Math.PI*inner),resistance=rWall+rIns+rInner;
 const emissivity=run.jacket?.24:.78;
 let surface=run.jacket?ambient+10:t,w=0,h=0;
 for(let i=0;i<8;i++){
  const a=surface+273.15,b=ambient+273.15;
  const hr=emissivity*5.670374419e-8*(a+b)*(a*a+b*b);
  h=film+hr;
  const rAir=1/(h*Math.PI*outer);
  w=Math.max(0,t-ambient)/(resistance+rAir);
  surface=t-resistance*w
 }
 return {w,surface,h}
}
function transferRun(path,inlet,mass,ambient,properties){
 if(path.steps)return steamTrace(path,inlet,mass,ambient,properties);
 // A single liquid pressure group, or the expanding LP exhaust hood.
 const h=friction(path,mass*inlet.v,1/inlet.v,inlet.mu);
 if(path.hood&&!path.closed){
  h.minor=(.13+.12*path.turns+path.itemsK)*h.velocity*h.velocity/(2*lineGravity);
  h.head=h.pipe+h.minor;
  h.dp=h.head*lineGravity/(inlet.v*1e5)
 }
 const heat=path.hood?{w:0,surface:inlet.t}:shellTransfer(path,inlet.t,ambient,7);
 const wall=Math.min(heat.w*path.count*path.len/1000,mass*Math.max(0,inlet.h-22));
 const dh=wall/mass,enthalpy=inlet.h-dh;
 const limited=!(inlet.p>=.05&&inlet.p<=300&&enthalpy>=20&&Number.isFinite(enthalpy));
 const outlet=limited?inlet:properties(inlet.p,enthalpy);
 return {...h,inlet,outlet,mass,wall,surface:heat.surface,dh,limited,drop:h.dp/inlet.p}
}
function estimatePipeMoney(path,installedLength){
 const water=isCWLine(path.service);
 const rates={steam:8000,water:3500,tap:1800,drain:1400,cool:5000,warm:5000,air:5500};
 const reference=water?2:path.hood?3.4:path.service==='water'?.33:path.service==='steam'?.48:.23;
 // The game charges for installed barrels. Shared crossover segments are
 // counted only once. The rates are scenarios, not pressure class quotations.
 const scale=Math.pow(path.bore/reference,.78),n=path.count;
 const metal=path.wall*(path.wall+path.bore)/(path.stockWall*(path.stockWall+path.bore));
 const base=rates[path.service]*scale*n*path.finish.rate*(.56+.44*metal);
 const straight=base*installedLength;
 const cladding=path.jacket?installedLength*Math.PI*path.od*n*(68+path.jacket*1.08)*path.lag.rate:0;
 const fittingsCost=path.items.reduce((a,v)=>a+fittings[v[0]].rate*base*2.1,0);
 const bends=base*path.bend.price*path.turns*.6*(path.len?installedLength/path.len:0);
 return {straight,cladding,fittings:fittingsCost,bends,total:straight+cladding+fittingsCost+bends}
}
