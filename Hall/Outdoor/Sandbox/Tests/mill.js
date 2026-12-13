{
 clean();replace(northbank());S.labels='none';command('photo','');
 const view=async(n,eye,at,m=0)=>{
  command('light',String(m));center.set(...at);
  const ct=new V(...eye).sub(center);angle=Math.atan2(ct.x,ct.z);range=ct.length();elevation=Math.asin(ct.y/range);
  applyCamera();log('SX district',n);await pause(377);await snap(n)
 };
 await view(245,[502,118,742],[764,11,541]);
 await view(246,[681,14,755],[681,19,513]);
 await view(247,[683,17,729],[621,14,731],1);
 await view(248,[646,37,431],[804,12,554]);
 await view(249,[874,53,585],[831,19,396]);
 await view(250,[536,72,840],[862,7,552],2);
 await view(251,[383,17,782],[608,23,781]);
 await view(252,[-699,17,697],[-1451,21,673]);
 await view(253,[1370,43,778],[1476,37,777]);
 await view(254,[282,169,232],[487,7,742]);
 await view(255,[509,47,935],[349,12,381],1);
 command('light','0');if(S.sheet)command('photo','');clean();log('MILL DONE')
}