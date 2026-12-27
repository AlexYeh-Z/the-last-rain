'use strict';
// Optional integration suite. The browser gets a fresh, offline context.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const {read}=require('../study/lib'),R=require('../src/drain');
const root=path.resolve(__dirname,'..'),snap=process.env.SNAPSHOT_DIR;
const edge='/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge';
const executablePath=process.env.BROWSER_BIN||(fs.existsSync(edge)?edge:undefined);
async function main(){
  const b=await chromium.launch({executablePath,headless:true,chromiumSandbox:true});
  try{
    const p=await b.newPage({offline:true,acceptDownloads:true,reducedMotion:'reduce',viewport:{width:1360,height:900}});
    p.setDefaultTimeout(4500);
    const errors=[],external=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',x=>{if(x.type()==='error')errors.push(x.text())});
    p.on('request',r=>{if(!/^(blob:|file:|data:)/.test(r.url()))external.push(r.url())});
    const click=id=>p.click('#'+id),txt=id=>p.innerText('#'+id);
    const eq=async(id,s)=>assert.equal(await txt(id),s,id);
    const choose=(name,val)=>p.click('[data-'+name+'="'+val+'"]');
    async function save(id){
      const [f]=await Promise.all([p.waitForEvent('download'),click(id)]);
      return fs.readFileSync(await f.path(),'utf8');
    }
    async function setRange(id,value){
      await p.locator('#'+id).evaluate((x,v)=>{x.value=v;x.dispatchEvent(new Event('input',{bubbles:true}))},String(value));
    }
    async function at(width,height=844){
      await p.setViewportSize({width,height});await p.waitForTimeout(70);
    }
    async function inspect(name){
      await p.evaluate(()=>document.fonts.ready);await p.evaluate(()=>window.scrollTo(0,0));await p.waitForTimeout(90);
      const checks=await p.evaluate(()=>{
        const over=[...document.querySelectorAll('main,body,header,section,nav,table,footer,button,.row,.choices,.twins,td,th,.controls,.clockset')].filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+2).map(e=>e.id||e.className||e.tagName);
        const count=['cut','plot'].map(id=>{
          const c=document.getElementById(id),a=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let ink=0;
          for(let j=3;j<a.length;j+=16)if(a[j]>100)ink++;
          return ink;
        });
        return {over,px:document.documentElement.scrollWidth-innerWidth,count};
      });
      assert.deepEqual(checks.over,[],name);assert.ok(checks.px<=1,name);assert.ok(checks.count.every(n=>n>300),name);
      if(name&&snap){fs.mkdirSync(snap,{recursive:true});await p.screenshot({path:path.join(snap,name+'.png'),fullPage:true})}
    }
    await p.goto(pathToFileURL(path.join(root,'index.html')).href);
    assert.deepEqual(errors,[]);await eq('playWord','Play');await eq('hold0','178.5');await eq('hold1','21.4');
    assert.equal(await p.locator('#case option').count(),513);
    assert.ok(await p.locator('#saveTimes').isDisabled());
    assert.match(await p.locator('#intervals').textContent(),/No observation/);
    await inspect('desktop');await at(390);await inspect('mobile');
    for(const width of [320,360,440,544,768,870,871,930,1024,1280,1560]){await at(width);await inspect()}
    await at(1360,900);await choose('sec',330);await eq('waterA','44.0');
    await click('air');await eq('waterA','178.5');await eq('late0','0.0');await inspect('undisturbed');
    await click('case90');await eq('hold1','106.1');await eq('peak0','0.0');await eq('peak1','57.5');
    await inspect('counterexample');
    const original=JSON.parse(await save('save'));
    assert.equal(original.sample,90);assert.equal(original.family,'rain');assert.equal(original.airTestShown,true);
    const replay=R.run('rain',{...original.inputs,angleRain:original.actualTrialAngle},original.trialProfile);
    assert.deepEqual(replay,original.trial);
    await choose('arm','design');assert.equal(await p.locator('#tilt').isDisabled(),true);
    await click('dry');const a=JSON.parse(await save('save'));assert.equal(a.trialProfile.vent,false);
    await choose('arm','both');await choose('family','hand');await click('dry');
    await p.locator('#advanced summary').click();await setRange('gapScale',1.4);await setRange('film',0);
    await setRange('water',.68);await setRange('fill',75);await setRange('usual',-13);
    await p.locator('#tilt').focus();await p.keyboard.press('End');await eq('tiltVal','75°');
    await p.selectOption('#model','finite');await setRange('weight',100);await eq('weightVal','100%');
    await inspect('settings');await p.selectOption('#case','512');await click('apply');await eq('clock','030 s');
    const actual=JSON.parse(await save('save'));
    const expected=read('data/holdout.csv').find(r=>r.family==='hand'&&r.id===512&&r.arm==='both');
    assert.ok(Math.abs(actual.trial.v30-expected.v30)<1e-7);
    await choose('family','rain');await click('reset');await eq('hold1','21.4');
    await click('play');await p.waitForTimeout(680);await eq('playWord','Pause');await click('play');assert.notEqual(await txt('clock'),'001 s');
    const paused=Number((await txt('clock')).slice(0,3));
    const readings=await Promise.all(['waterA','waterB'].map(txt));
    assert.equal(JSON.parse(await save('save')).clock,paused);
    await setRange('slider',paused);assert.deepEqual(await Promise.all(['waterA','waterB'].map(txt)),readings);
    await choose('sec',90);await eq('clock','090 s');await choose('sec',95);await eq('waterA','85.3');
    assert.equal(await save('blank'),fs.readFileSync(path.join(root,'examples/blank.csv'),'utf8'));
    await click('demo');assert.match(await txt('logOut'),/Fictional/);
    await p.setInputFiles('#file',{name:'x.csv',mimeType:'text/csv',buffer:Buffer.from('<script>bad()</script>')});
    await p.getByText(/exact header/).waitFor();assert.equal(await p.locator('#logOut script').count(),0);
    await p.setInputFiles('#file',path.join(root,'examples/synthetic.csv'));await p.getByText('Local readings').waitFor();
    assert.match(await txt('logOut'),/-5\.17/);
    await p.fill('#bound','0');assert.match(await txt('logOut'),/uncertainty/);await p.fill('#bound','1');
    await p.locator('#timer summary').click();await p.fill('#events','1.5, 3.2, 70, 290, 321');
    const marks=JSON.parse(await save('saveTimes'));assert.equal(marks.stats.inner,220);assert.equal(marks.stats.stillObserved,true);
    await p.fill('#events','1, 0');assert.ok(await p.locator('#saveTimes').isDisabled());
    await click('clear');await click('start');await p.waitForTimeout(100);await click('mark');await p.waitForTimeout(100);await click('mark');await click('stop');
    const logged=JSON.parse(await save('saveTimes'));assert.equal(logged.stats.n,2);assert.equal(logged.stats.complete,false);
    await click('clear');assert.ok(await p.locator('#saveTimes').isDisabled());
    await click('demo');await click('language');await eq('language','English');
    assert.match(await txt('logOut'),/虚构/);assert.equal(await p.locator('#plot').getAttribute('aria-label'),'腔内余水随时间的变化');
    assert.match(await txt('intervals'),/尚未记录/);
    await click('case90');await inspect('chinese');await at(390);await inspect('chinese-mobile');
    for(const width of [320,480,645,870,905,1024]){await at(width);await inspect()}
    await click('language');await at(1360);await p.emulateMedia({reducedMotion:'no-preference'});
    await p.reload();await eq('playWord','Pause');await p.emulateMedia({reducedMotion:'reduce'});
    await p.waitForTimeout(160);await eq('playWord','Play');
    // Exercise a full live, mark-free run using the browser's virtual clock.
    await p.clock.install();
    await p.locator('#timer summary').click();
    await click('start');await p.clock.fastForward(331000);
    const quiet=JSON.parse(await save('saveTimes'));
    assert.ok(quiet.liveMode&&quiet.stats.complete);assert.equal(quiet.stats.n,0);assert.equal(quiet.stats.trailing,330);
    await p.emulateMedia({media:'print'});await inspect();
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
    console.log('Offline browser suite passed. Languages, 16 widths, data replay, reduced motion, timer, CSV, JSON, keyboard and print. No network requests.');
  }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
