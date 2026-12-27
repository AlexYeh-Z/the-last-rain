'use strict';
const {F,P,num,csv,json,panel,data,arm,averages,shares,compare,mean,metrics,quant}=require('./lib');
function summarize(rows){
  const a=averages(rows),ratios=shares(rows);
  const times=rows.map(r=>r.t95).filter(t=>t!=null).sort((a,b)=>a-b);
  return {n:rows.length,mean:a,share:ratios,t95Reached:times.length,t95MedianAmongReached:times.length?num(quant(times,.5)):null,
    t95By30:times.filter(t=>t<=30).length,
    lateOverPointOne:rows.filter(r=>r.late>.1).length,
    reachesAfterAir:rows.filter(r=>r.t95Open!=null).length,
    silentButHeld:rows.filter(r=>r.late<.1&&r.left>.50*r.init).length};
}
function evaluate(sel,split){
  const tests=panel(split),all=[],fail=[],out={};
  csv('data/'+split+'-inputs.csv',tests);
  for(const k of P.families){
    const R={},pairs={},summary={},interaction={};
    for(const label of P.arms){
      const a=tests.map(c=>({family:k,id:c.id,arm:label,...arm(k,c,sel,label)}));
      all.push(...a);R[label]=a;summary[label]=summarize(a);
    }
    for(const [a,b] of [['park','asFound'],['design','asFound'],['both','asFound'],['both','park'],['both','design']]){
      const s=pairs[a+'-'+b]={};
      for(const m of metrics.slice(1))s[m]=compare(R[a],R[b],m);
      s.dominates=R[a].filter((x,i)=>x.v30<=R[b][i].v30+.01&&x.peak5<=R[b][i].peak5+.01&&
         (x.v30<R[b][i].v30-.01||x.peak5<R[b][i].peak5-.01)).length;
    }
    for(const m of ['v30','peak5','late','challenged','loss']){
      interaction[m]=num(mean(tests.map((_,i)=>R.both[i][m]-R.park[i][m]-R.design[i][m]+R.asFound[i][m])));
    }
    for(const label of P.arms.slice(1)){
      tests.forEach((c,i)=>{
        const b=R.asFound[i],a=R[label][i];
        if(a.v30>b.v30+.01||a.peak5>b.peak5+.01||a.late>b.late+.01||a.challenged>b.challenged+.01)
          fail.push({family:k,id:c.id,arm:label,ref30:b.v30,now30:a.v30,refLate:b.late,nowLate:a.late,
            refPulseLate:b.challenged,nowPulseLate:a.challenged,refPeak:b.peak5,nowPeak:a.peak5,lossChange:a.loss-b.loss});
      });
    }
    out[k]={summary,pairs,interaction};
    for(const label of P.arms){
      const m=summary[label].mean;
      console.log(split,k,label,...['init','v30','late','challenged','peak5','leftOpen','loss'].map(v=>m[v].toFixed(3)));
    }
  }
  csv('data/'+split+'.csv',all);csv('data/'+split+'-exceptions.csv',fail);
  json('data/'+split+'.json',out);
}
function main(){
  const s=data('data/selected.json');
  for(const split of ['holdout','stress'])evaluate(s,split);
}
module.exports=main;
if(require.main===module)main();
