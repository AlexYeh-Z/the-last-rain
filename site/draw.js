'use strict';
// Shared deterministic illustrator for the browser and the WebP frame writer.
// Dimensions are physical in section. Casing, connector and drops are glyphs.
function renderer(R){
  const col={ink:'#123344',secondary:'#405f68',rule:'#bfceca',light:'#e8efea',
    water:'#117bac',pale:'#a5dbeb',wet:'#077583',air:'#d3832e',
    green:'#08705d',ochre:'#a1510b',metal:'#acc1c3',paper:'#fcfbf6'};
  function stroke(c,points,w,color,dash=[]){
    c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
    c.lineWidth=w;c.strokeStyle=color;c.setLineDash(dash);c.stroke();c.setLineDash([]);
  }
  function poly(c,pts,fill,border,width){
    c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
    c.closePath();
    if(fill){c.fillStyle=fill;c.fill()}
    if(border){c.lineWidth=width;c.strokeStyle=border;c.stroke()}
  }
  function circle(c,x,y,r,fill){
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill();
  }
  function txt(c,value,x,y,px,color=col.ink,align='center',weight=500,face='Arial, sans-serif'){
    c.font=weight+' '+px+'px '+face;c.textAlign=align;c.textBaseline='alphabetic';
    c.fillStyle=color;c.fillText(value,x,y);
  }
  function steel(c,path,width){
    const d=width/8;
    stroke(c,path,width+3,col.ink);stroke(c,path,width,'#90a9af');
    stroke(c,path.map(([x,y])=>[x-d,y-d]),width*.63,'#dae3df');
    stroke(c,path.map(([x,y])=>[x-1.4*d,y-1.4*d]),width*.19,'#fffef9');
  }
  function envelope(s,hand){
    const {L,T,sin,cos}=s,d=(s.rise-L*sin)/cos,ps=[];
    for(const x of [-3,L+3])for(const z of [-5,T+(hand?7:3)])ps.push([x,z,0]);
    if(hand)ps.push([1.47*L,-.512*L,6],[1.40*L,-.435*L,8],[1.082*L,-.052*L,8],[L,T*.37,8]);
    const p=ps.map(([x,z,r])=>{
      const a=x-L/2,b=d*a/L+z-T/2;
      return [a*cos-b*sin,-b*cos-a*sin,r];
    });
    if(!hand){
      const cy=-(T/2+5)*cos;
      p.push([0,cy-.162*L,9],[0,cy,11]);
    }
    return {x0:Math.min(...p.map(q=>q[0]-q[2])),x1:Math.max(...p.map(q=>q[0]+q[2])),
      y0:Math.min(...p.map(q=>q[1]-q[2])),y1:Math.max(...p.map(q=>q[1]+q[2]))};
  }
  function pairScale(sims,hand,w,H){
    return Math.min(...sims.map(({s})=>{
      const b=envelope(s,hand);
      return Math.min((w-10)/(b.x1-b.x0),(H-20)/(b.y1-b.y0),
        w*(hand?.594:.86)/s.L,H*(hand?.88:1.57)/s.L);
    }));
  }
  function section(c,sim,t,air,box,hand){
    const {s,v,h,q,each}=R.state(sim,t,air);
    const {x,y,w,H}=box,{L,T,cos,sin}=s,profile=(s.rise-L*sin)/cos;
    const k=box.scale??Math.min(w*(hand?.594:.86)/L,H*(hand?.88:1.57)/L);
    const bounds=envelope(s,hand);
    const X=x+R.clamp(w*(hand?.371:.5),3-bounds.x0*k,w-3-bounds.x1*k);
    const Y=y+R.clamp(H*(hand?.391+.221*Math.abs(sin):.449),4-bounds.y0*k,H-8-bounds.y1*k);
    // x runs from left to right in body coordinates, z runs away from the face.
    function pt(x,z){
      const a=x-L/2,b=profile*a/L+z-T/2;
      return [X+k*(a*cos-b*sin),Y-k*(a*sin+b*cos)];
    }
    const outline=(u,v,z1,z2)=>[pt(u,z1),pt(v,z1),pt(v,z2),pt(u,z2)];
    const ink=col.ink;
    c.save();c.lineJoin='round';c.lineCap='round';
    c.beginPath();c.rect(x,y,w,H);c.clip();
    const shell=hand?2.1:2.4;
    if(hand){
      // A compact crank grip bends back from the section. Its envelope is
      // only a visual cue, outside the chamber and pressure calculation.
      const start=pt(.83*L,T*.44);
      const neck=pt(L*.993,T*.37);
      const grip=pt(L*1.082,-.052*L);
      const end=pt(L*1.40,-.435*L);
      const turn=pt(L*1.47,-.512*L);
      steel(c,[end,turn],k*8.3);
      steel(c,[start,neck,grip,end],k*13.4);
      for(let j=0;j<=3;j++){
        const x=(1.409+j*.016)*L,z=-(.451+j*.017)*L;
        stroke(c,[pt(x-3.2,z-2.55),pt(x+3.2,z+2.55)],1.6,ink);
      }
      const crown=[pt(-1,T),pt(1,T+3),pt(L*.12,T+5),pt(L*.63,T+6.3),
        pt(L*.87,T+5),pt(L*.98,T+3.2),pt(L+1,T*.25),pt(L*.86,0),pt(0,0)];
      poly(c,crown,'#cbd9d8',ink,2.25);
      stroke(c,[pt(L*.11,T+3),pt(L*.53,T+4.6),pt(L*.81,T+3.6)],2.8,'#f2f5ed');
    }else{
      const [cx,cy]=pt(.50*L,T+5),h0=k*L*.162;
      steel(c,[[cx,cy],[cx,cy-h0]],k*15);
      for(let i=0;i<3;i++){
        const y0=cy-h0+k*(1+i*2.4);
        stroke(c,[[cx-k*7,y0],[cx+k*7,y0]],1.6,ink);
      }
      circle(c,cx,cy,k*10,ink);circle(c,cx,cy,k*10-2,'#a7bec2');
      circle(c,cx-k*2,cy-k*3,k*4,'#edf5f1');
      poly(c,[pt(L*.418,T+1),pt(L*.582,T+1),pt(L*.54,T+12),pt(L*.46,T+12)],'#c3d3d1',ink,2);
    }
    // Each visible row has its own simulated bulk discharge. Water marks sample
    // ballistic arcs after the exit. They carry neither counts nor fitted sizes.
    for(const [i,r] of s.rows.entries()){
      const flow=each[i]/s.m;
      if(flow<.0003)continue;
      const [x0,y0]=pt(r.x,r.lip-r.z<0?(r.lip-r.z)/cos:0);
      const speed=each[i]/r.area,step=R.clamp(.019/flow,.017,.5);
      const project=u=>[x0+k*speed*sin*u,y0+k*(speed*cos*u+R.G*.5*u*u)];
      const age=Math.max(0,t-(air&&t>=sim.trigger&&sim.stats.extra5>1e-4?sim.trigger:0));
      const thick=R.clamp(r.bore*k*1.35,3.15,5.4);
      const neck=Math.min(age,Math.max(0,(flow-.024)*.24),.065);
      if(neck>.0001)stroke(c,[project(0),project(.5*neck),project(neck)],thick,col.water);
      const ii=Math.floor(t/step+i*.381);
      let start=t-(ii-i*.381)*step;
      if(start<neck)start+=Math.ceil((neck-start)/step)*step;
      for(let u=start;u<.38&&u<=age;u+=step){
        const p=project(u);
        if(p[1]>y+H+3)break;
        const size=thick*(1+.11*Math.cos(i+Math.round(u*33)));
        stroke(c,[project(Math.max(0,u-.0034)),p],size,col.water);
        circle(c,p[0],p[1],size*.57,col.water);
      }
      const rim=project(0);
      circle(c,...rim,thick*.73,col.water);
    }
    // Section walls, layer lines and the exact horizontal free surface.
    poly(c,outline(-2,L+2,-shell,T+shell),'#afc2c5',ink,2.4);
    stroke(c,[pt(-1,T+shell*.53),pt(L+1,T+shell*.53)],Math.max(1,k*.64),'#f7ffff');
    for(let i=0;i<s.n;i++){
      const r=s.rows[i],pad=Math.max(r.bore*.68,1.9/k);
      const lip=(r.lip-r.z)/cos;
      const bottom=Math.min(lip,-shell-1.43);
      poly(c,[pt(r.x-pad,0),pt(r.x+pad,0),pt(r.x+pad*.74,bottom),pt(r.x-pad*.74,bottom)],ink);
      if(each[i]>.00001)stroke(c,[pt(r.x,.1),pt(r.x,bottom)],Math.max(1.1,pad*k*.73),col.water);
    }
    const waterline=Y+k*((s.a+s.b)/2-h);
    c.save();poly(c,outline(0,L,0,T),'#f0f4ed');c.clip();
    const grad=c.createLinearGradient(0,waterline,0,Math.max(waterline+8,Y+T*k));
    grad.addColorStop(0,'#66c3d7');grad.addColorStop(1,'#1188b6');c.fillStyle=grad;
    c.fillRect(x,waterline,w,Math.max(0,y+H-waterline));
    stroke(c,[[x,waterline],[x+w,waterline]],2.5,'#005976');
    if((air&&t>=sim.trigger||s.open)&&q>.02){
      const i=s.rise<0?.14:.86,px=pt(L*i,0)[0];
      for(let j=0;j<3;j++)circle(c,px+5*j,waterline+((t*12+j*5)%16),1.5,'#f1ffff');
    }
    c.restore();poly(c,outline(0,L,0,T),null,ink,1.65);
    if(s.open||air&&t>=sim.trigger){
      const u=s.rise<0?.095:.905,p0=pt(L*u,T),p1=pt(L*u,T+shell+(hand?2.3:4));
      stroke(c,[p0,p1],Math.max(4,k*2.2),col.ochre);
      circle(c,...p1,4.6,col.ochre);circle(c,...p1,2.25,'#fff6e4');
    }
    c.restore();
    return {q,v};
  }
  function curve(c,sims,t,air,box,cn=false,compact=false){
    const {x,y,w,H}=box,sz=compact?29:23,labels=compact?[0,30,90,180,330]:[0,30,90,150,210,270,330];
    const h=H-sz*1.55,left=x+sz*2.65,right=x+w-sz*1.2,u=s=>left+s/330*(right-left),base=y+h;
    const ymax=Math.ceil(Math.max(...sims.map(o=>o.stats.init))/10)*10;
    const v=m=>base-h*m/ymax;
    c.save();c.lineCap='round';c.lineJoin='round';
    if(air){c.fillStyle='#f9ebd3';c.fillRect(u(90),y,u(95)-u(90),h)}
    for(const m of [0,ymax/2,ymax]){
      stroke(c,[[left,v(m)],[right,v(m)]],1.4,col.rule);txt(c,m,left-10,v(m)+sz*.3,sz,col.secondary,'right');
    }
    for(const j of labels){
      const label=j===330?(cn?'330 秒':'330 s'):String(j);
      const active=air&&j===90;
      stroke(c,[[u(j),base],[u(j),base+5]],1.35,col.secondary);
      txt(c,label,u(j),base+sz*1.2,sz,active?col.ochre:col.secondary,'center',active?700:500);
    }
    stroke(c,[[u(30),base],[u(30),y]],1.8,col.secondary,[3,6]);
    if(air)stroke(c,[[u(90),base],[u(90),y]],2,col.ochre,[7,5]);
    const colors=[col.ink,col.green];
    sims.forEach((sim,i)=>{
      const track=air?sim.other:sim.path,pts=track.map(([z,b])=>[u(z),v(b)]);
      stroke(c,pts,compact?5:4,colors[i],i?[]:[8,7]);
    });
    stroke(c,[[u(t),y-5],[u(t),base]],2.8,col.ochre);
    sims.forEach((sim,i)=>{
      const z=v(R.value(air?sim.other:sim.path,t));
      circle(c,u(t),z,7.5-i*1.6,col.paper);circle(c,u(t),z,5.8-i*1.6,colors[i]);
    });
    c.restore();
  }
  return {col,stroke,poly,circle,txt,section,curve,pairScale};
}
if(typeof module!=='undefined'&&module.exports)module.exports=renderer;
