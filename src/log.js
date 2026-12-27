'use strict';
// A deliberately small numeric format. The same parser runs offline and on
// the command line. No evaluation, URLs, units in cells or identifying fields.
const header='pair,order,arm,early_g,late_g,recovery_g,tail';
const orders=['AB','BA','BA','AB','AB','BA'];
function blank(){
  return header+'\n'+orders.map((o,i)=>Array.from(o,a=>[i+1,o,a,'','','',''].join(',')).join('\n')).join('\n')+'\n';
}
function check(ok,en,zh,cn){if(!ok)throw Error(cn?zh:en)}
function parse(text,cn=false){
  check(typeof text==='string'&&text.length<32000,'Choose a small CSV file.','请使用小型 CSV 文件。',cn);
  const [top,...lines]=text.replace(/^\uFEFF/,'').trim().split(/\r?\n/);
  check(top===header,'Use the exact header from the blank CSV.','请保留空表的完整表头。',cn);
  check(lines.length===12,'Enter all twelve rows, two for each pair.','请填满六组对照共十二行。',cn);
  const rows=lines.map((line,i)=>{
    const [p,o,a,e,l,r,s,...rest]=line.split(',').map(x=>x.trim());
    const pair=Math.floor(i/2),row=i+2;
    check(!rest.length&&p===String(pair+1)&&o===orders[pair]&&a===o[i%2],
      'Keep the template order at row '+row+'.','第 '+row+' 行的配对或顺序不符合模板。',cn);
    const mass=v=>{
      check(/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(v)&&Number(v)<=5000,
        'Enter 0 to 5000 net grams at row '+row+' without units.','第 '+row+' 行净重须为 0 到 5000 之间的数，不要带单位。',cn);
      return Number(v);
    };
    check(s==='1'||s==='0','Tail must be 0 or 1 at row '+row+'.','第 '+row+' 行的末段标记须为 0 或 1。',cn);
    return {pair:pair+1,arm:a,early:mass(e),late:mass(l),recovery:r===''?null:mass(r),tail:Number(s)};
  });
  check(rows.every(r=>(r.recovery===null)===(rows[0].recovery===null)),
    'Record the extra collection on all rows or leave that column empty.','补测须做满十二行，或将该列全部留空。',cn);
  return rows;
}
function compareLog(text,bound=1,cn=false){
  check(Number.isFinite(bound)&&bound>0&&bound<=100,'Use a reading uncertainty above 0 and at most 100 g.','请填写大于 0 且不超过 100 克的单次净重误差界限。',cn);
  const rows=parse(text,cn),a=rows.filter(r=>r.arm==='A'),b=rows.filter(r=>r.arm==='B');
  const mean=l=>l.reduce((s,v)=>s+v,0)/l.length;
  const hasRecovery=rows[0].recovery!==null;
  const out={pairs:6,bound,hasRecovery,tailA:a.filter(x=>x.tail).length,tailB:b.filter(x=>x.tail).length};
  for(const k of hasRecovery?['early','late','recovery']:['early','late']){
    const diff=b.map((x,i)=>x[k]-a[i][k]),sorted=[...diff].sort((x,y)=>x-y);
    const down=diff.filter(d=>d< -2*bound-1e-9).length,up=diff.filter(d=>d>2*bound+1e-9).length;
    out[k]={a:mean(a.map(r=>r[k])),b:mean(b.map(r=>r[k])),average:mean(diff),
      median:.5*(sorted[2]+sorted[3]),differences:diff,down,up,unclear:6-down-up};
  }
  return out;
}
// Timings mark visible releases, not a drop-to-volume conversion. End gaps
// are labelled separately because the observation window censors them.
function events(raw,end=330,cn=false){
  check(typeof raw==='string'&&raw.length<64000,'Use a short list of seconds.','请缩短时间列表。',cn);
  check(Number.isFinite(end)&&end>=0&&end<=330,'Check the observation window.','请检查观察时间。',cn);
  const list=raw.trim()?raw.trim().split(/[\s,，]+/):[];
  const values=[],spans=[];
  for(const s of list){
    const x=Number(s);
    check(/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(s)&&x<=end&&(!values.length||x>values.at(-1)),
      'Enter increasing seconds from 0 to '+end+'.','请按递增顺序填写 0 到 '+end+' 秒之间的时间。',cn);
    if(values.length)spans.push(x-values.at(-1));
    values.push(x);
  }
  return {n:values.length,after:values.filter(t=>t>=30).length,first:values[0]??null,last:values.at(-1)??null,
    inner:spans.length?Math.max(...spans):null,trailing:values.length?end-values.at(-1):end,
    stillObserved:values.some(t=>t>=300),complete:end===330};
}
const RainLog={blank,parse,compareLog,events};
if(typeof module!=='undefined'&&module.exports)module.exports=RainLog;
