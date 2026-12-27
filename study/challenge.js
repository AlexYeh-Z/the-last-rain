'use strict';
// Secondary tests keep both primary selections frozen.
const {F,P,csv,json,mean,num,arm,averages,panel,data,read,quant}=require('./lib');
const ms=['v30','late','challenged','left','peak5','loss'];
function gaps(a,b){
  const r={};
  for(const key of ms){
    const s=a.map((x,i)=>Math.abs(x[key]-b[i][key])).sort((x,y)=>x-y);
    r[key]={mean:num(mean(s)),max:num(s.at(-1)),p95:num(quant(s,.95))};
  }
  return r;
}
function main(){
  const sel=data('data/selected.json'),tests=panel('holdout');
  const controls=[],history=[],tilt=[],effects=[],timing=[],tests2=[],fidelity={};
  const challenge=read('data/holdout.csv');
  for(const k of P.families){
    const {angle,stage,profile:p,withoutVent:d}=sel[k],pose={angle},ref={angle:null};
    const cases=[
      ['asFound',F.base,ref],['park',F.base,pose],['stage',F.base,stage],
      ['halfTilt',F.base,{angle:angle*.5}],['flat',F.base,{angle:0}],
      ['fullTilt',F.base,{angle:F.heads[k].limit}],
      ['ventAlone',{...F.base,vent:true},ref],['fallAlone',{...F.base,fall:p.fall},ref],
      ['portsAlone',{...p,fall:0,vent:false},ref],['designWithoutVent',{...p,vent:false},ref],
      ['bestUnvented',d,ref],['design',p,ref],['both',p,pose],
      ['flipPark',{...p,fall:-p.fall},pose],['flipDesign',{...p,fall:-p.fall},ref]
    ];
    for(const [name,t,m] of cases){
      const a=tests.map(c=>F.run(k,c,t,m,{trace:true}));
      controls.push({family:k,name,...averages(a.map(r=>r.stats))});
      for(const cut of [0,5,10,15,20,25,30,40,45,50,60,75,90,95,100,120,150,180,240,300,330]){
        const volumes=a.map(r=>F.value(r.path,cut));
        const future=volumes.map((v,i)=>v-a[i].stats.left);
        history.push({family:k,name,cut,held:mean(volumes),future:mean(future),
          movingOverPointOne:future.filter(x=>x>.1).length,
          airBranch:mean(a.map(r=>F.value(r.other,cut)))});
      }
    }
    // Three distinct axes. Report response to alternative orientations,
    // different physical assumptions and a changed intervention clock.
    const angles=k==='hand'?Array.from({length:31},(_,i)=>i*2.5):Array.from({length:31},(_,i)=>i*.5);
    for(const angle of angles){
      const all=tests.map(c=>F.run(k,c,F.base,{angle}));
      tilt.push({family:k,angle,...averages(all)});
    }
    for(const [scenario,change] of [
      ['matched',{}],['clearFilm',{film:0}],['persistentFilm',{film:1}],
      ['lowPin',{water:.05}],['strongPin',{water:.68}],['noPin',{water:0}],
      ['noViscosity',{nu:0}],['noLipOrFriction',{jet:0}],
      ['fullStart',{fill:.9999}],['halfStart',{fill:.50}],
      ['mixedAir',{air:.05}],['flatStart',{angleRain:0,angleHand:0}],
      ['preTilted',{angleRain:10,angleHand:45}],
      ['narrower',{boreScale:.75}],['wider',{boreScale:1.25}],
      ['shortHead',{scale:.75}],['longHead',{scale:1.25}]
    ]){
      for(const label of P.arms){
        const a=tests.slice(0,128).map(c=>arm(k,{...c,...change},sel,label));
        effects.push({family:k,scenario,arm:label,...averages(a)});
      }
    }
    for(const trigger of [30,45,60,90,150,240,300]){
      for(const label of ['asFound','park','design','both']){
        const a=tests.slice(0,128).map(c=>arm(k,c,sel,label,{trigger}));
        timing.push({family:k,trigger,arm:label,...averages(a)});
      }
    }
    // Keep the test clock fixed while varying the numerical resolution.
    const refRows=challenge.filter(r=>r.family===k);
    const fine=P.arms.flatMap(label=>tests.map(c=>arm(k,c,sel,label,{steps:2048})));
    const coarse=P.arms.flatMap(label=>tests.map(c=>arm(k,c,sel,label,{steps:64})));
    fidelity[k]={coarseToFine:gaps(coarse,fine),normalToFine:gaps(refRows,fine)};
    // A long horizontal shelf is not the only baseline. Tabulate decision
    // changes by the starting angle, before looking for counterexamples.
    for(let bin=0;bin<5;bin++){
      const span=k==='hand'?[4,55]:[-3,3],w=(span[1]-span[0])/5;
      const ids=tests.filter(c=>Math.floor((F.ownAngle(k,c)-span[0])/w)===bin).map(c=>c.id-1);
      const a=ids.map(i=>refRows[i]),b=ids.map(i=>refRows[i+tests.length]);
      tests2.push({family:k,low:span[0]+w*bin,high:span[0]+w*(bin+1),n:ids.length,
        ref30:mean(a.map(x=>x.v30)),park30:mean(b.map(x=>x.v30)),refPeak:mean(a.map(x=>x.peak5)),parkPeak:mean(b.map(x=>x.peak5)),
        better30:b.filter((r,i)=>r.v30<a[i].v30-.01).length,worse30:b.filter((r,i)=>r.v30>a[i].v30+.01).length,
        smallerPeak:b.filter((r,i)=>r.peak5<a[i].peak5-.01).length,biggerPeak:b.filter((r,i)=>r.peak5>a[i].peak5+.01).length});
    }
  }
  const h=F.cap(2);
  json('data/bottle.json',{source:'https://doi.org/10.1088/0031-9120/51/4/045014',section:'2.2',
    diameterMm:2,surfaceTension:.072,approxStopMm:10,fullCapMm:num(h),impliedCoefficient:num(10/h),
    panelPinMm:P.normal.water.map(a=>num(h*a)),stressPinMm:P.wide.water.map(a=>num(h*a))});
  csv('data/controls.csv',controls);csv('data/wait.csv',history);
  csv('data/angle-check.csv',tilt);csv('data/sensitivity.csv',effects);
  csv('data/trigger.csv',timing);csv('data/by-start.csv',tests2);json('data/resolution.json',fidelity);
  console.log('Sensitivity',effects.length,'rows. Final step checks',challenge.length);
}
module.exports=main;
if(require.main===module)main();
