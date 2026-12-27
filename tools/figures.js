'use strict';
const {F,P,arm,panel,data,read,write}=require('../study/lib');
const ink='#113345',dim='#425f69',rule='#bacbc7',blue='#16769a',green='#08735f',amber='#a04b09',
  cream='#fcfbf6',aqua='#d4eef0',sand='#faebd3';
const W=1160, n=x=>+x.toFixed(3), fix=(x,m=1)=>x.toFixed(m), esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const text=(x,y,s,size=24,color=ink,bold=400,where='start')=>
  `<text x="${n(x)}" y="${n(y)}" font-size="${size}" font-weight="${bold}" fill="${color}" text-anchor="${where}">${esc(s)}</text>`;
const box=(x,y,w,h,color,rx=0)=>`<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${rx}" fill="${color}"/>`;
const circ=(x,y,r,c)=>`<circle cx="${n(x)}" cy="${n(y)}" r="${r}" fill="${c}"/>`;
const path=(d,c,w=2,fill='none',dash='')=>`<path d="${d}" fill="${fill}" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"${dash?' stroke-dasharray="'+dash+'"':''}/>`;
const points=ps=>ps.map(([x,y])=>n(x)+','+n(y)).join(' L');
const line=(x,y,X,Y,c=rule,w=2,d='')=>path('M'+points([[x,y],[X,Y]]),c,w,'none',d);
const curve=(ps,c,w=4,d='')=>path('M'+points(ps),c,w,'none',d);
const polygon=(ps,c,edge=ink,w=2)=>path('M'+points(ps)+'Z',edge,w,c);
function arrow(x,y,X,Y,c=amber){
  const a=Math.atan2(Y-y,X-x);
  const side=u=>[X-13*Math.cos(a+u*.54),Y-13*Math.sin(a+u*.54)];
  return line(x,y,X,Y,c,3.4)+polygon([[X,Y],side(1),side(-1)],c,c,1);
}
function drop(x,y,size,c=blue){
  return `<g transform="translate(${n(x)},${n(y)}) scale(${size})">`+
    path('M0 -11 C-1 -6 -6 0 -6 4 A6 6 0 0 0 6 4 C6 0 1 -6 0 -11 Z',c,.8,c)+'</g>';
}
function page(id,h,title,sub,body,foot){
  const content=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${h}" width="${W}" height="${h}" role="img" aria-labelledby="t d">
<title id="t">${esc(title)}</title><desc id="d">${esc(sub+' '+foot)}</desc>
<rect width="100%" height="100%" fill="${cream}"/>
<g font-family="Arial,Helvetica,sans-serif" font-variant-numeric="tabular-nums">
${text(40,59,title,38,ink,700)}
${text(40,100,sub,24,dim)}
${line(40,124,1120,124,ink)}
${body}
${line(40,h-65,1120,h-65)}
${text(40,h-25,foot,21,dim)}
</g></svg>`;
  write('figures/'+id+'.svg',content+'\n');
}
const label={hand:'Handheld',rain:'Overhead'},arms=['Usual','Park only','Plate + air','Both'];
function axis(x,y,w,h,tx,ty,xx,yy,xt=t=>t,yt=t=>t){
  let b='';
  for(const v of ty)b+=line(x,yy(v),x+w,yy(v),rule,1.4)+text(x-12,yy(v)+7,yt(v),21,dim,400,'end');
  for(const v of tx)b+=line(xx(v),y+h,xx(v),y+h+7,dim,1.5)+text(xx(v),y+h+34,xt(v),21,dim,400,'middle');
  return b;
}
function mechanism(){
  let b='';
  const samples=[['Closed paths',0,30,false],['Tilted face',15,30,false],['Air admitted',0,95,true]];
  const s0=F.standard;
  samples.forEach(([title,angle,t,air],j)=>{
    const sim=F.run('rain',s0,F.base,{angle},{trace:true});
    const {s,v,h,each}=F.state(sim,t,air),cx=213+j*367,Y=332,zoom=1.38;
    const loc=(f,z)=>[cx+((f-.5)*s.L*s.cos-z*s.sin)*zoom,Y-((f-.5)*s.L*s.sin+z*s.cos)*zoom];
    const inside=[loc(0,0),loc(1,0),loc(1,s.T),loc(0,s.T)];
    const top=Y+zoom*(s.R/2-h);
    if(j)b+=line(cx-184,148,cx-184,527);
    b+=text(cx,179,title,29,ink,700,'middle')+text(cx,216,angle+'°  /  '+t+' s after shutoff',22,dim,400,'middle');
    b+=box(cx-13,251,26,58,'#cfdddc',4)+line(cx-13,251,cx-13,312,ink,2.5)+line(cx+13,251,cx+13,312,ink,2.5);
    b+=circ(cx,313,17,ink)+circ(cx,313,14,'#cbdad9');
    const id='water'+j;
    b+=polygon([loc(-.012,-4),loc(1.012,-4),loc(1.012,s.T+4),loc(-.012,s.T+4)],'#a6bbbd');
    b+=`<clipPath id="${id}">`+polygon(inside,cream,cream,0)+'</clipPath>';
    b+=polygon(inside,cream,ink,1.5)+`<g clip-path="url(#${id})">`+box(cx-160,top,320,130,'#1f8bac')+line(cx-160,top,cx+160,top,blue,1.5)+'</g>';
    for(const [i,r] of s.rows.entries()){
      const [x,y]=loc(r.f,-4);
      b+=line(x,y,...loc(r.f,-7),ink,4);
      if(j===0)b+=path(`M${n(x-3)} ${n(y+5)}q3 5 6 0`,blue,1.8);
      if(j===2&&i%3===1&&each[i]>0)b+=drop(x,y+24+(i%4)*9,.83);
    }
    if(j===1||j===2)b+=arrow(...loc(.85,37),...loc(.85,4));
    b+=text(cx,453,fix(v)+' mL',36,j===1?green:ink,700,'middle')+text(cx,489,'still inside',23,dim,400,'middle');
  });
  b+=box(40,542,1080,85,aqua,5)+text(65,578,'A lower outlet has more water above it. A higher opening can admit air.',25,ink,600)+
    text(65,609,'At 90 s the model opens an air path in the right-hand example only.',23);
  page('mechanism',721,'A quiet head can still be full','One example overhead chamber, 178.5 mL at shutoff. Blue marks water. Orange marks air.',b,
    'Schematic sections of one numerical example. The air test is imposed. The clock does not predict a drip.');
}
function angles(sel){
  const checks=read('data/angle-check.csv');
  let b='';
  for(const [j,k] of P.families.entries()){
    const x=99+j*550,y=255,h=267,w=437,cap=k==='rain'?200:50,limit=F.heads[k].limit;
    const a=checks.filter(r=>r.family===k),xx=u=>x+w*u/limit,yy=v=>y+h-h*v/cap;
    const pick=sel[k].angle;
    b+=text(x-45,177,label[k],32,ink,700)+text(x+w+5,177,pick+'° trial',26,green,700,'end');
    b+=text(x-45,216,'Mean volume (mL)',22,dim);
    b+=axis(x,y,w,h,Array.from({length:6},(_,m)=>m*limit/5),Array.from({length:6},(_,m)=>m*cap/5),xx,yy,v=>v+'°');
    b+=line(xx(pick),y,xx(pick),y+h,dim,2,'5 6');
    for(const [m,c] of [['v30',blue],['peak5',amber]]){
      b+=curve(a.map(r=>[xx(r.angle),yy(r[m])]),c,4,m==='peak5'?'9 5':'');
      const v=a.find(r=>r.angle===pick)[m];
      b+=circ(xx(pick),yy(v),7,c);
    }
  }
  b+=line(579,150,579,576)+line(49,609,109,609,blue,5)+text(123,617,'Inside at 30 s',23,blue,700)+
    line(384,609,444,609,amber,5,'9 5')+text(459,617,'Largest late 5 s bin across both air conditions',23,amber,700);
  page('parking',719,'Angle measured from a level spray face','Each point reuses 512 settings. The marked trial angles were selected on a separate panel.',b,
    '0° faces straight down. Only use the travel your fitting allows. The sweep ends at 75° and 15° by design.');
}
function plates(sel){
  let b='';
  for(const [j,k] of P.families.entries()){
    const {profile:p,designID}=sel[k],g=F.geometry(k,p,F.standard,0),x=70+j*547,scale=Math.min(425/g.L,235/g.W);
    const cx=x+233,X=cx-g.L*scale*.5,Y=224+(235-g.W*scale)*.5;
    b+=text(x,175,label[k]+'   /   '+designID,29,ink,700);
    b+=text(x,207,g.n*g.m+' openings, '+g.L+' × '+g.W+' mm',22,dim);
    b+=box(X-2,Y-2,g.L*scale+4,g.W*scale+4,ink,7)+box(X,Y,g.L*scale,g.W*scale,'#e4ece7',6);
    for(const [i,r] of g.rows.entries())for(let m=0;m<g.m;m++){
      const end=!i||i===g.n-1;
      b+=circ(X+g.L*scale*r.f,Y+g.W*scale*(m+.5)/g.m,n(r.bore*scale*1.66),end?amber:ink);
    }
    b+=text(cx,494,'End bore '+fix(g.rows[0].bore,3)+' mm',23,amber,700,'middle');
    const base=568,dx=179,dy=15*scale;
    b+=polygon([[cx-dx,base],[cx+dx,base-dy],[cx+dx,base-dy-18],[cx-dx,base-18]],aqua,ink,2.6);
    b+=line(cx-dx,base+8,cx+dx+30,base+8,dim,1.6,'4 6');
    b+=line(cx+dx+14,base,cx+dx+14,base-dy,ink,2.5)+line(cx+dx+9,base,cx+dx+19,base,ink)+line(cx+dx+9,base-dy,cx+dx+19,base-dy,ink);
    b+=arrow(cx+dx-27,base-dy-43,cx+dx-27,base-dy-7);
    b+=text(cx,613,'15 mm fall  /  dry air path',23,dim,600,'middle');
  }
  b+=line(579,150,579,622);
  page('plates',703,'Change where the openings sit','Within each family the hole count, total bore area and gallery volume stay fixed.',b,
    'Holes enlarged for visibility. Sections are schematic. The dry return is a model boundary, outside the STL plate.');
}
function balance(){
  const ref=data('data/holdout.json');
  let b='';
  for(const [j,k] of P.families.entries()){
    const x=44+j*554,r=ref[k].summary,volume=r.asFound.mean.init;
    b+=text(x,177,label[k]+'  /  '+fix(volume)+' mL',28,ink,700);
    for(let i=0;i<4;i++){
      const t=205+87*i,m=r[P.arms[i]].mean;
      b+=text(x,t+23,arms[i],23,ink,600)+text(x+502,t+23,(m.challenged<.05?'<0.1':fix(m.challenged))+' mL late',22,amber,600,'end');
      let start=x;
      for(const [key,color] of [['early',green],['challenged','#d48734'],['leftOpen',blue]]){
        const w=502*m[key]/volume;
        b+=box(start,t+36,w,24,color);start+=w;
      }
    }
  }
  b+=line(572,152,572,539);
  for(const [x,c,s] of [[45,green,'By 30 s'],[354,'#d48734','From 30 to 330 s'],[773,blue,'Still inside at 330 s']]){
    b+=box(x,578,28,19,c)+text(x+39,596,s,23,ink,600);
  }
  page('balance',691,'Where did the water go?','Mean water volumes in the 512 air-challenge runs per treatment. Air returns at 90 s.',b,
    'The three portions add to the starting volume. The areas use means in mL, scaled separately by family.');
}
function air(){
  const r=data('data/holdout.json').rain.summary,x=data('data/air-summary.json').holdout.rain;
  let b='';
  const parts=[['peak5','Largest late 5 s bin',55],['late','Late volume without the air test',25]];
  for(const [j,[key,name,limit]] of parts.entries()){
    const left=43+j*549;
    b+=text(left,180,name,26,ink,700);
    for(const [i,arm] of P.arms.entries()){
      const y=228+i*90;let u=left+133;
      b+=text(left,y+19,arms[i],22,dim,600);
      for(const [n,val,c] of [[0,r[arm].mean[key],blue],[1,x[arm].mean[key],green]]){
        const w=289*val/limit;
        b+=box(u,y+n*26-8,w,18,c)+text(u+w+11,y+n*26+9,fix(val),21,c,600);
      }
    }
  }
  b+=line(577,151,577,554)+box(58,587,29,18,blue)+text(98,604,'Instant pressure balance',23,blue,600);
  b+=box(581,587,29,18,green)+text(622,604,'Finite air flow, 1.2 mm path',23,green,600);
  page('air',695,'Air cannot always get in fast enough','Overhead shower. Two calculations of the same 512 cases per treatment, means in mL.',b,
    'The left score covers both branches. The right score uses only the undisturbed branch from 30 to 330 s.');
}
function reversal(sel){
  const k='rain',c=panel('holdout')[89],S=['asFound','park'].map(l=>arm(k,c,sel,l,{trace:true}));
  const x=110,y=233,h=275,w=640,xx=t=>x+w*t/135,yy=v=>y+h-h*v/180;
  let b=box(xx(90),y,xx(95)-xx(90),h,sand);
  b+=text(45,178,'Inside (mL)',25,dim,600)+text(xx(90),201,'Air opens',23,amber,700,'middle');
  b+=axis(x,y,w,h,[0,30,60,90,120],[0,45,90,135,180],xx,yy,t=>t+' s');
  b+=line(xx(90),y,xx(90),y+h,amber,2,'5 4');
  for(const [i,s] of S.entries()){
    const ps=Array.from({length:541},(_,j)=>[xx(j/4),yy(F.value(s.other,j/4))]);
    b+=curve(ps,i?green:ink,5,i?'':'9 6');
  }
  b+=line(780,156,780,555);
  for(const [j,[t,k]] of [['Inside at 30 s','v30'],['Largest late bin','peak5']].entries()){
    b+=text(812,214+j*181,t,24,dim,600);
    for(let i=0;i<2;i++)b+=text(812,265+j*181+46*i,fix(S[i].stats[k])+' mL',34,i?green:ink,700);
  }
  b+=line(75,589,139,589,ink,5,'8 6')+text(160,598,'Usual, 0.05°',23,ink,600);
  b+=line(510,589,574,589,green,5)+text(595,598,'Parked, 14.86°',23,green,600);
  page('reversal',696,'Less water left, a larger late release','Overhead case 90. A nearly level plate stays pinned, even when air enters. The tilted one lets go.',b,
    'The air test is the same for both. The plot stops at 135 s. The table scores all 330 s.');
}
function field(){
  let b='';
  const base=447;
  for(let i=0;i<3;i++){
    const x=66+372*i,w=260,c=[green,amber,blue][i],cm=[39,21,12][i];
    b+=text(x+130,178,['Early','Late','Optional recovery'][i],26,c,700,'middle');
    b+=text(x+130,218,['0 to 30 s','30 to 330 s','330 to 360 s'][i],24,ink,600,'middle');
    b+=path(`M${x+10} 322 l27 125 h186 l27 -125`,ink,3,'#edf3f1');
    b+=polygon([[x+37,base-3],[x+223,base-3],[x+223+cm*.22,base-cm],[x+37-cm*.22,base-cm]],c,c,0);
    b+=line(x,322,x+w,322,ink,5);
    for(let j=0;j<5;j++)b+=line(x+49,339+18*j,x+49+(j%2?13:25),339+18*j,ink,2);
    for(let j=0;j<3-i;j++)b+=drop(x+100+24*j,269+j*15,.9,blue);
    b+=text(x+130,496,['Collect at shutoff','Change collector','Only if preplanned'][i],22,dim,600,'middle');
    if(i<2)b+=arrow(x+276,369,x+352,369,dim);
  }
  b+=box(41,543,1078,68,aqua)+text(65,585,'Six pairs',24,ink,700)+['AB','BA','BA','AB','AB','BA'].map((order,i)=>text(302+133*i,586,order,28,ink,700,'middle')).join('');
  page('field',708,'One head, two marked positions','A is your usual position. B changes one thing. Keep the same mode, flow and run time.',b,
    'Weigh net gains separately. Mark releases during the final 30 s. Extra collection cannot measure all retained water.');
}
function emptying(){
  const means=data('data/holdout.json');
  let b=text(42,170,'Change',23,dim,600)+text(252,170,'Mean share out by 30 s',23,green,600);
  b+=text(758,166,'95% out',22,ink,700,'middle')+text(696,197,'by 30 s',20,dim,600,'middle')+text(819,197,'by 330 s',20,dim,600,'middle');
  b+=text(1020,166,'Late > 0.1 mL',22,amber,700,'middle')+text(1020,197,'30 to 330 s',20,dim,600,'middle');
  for(const [i,k] of P.families.entries()){
    const y=228+i*254;
    b+=box(40,y-13,1080,44,aqua)+text(54,y+18,label[k],26,ink,700);
    for(const [j,key] of P.arms.entries()){
      const s=means[k].summary[key],t=y+68+j*45,p=s.share.early*100;
      b+=text(54,t,arms[j],23,ink,600)+box(252,t-18,257,17,'#e3e9e5')+
        box(252,t-18,p*2.57,17,green)+text(606,t,p>0&&p<.05?'<0.1%':fix(p)+'%',23,green,700,'end');
      for(const [h,v] of [s.t95By30,s.t95Reached,s.lateOverPointOne].entries())
        b+=text([696,819,1020][h],t,v,24,h===2?amber:ink,600,'middle');
    }
  }
  page('emptying',803,'How much drains before the towel comes out?',
    'Unforced runs only. Each count is out of 512, including heads that never reach 95% out.',b,
    'Bars show mean fractions. The last column counts runs over 0.1 mL, regardless of drop count.');
}
function main(){
  const sel=data('data/selected.json');
  mechanism();angles(sel);plates(sel);balance();air();reversal(sel);field();emptying();
}
if(require.main===module)main();
module.exports=main;
