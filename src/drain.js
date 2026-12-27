'use strict';
// Connected gallery with a planar free surface, a row of equal ports per station
// and two possible air paths. Length mm, time s, bulk liquid mL.
const G=9810, RHO=998, RAD=Math.PI/180;
const heads={
  hand:{key:'hand',length:92,width:60,gap:8,rows:12,cols:5,bore:1.25,limit:75},
  rain:{key:'rain',length:210,width:154,gap:6,rows:20,cols:9,bore:1.05,limit:15}
};
const base={fall:0,span:.90,edge:1,vent:false};
const standard={scale:1,gapScale:1,boreScale:1,fill:.92,water:.12,air:.45,film:.35,
  cd:.64,jet:2,sigma:.072,nu:1,warp:0,angleHand:12,angleRain:0,errorHand:0,errorRain:0};
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const ownAngle=(k,c)=>k==='hand'?c.angleHand:c.angleRain;
const parkAngle=(k,c,t)=>t===null?ownAngle(k,c):
  clamp(t+(k==='hand'?c.errorHand:c.errorRain),0,heads[k].limit);
function cap(d,sigma=.072){
  // 4 sigma / diameter, divided by water's specific weight. Result in mm.
  return 4e9*sigma/(RHO*G*d);
}
function dimensions(k,c=standard){
  const head=heads[k],L=head.length*c.scale,W=head.width*c.scale,T=head.gap*c.gapScale;
  return {L,W,T,capacity:L*W*T/1000,d:head.bore*c.boreScale,n:head.rows,m:head.cols};
}
// Exact height distribution in a tilted sheared rectangular gallery. It is
// the sum of two uniforms with spans a and b. b may be zero.
function fraction(s,h){
  const {a,b}=s;
  if(h<=0)return 0;
  if(h>=a+b)return 1;
  if(h<b)return h*h/(2*a*b);
  if(h<=a)return (h-b*.5)/a;
  const top=a+b-h;
  return 1-top*top/(2*a*b);
}
function level(s,v){
  const {a,b,capacity}=s,f=clamp(v/capacity,0,1);
  if(f<b/(2*a))return Math.sqrt(2*a*b*f);
  if(f<=1-b/(2*a))return a*f+b*.5;
  return a+b-Math.sqrt(2*a*b*(1-f));
}
function geometry(k,p,c,angle){
  if(!heads[k]||!Number.isFinite(angle)||Math.abs(angle)>=89)
    throw new RangeError('Choose an angle strictly between -89 and 89 degrees.');
  const s=dimensions(k,c),{L,T,d,n,m}=s;
  const cos=Math.cos(angle*RAD),sin=Math.sin(angle*RAD);
  const rise=L*sin+(p.fall+c.warp)*cos, R=Math.abs(rise),D=T*cos;
  const a=Math.max(R,D),b=Math.min(R,D);
  const inner=Math.sqrt((n-2*p.edge*p.edge)/(n-2));
  if(!(inner>0&&p.edge>0&&p.span>0&&p.span<1&&s.capacity>0&&D>0&&d>0&&c.cd>0&&c.jet>=0))
    throw new RangeError('Invalid port layout or loss parameters.');
  const rows=[];
  for(let i=0;i<n;i++){
    const f=.5+p.span*(i/(n-1)-.5);
    const bore=(i===0||i===n-1?p.edge:inner)*d;
    const z=R*f,capH=cap(bore,c.sigma);
    const A=Math.PI/4*bore*bore*m;
    rows.push({i,f,z,bore,A,x:(rise<0?1-f:f)*L, // ordered from the low side
      wetAir:capH*c.air-z,dryAir:capH*c.air*c.film,
      lip:z-c.jet*cos,stop:z-c.jet*cos+capH*c.water,
      lin:32*c.nu*c.jet/(G*bore*bore),area:A/1000});
  }
  return {...s,a,b,R,D,angle,cos,sin,rise,rows,open:p.vent,quad:1/(2*G*c.cd*c.cd)};
}
function jetSpeed(excess,lin,quad){
  if(excess<=0)return 0;
  return 2*excess/(lin+Math.sqrt(lin*lin+4*quad*excess));
}
// At fixed occupancy, the least suction admitting air is min(H + wet, dry).
// The equivalent water level U = H - suction is never greater than H.
function gates(s,h,air=false){
  let dry=(air||s.open)?0:Infinity, wet=Infinity, low=Infinity, count=0;
  for(const r of s.rows){
    if(h>r.z+1e-10){
      wet=Math.min(wet,r.wetAir);low=Math.min(low,r.stop);count++;
    }else dry=Math.min(dry,r.dryAir);
  }
  const boundary=count?s.rows[count-1].z:0;
  // If the wet return cannot keep any row going, a dry path sets the stop.
  const floor=-wet>low?boundary:Math.max(boundary,low+dry);
  return {dry,wet,low,count,boundary,floor};
}
function rate(s,h,g,each){
  const u=Math.max(-g.wet,h-g.dry);
  let q=0;
  for(let i=0;i<g.count;i++){
    const r=s.rows[i],x=r.area*jetSpeed(u-r.stop,r.lin,s.quad);
    if(each)each[i]=x;
    q+=x;
  }
  return q;
}
function inspect(s,v,air=false){
  const h=level(s,v),g=gates(s,h,air),each=new Array(s.n).fill(0);
  const q=rate(s,h,g,each);
  return {h,q,each,count:g.count,required:Math.min(g.dry,h+g.wet),
    available:g.count?Math.max(0,h-g.low):0};
}
// Integrate dt = -dV / Q with a volume midpoint. Split exactly at wet-row
// changes. Resolve the vanishing-rate tail geometrically, never jump across it.
function segment(path,s,end,air,resolution){
  const tol=s.capacity*1e-11,delta=s.capacity/resolution;
  let [t,v]=path[path.length-1],h=level(s,v),safe=0;
  while(t<end-1e-10&&v>tol){
    if(++safe>4*resolution+5000)throw Error('Volume integration failed to advance');
    const g=gates(s,h,air);
    if(!g.count||g.floor>=h-1e-10)break;
    const zero=g.floor>g.boundary+1e-10,lower=s.capacity*fraction(s,g.floor);
    let gap=v-lower;
    if(gap<tol){
      if(zero)break;
      h=g.boundary;continue;
    }
    let dv=Math.min(delta,zero?gap*.22:gap);
    // A sharp fall in Q means the inverse-rate integral needs local refinement.
    const q0=rate(s,h,g),v0=v;
    if(!(q0>0))break;
    while(dv>tol&&rate(s,level(s,v0-dv),g)<q0*.8)dv*=.5;
    const q=rate(s,level(s,v0-dv*.5),g);
    if(!(q>0))break;
    const dt=Math.min(end-t,dv/q);
    if(!(dt>0))throw Error('Time step underflow');
    t+=dt; v=Math.max(0,v0-Math.min(dv,dt*q));
    h=level(s,v);
    if(!zero&&Math.abs(v-lower)<=tol)h=g.boundary;
    path.push([t,v]);
  }
  if(t<end)path.push([end,v]);
}
function value(path,t){
  let a=0,b=path.length-1;
  if(t<=path[0][0])return path[0][1];
  if(t>=path[b][0])return path[b][1];
  while(b-a>1){const mid=(a+b)>>1;if(t<path[mid][0])b=mid;else a=mid}
  return path[a][1]+(path[b][1]-path[a][1])*(t-path[a][0])/(path[b][0]-path[a][0]);
}
function reach(path,target){
  for(let i=1;i<path.length;i++)if(path[i][1]<=target){
    const [t,v]=path[i-1],[u,w]=path[i];
    return v===w?t:t+(v-target)*(u-t)/(v-w);
  }
  return null;
}
function peak(path){
  let max=0,start=30,prev=value(path,start);
  for(let i=35;i<=330;i+=5){
    const curr=value(path,i),diff=prev-curr;
    if(diff>max){max=diff;start=i-5}
    prev=curr;
  }
  return {mass:max,start};
}
function run(k,c=standard,p=base,plan={angle:null},options={}){
  const N=options.steps??256,trigger=options.trigger??90;
  if(!(N>=8&&N<=32768&&trigger>=30&&trigger<=325))throw Error('Invalid time or resolution');
  const a=parkAngle(k,c,plan.angle),s=geometry(k,p,c,a);
  const init=s.capacity*c.fill,toggle=plan.after??0;
  if(!(init>0&&init<=s.capacity&&toggle>=0&&toggle<30))throw Error('Invalid fill or switch');
  const first=toggle?geometry(k,p,c,parkAngle(k,c,plan.first)):s;
  const path=[[0,init]];
  if(toggle)segment(path,first,toggle,false,N);
  segment(path,s,30,false,N);
  const v30=path[path.length-1][1];
  segment(path,s,trigger,false,N);
  const before=path[path.length-1][1],other=path.slice();
  segment(path,s,330,false,N);
  segment(other,s,330,true,N);
  const v0=path[path.length-1][1],v1=other[other.length-1][1];
  const rest=peak(path),pulse=peak(other);
  const peak5=Math.max(rest.mass,pulse.mass);
  const stats={init,early:init-v30,v30,late:v30-v0,left:v0,challenged:v30-v1,leftOpen:v1,
    peakStill:rest.mass,peakOpen:pulse.mass,peak5,
    extra5:value(path,trigger+5)-value(other,trigger+5),
    before,first5:before-value(other,trigger+5),loss:(v30+peak5)/init,
    t95:reach(path,init*.05),t95Open:reach(other,init*.05)};
  if(!options.trace)return stats;
  return {stats,path,other,s,first,toggle,trigger,peakTime:rest.mass>=pulse.mass?rest.start:pulse.start};
}
function state(sim,t,open=true){
  const s=t<sim.toggle?sim.first:sim.s,air=open&&t>=sim.trigger;
  const v=value(open?sim.other:sim.path,t);
  return {s,v,...inspect(s,v,air)};
}
const Rain={G,RHO,RAD,heads,base,standard,cap,dimensions,level,fraction,geometry,jetSpeed,
  inspect,run,parkAngle,ownAngle,state,value,peak,reach,clamp};
if(typeof module!=='undefined'&&module.exports)module.exports=Rain;
