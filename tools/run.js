'use strict';
// Byte-level rebuild on the reference platform. For numerical checks across
// engines and architectures use the portable tests and the Python audit.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),option=process.argv[2];
if(!['--write','--verify'].includes(option))throw Error('Choose --write or --verify');
const verify=option==='--verify';
const target=verify?fs.mkdtempSync(path.join(os.tmpdir(),'rain-')):root;
const tasks=['study/select','study/evaluate','study/challenge','study/finite','study/robust',
  'study/drops','tools/figures','tools/plates','tools/build'];
try{
  for(const file of tasks){
    console.log(file);
    execFileSync(process.execPath,[file+'.js'],{cwd:root,stdio:'inherit',env:{...process.env,RAIN_BUILD:target}});
  }
  const expected=['index.html'];
  for(const dir of ['data','figures','models']){
    const files=fs.readdirSync(path.join(root,dir)).filter(x=>!x.startsWith('.')&&x!=='finite-air.csv'&&(dir!=='models'||x.endsWith('.stl')));
    for(const f of files)expected.push(dir+'/'+f);
  }
  if(verify){
    const changed=expected.filter(f=>!fs.readFileSync(path.join(root,f)).equals(fs.readFileSync(path.join(target,f))));
    if(changed.length)throw Error('Rebuild differs in '+changed.join(', '));
    console.log(expected.length+' outputs match byte for byte.');
  }else console.log('Updated '+expected.length+' outputs.');
  console.log('The C++ pressure runs, movies and PDF have their own build and validation steps.');
}finally{
  if(verify)fs.rmSync(target,{recursive:true,force:true});
}
