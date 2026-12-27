'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const L=require('../src/log');
const s=fs.readFileSync('examples/synthetic.csv','utf8');
test('The blank sheet and the UI source match with three AB and three BA pairs',()=>{
  assert.equal(L.blank(),fs.readFileSync('examples/blank.csv','utf8'));
  const order=L.parse(s).filter((_,i)=>!(i%2));assert.equal(order.filter(r=>r.arm==='A').length,3);
  assert.throws(()=>L.parse(L.blank()));
});
test('Interpret the order as B minus A even inside BA pairs',()=>{
  const x=L.compareLog(s);
  assert.deepEqual(x.late.differences,[-9,-5,2,-1,-10,-8]);assert.equal(x.late.median,-6.5);
  assert.deepEqual([x.late.down,x.late.up,x.late.unclear],[4,0,2]);
  assert.equal(x.tailA,4);assert.equal(x.tailB,0);
});
test('A larger error bound keeps all pairs in the report and changes their classification',()=>{
  assert.equal(L.compareLog(s,5).late.unclear,6);assert.equal(L.compareLog(s,.25).late.up,1);
  for(const v of [0,-1,NaN,Infinity,101])assert.throws(()=>L.compareLog(s,v));
});
test('Accept a byte-order mark, CRLF and an entirely omitted recovery measurement',()=>{
  const t=s.trim().split('\n').map((r,i)=>i?r.split(',').map((x,j)=>j===5?'':x).join(','):r).join('\r\n');
  const r=L.compareLog('\uFEFF'+t);assert.equal(r.hasRecovery,false);assert.equal(r.recovery,undefined);
});
test('Reject malformed, unbalanced, negative or formula-valued observations',()=>{
  for(const r of ['','<img>',s+s,s.replace('36,14','-1,14'),s.replace('36,14','=2+2,14'),s.replace('36,14','nan,14'),s.replace('36,14','1e5,14'),
    s.replace('36,14','5500,14'),s.replace('14,2,1','14,,1'),s.replace('14,2,1','14,2,2'),s.replace('1,AB,A','1,BA,A'),s.replace('1,AB,A','1,AB,B')])assert.throws(()=>L.compareLog(r));
});
test('Do not count a long trailing silence as an observed interval between releases',()=>{
  const z=L.events('0, 1.2，8  21.5\n31');assert.equal(z.inner,13.5);assert.equal(z.trailing,299);assert.equal(z.after,1);
  assert.equal(L.events('').inner,null);assert.equal(L.events('10').inner,null);
});
test('Incomplete windows and late releases have explicit markers',()=>{
  assert.equal(L.events('10 30',39).complete,false);assert.equal(L.events('20,300').stillObserved,true);
  assert.equal(L.events('0,30,330').after,2);
  for(const q of ['10 10','20 9','500','-1','0.3 x'])assert.throws(()=>L.events(q));
});
