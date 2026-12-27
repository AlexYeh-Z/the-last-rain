'use strict';
const $=id=>document.getElementById(id),list=s=>Array.from(document.querySelectorAll(s));
const D=renderer(R),reduce=matchMedia('(prefers-reduced-motion: reduce)');
const v=(a,b)=>cn?b:a;
const set=(id,s)=>{$(id).textContent=s};
const fmt=(x,d=1)=>Math.abs(x)<.05&&Math.abs(x)>1e-6?'<0.1':x.toFixed(d);
const round=(x,d=1)=>String(Number(x.toFixed(d)));
const angle=x=>round(x,1)+'°';
const clock=t=>String(Math.floor(t)).padStart(3,'0')+' s';
const actionNames=()=>[v('Usual','原状'),v('Angle','改角度'),v('Design','改结构'),v('Both','都改')];
const kinds=['asFound','park','design','both'];
let cn=false,k='rain',arm='park',sample=0,c,trial,dry=true,edited=false,openAir=true,sims;
let time=1,playing=false,raf=0,lastTick=0;
let upload='',fictional=false,loadError=false,sequence=0;
function annotate(id,en,zh){$(id).setAttribute('aria-label',v(en,zh))}
function range(id,value){
  const e=$(id);
  if(value!==undefined)e.value=value;
  e.style.setProperty('--ratio',(100*(+e.value- +e.min)/(+e.max- +e.min))+'%');
}
function choices(group,prop,chosen){
  list('#'+group+' button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset[prop]===chosen)));
}
function save(name,content,mime){
  const a=document.createElement('a'),url=URL.createObjectURL(new Blob([content],{type:mime}));
  a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);
}
function loadCase(i){
  sample=i;edited=false;
  c={...(i?study.cases[i-1]:R.standard)};
  trial=R.parkAngle(k,c,study.chosen[k].angle);
  dry=true;$('case').value=String(i);
}
function translate(){
  document.documentElement.lang=cn?'zh-Hans':'en';
  document.title=v('The Last Rain · Showerhead lab','最后一场雨 · 花洒余滴实验');
  list('[data-en]').forEach(e=>{e.textContent=cn?e.dataset.zh:e.dataset.en});
  set('language',v('中文','English'));$('language').lang=cn?'en':'zh-Hans';
  for(const a of [['slider','Seconds since shutoff','关水后的秒数'],['sizes','Showerhead','花洒类型'],['changes','Change for the trial','试验调整'],
    ['model','Air flow model in the findings','结果使用的进气模型'],['file','Read a local paired CSV','读取本地对照表'],
    ['cut','Two chamber sections, usual on the left','花洒剖面对照，左侧为原状'],['plot','Water remaining over time','腔内余水随时间的变化']])annotate(...a);
  for(const [q,en,zh] of [['.figure','Model comparison','模型对照'],['.controls','Change the trial','调整试验条件'],['.jumps','Jump to a time','跳至指定时刻']]){
    document.querySelector(q).setAttribute('aria-label',v(en,zh));
  }
  $('case').options[0].textContent=v('Example','示例');
}
function scenarios(){
  const design=arm==='park'?R.base:{...study.chosen[k].profile,vent:dry};
  const u=R.ownAngle(k,c),a=arm==='design'?u:trial;
  const test={...c,[k==='hand'?'angleHand':'angleRain']:a};
  const run=(inputs,p)=>R.run(k,inputs,p,{angle:null},{trace:true});
  return [run(c,R.base),run(test,design)];
}
function register(){
  const regular=R.ownAngle(k,c),h=k==='hand',isDesign=arm!=='park',d=study.chosen[k].profile,g=sims[0].s;
  choices('sizes','family',k);choices('changes','arm',arm);
  set('initialAngle',angle(regular));set('trialAngle',angle(sims[1].s.angle));
  set('trialName',actionNames()[kinds.indexOf(arm)]);
  $('usual').min=h?-30:-8;$('usual').max=R.heads[k].limit;
  $('tilt').min=arm==='design'?(h?-30:-8):0;$('tilt').max=R.heads[k].limit;
  $('tilt').disabled=arm==='design';
  range('usual',regular);range('tilt',sims[1].s.angle);set('usualVal',angle(regular));set('tiltVal',angle(sims[1].s.angle));
  set('poseNote',arm==='design'?v('Both heads use the same angle. The plate and air path change.','两边停放角度相同，只改出水板和回气条件。'):
    v('0° is level, facing down. The trial is limited to '+R.heads[k].limit+'° here. Keep within your fitting’s range.',
      '0° 是喷面水平向下。模型上限为 '+R.heads[k].limit+'°。仅在器具本来允许的范围内调节。'));
  $('designInfo').hidden=!isDesign;$('dry').checked=dry;
  set('spec',v('A '+d.fall+' mm internal fall with '+g.n*g.m+' openings. Same volume and total bore area.',
    '内部高差 '+d.fall+' 毫米，'+g.n*g.m+' 个出水孔。容量和总开孔面积不变。'));
  for(const m of ['water','fill','film','gapScale'])range(m,m==='fill'?100*c[m]:c[m]);
  set('fillVal',round(c.fill*100)+'%');set('filmVal',c.film.toFixed(3));
  set('waterVal',c.water.toFixed(3));set('gapScaleVal',g.T.toFixed(2)+' mm');
  $('air').checked=openAir;
  set('source',(sample?v('Case ','工况 ')+sample:v('Simulated example','模拟示例'))+(edited?v(' · edited',' · 已调整'):'')+v(' · instant model',' · 瞬时平衡模型'));
  set('setup',g.L.toFixed(1)+' × '+g.W.toFixed(1)+' × '+g.T.toFixed(1)+' mm · '+g.n*g.m+
    v(' holes · ',' 孔 · ')+v('starts with ','起始 ')+sims[0].stats.init.toFixed(1)+' mL');
  set('airNote',openAir?v('Air test at 90 s','90 秒进气试验'):v('No air test','无外加扰动'));
  const keys={hold:'v30',late:openAir?'challenged':'late',peak:openAir?'peakOpen':'peakStill',end:openAir?'leftOpen':'left'};
  for(const [i,sim] of sims.entries())for(const [id,key] of Object.entries(keys))set(id+i,fmt(sim.stats[key]));
  const diff=key=>sims[1].stats[keys[key]]-sims[0].stats[keys[key]];
  const phrase=(d,a,b)=>Math.abs(d)<.05?v(a+' changes by under 0.05 mL',b+'变化小于 0.05 毫升'):
    v(a+(d>0?' rises by ':' falls by ')+Math.abs(d).toFixed(1)+' mL',b+(d>0?'多 ':'少 ')+Math.abs(d).toFixed(1)+' 毫升');
  set('judgment',phrase(diff('hold'),'Water left at 30 s','30 秒余水')+v('. ','。')+phrase(diff('peak'),'The late peak','后段峰值')+v('.','。'));
}
function evidence(){
  const finite=$('model').value==='finite',m=finite?'finite':'instant',h=k==='hand',p=+$('weight').value/100;
  const rows=study.means[m][k],tb=$('meanRows');tb.replaceChildren();
  set('studyFamily',h?v('Handheld','手持花洒'):v('Overhead','大顶喷'));
  set('assumptions',h?v('The handheld trial used a 50° target. Already tilted? Changes were small on average above about 45°.','手持花洒以 50° 为试验目标。平时已经倾斜约 45° 以上时，平均变化很小。'):
    v('The overhead trial used a 15° target. Tilting can release more in the quiet run, even as it reduces the amount still held.','顶喷以 15° 为试验目标。倾斜可以减少余水，但在无扰动时，后段流出的水反而可能更多。'));
  function mix(r){return (1-p)*r.late+p*r.challenged}
  for(const [i,key] of kinds.entries()){
    const r=rows[key],tr=tb.insertRow();
    if(arm===key)tr.classList.add('active');
    const th=document.createElement('th');th.scope='row';th.textContent=actionNames()[i];tr.append(th);
    for(const x of [r.v30,r.peak5,mix(r)])tr.insertCell().textContent=fmt(x,2);
  }
  range('weight');set('weightVal',round(p*100)+'%');
  const d=mix(rows[arm])-mix(rows.asFound),name=actionNames()[kinds.indexOf(arm)];
  set('mixture',Math.abs(d)<.005?v('At this weight the two late means differ by less than 0.005 mL.','该权重下，两种做法的后段均值相差不足 0.005 毫升。'):
    v('“'+name+'” releases '+Math.abs(d).toFixed(2)+' mL '+(d>0?'more':'less')+' after 30 s than the usual position in this mix.',
      '该权重下，“'+name+'”比原状在 30 秒后平均'+(d>0?'多':'少')+'出水 '+Math.abs(d).toFixed(2)+' 毫升。'));
}
function context(el,baseWidth){
  const w=el.clientWidth,h=el.clientHeight;
  if(w<1||h<1)return null;
  const factor=Math.min(3,Math.max(1.5,window.devicePixelRatio||1));
  if(el.width!==Math.round(w*factor)||el.height!==Math.round(h*factor)){el.width=Math.round(w*factor);el.height=Math.round(h*factor)}
  const H=baseWidth*h/w,ctx=el.getContext('2d');
  ctx.setTransform(el.width/baseWidth,0,0,el.height/H,0,0);
  ctx.clearRect(0,0,baseWidth,H);
  return {ctx,H,w:baseWidth};
}
function draw(){
  const frame=context($('cut'),1040),compact=$('plot').clientWidth<540;
  const plot=context($('plot'),compact?754:1110);
  if(!frame||!plot)return;
  const scale=D.pairScale(sims,k==='hand',512,frame.H);
  for(let i=0;i<2;i++){
    const r=D.section(frame.ctx,sims[i],time,openAir,{x:i*520+4,y:0,w:512,H:frame.H,scale},k==='hand');
    const key=i?'B':'A';
    set('water'+key,fmt(r.v));$('bar'+key).style.width=(r.v/sims[i].stats.init*100)+'%';
  }
  const left=(compact?29:23)*2.65/plot.w,right=(10+(compact?29:23)*1.2)/plot.w;
  const slider=$('slider'),trackWidth=$('plot').clientWidth;
  slider.style.marginLeft=(left*trackWidth-9)+'px';
  slider.style.width=((1-left-right)*trackWidth+18)+'px';
  D.curve(plot.ctx,sims,time,openAir,{x:0,y:17,w:plot.w-10,H:plot.H-19},cn,compact);
  set('clock',clock(time));range('slider',Math.floor(time));
  set('dynamic',v('At ','在 ')+clock(time)+v(', usual ','，原状 ')+$('waterA').textContent+
    v(' mL, trial ',' 毫升，试验 ')+$('waterB').textContent+v(' mL left.',' 毫升余水。'));
  list('.jumps button').forEach(b=>b.setAttribute('aria-pressed',String(Math.floor(time)===+b.dataset.sec)));
}
function refresh(){sims=scenarios();register();evidence();draw()}
function startPlay(on){
  cancelAnimationFrame(raf);
  if(!on&&playing&&time!==Math.floor(time)){
    time=Math.floor(time);draw();
  }
  playing=on;
  if(playing&&time>=330)time=0;
  set('playWord',on?v('Pause','暂停'):v('Play','播放'));
  $('playIcon').setAttribute('d',on?'M1 1h4v14H1zM8 1h4v14H8z':'M1 1L12 8 1 15Z');
  lastTick=performance.now();
  if(on)raf=requestAnimationFrame(tick);
}
// Piecewise playback eases through quiet periods. The fixed clock never
// changes the numerical model or the plot's linear time axis.
const stops=[[0,0],[10.5,30],[12.2,30],[14.6,90],[16,90],[18.5,95],[19.8,95],[22.3,100],[24,120],[28.9,330]];
let slide=0;
function locate(t){
  let i=1;while(i<stops.length-1&&stops[i][1]<t)i++;
  const a=stops[i-1],b=stops[i];return a[0]+(t-a[1])*(b[0]-a[0])/(b[1]-a[1]||1);
}
function tick(ts){
  if(!playing)return;
  slide+=R.clamp((ts-lastTick)/1000,0,.1);lastTick=ts;
  let i=1;while(i<stops.length-1&&stops[i][0]<slide)i++;
  const [x,a]=stops[i-1],[y,b]=stops[i];
  const value=a+(b-a)*R.clamp((slide-x)/(y-x),0,1);
  const stride=a===30&&b===90?10:a===100?5:a===120?15:0;
  time=stride?a+stride*Math.floor((value-a)/stride+1e-10):value;draw();
  if(time>=330){startPlay(false);return}
  raf=requestAnimationFrame(tick);
}
function jump(t){startPlay(false);time=t;slide=locate(t);draw()}
function counter(){
  startPlay(false);k='rain';arm='park';loadCase(90);openAir=true;time=92;slide=locate(time);refresh();
  if(innerWidth<=870)$('lab').scrollIntoView({block:'start'});
}
for(const b of list('[data-family]'))b.onclick=()=>{
  if(k===b.dataset.family)return;
  startPlay(false);k=b.dataset.family;trial=R.parkAngle(k,c,study.chosen[k].angle);
  time=1;slide=locate(time);refresh();
};
for(const b of list('[data-arm]'))b.onclick=()=>{startPlay(false);arm=b.dataset.arm;refresh()};
$('play').onclick=()=>{if(!playing)slide=locate(time>=330?0:time);startPlay(!playing)};
$('slider').oninput=e=>jump(+e.target.value);
for(const b of list('[data-sec]'))b.onclick=()=>jump(+b.dataset.sec);
$('air').onchange=()=>{startPlay(false);openAir=$('air').checked;register();draw()};
$('dry').onchange=()=>{startPlay(false);dry=$('dry').checked;edited=true;refresh()};
$('reset').onclick=()=>{startPlay(false);loadCase(0);arm='park';openAir=true;time=1;slide=locate(time);refresh()};
$('case90').onclick=counter;
for(const id of ['usual','tilt','fill','water','film','gapScale']){
  $(id).oninput=e=>{
    startPlay(false);
    const val=+e.target.value;
    if(id==='usual')c[k==='hand'?'angleHand':'angleRain']=val;
    else if(id==='tilt')trial=val;
    else c[id]=id==='fill'?val/100:val;
    edited=true;refresh();
  };
}
$('apply').onclick=()=>{
  startPlay(false);loadCase(+$('case').value);time=30;slide=locate(time);refresh();
  $('lab').scrollIntoView({block:'start'});
};
$('model').onchange=evidence;$('weight').oninput=evidence;
$('save').onclick=()=>{
  startPlay(false);
  const result={project:'The Last Rain',version:'1.0.0',solver:'instant',family:k,arm,
    sample,edited,inputs:c,trialProfile:arm==='park'?R.base:{...study.chosen[k].profile,vent:dry},
    actualTrialAngle:sims[1].s.angle,clock:time,airTestShown:openAir,
    usual:sims[0].stats,trial:sims[1].stats};
  save('rain-setup.json',JSON.stringify(result,null,2)+'\n','application/json');
};

