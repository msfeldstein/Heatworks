// Synthetic mass balances exercise branches not present in the gallery designs.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const code=fs.readFileSync(path.join(__dirname,'working_fluid.js'),'utf8');
const sections=[[1,0,.1],[.89,0,.12],[.77,0,.04]],heaters=[[.04,0,0,0,.78],[.12,0,0,0,1],[.1,0,0,0,1]];
const solution={solved:true,faults:[],units:[{t:[1,2,3],h:[[3,0,0,0],[2,1,0,0],[1,0,0,2]]}],
 assign:new Map([[2,[0,1,0]],[3,[0,3,0]],[4,[0,1,1]],[5,[0,1,2]],[6,[0,2,0]],[7,[0,2,1]],[8,[0,2,2]],[9,[0,6,0]]])};
const model={links:[[1,'steam',2],[2,'steam',3],[3,'steam',4],[4,'steam',5],[5,'steam',10],
 [10,'water',6],[6,'water',7],[7,'water',8],[8,'water',9],[9,'water',1],[2,'tap',8],[4,'tap',7],[5,'tap',6],[8,'drain',7]]};
const state={live:true,solution,model,portAt:(_,service)=>({service}),find:id=>id,s:i=>i===4?100:0,
 bm8:(_,type,i,col)=>type===4?1:(type===1?sections:heaters)[i][col],inspection:null};
const api=new Function(...Object.keys(state),code+';return {cycleLedger,cycleStreams} ')(...Object.values(state));
function verify(expected){
 const result=api.cycleLedger();
 assert.equal(result.links.size,expected.length);
 expected.forEach((q,i)=>assert(Math.abs(result.links.get(i)-q)<1e-7,'flow '+i+' is '+result.links.get(i)+' expected '+q));
 return result
}
// 1% separator loss, drains from the high heater to the direct contact heater,
// low-pressure drains returning to the condenser.
verify([100,89,89,77,73,78,78,100,100,100,10,12,4,10]);
// Close the middle heater and cascade both drains through the lowest one.
solution.units[0].h[1]=[2,0,0,1];heaters[0][4]=1;
model.links.push([7,'drain',6]);
const ledger=verify([100,89,89,77,73,100,100,100,100,100,10,12,4,10,22]);
assert.equal(ledger.section.get(6).drain,26);
solution.faults.push({msg:'unit offline'});assert.deepEqual(api.cycleStreams(),[]);
solution.solved=false;assert.equal(api.cycleLedger().links.size,0);
console.log('PASS extraction, separator loss, open mixing, two cascaded drains, blocked plant')
