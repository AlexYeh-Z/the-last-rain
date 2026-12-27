'use strict';
// Optional generator. Renders the same physical traces as the offline lab.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp');
const {createCanvas}=require('@napi-rs/canvas');
const R=require('../src/drain'),D=require('../site/draw')(R),selected=require('../data/selected.json');
const {txt,col,stroke}=D;
const root=path.resolve(__dirname,'..'),W=848,H=662;
const times=[];
for(let t=0;t<15;t+=.25)times.push(t);
for(let t=15;t<30;t++)times.push(t);
for(let t=30;t<90;t+=5)times.push(t);
for(let t=90;t<100;t+=.25)times.push(t);
for(let t=100;t<120;t+=2)times.push(t);
for(let t=120;t<=330;t+=15)times.push(t);
const delay=times.map(t=>t===330?1850:[0,30,90,95].includes(t)?1050:t===85?650:t<15||t>=90&&t<100?85:325);
function digits(ctx,text,anchor,y,step,size,ink){
  for(let i=0;i<text.length;i++)txt(ctx,text[i],anchor+step*i,y,size,ink,'center',700);
}
function scene(k,action){
  const hand=k==='hand',park=action==='park',h=selected[k];
  const sims=[R.run(k,R.standard,R.base,{angle:null},{trace:true}),
    R.run(k,R.standard,park?R.base:h.profile,{angle:park?h.angle:null},{trace:true})];
  const canvas=createCanvas(W,H),c=canvas.getContext('2d');
  const title=(hand?'Handheld':'Overhead')+(park?'   /   Parking':'   /   Design');
  return t=>{
    c.fillStyle=col.paper;c.fillRect(0,0,W,H);
    c.fillStyle=col.ink;c.beginPath();c.roundRect(24,16,153,61,9);c.fill();
    digits(c,String(Math.floor(t)).padStart(3,'0'),51,61,29,46,'#fff');
    txt(c,'s',151,60,32,'#c3eae4','center',700);
    txt(c,title,200,59,38,col.ink,'left',700);
    stroke(c,[[24,95],[W-24,95]],2.4,col.ink);
    stroke(c,[[424,113],[424,395]],1.6,col.rule);
    const normal=R.ownAngle(k,R.standard);
    const labels=park?[normal+'°  /  Usual',h.angle+'°  /  Tilted']:['Flat gallery','Slope + air path'];
    const scale=D.pairScale(sims,hand,412,192);
    sims.forEach((s,i)=>{
      const x=212+424*i,ink=i?col.green:col.ink;
      txt(c,labels[i],x,137,31,ink,'center',600);
      const r=D.section(c,s,t,true,{x:424*i+6,y:144,w:412,H:192,scale},hand);
      const str=r.v.toFixed(1).padStart(5,' ');
      digits(c,str,x-126,382,22,38,ink);
      txt(c,'mL left',x-13,382,31,ink,'left',600);
      stroke(c,[[x-147,351],[x+147,351]],5,col.light);
      stroke(c,[[x-147,351],[x-147+r.v/s.stats.init*294,351]],5,ink);
    });
    stroke(c,[[24,408],[W-24,408]],1.4,col.rule);
    txt(c,'Water inside (mL)',24,451,29,col.ink,'left',600);
    txt(c,t<90?'Air test at 90 s':'Air path open',W-24,451,29,col.ochre,'right',600);
    D.curve(c,sims,t,true,{x:10,y:483,w:W-32,H:171},false,true);
    return canvas;
  };
}
async function run(){
  const preview=process.argv.includes('--preview');
  fs.mkdirSync(path.join(root,preview?'build':'media'),{recursive:true});
  for(const k of ['hand','rain'])for(const kind of ['park','design']){
    const draw=scene(k,kind),id=k+'-'+kind;
    if(preview){
      for(const t of [1.25,30,91.25])fs.writeFileSync(path.join(root,'build',id+'-'+t+'.png'),draw(t).toBuffer('image/png'));
      continue;
    }
    const page=W*H*4,px=Buffer.allocUnsafe(page*times.length);
    for(let j=0;j<times.length;j++){
      const ar=draw(times[j]).getContext('2d').getImageData(0,0,W,H).data;
      Buffer.from(ar.buffer,ar.byteOffset,ar.byteLength).copy(px,page*j);
    }
    const xmp='<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">'+
      '<rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/">'+
      '<dc:source>Original numerical animation, The Last Rain 1.0.0. Source https://github.com/AlexYeh-Z/the-last-rain/blob/v1.0.0/tools/movies.js '+
      'with site/draw.js and src/drain.js. R.standard, '+k+', '+kind+'.</dc:source>'+
      '<dc:rights>MIT, The Last Rain contributors</dc:rights></rdf:Description></rdf:RDF></x:xmpmeta>';
    const movie=await sharp(px,{raw:{width:W,height:H*times.length,pageHeight:H,channels:4}})
      .removeAlpha().withXmp(xmp).webp({lossless:true,effort:3,loop:0,delay}).toBuffer();
    const info=await sharp(movie,{animated:true}).metadata();
    if(!info.xmp?.toString().includes('tools/movies.js')||info.pages!==times.length||info.pageHeight!==H||info.delay.some((v,i)=>v!==delay[i]))throw Error('Frame mismatch');
    fs.writeFileSync(path.join(root,'media',id+'.webp'),movie);
    console.log(id,times.length,'frames',movie.length,'bytes');
  }
}
module.exports={scene,times,delay};
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1});
