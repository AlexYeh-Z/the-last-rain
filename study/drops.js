'use strict';
// Route the continuous bulk releases to identical tips in each row, then
// retain a fractional drop per tip. This is an accounting sensitivity test.
const {F,P,mean,csv,panel,data,arm}=require('./lib');
function paths(sim,forced){
  const path=forced?sim.other:sim.path;
  const n=sim.s.n,cum=Array(n).fill(0);
  const samples=new Map([[0,[...cum]]]);
  let t=5;
  for(let j=1;j<path.length;j++){
    const [a,u]=path[j-1],[b,v]=path[j];
    const flux=F.inspect(sim.s,(u+v)/2,forced&&a>=sim.trigger-1e-9);
    const delta=flux.each.map(q=>flux.q>0?q*(u-v)/flux.q:0);
    while(t<=b+1e-9&&t<=330){
      const f=Math.min(1,(t-a)/(b-a));
      samples.set(t,cum.map((x,i)=>x+f*delta[i]));
      t+=5;
    }
    for(let i=0;i<n;i++)cum[i]+=delta[i];
  }
  const err=Math.abs(cum.reduce((s,x)=>s+x,0)+path.at(-1)[1]-sim.stats.init);
  if(err>1e-6||samples.size!==67)throw Error('Row routing error '+err);
  return samples;
}
function changes(sim,c,kappa,phase,forced,samples){
  const {s}=sim;
  const quanta=s.rows.map(r=>s.m*Math.PI*r.bore*c.sigma*1e6/(F.RHO*F.G)*kappa);
  // mL per row = n * pi * d(mm) * sigma * 1e6 / (rho * g_mm).
  const amount=t=>samples.get(t).reduce((a,x,i)=>a+quanta[i]*Math.floor(x/quanta[i]+phase),0);
  let y=amount(30),peak=0;
  for(let t=35;t<=330;t+=5){
    const z=amount(t);peak=Math.max(peak,z-y);y=z;
  }
  const total=quanta.reduce((s,v)=>s+v,0);
  const late=y-amount(30),left=total*phase+sim.stats.init-y-(forced?sim.stats.leftOpen:sim.stats.left);
  if(left< -1e-6||left>total+1e-6)throw Error('Unbalanced drop inventory');
  return {late,peak,total,left};
}
function main(){
  const sel=data('data/selected.json'),out=[];
  for(const k of P.families)for(const label of P.arms){
    const tests=panel('holdout').slice(0,128);
    const a=tests.map(c=>{
      const sim=arm(k,c,sel,label,{trace:true});
      return {sim,c,quiet:paths(sim,false),pulse:paths(sim,true)};
    });
    for(const kappa of [.5,1])for(const phase of [0,.5,.95]){
      const rows=a.map(({sim,c,quiet,pulse})=>{
        const x=changes(sim,c,kappa,phase,false,quiet);
        const y=changes(sim,c,kappa,phase,true,pulse);
        return {late:x.late,challenged:y.late,peak5:Math.max(x.peak,y.peak),potential:x.total,
          finalDrips:x.left,lateDifference:x.late-sim.stats.late,peakDifference:Math.max(x.peak,y.peak)-sim.stats.peak5};
      });
      out.push({family:k,arm:label,dropScale:kappa,initialFraction:phase,
        ...Object.fromEntries(Object.keys(rows[0]).map(m=>[m,mean(rows.map(x=>x[m]))]))});
    }
  }
  csv('data/drops.csv',out);console.log('Checked',out.length,'drop inventory and carryover controls');
}
module.exports=main;
if(require.main===module)main();
