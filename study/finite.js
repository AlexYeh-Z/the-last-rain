'use strict';
const {P,read,json,csv,averages,compare,mean,num}=require('./lib');
const sign=x=>x<-.01?0:x>.01?2:1;
function main(){
  const all=read('raw:data/finite-air.csv'),out={},variations=[],tables=[];
  for(const panel of ['holdout','stress','refined','narrow','wide','slow']){
    const n=panel==='holdout'?512:panel==='refined'?64:128;
    const raw=all.filter(r=>r.panel===panel);
    if(raw.length!==n*8)throw Error('Expected eight arms per finite-air case');
    const ordinary=['holdout','stress'].includes(panel);
    const js=read('data/'+(panel==='stress'?'stress':'holdout')+'.csv');
    const summary={};
    for(const k of P.families){
      const refs=raw.filter(r=>r.family===k&&r.arm==='asFound');
      const j0=js.filter(r=>r.family===k&&r.arm==='asFound');
      summary[k]={};
      for(const label of P.arms){
        const g=r=>r.family===k&&r.arm===label;
        const x=raw.filter(g),y=js.filter(g);
        if(x.some((r,i)=>r.id!==i+1||Math.abs(r.init-y[i].init)>1e-7||r.v30<0||
          Math.abs(r.early+r.late+r.left-r.init)>1e-7||
          Math.abs(r.early+r.challenged+r.leftOpen-r.init)>1e-7))throw Error('Mismatched finite-air runs');
        if(!ordinary){
          const ref=all.filter(r=>r.panel==='holdout'&&g(r)).slice(0,n);
          const vals={panel,family:k,arm:label,n,...averages(x)};
          for(const m of ['v30','late','peak5']){
            vals[m+'Ref']=mean(ref.map(r=>r[m]));
            vals[m+'MaxGap']=Math.max(...x.map((r,i)=>Math.abs(r[m]-ref[i][m])));
          }
          variations.push(vals);
          continue;
        }
        const obj=summary[k][label]={mean:averages(x),differences:{},vsInstant:{}};
        for(const m of ['v30','late','challenged','peak5','loss']){
          const err=x.map((r,i)=>Math.abs(r[m]-y[i][m]));
          obj.vsInstant[m]={meanAbs:num(mean(err)),maxAbs:num(Math.max(...err))};
          if(label==='asFound')continue;
          obj.differences[m]=compare(x,refs,m);
          if(m==='loss')continue;
          const M=Array.from({length:3},()=>[0,0,0]);
          for(let i=0;i<n;i++)M[sign(y[i][m]-j0[i][m])][sign(x[i][m]-refs[i][m])]++;
          for(let a=0;a<3;a++)tables.push({panel,family:k,arm:label,metric:m,instant:['down','tie','up'][a],down:M[a][0],tie:M[a][1],up:M[a][2]});
        }
      }
    }
    if(ordinary)out[panel]=summary;
  }
  csv('data/air-changes.csv',tables);
  csv('data/air-variants.csv',variations);
  json('data/air-summary.json',out);console.log(all.length,'finite-air results checked');
}
module.exports=main;
if(require.main===module)main();
