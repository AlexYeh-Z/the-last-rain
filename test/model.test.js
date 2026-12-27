'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {F,P,panel,arm,data,rng,mean}=require('../study/lib');
const {geometry,standard,base,run,level,fraction,cap,inspect,jetSpeed}=F;
const close=(x,y,e=1e-7)=>assert.ok(Math.abs(x-y)<=e,`${x} differs from ${y}`);
const c=standard,S=data('data/selected.json');
test('Unit check against capillary head at a 2 mm circular opening',()=>{
  close(cap(2),14.7083157139968);close(cap(1),cap(2)*2);close(cap(1,.036),cap(2));
});
test('Nominal bulk capacities exclude nozzle and hose interiors',()=>{
  close(F.dimensions('rain').capacity,194.04);close(F.dimensions('hand').capacity,44.16);
});
test('Horizontal layer height exactly matches depth times fill',()=>{
  const s=geometry('rain',base,c,0);
  for(let i=0;i<=40;i++)close(level(s,i*s.capacity/40),s.T*i/40);
});
test('Rotated volume inversion and central symmetry across angle, fall and fill',()=>{
  for(const k of P.families)for(const a of [-78,-14,0,1e-10,12,52,78])for(const p of [base,S[k].profile]){
    const s=geometry(k,p,c,a);
    for(let i=0;i<=100;i++){
      const h=level(s,i/100*s.capacity);
      close(fraction(s,h),i/100);close(fraction(s,s.a+s.b-h),1-i/100);
    }
  }
});
test('Independent numerical quadrature through a sheared section agrees with the CDF',()=>{
  for(const k of P.families)for(const a of [-19,1,45]){
    const s=geometry(k,S[k].profile,c,a);
    for(const f of [.003,.35,.77,.999]){
      const h=level(s,f*s.capacity),n=10000;let m=0;
      for(let i=0;i<n;i++)m+=F.clamp((h-s.R*(i+.5)/n)/s.D,0,1);
      close(m/n,f,1e-7);
    }
  }
});
test('End redistribution keeps hole area and count constant',()=>{
  for(const k of P.families)for(const edge of P.design.edge){
    const s=geometry(k,{...base,edge},c,25);
    close(s.rows.reduce((z,r)=>z+r.A,0),Math.PI/4*s.n*s.m*s.d*s.d);
  }
});
test('The speed law recovers inviscid discharge and positive viscous dissipation',()=>{
  const q=1/(2*F.G*.64*.64);
  for(const H of [.000001,.5,30,77]){
    close(jetSpeed(H,0,q),.64*Math.sqrt(2*F.G*H));
    const u=jetSpeed(H,.005,q);close(u*.005+q*u*u,H);assert.ok(u<jetSpeed(H,0,q));
  }
  assert.equal(jetSpeed(-.01,.01,q),0);
});
test('A flat sealed gallery can stay full until an air path is offered',()=>{
  const r=run('rain',c,base,{angle:0});
  close(r.init,r.left);close(r.early,0);assert.ok(r.challenged>100);assert.equal(r.t95,null);
});
test('Strong outlet pinning defeats a dry return in the level gallery',()=>{
  const r=run('rain',{...c,water:.86},{...base,vent:true},{angle:0});
  close(r.init,r.leftOpen);
});
test('With neither pinning nor viscous loss a vented level plate follows the Torricelli solution',()=>{
  const t={...c,water:0,nu:0,jet:0},s=geometry('rain',{...base,vent:true},t,0);
  const p=run('rain',t,{...base,vent:true},{angle:0},{trace:true,steps:2048});
  const coeff=s.rows.map(r=>r.A).reduce((a,b)=>a+b)/(s.L*s.W)*c.cd*Math.sqrt(F.G*.5);
  for(const sec of [.5,1,2,4,6]){
    const h=Math.max(0,Math.sqrt(t.fill*s.T)-coeff*sec)**2;
    close(F.value(p.path,sec),h*s.L*s.W*.001,.0001);
  }
});
test('Independent analytic static stop when a dry path supplies a horizontal head',()=>{
  const s=geometry('hand',{...base,vent:true},c,0),r=run('hand',c,{...base,vent:true},{angle:0});
  close(r.left,s.L*s.W*(cap(s.d)*c.water-c.jet)/1000,1e-6);
});
test('A wet aperture stops passing water as its row becomes exposed',()=>{
  const s=geometry('hand',base,c,50);
  for(const r of s.rows){
    const {each}=inspect(s,s.capacity*fraction(s,r.z),true);close(each[r.i],0);
  }
});
test('Opposite tilt is symmetric for the ungraded chambers',()=>{
  for(const k of P.families){
    const c1={...c,angleHand:12,angleRain:12},c2={...c,angleHand:-12,angleRain:-12};
    close(run(k,c1).v30,run(k,c2).v30);
  }
});
test('If the air path is already open, both branches match exactly',()=>{
  for(const k of P.families)for(const t of panel('stress').slice(0,50)){
    const r=run(k,t,S[k].profile);close(r.left,r.leftOpen);close(r.extra5,0);close(r.peakStill,r.peakOpen);
  }
});
test('A pressure challenge cannot change the preceding trace',()=>{
  for(const k of P.families)for(const t of [30,60,90,300]){
    const r=run(k,c,base,{angle:6},{trace:true,trigger:t});
    for(let j=0;j<=t;j++)close(F.value(r.path,j),F.value(r.other,j));
  }
});
test('Both releases and residuals balance in all four arms, including the stress panel',()=>{
  for(const t of panel('stress'))for(const k of P.families)for(const a of P.arms){
    const r=arm(k,t,S,a,{trace:true}),v=r.stats;
    close(v.init,v.early+v.left+v.late);close(v.init,v.early+v.leftOpen+v.challenged);
    assert.ok(v.leftOpen<=v.left+1e-5);
    for(const path of [r.path,r.other]){
      assert.equal(path[0][0],0);close(path.at(-1)[0],330);
      for(let i=1;i<path.length;i++){
        assert.ok(path[i][1]>=0&&path[i][1]<=path[i-1][1]&&path[i][0]>=path[i-1][0]);
      }
    }
  }
});
test('Extra switch at the same angle does not insert or discard bulk water',()=>{
  for(const k of P.families){
    const a=run(k,c,base,{angle:8}),b=run(k,c,base,{first:8,angle:8,after:10});
    close(a.v30,b.v30,.03);close(a.left,b.left,.03);
  }
});
test('The peak uses fixed bins and stays separate from total late volume',()=>{
  assert.deepEqual(F.peak([[0,50],[30,42],[35,40],[40,17],[330,15]]),{mass:23,start:35});
  assert.equal(F.reach([[0,34],[10,12]],14),10*20/22);assert.equal(F.reach([[0,10],[10,9]],8),null);
});
test('Invalid physical states fail visibly',()=>{
  for(const a of [NaN,-90,90])assert.throws(()=>geometry('hand',base,c,a));
  for(const fill of [0,1.3])assert.throws(()=>run('rain',{...c,fill}));
  assert.throws(()=>run('rain',c,base,{angle:0},{steps:0}));
});
test('Random extreme reader settings remain bounded and converge',()=>{
  const u=rng(144028);let errors=[];
  for(let i=0;i<640;i++){
    const t={...c,water:.9*u(),fill:.45+.549*u(),gapScale:.6+.85*u(),film:u(),warp:3*u()-1.5,air:u(),nu:.6+u()};
    const k=u()>.5?'rain':'hand',p=u()<.5?base:S[k].profile,a={angle:u()*F.heads[k].limit};
    const r=run(k,t,p,a),b=run(k,t,p,a,{steps:1024});
    assert.ok(r.early>=0&&r.v30<=r.init&&r.loss>=0&&r.loss<=2);
    errors.push(Math.abs(r.loss-b.loss));
  }
  assert.ok(mean(errors)<.0002&&Math.max(...errors)<.005);
});
