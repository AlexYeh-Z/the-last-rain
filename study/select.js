'use strict';
const {F,P,json,csv,num,panel,budget,averages,shares}=require('./lib');
const asc=(a,b)=>a.loss-b.loss||a.fall-b.fall;
function rankings(k){
  const tests=panel('screen');
  function score(profile,plan){
    const cases=tests.map(c=>F.run(k,c,profile,plan,{steps:P.screenSteps}));
    const avg=averages(cases),norm=shares(cases);
    return {heldMl:avg.v30,lateMl:avg.late,worst5Ml:avg.peak5,heldShare:norm.v30,
      worst5Share:norm.peak5,loss:norm.loss};
  }
  const poses=[],designs=[],stages=[],angles=P.parking[k],D=P.design;
  for(const angle of angles)poses.push({family:k,angle,...score(F.base,{angle})});
  for(const first of [0,5,10,15])for(const last of [0,5,10,15])for(const after of P.parking.switchAt){
    const plan={first:angles[first],angle:angles[last],after};
    stages.push({family:k,...plan,...score(F.base,plan)});
  }
  for(const fall of D.fall)for(const span of D.span)for(const edge of D.edge)for(const vent of D.vent){
    const p={fall,span,edge,vent},b=budget(k,p);
    designs.push({family:k,id:designs.length+1,...p,moment:num(b.moment),eligible:b.eligible,...score(p,{angle:null})});
  }
  const best=designs.filter(r=>r.eligible).sort(asc)[0],min=Math.min(...poses.map(x=>x.loss));
  const angle=poses.find(x=>x.loss<=min+.01).angle;
  const profile={fall:best.fall,span:best.span,edge:best.edge,vent:best.vent};
  const st=[...stages].sort((a,b)=>a.loss-b.loss)[0];
  const stage={first:st.first,angle:st.angle,after:st.after};
  const passive=designs.filter(r=>r.eligible&&!r.vent).sort(asc)[0];
  return {poses,designs,stages,selection:{angle,minAngle:poses.find(r=>r.loss===min).angle,
    designID:best.id,profile,stage,withoutVent:{fall:passive.fall,span:passive.span,edge:passive.edge,vent:false}}};
}
function main(){
  const out={},pk=[],ds=[],st=[];
  csv('data/screen-inputs.csv',panel('screen'));
  for(const k of P.families){
    const r=rankings(k);out[k]=r.selection;
    pk.push(...r.poses);ds.push(...r.designs);st.push(...r.stages);
    console.log(k,'selected',JSON.stringify(r.selection),'eligible',r.designs.filter(x=>x.eligible).length);
  }
  csv('data/parking.csv',pk);csv('data/structures.csv',ds);csv('data/switches.csv',st);
  json('data/selected.json',out);
}
module.exports=main;
if(require.main===module)main();
