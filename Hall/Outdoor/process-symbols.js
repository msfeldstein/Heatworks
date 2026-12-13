const pdServices={
 steam:['Steam','#ffb94e','S'],water:['Feedwater','#62c9ff','FW'],tap:['Bleed','#ff8882','EX'],drain:['Drain','#cbabff','DR'],
 cool:['Cold water','#5ce7cb','CW'],warm:['Warm return','#ff9060','WR'],air:['Air cooling','#b2cdff','AC'],shaft:['Shaft','#dfdba0','SH']
};
const pdInk='#e5f1f7',pdPaper='#10232f';
const pdEscape=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function pdSymbol(n){
 const k=n.k;
 const draw=(path,fill='none',color=pdInk,width=2.4)=>`<path d="${path}" fill="${fill}" stroke="${color}" stroke-width="${width}"/>`;
 const ring=(x,y,r,fill=pdPaper,stroke=pdInk)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="2.5"/>`;
 const text=(x,y,t,size=18)=>`<text x="${x}" y="${y}" fill="white" font-size="${size}" font-weight="600" text-anchor="middle">${t}</text>`;
 const cyan=pdServices.cool[1],blue=pdServices.water[1],gold=pdServices.steam[1];
 const tube=draw('M-39 0H-27 M27 0H39');
 if(['hp','ip','lp'].includes(k)){
  const a=k==='hp'?27:k==='ip'?32:37;
  return draw(`M-31 -15 L31 -${a} V${a} L-31 15Z`,'#473726',gold)+draw('M-39 0H39 M-21 -17V17 M21 -24V24', 'none',pdInk,1.9)+draw('M-14 -6L-9 0L-14 6 M0 -6L5 0L0 6','none',gold,2.7)
 }
 if(k==='gen')return tube+ring(0,0,30,'#353b32','#e5dba1')+text(0,3,'G',25)+draw('M-13 13 Q-7 5 0 13T13 13','none','#f7eeb5',2);
 if(k==='rh')return draw('M-32 -26H32V26H-32Z','#392f24',gold)+draw('M-39 0H-22 V-14H-12V14H0V-14H12V14H22V0H39','none',gold);
 if(k==='fire')return draw('M-30 -35H30V25L16 37H-16L-30 25Z','#3d3025',gold)+draw('M-39 0H-19V-18H18Q25 -18 25 -11T18 -4H-11Q-18 -4 -18 3H18V0H39','none',pdInk,2.4)+draw('M-13 26Q-15 17 -6 12L-3 20L5 9Q17 18 12 26Z',gold,gold,1.2);
 if(k==='atom')return tube+draw('M-24 -18A24 18 0 0 1 24 -18V18A24 18 0 0 1 -24 18Z','#333832',gold)+draw('M-13 -19V19M-4 -19V19M5 -19V19M14 -19V19 M-25 -13H25 M-25 13H25');
 if(k==='gas')return draw('M-39 0H39M-35 -14L-9 -29V29L-35 14Z M5 -30H32V30H5Z','#453420',gold)+draw('M11 -15H25V-5H11V6H25V17H11');
 if(k==='geo')return tube+draw('M-32 17H32M-17 34V-12H-28L-12 -29L4 -12H-7V34M11 34V-26H24V34','none',gold);
 if(k==='cond')return ring(0,0,33,'#143a42',cyan)+draw('M-39 0H-28L-13 -12L0 0L13 -12L28 0H39','none',blue)+draw('M-21 10H21M-14 17H14','none',cyan)+draw('M0 -33V-13M-5 -18L0 -13L5 -18','none',gold);
 if(k==='closed')return ring(0,0,31,'#183644',blue)+draw('M-39 0H-23L-12 -12L12 12L23 0H39','none',blue)+draw('M0 -31V-17M0 31V17','none',pdServices.tap[1]);
 if(k==='open')return draw('M-22 -16H22A17 17 0 0 1 22 18H-22A17 17 0 0 1 -22 -16Z M-10 -16V-33H10V-16','#153744',blue)+draw('M-31 4Q-24 -2 -16 4T0 4T16 4T31 4','none',blue)+draw('M-17 -12L-11 -6M-4 -12L2 -6M9 -12L15 -6M-21 18V26M21 18V26');
 if(k==='pump'||k==='cw'){
  const co=k==='pump'?blue:cyan,m=n.bank.length||1;
  if(m===1)return tube+ring(0,0,25,'#143848',co)+draw('M-19 0L11 -15V15Z',co,co,1.4)+draw('M-11 23L-21 34H21L11 23Z');
  let group=draw('M-39 0H-29M29 0H39','none',co);
  const step=m<=3?24:60/(m-1),r=m<=3?10:step*.43,h=step*(m-1)/2;
  group+=draw(`M-29 -${h}V${h} M29 -${h}V${h}`,'none',co,2);
  n.bank.forEach((u,i)=>{
   const y=i*step-h,c=u.status==='Tripped'?'#ff756d':u.status==='Standby'?gold:u.status==='Duty'?cyan:'#91a2aa';
   group+=draw(`M-29 ${y}H29`,'none',co,1.8)+ring(0,y,r,pdPaper,c)+draw(`M-${r*.67} ${y}l${r} -${r*.54}v${r*1.08}Z`,c,c,.5)
  });
  return group
 }
 if(k==='river')return draw('M-34 -17H34M-30 -17V0M30 -17V0M-9 -30V-17M9 -30V-17')+draw('M-36 3q9 -8 18 0t18 0t18 0t18 0M-36 15q9 -8 18 0t18 0t18 0t18 0M-36 27q9 -8 18 0t18 0t18 0t18 0','none',cyan);
 if(k==='dry')return draw('M-34 -22H34V25H-34Z M-33 17H33M-33 -17H33')+ring(0,0,15)+draw('M-12 -8L12 8M-12 8L12 -8','none',blue);
 return draw('M-24 -33Q-13 -8 -35 27H35Q13 -8 24 -33Z','#15363d',cyan)+draw('M-34 33H34M-22 13H22M-17 5H17M-14 -3H14','none',cyan)+
 (k==='hybrid'?ring(0,-17,10)+draw('M-7 -23L7 -11M-7 -11L7 -23'):draw('M0 -11V-27M-5 -22L0 -27L5 -22'))
}
