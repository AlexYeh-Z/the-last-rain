// The Last Rain. Independent finite-air check. Compile with C++17.
// Read one unpressurised gallery per line. All volumes are mL at the
// specified pressure, lengths mm, time s. Not a product flow rating.
#include <algorithm>
#include <array>
#include <cmath>
#include <iomanip>
#include <iostream>
#include <stdexcept>
#include <vector>
using namespace std;
constexpr double pi=3.141592653589793, g=9810, rho=998, amb=101325000.0/(rho*9.81);
struct Port{double z, area, water, gas, pipe;};
struct State{double v, deficit;}; // suction measured in mm water
struct Rate{double q=0, air=0;};
struct Gallery{
  vector<Port> p;
  double V, height, span, jet, k, film, dryA, eta, mxStep;
  bool dry;
  Gallery(double length,double width,double depth,int rows,int cols,double d,
          double theta,double fall,double frac,double edge,int vent,
          double tension,double wet,double entry,double plug,double cd,double ell,
          double nu,double inlet,double airFactor,int refinement){
    double a=theta*pi/180, c=cos(a);
    span=abs(length*sin(a)+fall*c); height=depth*c; V=length*width*depth*.001;
    jet=ell*c; film=plug; dry=vent; dryA=inlet*inlet*pi/4000;
    k=2*g*cd*cd; eta=.62*sqrt(2*g*rho/1.2)*airFactor;
    mxStep=.12/refinement;
    for(int i=0;i<rows;i++){
      double b=d*((i==0||i==rows-1)?edge:sqrt((rows-2*edge*edge)/(rows-2)));
      double H=4*tension*1e6/(rho*9.81*b),z=span*((1-frac)*.5+i*frac/(rows-1));
      p.push_back({z,pi*b*b*cols/4000,wet*H,entry*H,32*nu*ell/(g*b*b)});
    }
  }
  // Integrate the full and partially wet regions, then invert by bisection.
  double volume(double H) const {
    if(span<1e-10)return V*clamp(H/height,0.,1.);
    double filled=clamp(H-height,0.,span),edge=clamp(H,0.,span);
    return V/span*(filled+(edge-filled)*(H-(filled+edge)/2)/height);
  }
  double level(double v) const {
    double a=0,b=span+height;
    for(int i=0;i<45;i++){
      double h=(a+b)/2;
      if(volume(h)<v)a=h;else b=h;
    }
    return (a+b)/2;
  }
  // Competing gas channels are summed at their own thresholds.
  Rate rates(double H,double s,bool air)const{
    Rate r;
    double gasAreaSpeed=(air||dry)?dryA*sqrt(s):0;
    for(auto &i:p){
      double h=H-i.z,barrier=film*i.gas;
      if(h>1e-9){
        double start=h+jet-i.water;
        if(start>s){
          double m=.5*k*i.pipe;
          r.q+=i.area*(sqrt(m*m+k*(start-s))-m);
        }
        // No two opposed streams through the same bore.
        barrier=max(h+i.gas,start);
      }
      if(s>barrier)gasAreaSpeed+=i.area*sqrt(s-barrier);
    }
    r.air=gasAreaSpeed*eta;
    return r;
  }
  // A semi-implicit step freezes geometry, solves gas mass balance and
  // reduces the step at each newly exposed row or liquid volume limit.
  void advance(State &x, double duration, bool air,int refine)const{
    int count=0;
    while(duration>1e-10 && x.v>1e-10){
      if(++count>2000000)throw runtime_error("stalled integration");
      const double H=level(x.v),old=x.deficit,G=V-x.v;
      double dvmax=min(x.v,V/(300*refine));
      for(auto &i:p)if(H>i.z+1e-9)dvmax=min(dvmax,x.v-volume(i.z));
      if(dvmax<=0)throw runtime_error("invalid volume step");
      double dt=min(duration,mxStep),lo=0,hi=max(600.,old+1.);
      // The trial time is min(dt, dvmax / water_rate). In ambient-volume
      // units the residual is water increment less gas expansion and inflow.
      for(int j=0;j<44;j++){
        double s=(lo+hi)/2; auto r=rates(H,s,air);
        double step=r.q*dt>dvmax?dvmax/r.q:dt;
        double balance=step*(r.q*(1-s/amb)-r.air)+(old-s)*G/amb;
        if(balance>0)lo=s;else hi=s;
      }
      x.deficit=(lo+hi)/2; auto r=rates(H,x.deficit,air);
      if(dt*r.q>dvmax)dt=dvmax/r.q;
      x.v=max(0.,x.v-dt*r.q); duration-=dt;
      if(r.q<1e-9&&abs(x.deficit-old)<1e-7)return;
    }
  }
};
int main(){
  ios::sync_with_stdio(false);cin.tie(nullptr);cout<<fixed<<setprecision(9);
  double L,W,T,d,angle,fall,span,edge,sigma,wet,air,film,cd,jet,nu,fill,inlet,flow;
  int rows,cols,open,refine;
  while(cin>>L>>W>>T>>rows>>cols>>d>>angle>>fall>>span>>edge>>open
           >>sigma>>wet>>air>>film>>cd>>jet>>nu>>fill>>inlet>>flow>>refine){
    Gallery v(L,W,T,rows,cols,d,angle,fall,span,edge,open,sigma,wet,air,film,cd,jet,nu,inlet,flow,refine);
    double initial=fill*v.V;State x{initial,0.};
    v.advance(x,30,false,refine);
    double v30=x.v,s30=x.deficit,first=0,top=0,extra=0;
    State y=x;
    for(int i=30;i<330;i+=5){
      auto a=x,b=y;
      v.advance(x,5,false,refine);top=max(top,a.v-x.v);
      if(i<90)y=x;else v.advance(y,5,true,refine);
      first=max(first,b.v-y.v);
      if(i==90)extra=x.v-y.v;
    }
    const double peak=max(top,first);
    cout<<initial<<','<<initial-v30<<','<<v30<<','<<v30-x.v<<','<<x.v<<','<<v30-y.v<<','<<y.v
        <<','<<top<<','<<first<<','<<peak<<','<<extra<<','<<(v30+peak)/initial<<','<<s30<<'\n';
  }
  return cin.eof()?0:1;
}
