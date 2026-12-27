'use strict';
const fs=require('node:fs'),path=require('node:path');
const F=require('../src/drain'),P=require('./protocol.json');
const root=path.resolve(__dirname,'..'),dir=process.env.RAIN_BUILD||root;
const target=name=>path.resolve(dir,name);
function write(name,content){
  fs.mkdirSync(path.dirname(target(name)),{recursive:true});
  fs.writeFileSync(target(name),content);
}
function json(name,value){write(name,JSON.stringify(value,null,2)+'\n')}
function data(name){return JSON.parse(fs.readFileSync(target(name),'utf8'))}
const mean=a=>a.reduce((s,x)=>s+x,0)/a.length;
const num=(x,n=9)=>Number(x.toFixed(n));
function csv(name,rows){
  const keys=Object.keys(rows[0]);
  const cell=x=>{
    const s=x==null?'':typeof x==='number'?String(num(x)):String(x);
    if(/[\r\n",]/.test(s))throw Error('Unsafe internal table value '+s);
    if(typeof x==='number'&&!Number.isFinite(x))throw Error('Nonfinite cell');
    return s;
  };
  write(name,keys.join(',')+'\n'+rows.map(r=>keys.map(k=>cell(r[k])).join(',')).join('\n')+'\n');
}
function read(name){
  const [top,...lines]=fs.readFileSync(name.startsWith('raw:')?path.resolve(root,name.slice(4)):target(name),'utf8').trim().split('\n');
  const keys=top.split(',');
  return lines.map(l=>Object.fromEntries(l.split(',').map((s,i)=>[keys[i],s===''?null:Number.isFinite(+s)?+s:s])));
}
// Mulberry32, explicitly seeded. A separate shuffled stratum per input.
function rng(seed){
  let x=seed>>>0;
  return ()=>{
    x=(x+0x6d2b79f5)>>>0;
    let t=Math.imul(x^(x>>>15),1|x);
    t=t+Math.imul(t^(t>>>7),61|t)^t;
    return ((t^(t>>>14))>>>0)/4294967296;
  };
}
function panel(split){
  const N=P.trials[split],u=rng(P.seeds[split]),ranges=split==='stress'?P.wide:P.normal;
  const rows=Array.from({length:N},(_,i)=>({id:i+1}));
  for(const [key,[lo,hi]] of Object.entries(ranges)){
    const indices=rows.map((_,j)=>j);
    for(let j=N-1;j>0;j--){
      const h=Math.floor(u()*(j+1));[indices[j],indices[h]]=[indices[h],indices[j]];
    }
    for(let i=0;i<N;i++){
      let v=(indices[i]+u())/N;
      if(key==='film')v=Math.max(0,(v-1/3)*1.5);
      rows[i][key]=num(lo+(hi-lo)*v,7);
    }
  }
  return rows;
}
function quant(sorted,q){
  const x=q*(sorted.length-1),i=Math.floor(x);
  return sorted[i]+(x-i)*((sorted[i+1]??sorted[i])-sorted[i]);
}
function budget(k,profile){
  const m=p=>{
    const r=F.geometry(k,p,F.standard,0);
    return r.rows.reduce((s,row)=>s+(row.f-.5)**2*row.A,0);
  };
  const moment=m(profile)/m(F.base),end=profile.edge**2,n=F.heads[k].rows;
  const inner=(n-2*end)/(n-2),D=P.design;
  const ok=moment>=D.minSecondMomentRatio&&moment<=D.maxSecondMomentRatio&&
    Math.max(end,inner)<=D.maxAreaRatio&&Math.min(end,inner)>=D.minAreaRatio;
  return {moment,eligible:+ok};
}
function arm(k,c,sel,label,opts={}){
  if(!P.arms.includes(label))throw Error('Unknown treatment');
  const profile=label==='both'||label==='design'?sel[k].profile:F.base;
  const plan={angle:label==='park'||label==='both'?sel[k].angle:null};
  return F.run(k,c,profile,plan,opts);
}
const metrics=['init','early','v30','late','left','challenged','leftOpen','peakStill','peakOpen','peak5','extra5','loss'];
const amount=(x,m)=>m==='loss'?x.loss:x[m]/x.init;
function averages(rows,keys=metrics){
  return Object.fromEntries(keys.map(m=>[m,num(mean(rows.map(r=>r[m]))) ]));
}
function shares(rows){
  return Object.fromEntries(metrics.filter(x=>x!=='init').map(m=>[m,num(mean(rows.map(r=>amount(r,m))))]));
}
function compare(rows,refs,metric,draws=P.bootstrap){
  const d=rows.map((r,i)=>r[metric]-refs[i][metric]),n=d.length;
  const mu=mean(d),u=rng(P.seeds.bootstrap),a=[];
  for(let i=0;i<draws;i++){
    let sum=0;
    for(let j=0;j<n;j++)sum+=d[Math.floor(u()*n)];
    a.push(sum/n);
  }
  a.sort((a,b)=>a-b);
  const tol=metric==='loss'?1e-7:.01;
  const up=d.filter(x=>x>tol).length,down=d.filter(x=>x< -tol).length;
  return {delta:num(mu),low:num(quant(a,.025)),high:num(quant(a,.975)),up,down,tie:n-up-down};
}
module.exports={F,P,dir,root,write,target,json,data,num,csv,read,mean,rng,panel,quant,budget,
  arm,metrics,amount,averages,shares,compare};
