'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {root,read,data,P,panel,arm,mean}=require('../study/lib');
const file=f=>fs.readFileSync(path.join(root,f));
const source=f=>file(f).toString('utf8');
const close=(a,b,e=1e-7)=>assert.ok(Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<e,a+' vs '+b);
test('Published inputs reproduce with independent splits and unique IDs',()=>{
  for(const k of Object.keys(P.trials)){
    const rows=read('data/'+k+'-inputs.csv');
    assert.equal(rows.length,P.trials[k]);assert.deepEqual(rows,panel(k));
    assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);
  }
  assert.equal(new Set([...panel('holdout'),...panel('screen')].map(r=>r.scale+','+r.fill)).size,608);
});
test('Reconstruct all results, the 95% counts and the separate late catches',()=>{
  const sel=data('data/selected.json');
  for(const k of ['holdout','stress']){
    const published=read('data/'+k+'.csv'),summary=data('data/'+k+'.json'),inputs=panel(k);
    assert.equal(published.length,8*inputs.length);
    for(const family of P.families)for(const label of P.arms){
      const rows=published.filter(r=>r.family===family&&r.arm===label);
      assert.equal(rows.length,inputs.length);
      for(const [i,c] of inputs.entries()){
        const r=arm(family,c,sel,label);assert.equal(rows[i].id,c.id);
        for(const [m,v] of Object.entries(r)){
          if(v===null)assert.equal(rows[i][m],null);
          else close(rows[i][m],v,1e-5);
        }
      }
      const s=summary[family].summary[label];
      assert.equal(s.t95By30,rows.filter(x=>x.t95!==null&&x.t95<=30).length);
      assert.equal(s.t95Reached,rows.filter(x=>x.t95!==null).length);
      assert.equal(s.reachesAfterAir,rows.filter(x=>x.t95Open!==null).length);
      assert.equal(s.lateOverPointOne,rows.filter(x=>x.late>.1).length);
      close(s.share.early,mean(rows.map(x=>x.early/x.init)));
    }
  }
});
test('Finite-flow paths preserve both water budgets and respect the peak envelope',()=>{
  const all=read('data/finite-air.csv');assert.equal(all.length,8704);
  const keys=new Set();
  for(const r of all){
    const key=[r.panel,r.family,r.id,r.arm].join('/');
    assert.ok(!keys.has(key));keys.add(key);
    close(r.v30+r.early,r.init);close(r.v30,r.left+r.late);close(r.v30,r.leftOpen+r.challenged);
    close(r.peak5,Math.max(r.peakStill,r.peakOpen));
    assert.ok(r.peakOpen<=r.challenged+1e-7&&r.peakStill<=r.late+1e-7);
    assert.ok(r.suction30>=0&&r.suction30<600);
    if(['design','both'].includes(r.arm))close(r.late,r.challenged);
  }
});
test('Both solvers reproduce the published counterexample and the weighting crossover',()=>{
  for(const f of ['holdout','finite-air']){
    const a=read('data/'+f+'.csv').filter(x=>(!x.panel||x.panel==='holdout')&&x.family==='rain'&&x.id===90);
    const r=a.find(x=>x.arm==='asFound'),s=a.find(x=>x.arm==='park');
    close(r.peak5,0);assert.ok(s.peak5>37&&r.v30-s.v30>56);
    assert.ok(s.late<.01&&s.challenged>82);
  }
  const ties=read('data/ties.csv');assert.equal(ties.length,12);
  for(const r of ties)if(r.tieWeight!==null){
    assert.ok(r.tieWeight>0&&r.tieWeight<1);
    close((1-r.tieWeight)*r.deltaNone+r.tieWeight*r.deltaAll,0,2e-7);
  }
});
test('The standalone lab includes all inputs, front-end modules, licensing and no remote scripts',()=>{
  const html=source('index.html');
  for(const name of ['src/drain.js','src/log.js','site/draw.js','site/app.js','LICENSE','site/OFL.txt'])
    assert.ok(html.includes(source(name)),name);
  assert.ok(html.includes(JSON.stringify(read('data/holdout-inputs.csv'))));
  assert.ok(!/@@|<script[^>]+src=|<link[^>]+stylesheet|<iframe/i.test(html));
  assert.ok(html.includes("connect-src 'none'"));
  assert.ok(html.includes('data:font/woff2;base64,'));
});
test('All eight PDF pages and all 48 unique fields are present',()=>{
  const pdf=file('output/pdf/the-last-rain.pdf').toString('latin1');
  assert.equal(pdf.slice(0,5),'%PDF-');
  assert.equal((pdf.match(/\/Type \/Page\b/g)||[]).length,8);
  assert.equal((pdf.match(/\/Subtype \/Widget/g)||[]).length,48);
  const names=Array.from(pdf.replaceAll('\\137','_').matchAll(/\/T \(pair_[^)]*\)/g),m=>m[0]);
  assert.equal(new Set(names).size,48);
  assert.ok(!pdf.includes('/JavaScript'));
});
test('Animated sections have fixed dimensions, all frames, held readings and XMP source',()=>{
  for(const k of P.families)for(const v of ['park','design']){
    const buf=file('media/'+k+'-'+v+'.webp'),times=[];
    assert.equal(buf.toString('ascii',0,4),'RIFF');assert.equal(buf.toString('ascii',8,12),'WEBP');
    assert.equal(buf.readUInt32LE(4)+8,buf.length);
    let xmp='',dims=null;
    for(let o=12;o+8<=buf.length;){
      const code=buf.toString('ascii',o,o+4),len=buf.readUInt32LE(o+4),p=o+8;
      assert.ok(p+len<=buf.length);o=p+len+(len%2);
      if(code==='VP8X')dims=[1+buf.readUIntLE(p+4,3),1+buf.readUIntLE(p+7,3)];
      if(code==='ANMF')times.push(buf.readUIntLE(p+12,3));
      if(code==='XMP ')xmp=buf.toString('utf8',p,p+len);
    }
    assert.deepEqual(dims,[848,662]);assert.equal(times.length,152);
    assert.equal(times.filter(x=>x>=1000).length,5);assert.equal(times.at(-1),1850);
    assert.ok(xmp.includes('tools/movies.js')&&xmp.includes(k+', '+v));
  }
});
test('All relative Markdown links and heading references resolve',()=>{
  const docs=['README.md','CHANGELOG.md','CONTRIBUTING.md','models/README.md',
    ...fs.readdirSync(path.join(root,'docs')).filter(x=>x.endsWith('.md')).map(x=>'docs/'+x)];
  const slug=s=>s.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu,'').replaceAll(' ','-');
  for(const name of docs)for(const match of source(name).matchAll(/\]\(([^)\s]+)\)/g)){
    const dest=match[1];if(dest.startsWith('https://'))continue;
    const [filename,anchor]=dest.split('#'),target=filename?path.join(path.dirname(name),filename):name;
    assert.ok(!target.startsWith('..')&&fs.existsSync(path.join(root,target)),name+' → '+target);
    if(anchor){
      const heads=Array.from(source(target).matchAll(/^#{1,6} (.+)$/gm),x=>slug(x[1]));
      assert.ok(heads.includes(decodeURIComponent(anchor)),name+' → '+dest);
    }
  }
});
test('Every diagram is self-contained and labelled',()=>{
  const names=fs.readdirSync(path.join(root,'figures')).filter(f=>f.endsWith('.svg'));
  assert.equal(names.length,8);
  for(const name of names){
    const s=source('figures/'+name);
    assert.ok(s.includes('<title id="t">')&&s.includes('<desc id="d">')&&s.trimEnd().endsWith('</svg>'));
    assert.doesNotMatch(s,/NaN|Infinity|undefined|<script|<image /);
  }
});
