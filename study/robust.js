'use strict';
// Decisions that change if a reader assigns a different cost to a wet floor.
const {F,P,csv,json,num,read,panel,arm,data,mean,rng,quant}=require('./lib');
function exposure(mix,a,b){
  return (1-mix)*(b.late-a.late)+mix*(b.challenged-a.challenged);
}
function main(){
  const finite=read('raw:data/finite-air.csv').filter(r=>r.panel==='holdout');
  const sets={instant:read('data/holdout.csv'),finite},out=[],crossings=[],stability=[],sens=[];
  for(const [solver,all] of Object.entries(sets))for(const k of P.families){
    const avg={};
    for(const label of P.arms){
      const r=all.filter(x=>x.family===k&&x.arm===label);
      avg[label]={late:mean(r.map(x=>x.late)),challenged:mean(r.map(x=>x.challenged))};
    }
    for(const label of P.arms.slice(1)){
      const a=avg.asFound,b=avg[label];
      const y0=exposure(0,a,b),y1=exposure(1,a,b);
      const change=y0*y1<0?y0/(y0-y1):null;
      crossings.push({solver,family:k,arm:label,deltaNone:y0,deltaAll:y1,tieWeight:change});
      for(let i=0;i<=100;i++){
        const p=i/100;
        out.push({solver,family:k,arm:label,weight:p,changeMl:exposure(p,a,b)});
      }
    }
  }
  // Bootstrap selection uses ONLY the 96 original screen inputs. This tests
  // local sensitivity of an argmin, without turning that argmin into a CI.
  const tests=panel('screen'),sel=data('data/selected.json');
  const cfg=read('data/structures.csv').filter(x=>x.eligible);
  for(const k of P.families){
    const plans=P.parking[k].map(angle=>({id:angle,p:F.base,m:{angle}}));
    const designs=cfg.filter(r=>r.family===k).map(r=>({id:r.id,
      p:{fall:r.fall,span:r.span,edge:r.edge,vent:r.vent==='true'},m:{angle:null}}));
    for(const [kind,options] of [['pose',plans],['structure',designs]]){
      const all=options.map(o=>tests.map(c=>F.run(k,c,o.p,o.m,{steps:P.screenSteps})));
      const choose=scores=>scores.findIndex(x=>x<=Math.min(...scores)+(kind==='pose'?.01:0));
      const u=rng(6517209),wins=new Array(options.length).fill(0),B=1000;
      for(let b=0;b<B;b++){
        const draws=tests.map(()=>Math.floor(u()*tests.length));
        const scores=all.map(list=>mean(draws.map(i=>list[i].loss)));
        wins[choose(scores)]++;
      }
      options.forEach((o,j)=>stability.push({family:k,kind,candidate:o.id,wins:wins[j],resamples:B}));
      for(const weight of [0,.25,1,2,4])for(const tail of [0,1,4]){
        const scores=all.map(list=>mean(list.map(r=>(r.v30+weight*r.peak5+tail*r.late)/r.init)));
        const i=choose(scores),orig=kind==='pose'?sel[k].angle:sel[k].designID;
        sens.push({family:k,kind,peakWeight:weight,quietLateWeight:tail,candidate:options[i].id,
          score:scores[i],frozenScore:scores[options.findIndex(o=>o.id===orig)]});
      }
    }
  }
  csv('data/air-weights.csv',out);csv('data/ties.csv',crossings);
  csv('data/winner-stability.csv',stability);csv('data/preferences.csv',sens);
  console.log('Decision checks',crossings.length,'branch comparisons and',sens.length,'score variants');
}
module.exports=main;
if(require.main===module)main();
