{
 const poseShot=async(n,tgt,d,az,el,light=0)=>{
  command('light',String(light));
  center.set(...tgt);angle=az;elevation=el;range=d;applyCamera();await pause(330);await snap(n)
 };
 const study=demo();
 study.pipework={'4.s>5.i':{items:[[0,53,0]]},'8.w>1.f0':{items:[[0,32,0],[4,49,0],[1,59,0]]},'11.del>6.c':{items:[[3,17,0]]}};
 replace(study);frame();check(solution.solved,'industrial fittings test');
 command('photo','');
 await poseShot(63,[-3,12,0],52,.45,.29);
 await poseShot(64,[-6,15,0],57,-.82,.18,1);
 await poseShot(65,[-3,12,0],52,.45,.29,2);
 await poseShot(66,[3,13,4],69,1.04,.235,3);
 await poseShot(67,[-2.1,22.65,0],11,.48,.23);
 await poseShot(68,[-43,4.44,14],12,.34,.31);
 await poseShot(69,[31,7,-18],82,.79,.171);
 await poseShot(70,[-4,15,1],110,-.39,.27,1);
 await poseShot(71,[-3,12,0],89,-.39,.17,2);
 replace(profile9('atom'));command('photo','');if(!S.sheet)command('photo','');
 await poseShot(72,[-32,19,3],162,.72,.21,0);
 replace(twin9());if(!S.sheet)command('photo','');
 await poseShot(73,[-10,18,0],96,.8,.33,1);
 command('light','0');command('photo','');replace(demo());frame()
}
