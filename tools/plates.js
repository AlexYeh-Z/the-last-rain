'use strict';
// Watertight cutaway study plates. The voids, outside edges and top / bottom
// skins share exact vertices. No hose seat, seal, vent, connector or pressure
// enclosure is modelled. Study the nominal discharge plates in millimetres.
const {F,P,data,write}=require('../study/lib');
function build(k,profile,name){
  const g=F.geometry(k,profile,F.standard,0),L=g.L,W=g.W,faces=[],m=g.m,depth=F.standard.jet;
  const xs=g.rows.map(r=>r.f*L),sides=6,N=sides*4;
  const z=(x,y,d=0)=>[x,y,profile.fall*x/L+d];
  const below=([x,y,h])=>[x,y,h-depth];
  function face(a,b,c){faces.push([a,b,c])}
  function wall(a,b){face(a,below(a),below(b));face(a,below(b),b)}
  for(let i=0;i<g.n;i++)for(let j=0;j<m;j++){
    const x=xs[i],y=(j+.5)*W/m,r=g.rows[i].bore/2;
    const left=i?(x+xs[i-1])*.5:0,right=i+1<g.n?(x+xs[i+1])*.5:L;
    const lo=j*W/m,hi=(j+1)*W/m;
    if(Math.min(x-left,right-x,y-lo,hi-y)<=r)throw Error('Bore breaks the edge');
    const outside=[],inside=[];
    const corners=[[left,lo],[right,lo],[right,hi],[left,hi]];
    const isBoundary=[j===0,i===g.n-1,j===m-1,i===0];
    for(let h=0;h<4;h++)for(let p=0;p<sides;p++){
      const [x0,y0]=corners[h],[x1,y1]=corners[(h+1)%4];
      const q=h*sides+p;
      outside.push(z((x0*(sides-p)+x1*p)/sides,(y0*(sides-p)+y1*p)/sides));
      const t=2*Math.PI*q/N-3*Math.PI/4;
      inside.push(z(x+r*Math.cos(t),y+r*Math.sin(t)));
    }
    for(let t=0;t<N;t++){
      const u=(t+1)%N,a=outside[t],b=outside[u],c=inside[u],d=inside[t];
      face(a,b,c);face(a,c,d);
      face(below(c),below(b),below(a));face(below(d),below(c),below(a));
      wall(c,d);if(isBoundary[Math.floor(t/sides)])wall(a,b);
    }
  }
  const binary=Buffer.alloc(84+50*faces.length);
  binary.write('The Last Rain | '+name+' | mm | display sample only',0,'ascii');
  binary.writeUInt32LE(faces.length,80);
  let offset=84;
  for(const [a,b,c] of faces){
    const [u,v,w]=b.map((x,i)=>x-a[i]),[x,y,z]=c.map((x,i)=>x-a[i]);
    const normal=[v*z-w*y,w*x-u*z,u*y-v*x],len=Math.hypot(...normal);
    if(len<1e-10)throw Error('Degenerate facet');
    for(const f of [...normal.map(q=>q/len),...a,...b,...c]){
      binary.writeFloatLE(f,offset);offset+=4;
    }
    offset+=2;
  }
  write('models/'+name+'.stl',binary);
}
function main(){
  const sel=data('data/selected.json');
  for(const k of P.families){
    build(k,F.base,k);build(k,sel[k].profile,k+'-'+sel[k].designID);
  }
}
module.exports=main;
if(require.main===module)main();
