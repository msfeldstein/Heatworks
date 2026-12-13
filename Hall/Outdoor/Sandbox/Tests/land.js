{
 clean();
 const data=await window.ue.hall.survey();
 const bound=new Float32Array(Uint8Array.from(atob(data.slice(0,24)),c=>c.charCodeAt(0)).buffer,0,4);
 log('SX survey',bound[0],bound[1],bound[2],bound[3],data.length);
 replace(railMill());S.labels='none';command('photo','');
 const view=async(n,eye,at,m=0)=>{
  command('light',String(m));center.set(...at);
  const ct=new V(...eye).sub(center);angle=Math.atan2(ct.x,ct.z);range=ct.length();elevation=Math.asin(ct.y/range);
  applyCamera();log('SX view',n);await pause(410);await snap(n)
 };
 await view(213,[103,70,190],[-10,14,9]);
 await view(214,[-55,3.3,74],[-25,6,88]);
 await view(215,[289,1.8,-42],[371,6,-58]);
 await view(216,[262,55,108],[415,9,10]);
 await view(217,[-1447,7,204],[-1558,24,247]);
 await view(218,[-485,28,520],[-587,32,824]);
 await view(219,[422,161,385],[448,24,-400]);
 await view(220,[82,95,-401],[-66,6,-684]);
 await view(221,[124,102,242],[-12,18,0],1);
 await view(222,[-20,3.4,73],[-22,17,18],2);
 await view(223,[42,17,43],[-13,20,11],3);
 command('light','0');
 replace(northbank());if(!S.sheet)command('photo','');
 await view(224,[695,1037,1780],[-511,25,-5]);
 await view(225,[247,97,266],[-17,33,5]);
 await view(226,[196,29,151],[122,29,-34]);
 await view(227,[339,.7,134],[374,1,-47]);
 await view(228,[510,7,-192],[366,12,-266],1);
 await view(229,[412,22,867],[357,20,626]);
 await view(230,[-609,51,1112],[-680,14,893]);
 if(S.sheet)command('photo','');
 clean();log('LAND DONE')
}
