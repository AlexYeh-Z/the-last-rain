'use strict';
const fs=require('node:fs'),log=require('../src/log');
try{
  const filename=process.argv[2];
  if(!filename)throw Error('Usage: node tools/check-log.js file.csv [one-net-reading-bound-g]');
  if(fs.statSync(filename).size>32000)throw Error('Choose a small CSV.');
  const y=log.compareLog(fs.readFileSync(filename,'utf8'),Number(process.argv[3]??1));
  console.log(JSON.stringify(y,null,2));
  console.log('B minus A. Positive late differences mean more late water. An observation ending at 330 s cannot demonstrate an empty head.');
}catch(err){console.error(err.message);process.exitCode=1}