function logNote(){
  const zone=$('logOut');zone.replaceChildren();
  if(!upload&&!loadError)return;
  const add=(tag,words,cls='')=>{const el=document.createElement(tag);el.className=cls;el.textContent=words;zone.append(el);return el};
  try{
    if(loadError)throw Error(v('Choose a readable CSV under 32 kB.','请选择小于 32 kB 的可读 CSV。'));
    const report=Log.compareLog(upload,+$('bound').value,cn);
    add('h3',fictional?v('Fictional log','虚构记录'):v('Local readings','本地测量'));
    const tab=add('table','');
    const labels=cn?['净增重（克）','A','B','B 减 A']:['Net grams','A','B','B minus A'];
    let tr=tab.createTHead().insertRow();
    for(const title of labels){const cell=document.createElement('th');cell.scope='col';cell.textContent=title;tr.append(cell)}
    const body=tab.createTBody();
    for(const [key,title] of [['early',v('Early','早段')],['late',v('Late','后段')],['recovery',v('Recovery','补测')]]){
      const r=report[key];if(!r)continue;
      tr=body.insertRow();
      const cell=document.createElement('th');cell.scope='row';cell.textContent=title;tr.append(cell);
      for(const value of [r.a,r.b,r.average])tr.insertCell().textContent=value.toFixed(2);
    }
    const {down,up,unclear,median}=report.late;
    add('p',v('Late pairs with less water in B: ','后段 B 更少的组数为 ')+down+v(', more: ','，更多为 ')+up+
      v(', unresolved: ','，不确定为 ')+unclear+v('. Median B minus A: ','。差值中位数为 ')+median.toFixed(2)+' g.');
    add('p',v('A difference up to twice your error bound is unresolved. Releases in the last 30 s occurred in ',
      '差值不超过两倍误差界限时，归为不确定。最后 30 秒仍出水的试次为 ')+
      'A '+report.tailA+'/6, B '+report.tailB+'/6.'+v(' Finite catches cannot establish that the head emptied.',' 有限时间的接水记录不能证实已经排空。'));
  }catch(e){add('p',e.message,'error')}
}
$('blank').onclick=()=>save('rain-pairs.csv',Log.blank(),'text/csv;charset=utf-8');
$('demo').onclick=()=>{
  sequence++;loadError=false;fictional=true;upload=study.log;$('file').value='';logNote();
};
$('file').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  const current=++sequence;
  fictional=false;loadError=false;upload='';logNote();
  try{
    if(file.size>32000||!file.size)throw Error();
    const contents=await file.text();
    if(sequence!==current)return;upload=contents;
  }catch{if(sequence!==current)return;loadError=true}
  logNote();
};
$('bound').oninput=logNote;
let recording=false,startTime=0,sessionEnd=330,watchId,wasHidden=false,liveMode=false;
function seconds(){return Math.min(330,Math.max(0,(performance.now()-startTime)*.001))}
function renderTimes(){
  const raw=$('events').value,end=recording?seconds():sessionEnd;
  $('mark').disabled=!recording;$('stop').disabled=!recording;
  $('start').disabled=recording||!!raw.trim()||liveMode;
  $('clear').disabled=recording;$('events').readOnly=recording;
  const blank=!liveMode&&!raw.trim();
  $('saveTimes').disabled=recording||blank;
  $('intervals').className='';
  if(blank){
    set('intervals',v('No observation recorded. Start the timer or enter times from a full 330 s observation.',
      '尚未记录。请开始计时，或填写一次完整 330 秒观察中的出水时刻。'));
    return;
  }
  try{
    const e=Log.events(raw,end,cn);
    const gap=e.inner===null?v('not measured','未测得'):e.inner.toFixed(2)+' s';
    set('intervals',v('Marks ','标记 ')+e.n+v('. Longest gap between marks ',' 次。两次标记之间最长间隔 ')+gap+
      (recording?'':v('. Quiet through the end ','。末段无标记 ')+e.trailing.toFixed(2)+' s')+
      (e.complete?v('. Observation stops at 330 s.','。按 330 秒窗口截尾。'):v('. Incomplete window.','。观察窗口未完成。'))+
      (wasHidden?v(' Screen was hidden. Check for missed marks.',' 页面曾被隐藏，请确认是否漏记。'):''));
  }catch(e){set('intervals',e.message);$('intervals').className='error';$('saveTimes').disabled=true}
}
function finish(){
  if(!recording)return;
  sessionEnd=seconds();recording=false;clearInterval(watchId);
  set('watch',clock(sessionEnd));renderTimes();
}
$('start').onclick=()=>{
  startPlay(false);recording=true;liveMode=true;wasHidden=false;startTime=performance.now();renderTimes();
  watchId=setInterval(()=>{
    if(seconds()>=330){finish();return}
    set('watch',clock(seconds()));
  },125);
};
$('mark').onclick=()=>{
  if(seconds()>=330){finish();return}
  const el=$('events'),now=Math.floor(seconds()*100)/100;
  if(el.value&&Number(el.value.split(',').at(-1))>=now)return;
  el.value+=(el.value?', ':'')+now.toFixed(2);el.scrollTop=el.scrollHeight;renderTimes();
};
$('stop').onclick=finish;
$('clear').onclick=()=>{sessionEnd=330;liveMode=wasHidden=false;$('events').value='';set('watch',clock(0));renderTimes()};
$('events').oninput=renderTimes;
$('saveTimes').onclick=()=>{
  const raw=$('events').value,stats=Log.events(raw,sessionEnd,cn);
  save('rain-events.json',JSON.stringify({windowSeconds:sessionEnd,liveMode,wasHidden,marksSeconds:raw.trim()?raw.trim().split(/[\s,，]+/).map(Number):[],stats},null,2)+'\n','application/json');
};
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){startPlay(false);if(recording)wasHidden=true}
  if(recording&&seconds()>=330)finish();
});
$('language').onclick=()=>{
  const on=playing;cn=!cn;translate();refresh();logNote();renderTimes();startPlay(on)
};
for(let i=0;i<=study.cases.length;i++)$('case').add(new Option(String(i),String(i)));
loadCase(0);translate();refresh();renderTimes();
slide=locate(time);startPlay(!reduce.matches);
new ResizeObserver(draw).observe($('cut'));
window.addEventListener('resize',draw);
window.addEventListener('beforeprint',()=>{startPlay(false);draw()});
window.addEventListener('afterprint',draw);
reduce.addEventListener('change',()=>startPlay(false));
