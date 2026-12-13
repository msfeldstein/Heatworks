 replace(profile9('atom'));frame();await snap(1);
 choosePart(1);act('inspect');
 const rx=find(1);
 function exterior(yaw,tilt,d,dx,dy,dz){
  angle=yaw;elevation=tilt;range=d;center.set(rx.x+dx,dy,rx.z+dz);applyCamera()
 }
 exterior(.53,.175,137,0,24,0);await snap(2);
 exterior(-.83,.29,134,-2,23,0);await snap(3);
 exterior(.54,.87,158,0,21,0);await snap(4);
 exterior(-.24,.083,52,-7,44,10);await snap(5);
 exterior(.36,.11,48,17,10,22);await snap(6);
 act('inspect');act('move');walkMode(true);
 walkPoint.set(rx.x-29,1.72,rx.z+85);angle=-.29;elevation=-.31;applyCamera();await snap(7);walkMode(false);
 exterior(.45,.22,164,22,25,2);await snap(8);
 $('home9').click();log('PWR views done');return;
