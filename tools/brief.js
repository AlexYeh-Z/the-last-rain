'use strict';
// Offline print layout. The form utility adds 36 blank mass readings and 12 observation flags.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),read=name=>fs.readFileSync(path.resolve(root,name));
const edge='/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge';
const executablePath=process.env.BROWSER_BIN||(fs.existsSync(edge)?edge:undefined);
async function brief(){
  const dir=path.join(root,'output/pdf');
  let page=read('site/brief.html').toString('utf8')
    .replace('font:source','data:font/woff2;base64,'+read('site/SourceSerif4-Regular.woff2').toString('base64'))
    .replace(/chart:([a-z-]+)/g,(_,name)=>'data:image/svg+xml;base64,'+read('figures/'+name+'.svg').toString('base64'));
  const results=JSON.parse(read('data/holdout.json'));
  const fmt=x=>x>0&&x<.005?'&lt;0.01':x.toFixed(2);
  const lines=[];
  for(const k of ['hand','rain'])for(const [key,label] of Object.entries({asFound:'usual',park:'angle',design:'design',both:'both'})){
    const m=results[k].summary[key].mean;
    lines.push('<tr><td>'+(k==='hand'?'Handheld':'Overhead')+' / '+label+'</td>'+
      [m.v30,m.peak5,m.late,m.challenged].map(x=>'<td>'+fmt(x)+'</td>').join('')+'</tr>');
  }
  page=page.replace('<tbody id="means"></tbody>','<tbody>'+lines.join('')+'</tbody>');
  const rows=read('examples/blank.csv').toString('utf8').trim().split('\n').slice(1).map(x=>x.split(',').slice(0,3));
  const browser=await chromium.launch({executablePath,headless:true,chromiumSandbox:true});
  try{
    const tab=await browser.newPage({offline:true,viewport:{width:794,height:1123}});
    await tab.emulateMedia({media:'print'});
    await tab.setContent(page,{waitUntil:'load'});
    const {checks,cells}=await tab.evaluate(async rows=>{
      const table=document.querySelector('.form'),body=table.querySelector('tbody'),cells=[];
      for(const [pair,order,arm] of rows){
        const tr=body.insertRow();
        for(const value of [pair,order,arm,'','','',''])tr.insertCell().textContent=value;
      }
      const pages=Array.from(document.querySelectorAll('section'));
      for(const [i,p] of pages.entries()){
        const head=p.querySelector('header'),foot=p.querySelector('footer');
        head.innerHTML='<span>The Last Rain</span><span>'+p.dataset.title+'</span>';
        foot.innerHTML='<span>Open numerical study &nbsp; / &nbsp; v1.0.0</span><span>'+String(i+1).padStart(2,'0')+' &nbsp; / &nbsp; 08</span>';
      }
      await document.fonts.ready;
      await Promise.all(Array.from(document.images,image=>image.decode()));
      const origin=table.closest('section').getBoundingClientRect();
      for(const row of body.rows){
        const pair=row.cells[0].textContent,arm=row.cells[2].textContent.toLowerCase();
        for(const [j,k] of ['early','late','recovery','tail'].entries()){
          const loc=row.cells[j+3].getBoundingClientRect();
          const tail=k==='tail';
          cells.push({key:'pair_'+pair+'_'+k+'_'+arm+(tail?'':'_g'),
            description:'Pair '+pair+' arm '+arm.toUpperCase()+' '+k+(tail?' release in final 30 s, 0 or 1':' in grams'),
            rect:[loc.left-origin.left,loc.top-origin.top,loc.width,loc.height]});
        }
      }
      const checks=pages.map((p,i)=>({
        page:i+1,free:Math.floor(p.querySelector('footer').getBoundingClientRect().top-p.querySelector('article').getBoundingClientRect().bottom),
        overflow:p.scrollWidth>p.clientWidth+1}));
      return {checks,cells};
    },rows);
    console.table(checks);
    if(checks.length!==8||checks.some(x=>x.overflow||x.free<9))throw Error('Review the print margins.');
    const raw=await tab.pdf({format:'A4',printBackground:true,preferCSSPageSize:true,tagged:true,outline:true});
    const data=execFileSync(process.env.PYTHON||'python3',[path.join(__dirname,'forms.py'),JSON.stringify(cells)],
      {input:raw,maxBuffer:20*1024*1024});
    fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'the-last-rain.pdf'),data);
    console.log('Wrote',data.length,'bytes. Blank and filled copies checked.');
  }finally{await browser.close();}
}
brief().catch(e=>{console.error(e);process.exitCode=1});
