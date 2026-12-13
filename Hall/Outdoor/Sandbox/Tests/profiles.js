{
 clean();
 const entries=[
  [lakeshore,[-78,29,-4],194,.739,.273,1],
  [summit,[-12,11,3],49,-.74,.412,0],
  [canyon,[-48,21,-3],97,.7,.317,0],
  [cascades,[-51,6,0],62,.51,.18,0],
  [twin9,[-5,12,1],64,.882,.419,0],
  [estuary,[-102,32,-8],158,-.584,.293,0],
  [willow,[-60,18,-4],105,.51,.306,0],
  [northChannel,[-89,23,-6],143,.478,.302,1],
  [highMoor,[-103,34,-8],170,.635,.269,0],
  [intertie,[51,6,35],74,.415,.251,0],
  [doubleNetwork,[46,7,47],209,.756,.294,0],
  [sawmill,[-64,26,-12],114,.433,.279,0],
  [helios,[-643,64,-35],371,.884,.311,0],
  [railMill,[-51,14,0],184,-.911,.243,1],
  [highLine,[-7,14,6],58,.896,.177,0],
  [demo,[13,26,-6],223,.86,.273,0],
  [northbank,[56,16,-107],605,.659,.25,0]
 ];
 for(let i=0;i<entries.length;i++){
  const [fn,target,d,a,e,m]=entries[i];
  if(S.sheet)command('photo','');
  replace(fn());live=solution.solved&&!solution.faults.length;
  check(live&&validBay(model),'featured '+i);
  log('SX spread',i,model.name,s(0),s(1),s(14),s(63));
  S.labels='none';drawPlant();mark();if(!S.sheet)command('photo','');
  command('light',String(m));center.set(...target);range=d;angle=a;elevation=e;applyCamera();
  await pause(491);await snap(300+i)
 }
 if(S.sheet)command('photo','');command('light','0');clean();log('PROFILES DONE')
}
