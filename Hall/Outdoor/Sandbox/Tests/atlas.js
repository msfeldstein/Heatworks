{
 clean();replace(northbank());angle=.48;elevation=.31;unitView();S.labels='none';
 const original=JSON.stringify(model),eye=cam.position.clone(),yaw=angle;
 await readSurvey();
 check(surveyGrid?.n>250&&surveyGrid?.m>350,'terrain data');
 check(near(fieldHeight(66,168),-.073,.005)&&near(travelHeight(385,777,true),12.02,.001),'terrain registration');
 check(fieldHeight(422,32)<-3&&near(travelHeight(422,32),-2.15),'river level');
 choose('atlas');await pause(140);layout('atlas');
 log('SX atlas',surveyGrid.n,surveyGrid.m,studio.atlasTransform().scale,$('sxTopography').width);
 const room=root.querySelector('.sxPlaces').getBoundingClientRect();
 check(room.left>=studio.atlasTransform().rect.right&&room.bottom<=root.querySelector('.sxAtlas').getBoundingClientRect().bottom+1,'map controls accessible');
 await shot(256);
 function mark(u,v){
  const a=studio.atlasTransform();
  const x=a.rect.left+a.x(u),y=a.rect.top+a.z(v);
  fire(a.canvas,'pointerdown',x,y);fire(a.canvas,'pointerup',x,y)
 }
 choose('atlasMeasure');mark(-422,108);mark(972,-113);
 check(!!studio.atlasState.start&&Math.abs(studio.atlasState.point.x-972)<8,'elevation profile');
 await shot(257);choose('atlasMeasure');choose('atlasZoom','1.65');mark(-612,-33);
 check(near(studio.atlasState.zoom,1.65),'map zoom');
 await shot(258);
 choose('atlasStop','1');await pause(150);
 check(walking&&near(cam.position.y,13.96,.01)&&near(angle,-Math.PI/2,.002),'bridge walk');
 await shot(259);
 tapKey('w','KeyW');tapKey('Shift','ShiftLeft');
 await pause(320);
 window.dispatchEvent(new KeyboardEvent('keyup',{key:'w'}));
 window.dispatchEvent(new KeyboardEvent('keyup',{key:'Shift'}));
 check(walkPoint.x>398&&near(walkPoint.z,782.43,.04),'walk moves along deck');
 tapKey('e','KeyE');await pause(425);window.dispatchEvent(new KeyboardEvent('keyup',{key:'e'}));
 check(walkHeight>2.25&&near(cam.position.y,12.24+walkHeight,.05),'fly raises');
 tapKey(' ','Space');check(near(walkHeight,1.72),'land on bridge');
 tapKey('n','KeyN');choose('atlasStop','3');await shot(260);
 check(!walking&&near(cam.position.y,15.7,.02),'main street at human scale');
 tapKey('n','KeyN');choose('atlasReset');mark(745,438);choose('atlasGo','drone');
 check(walking&&near(walkHeight,45)&&near(walkPoint.y,56.902,.2),'drone on mill terrace');
 await shot(261);
 tapKey('n','KeyN');choose('atlasReturn');await pause(186);
 check(!walking&&cam.position.distanceTo(eye)<.25&&near(yaw,angle,.01),'return to plant');
 check(JSON.stringify(model)===original,'navigation non destructive');
 layout('returned');await shot(262);
 clean();log('ATLAS DONE')
}
