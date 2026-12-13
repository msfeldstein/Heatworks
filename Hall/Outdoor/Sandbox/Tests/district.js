{
 clean();replace(northbank());S.labels='none';command('photo','');
 const view=async(n,eye,at,m=0)=>{
  command('light',String(m));center.set(...at);
  const ct=new V(...eye).sub(center);angle=Math.atan2(ct.x,ct.z);range=ct.length();elevation=Math.asin(ct.y/range);
  applyCamera();log('SX district',n);await pause(377);await snap(n)
 };
 await view(231,[-615,60,737],[-730,9,665]);
 await view(232,[-634,4,673],[-720,3,666]);
 await view(233,[-729,6,708],[-752,4,617]);
 await view(234,[192,93,984],[431,12,739]);
 await view(235,[291,15,782],[389,16,769]);
 await view(236,[403,0,753],[498,2,815],1);
 await view(237,[506,48,956],[339,16,507],1);
 await view(238,[429,26,872],[427,13,741],2);
 await view(239,[167,112,314],[-85,17,121]);
 await view(240,[411,78,633],[615,8,495]);
 await view(241,[361,1,32],[374,2,-12]);
 await view(242,[-10,3.2,94],[20,6,130]);
 await view(243,[-1363,24,314],[-1546,24,134]);
 await view(244,[217,151,520],[550,1,-167]);
 command('light','0');
 if(S.sheet)command('photo','');clean();log('DISTRICT DONE')
}
