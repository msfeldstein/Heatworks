// Headless access to the actual bundled assembly model, solver and routing.
// Use in addition to native controls tests, never in the playable bundle.
const fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.resolve(__dirname,f),'utf8');
const page=read('../../Content/Controls/yard.html').split('<script type="module">').at(-1).split('</script>')[0];
function cut(begin,end){
 const i=page.indexOf(begin),j=page.indexOf(end,i+begin.length);
 if(i<0||j<0)throw Error('missing lab hook '+begin+' '+end);
 return page.slice(i,j)+'\n'
}
const line=begin=>cut(begin,'\n');
const fn=name=>cut('function '+name+'(','\n}')+'}\n';
const source=[
 'const $=()=>null,V=T.Vector3;let running,scenario,first,dispatchHeat=1;game.reset(0);const {get,stat:s}=game;',
 'const clamp=(n,a,b)=>Math.min(b,Math.max(n,a)),fixed=(v,d=2)=>v.toFixed(d),mw=v=>fixed(v)+" MW";',
 line('const devices=['),line('const ends=['),line('const coords=i=>'),
 cut('const routes6=', 'function status6('),
 cut('const size8=', 'function branchBar8('),
 cut('const custom7=', 'function issue7('),fn('issue7'),fn('encode7'),fn('restore'),
 cut("const root=$('bay9')",'let cutShell='),
 cut('function fanCount(', 'function drivePlan('),
 cut('function twin9()', 'function enter9('),
 read('../working_fluid.js'),
 'function run(b,load=1){model=b;dispatchHeat=load;solution=calculate();live=solution.solved&&!solution.faults.length;return solution}'
].join('\n');
const wasm=Buffer.from(cut("const wasm='","';").split("'")[1],'base64');
const T=require('../../../Game/Preview/build/three.min.js');
function lab(code,env={}){
 const game=new WebAssembly.Instance(new WebAssembly.Module(wasm)).exports;
 return new Function('game','T',...Object.keys(env),source+'\n'+code)(game,T,...Object.values(env))
}
module.exports={lab,cut,read,fn};
if(require.main===module)lab(read('benchmark.js'));
