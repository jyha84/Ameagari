// Offline volume rendering for the panoramic dome. Rebuild using python3 sky.py
#include <cstdio>
#include <cmath>
#include <cstdint>
#include <algorithm>
#include <vector>
using namespace std;
struct V{
 float x,y,z;
 V operator+(V b)const{return{x+b.x,y+b.y,z+b.z};}
 V operator-(V b)const{return{x-b.x,y-b.y,z-b.z};}
 V operator*(float s)const{return{x*s,y*s,z*s};}
 V operator*(V s)const{return{x*s.x,y*s.y,z*s.z};}
 float dot(V b) const{return x*b.x+y*b.y+z*b.z;}
};
float sat(float a){return min(1.f,max(0.f,a));}
float sm(float t){t=sat(t);return t*t*(3-2*t);}
float sc(float a,float b,float t){return sm((t-a)/(b-a));}
template<class T>T mix(T a,T b,float s){return a+(b-a)*s;}
constexpr float pi=3.14159265f, sunA=pi*4/180, sunH=pi*3/180;
const V sun{sin(sunA)*cos(sunH),cos(sunA)*cos(sunH),sin(sunH)};
// The cloud field is translated to frame the westward view between the eaves.
constexpr float ox=8,oy=3;
float tab[65540];
float noise(V p){
 int i=floor(p.x), j=floor(p.y), k=floor(p.z);
 float x=sm(p.x-i),y=sm(p.y-j),z=sm(p.z-k);
 int h=i+151*j+4399*k;
 auto col=[&](int a){const auto t=tab+(a&65535);return mix(t[0],t[1],x);};
 return mix(mix(col(h),col(h+151),y),mix(col(h+4399),col(h+4550),y),z);
}
V twist(V p){
 return V{p.y*.8f+p.z*.6f,-p.x*.8f+p.y*.36f-p.z*.48f,-p.x*.6f-p.y*.48f+p.z*.64f}*2.07f+V{23,223,75};
}
float fractal(V p,int n=6){
 float w=.55f,t=0;
 for(int i=0;i<n;i++,p=twist(p),w*=.51f)t+=w*noise(p);
 return t;
}
// Coordinates are kilometres, with the vertical axis along +Z in this offline
// bake and +Y pointing down the lane. Broad coverage, a flat base, then
// warped ridged turbulence form rounded cumuliform silhouettes.
float shape(V p,bool shadow=false){
 if(p.z<.97||p.z>4.2)return 0;
 p.x+=7.1f+ox;
 p.y+=4.67f+oy;
 V q{p.x*.43f,p.y*.43f,p.z*.12f};
 float cover=noise(q)*.74f+.4f*noise(twist(q));
 float v=p.z-1.12f;
 float dens=-.052f+cover*.77f-v*.25f-max(0.f,.19f-v)*2.4f;
 if(dens<-.47f)return 0;
 q=V{p.x*.91f,p.y*.91f,p.z*1.15f};
 V r=q+V{3,44,22}; q=q+V{noise(r),noise(r+V{12,13,45}),noise(r+V{72,41,15})}*.3f;
 for(int i=0,n=shadow?3:7;i<n;i++){
   float w=.41f/powf(1.86f,i);
   dens+=(.41f-fabs(noise(q)))*w;
   if(dens < -w*.45f)return 0;
   q=twist(q);
 }
 return sc(-.018f,.185f,dens);
}
// Geometrically spaced samples along the solar ray resolve small silver
// linings near a surface while approximating distant occlusion more cheaply.
float optical(V p){
 float op=0,dt=.028f,t=.01f;
 for(int i=0;i<8;i++,dt*=1.68f){
  op+=shape(p+sun*(t+.42f*dt),true)*dt;
  t+=dt;
  if(op>1.2f)break;
 }
 return op;
}
V sky(V d,int seed){
 float mu=max(0.f,d.dot(sun)),h=d.z,angle=acosf(sat(mu));
 V gold{1,.57,.27},violet{.57,.42,.65},blue{.15,.265,.50},dark{.068,.116,.259};
 V bg=mix(blue,dark,sc(.22f,.96f,h));
 bg=mix(bg,violet,expf(-h*h*10)*(.41f+.59f*mu));
 bg=mix(bg,V{1,.46,.37},expf(-h*h*31)*(.3f+.7f*mu*mu));
 bg=mix(bg,V{1,.814,.52},expf(-h*h*125)*powf(mu,7));
 bg=bg+gold*(.42f*expf(-8*angle)+.09f*expf(-2*angle)+.82f*expf(-30*angle));
 // A separate wind-sheared sheet of high translucent cirrus.
 V cir=d*(1.7f/(h+.07f));
 float streak=fractal(V{cir.x*.24f,cir.y*1.31f,cir.z}+V{2,8,14});
 bg=mix(bg,mix(V{1,.48,.4},V{.46,.50,.67},sc(.11,.78,h)),sc(.03,.69,streak)*.32f);
 bg=bg+V{2,1.8,1.4}*sc(.006f,.004f,angle);
 if(h<.034f)return bg;
 // Front-to-back single scattering with three effective extinction lengths
 // to give some fill light to the shadowed sides of dense clouds.
 float start=.97f/h,end=min(27.f,4.2f/h);
 V c{0,0,0};
 float tr=1,dr=.013f+start*.002f;
 float jitter=tab[seed&65535]*.5+.5;
 for(float t=start+jitter*dr;t<end && tr>.008f;t+=dr){
   V p=d*t;
   float den=shape(p); if(!den)continue;
   float alpha=1-expf(-dr*den*14);
   float op=optical(p);
   float g=.4f+1.15f*powf(mu,9)+.83f*expf(-angle*8);
   float di=g*(.5f*expf(-op*10)+.35f*expf(-op*3.1f)+.19f*expf(-op));
   float height=sc(1.11f,3.12f,p.z);
   V bounce=mix(V{.213,.165,.303},V{.355,.347,.547},height);
   V col=bounce*(1-.29f*den)+mix(V{1,.315,.134},V{1,.55,.3},expf(-op*5))*di;
   float haze=1-expf(-max(0.f,t-1.9f)*(.042f+.015f*mu));
   col=mix(col,bg,haze);
   c=c+col*(alpha*tr);
   tr*=1-alpha;
 }
 return c+bg*tr;
}
int main(int ac,char **av){
 int w=ac>1?atoi(av[1]):4096,h=w/4;
 uint32_t state=5344;
 for(int i=0;i<65536;i++){state=state*1664525+1013904223;tab[i]=state/2147483648.f-1;}
 tab[65536]=tab[0];
 vector<unsigned char> data(w*h*3);
 #pragma omp parallel for schedule(dynamic,1)
 for(int j=0;j<h;j++){
  float alt=(h-.5f-j)*pi/(2*h);
  for(int i=0;i<w;i++){
   float az=(i+.5f-w*.5f)*2*pi/w;
   V d{cos(alt)*sin(az),cos(alt)*cos(az),sin(alt)};
   V c=sky(d,1519*i+391*j);
   int id=(i+j*w)*3;
   auto map=[&](float a){return (unsigned char)(255*sat(a+.002f*tab[id&65535])+.5f);};
   data[id]=map(c.x);data[id+1]=map(c.y);data[id+2]=map(c.z);
  }
 }
 fwrite(data.data(),1,data.size(),stdout);
}
