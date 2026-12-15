const common=`
precision highp sampler3D;
uniform sampler3D vol;
uniform sampler2D lut;
varying vec3 P,N;
varying vec2 st;

vec4 field(vec3 p){
 vec4 a=texture(vol,vec3(p.x+9.,p.y+.25,24.-p.z)/vec3(24.,11.,96.));
 return vec4(a.rgb*a.rgb,a.a);
}
vec3 aerial(vec3 rgb, vec3 v){
 float d=length(cameraPosition-P);
 float sun=pow(max(dot(-v,normalize(vec3(.07,.06,-1.))),0.),12.);
 vec3 haze=mix(vec3(.145,.188,.348),vec3(.855,.355,.235),sun);
 return mix(rgb,haze,1.-exp(-.0032*d-.000084*d*d));
}
vec3 direct(vec3 n,vec3 v,float gloss,out vec3 glints){
 vec3 diffuse=vec3(0.);
 glints=vec3(0.);
 int j=int(clamp(floor((24.-P.z)*.5),0.,47.));
 for(int k=0;k<12;k++){
   vec4 lp=texelFetch(lut,ivec2(k*2,j),0);
   vec3 l=lp.xyz-P;
   float r=dot(l,l);
   if(r>lp.w*lp.w)continue;
   vec4 e=texelFetch(lut,ivec2(k*2+1,j),0);
   float cut=max(0.,1.-r/(lp.w*lp.w));
   l*=inversesqrt(max(.0001,r));
   float cone=e.a>1.5?smoothstep(.55,.97,-l.z):e.a>.5?smoothstep(-.15,.62,l.y):1.;
   float nl=max(dot(n,l),0.);
   vec3 I=e.rgb*(cut*cut*cone/(r+.29));
   diffuse+=I*(nl*.35+.026);
   vec3 h=normalize(v+l);
   float shine=8.+gloss*gloss*155.;
   glints+=I*pow(max(0.,dot(n,h)),shine)*nl*(.011+gloss*.13);
   #ifdef ROAD
    vec3 delta=normalize(v.xzz*vec3(1.,0.,1.))+normalize(l.xzz*vec3(1.,0.,1.));
    float streak=exp(-dot(delta,delta)*(112.+gloss*528.)-abs(l.y-v.y)*3.);
    glints+=I*streak*(.25+gloss*2.3);
   #endif
 }
 return diffuse;
}
vec3 ambient(vec3 n,vec4 gi){
 float up=clamp(n.y*.55+.55,.1,1.);
 vec3 sky=mix(vec3(.064,.054,.079),vec3(.218,.30,.54),up);
 return sky*(.24+.76*gi.a)+vec3(1.,.39,.20)*max(0.,dot(n,normalize(vec3(.09,.22,-1.))))*.17*gi.a+gi.rgb*1.5;
}
`
const vertexShader=`
attribute vec3 dye;
attribute vec4 coat;
varying vec3 P,N,C;
varying vec4 E;
varying vec2 st;
void main(){
 P=position; N=normal; C=dye; E=coat; st=uv;
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`
export function surface(T,m,gi,tex){
 const name=m.userData.name
 return new T.ShaderMaterial({
  uniforms:{...gi,albedo:{value:m.map},norms:{value:tex[name+'_n']},rough:{value:tex[name+'_r']}},
  defines:{...(m.userData.finish?{[m.userData.finish]:1}:{}),...(m.map?{MAP:1}:{}),...(name?{NORMALS:1}:{}),...(m.isMeshBasicMaterial?{BASIC:1}:{}),...(m.alphaTest?{LEAF:1}:{}),...(m.transparent?{SHADOW:1}:{})},
  side:m.side,transparent:m.transparent,depthWrite:m.depthWrite,
  vertexShader,fragmentShader:common+`
  varying vec3 C;
  varying vec4 E;
  uniform sampler2D albedo,norms,rough; uniform samplerCube environment;
  void main(){
   vec3 base=C;
   #ifdef MAP
    vec4 px=texture2D(albedo,st);
    #ifdef LEAF
      if(px.a<.34)discard;
    #endif
    #ifdef SHADOW
      gl_FragColor=vec4(vec3(0.),px.a*.76);return;
    #endif
    base*=px.rgb;
   #endif
   vec3 v=normalize(cameraPosition-P);
   #ifdef BASIC
    vec3 col=base;
   #else
    vec3 n=normalize(N);
    float r=E.a;
    #ifdef NORMALS
     vec2 bump=texture2D(norms,st).rg*2.-1.;
     vec3 t=abs(n.x)>.58?vec3(0,0,1):vec3(1,0,0);
     vec3 b=abs(n.y)>.6?vec3(0,0,1):vec3(0,1,0);
     n=normalize(n+(t*bump.x+b*bump.y)*.64);
     r*=texture2D(rough,st).r;
     base*=1.2*mix(.62,1.,smoothstep(.0,.42,P.y));
    #endif
    vec4 gi=field(P+N*.29);
    vec3 hi;
    vec3 lighting=ambient(n,gi)+direct(n,v,1.-r,hi);
    #ifdef LEAF
     lighting+=vec3(.16,.15,.102)*gi.a;
    #endif
    float rim=pow(1.-max(0.,dot(n,v)),4.);
    vec3 col=base*lighting+hi+E.rgb+vec3(.1,.13,.2)*(.05+rim*.39)*gi.a*(1.-r);
    #if defined(Glass) || defined(Paint)
      vec3 ray=reflect(-v,n);
      vec3 reflection=textureLod(environment,ray,1.55).rgb;
      #ifdef Glass
       col=col*.52+reflection*(.24+.58*rim);
      #else
       col=col*.85+reflection*(.10+.45*rim);
      #endif
    #endif
   #endif
   gl_FragColor=vec4(aerial(col,v),1.);
  }`
 })
}

