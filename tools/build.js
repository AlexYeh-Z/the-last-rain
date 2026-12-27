'use strict';
// All physics, translations, input cases and font bytes live in index.html.
const fs=require('node:fs'),path=require('node:path');
const {P,root,data,read,write}=require('../study/lib');
const file=f=>fs.readFileSync(path.join(root,f),'utf8');
function build(){
  const means={instant:{},finite:{}},fast=data('data/holdout.json'),alt=data('data/air-summary.json').holdout;
  for(const k of P.families){
    means.instant[k]={};means.finite[k]={};
    for(const a of P.arms){
      means.instant[k][a]=fast[k].summary[a].mean;means.finite[k][a]=alt[k][a].mean;
    }
  }
  const study={chosen:data('data/selected.json'),cases:read('data/holdout-inputs.csv'),means,log:file('examples/synthetic.csv')};
  const embed=(name,source,result)=>'const '+name+'=(()=>{\n'+file(source)+'\nreturn '+result+';\n})();\n';
  const script='(function(){\n"use strict";\n'+embed('R','src/drain.js','Rain')+
    embed('Log','src/log.js','RainLog')+file('site/draw.js')+'\nconst study='+JSON.stringify(study)+';\n'+file('site/app.js')+'\n})();';
  const style=file('site/styles.css').replace('@@FONT@@',fs.readFileSync(path.join(root,'site/SourceSerif4-Regular.woff2')).toString('base64'));
  const escape=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
  const html=file('site/page.html')
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g,(_,en,zh)=>'<span data-en="'+escape(en)+'" data-zh="'+escape(zh)+'">'+escape(en)+'</span>')
    .replace(/<option value="([^"]+)">(<span data-en=[^>]+>)([^<]+)<\/span><\/option>/g,
      (_,value,span,name)=>'<option value="'+value+'"'+span.slice(5)+name+'</option>')
    .replace('</head>',()=>'<script type="text/plain" id="licenses">\n'+file('LICENSE')+'\n'+file('site/OFL.txt')+'</script>\n</head>')
    .replace('@@CSS@@',()=>style).replace('@@JS@@',()=>script);
  if(html.includes('@@')||script.toLowerCase().includes('</script'))throw Error('Template failure');
  write('index.html',html);
}
module.exports=build;
if(require.main===module)build();
