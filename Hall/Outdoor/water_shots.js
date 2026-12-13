// Capture only in the -HallQA isolated project.
for(const [id,n] of [[8,1],[11,2],[7,3],[7,4]]){
 const sample=demo();
 if(n===4)sample.parts[6].k='closed';
 replace(sample);const p=find(id);
 inspectPart(p);await snap(n);
 inspection.section=true;drawPlant();
 angle=[0,-.159,.409,.21,.314][n];elevation=n===3?.21:.244;fitParts([p]);zoomBy(n===3?.902:.799);
 await snap(n+4);endInspection()
}
projects();$('reserve12').click();act('move');inspectPart(find(11));await snap(9);
endInspection();replace(demo());log('water views done');return;