const noise=`
float hash(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
}
float value(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
`
export function road(T,gi,tex,reflection,res,center,basins){
 const geo=new T.PlaneGeometry(85,160).rotateX(-Math.PI/2).translate(0,0,-25)
 const mat=new T.ShaderMaterial({uniforms:{...gi,basins:{value:basins},res:{value:res},mirror:{value:reflection.texture},stone:{value:tex.asphalt},norms:{value:tex.asphalt_n},rough:{value:tex.asphalt_r},carX:{value:center(22)+.62}},defines:{ROAD:1},
 vertexShader,fragmentShader:common+noise+`
 uniform sampler2D stone,norms,rough,mirror,basins;
 uniform vec2 res;uniform float carX;
 void main(){
   vec2 p=P.xz,uv=p*.20;
   vec3 v=normalize(cameraPosition-P);
   float dist=length(cameraPosition-P);
   vec3 rock=texture2D(stone,uv).rgb;
   float grit=texture2D(rough,uv).r;
   vec2 slope=texture2D(norms,uv).rg*2.-1.;
   vec2 q=p*vec2(.79,.58);
   float dep=.57*value(q+.6)+.23*value(q*2.73)+.12*value(q*6.37)+.08*value(q*17.);
   dep+=.056*(value(p*vec2(14.,5.))-.5)+.033*(value(p*vec2(35.,18.))-.5);
   float basin=texture2D(basins,(p+vec2(4.,52.))/vec2(12.,64.)).r;
   dep=max(dep,.29+.33*basin+.14*(value(q*8.)-.5)+.06*(value(q*24.)-.5));
   float puddle=smoothstep(.496,.548,dep-grit*.036+rock.r*.12);
   float wet=smoothstep(.16,.54,dep+(1.-grit)*.17);
   float r=mix(grit*(1.-wet*.49),.043,puddle);
   vec2 b=slope*mix(.69,.021,puddle)+.007*(vec2(value(p*6.),value(p*9.))-.5);
   vec3 n=normalize(vec3(b.x,1.,-b.y));
   vec4 gi=field(P+vec3(0.,.39,0.));
   vec3 hi;
   vec3 illum=ambient(n,gi)+direct(n,v,1.-r,hi);
   vec2 screen=gl_FragCoord.xy/res;
   vec2 off=b*vec2(.14,.39)*min(1.,6./dist);
   vec2 coord=vec2(screen.x,1.-screen.y)+off;
   float mip=clamp(r*5.8+.2,0.,5.5);
   vec3 ref=textureLod(mirror,clamp(coord,.001,.999),mip).rgb;
   float F=.047+.953*pow(1.-clamp(dot(n,v),0.,1.),4.);
   float vis=mix(.18,.84,wet)+puddle*.16;
   // Worn white shoulder paint and wheel paths on the far stretch.
   float side=abs(p.x-2.58-2.65*sin((-p.y-16.)*.084));
   float line=(1.-smoothstep(.038,.049,abs(side-1.82)+slope.x*.039))*smoothstep(.048,.12,rock.g)*smoothstep(7.5,7.6,-p.y);
   float wheel=1.-smoothstep(.05,.25,abs(side-.77));
   vec3 color=(rock*(1.1-wet*.62-puddle*.26-.067*wheel)+line*vec3(.34,.31,.26))*illum+hi*(.15+wet*.79);
   color=mix(color,ref,clamp((F+.127*puddle)*vis,0.,.94));
   vec2 car=max(abs(p-vec2(carX,-22.))-vec2(.68,1.53),0.);
   color*=1.-.89*exp(-dot(car,car)*9.);
   gl_FragColor=vec4(mix(aerial(color,v),color,.69*vis),1.-puddle);
 }`})
 return new T.Mesh(geo,mat)
}

export function sky(T,tex){
 const m=new T.ShaderMaterial({depthWrite:false,side:T.BackSide,uniforms:{skyTex:{value:tex.sky}},
 vertexShader:`varying vec3 d;void main(){d=position;gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;}`,
 fragmentShader:`varying vec3 d;uniform sampler2D skyTex;
 void main(){
 vec3 v=normalize(d);
 vec2 uv=vec2(.5+atan(v.x,-v.z)/6.2831853,asin(clamp(v.y,0.,1.))*.63661977);
 uv.y*=.81+.45*smoothstep(.3,.95,uv.y);
 vec3 C=texture2D(skyTex,vec2(uv.x,min(uv.y,1.))).rgb;
 C*=mix(vec3(1.,.96,.95),vec3(.48,.72,1.13),smoothstep(.069,.37,uv.y));
 float s=distance(v,normalize(vec3(.06966,.05234,-.9962)));
 gl_FragColor=vec4(C*(1.17+1.95*pow(C.r,6.))+vec3(1.,.61,.30)*(.024/(s+.017)+10.*exp(-s*s*12500.)),1.);
 }`})
 const mesh=new T.Mesh(new T.BoxGeometry(2,2,2),m);mesh.frustumCulled=false;mesh.renderOrder=5;return mesh
}
