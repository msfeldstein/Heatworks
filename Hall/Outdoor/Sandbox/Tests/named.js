{
 clean();const original=slots[1];check(isTest&&typeof disk.writeslot==='function','isolated storage');
 const sample=northbank();sample.views=autoFlight(sample);sample.cfg.basin={use:4800,rate:.72};
 replace(sample);const saved=JSON.stringify(model);
 slots[1]='{';$('save9').click();
 check(files.open&&$('confirm9').disabled&&files.textContent.includes('unreadable'),'protect unreadable named library');
 files.close();
 const older={name:'Unknown version',future:9,newParts:[8,9]};
 slots[1]=JSON.stringify([older]);
 $('save9').click();$('name9').value='Unknown version';$('confirm9').click();
 check(files.open&&$('error9').textContent.includes('new name'),'reserve unknown name');
 $('name9').value='Campus archive';$('confirm9').click();
 for(let i=0;i<80&&files.open&&$('confirm9').disabled;i++)await pause(45);
 if(files.open)log('SX named problem',$('error9').textContent);
 check(!files.open&&model.name==='Campus archive','verified named save');
 const diskData=await disk.readslot(1);
 check(slots[1]===diskData,'library bytes agree');const library=JSON.parse(diskData);
 check(library.length===2&&JSON.stringify(library[0])===JSON.stringify(older),'future entry preserved');
 check(validBay(library[1])&&stationReport(library[1]).totals.ready===4,'complete station from disk');
 replace(demo());$('projects9').click();await shot(370);
 const button=files.querySelector('[data-file="0"]');
 check(button&&button.textContent.includes('4 units')&&button.textContent.includes('74 parts'),'count all units');
 button.click();
 check(model.views.length===8&&model.cfg.basin.rate===.72&&model.name==='Campus archive'&&model.district.others.length===3,'camera, price and siblings');
 act('undo');check(!model.district&&model.name===demo().name,'undo opening named copy');
 slots[1]=original;
 clean();log('NAMED DONE')
}
