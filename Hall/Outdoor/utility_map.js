// Fictional service territory. The vector contours and street grid are
// generated once at map resolution and reused for the live power overlay.
let avTerrainCache='';
function avTerrain(){
 if(avTerrainCache)return avTerrainCache;
 const {sin,cos,exp}=Math;
 const f=(x,y)=>.24*cos(x*.024+sin(y*.039))+.29*sin(y*.019-x*.008)+.13*sin(x*.043+y*.022)+
   .05*sin(x*.085+sin(y*.044)*3)+.11*cos(y*.066-x*.024)+1.27*exp(-((x+60-y*.24)**2)/42000)+.4*exp(-y*y/39000);
 let bands='',roads='',blocks='',seed=123;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 // March the four edges of a cell to obtain smooth interpolated isolines.
 const size=6;
 for(let k=0;k<20;k++){
  const z=.05+k*.109;
  let trace='';
  for(let y=0;y<=456;y+=size)for(let x=0;x<=800;x+=size){
   const q=[f(x,y),f(x+size,y),f(x+size,y+size),f(x,y+size)];
   const pts=[];
   for(let j=0;j<4;j++){
    const a=q[j],b=q[(j+1)%4];if((a>=z)===(b>=z))continue;
    const d=(z-a)/(b-a);
    pts.push((x+size*[d,1,1-d,0][j]).toFixed(1)+' '+(y+size*[0,d,1,1-d][j]).toFixed(1))
   }
   for(let j=1;j<pts.length;j+=2)trace+='M'+pts[j-1]+'L'+pts[j]
  }
  bands+='<path d="'+trace+'" fill="none" stroke="'+(k%4?'#48726c':'#6b9581')+'" opacity="'+(k%4?.24:.32)+'" stroke-width=".9"/>'
 }
 for(const [cx,cy,rx,ry] of [[424,297,105,77],[570,185,53,37],[228,335,39,21],[618,397,62,21]]){
  let district='';
  for(let x=-rx;x<rx;x+=10)for(let y=-ry;y<ry;y+=7){
   if((x/rx)**2+(y/ry)**2>rand()*.56+.57||rand()<.12)continue;
   district+='<rect x="'+x+'" y="'+y+'" width="8" height="5" fill="'+(rand()<.18?'#59716c':'#39535a')+'"/>'
  }
  blocks+='<g transform="translate('+cx+' '+cy+') rotate(-22)" opacity=".68">'+district+'</g>'
 }
 const coast='M805 0H792Q745 60 757 124C783 195 695 191 700 232Q704 270 647 278T679 336C762 380 659 375 689 473H805Z';
 const river='M91 -20C122 54 248 14 289 78S140 172 183 196S319 159 327 210S236 247 264 299S373 378 473 353S515 292 586 306S615 272 713 296';
 const paths=['M-10 371Q197 377 242 326T416 294L544 302L622 384L621 456','M295 -10Q277 114 326 148T413 281Q462 229 521 216T666 127L725 -10','M-20 91L132 132L222 250L239 322L339 456','M374 -10L399 97L575 151L618 270L650 276','M405 456L430 300L627 384'];
 for(const d of paths)roads+='<path fill="none" stroke="#839698" stroke-width="1.3" opacity=".29" d="'+d+'"/>';
 avTerrainCache='<defs><radialGradient id="avLand" cx="8%" cy="9%" r="98%"><stop stop-color="#284b43"/><stop offset=".69" stop-color="#1b3337"/><stop offset="1" stop-color="#122831"/></radialGradient>'+
 '<pattern id="avGrid" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M0 50V0H50" fill="none" stroke="#789d9f" stroke-opacity=".12"/></pattern>'+
 '<pattern id="avWaves" width="13" height="10" patternUnits="userSpaceOnUse"><path d="M0 4h6m2 5h4" stroke="#5688a8" opacity=".3"/></pattern></defs>'+
 '<rect width="800" height="456" fill="url(#avLand)"/>'+bands+blocks+
 '<path d="'+coast+'" fill="#112d42" stroke="#385c69"/><path d="'+coast+'" fill="url(#avWaves)"/>'+
 '<path d="'+river+'" fill="none" stroke="#385e69" stroke-width="13"/><path d="'+river+'" fill="none" stroke="#19435d" stroke-width="10"/>'+
 '<path d="M182 190Q138 260 56 283T-20 329M333 213Q409 156 458 192T568 31L609 -20" stroke="#26536b" fill="none" stroke-width="4"/>'+roads+
 '<rect width="800" height="456" fill="url(#avGrid)"/>'+
 '<g fill="#86aba9" font-size="11" letter-spacing="3" opacity=".8"><text transform="translate(38 244) rotate(-67)">ASH RIDGE</text><text x="352" y="421">LOWLANDS</text><text transform="translate(762 368) rotate(-83)">SOUND</text></g>'+
 '<g transform="translate(30 30)" fill="#bfd0c8"><path d="M0 1l-6 21 6-5 6 5Z"/><text y="-4" text-anchor="middle" font-size="10">N</text></g>';
 return avTerrainCache
}
function avMap(c,stats,p){
 const active=!!p,peak=p?.blocks[1].peak,junctions=[[309,284],[557,244]],city=[433,298];
 const branches=['M173 213H270L309 252V284','M127 91H174L209 126H252L309 183V284','M669 143H614L557 200V244','M370 68V136L309 197V284','M628 361V307L557 244'];
 const ties=['M309 284H385L399 298H433','M557 244H501L447 298H433'];
 const route=(d,on,color,w)=>'<path d="'+d+'" fill="none" stroke="#06151e" stroke-width="'+(w+3)+'"/><path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="'+w+'" '+(!on?'stroke-dasharray="4 6"':'')+'/>'+
 (on?'<path class="avFlow" d="'+d+'" fill="none" stroke="#efffff" stroke-width="1.6" stroke-dasharray="5 30"/>':'');
 let links='',icons='';
 for(let j=0;j<2;j++){
  const [x,y]=junctions[j],mw=peak?.flows[j]||0,cap=avCap(c,j);
  const color=mw>cap*.9?'#ffba62':'#73dce5';
  links+=route(ties[j],mw>0,color,4);
  icons+='<g data-av="grid" class="avNode" transform="translate('+x+' '+y+')"><rect x="-7" y="-7" width="14" height="14" rx="2" stroke="'+color+'" stroke-width="2" fill="#0b202b"/><rect x="-3" y="-3" width="6" height="6" fill="'+color+'"/><rect x="-47" y="-51" width="94" height="33" rx="5" fill="#0c212ce8"/><text y="-38" fill="#c4d2d9" font-size="11">'+avLines[j].name.toUpperCase()+'</text><text y="-24" fill="'+color+'" font-size="12">'+Math.round(mw)+' / '+cap+'</text></g>'
 }
 for(const [i,site] of avSites.entries()){
  const owned=!!c.fleet[i],selected=avTab==='plants'&&i===avIndex,net=peak?.points[i]?.net||0;
  const blocked=owned&&active&&!stats[i]?.points.length;
  const color=!owned?'#91afbc':blocked?'#ff9377':net?'#6aefc0':'#ffc776';
  const sub=!owned?'Lease · $'+site.bond+'M':blocked?'Unavailable':net?Math.round(net)+' MW':active?'Idle':'In fleet';
  links+=route(branches[i],!!net,color,owned?2.8:1.6);
  icons+='<g transform="translate('+site.x+' '+site.y+')" class="avNode" data-av="site" data-i="'+i+'" role="button" tabindex="0" aria-label="'+site.name+' '+sub+'">'+
   '<circle r="26" fill="'+color+'" opacity="'+(selected?.28:.08)+'"/><circle r="19" fill="#102631" stroke="'+color+'" stroke-width="2"/>'+
   '<path d="'+({geo:'M-10 8H10M-8 3Q-4 0-8-4M0 3Q5 0 0-8M8 3Q12 0 8-4',atom:'M-9 7V0A9 9 0 0 1 9 0V7ZM-12 7H12M-6 -2H6',fire:'M-10 8V-1L-4 -5V-1L2 -5V-1H5V-9H9V8ZM-6 4H-3M1 4H4',gas:'M-8 7H8M-6 7V-1H6V7M0-10L-5-4H5ZM0-4V0'})[site.src]+'" stroke="'+color+'" stroke-width="1.9" fill="none" stroke-linejoin="round"/>'+
   '<rect x="-61" y="23" width="122" height="45" rx="6" fill="#0a1d29" stroke="'+(selected?'#ffc166':'#415b68')+'"/><text y="41" font-weight="650" font-size="14" fill="#f1f8fc">'+site.name+'</text><text y="58" font-size="13" fill="'+color+'">'+sub+'</text></g>'
 }
 if(c.storage)icons+='<g class="avNode" data-av="grid" transform="translate(434 214)"><path d="M0 16V67" stroke="#9bcbea" stroke-width="2"/><rect x="-58" y="-19" width="116" height="37" rx="6" stroke="#76bed2" fill="#102839"/><text y="-4" font-size="12" fill="#9fe0ef">BATTERY</text><text y="10" font-size="13" fill="#fff">'+(100*c.storage)+' MWh</text></g>';
 return '<svg class="avMap" viewBox="0 0 800 456" aria-label="Alder Valley transmission map">'+avTerrain()+'<g text-anchor="middle">'+links+icons+
 '<g transform="translate('+city[0]+' '+city[1]+')"><circle r="25" fill="#fff4c8" opacity=".16"/><circle r="17" fill="#ffc76a" stroke="#ffdf9c"/><path d="M-10 7V-4H-5V7H-2V-10H4V7H7V-1H10V8H-10" fill="#12212c"/><text y="39" font-size="14" font-weight="700" fill="#ffe2a9" stroke="#10222d" stroke-width="5" paint-order="stroke">Alder City</text></g></g></svg>'
}
