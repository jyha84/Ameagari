import * as T from 'three'
export function film(renderer,hdr,res,drops,reflection){
 const U={drops:{value:drops},reflection:{value:reflection},frame:{value:hdr.texture},res:{value:res},depth:{value:hdr.depthTexture},clock:{value:0},gain:{value:1}}
 const cam=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const vs='varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}'
 const plane=new T.PlaneGeometry(2,2)
 const quad=fragmentShader=>new T.Mesh(plane,new T.ShaderMaterial({uniforms:U,depthTest:false,depthWrite:false,vertexShader:vs,fragmentShader}))
 const probe=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
 const meter=quad(`varying vec2 q;uniform sampler2D frame;
 void main(){
 float lum=0.;
 for(int j=0;j<5;j++)for(int i=0;i<5;i++){
 vec3 c=textureLod(frame,vec2(float(i),float(j))*.17+.16,4.).rgb;
 lum+=log(.008+dot(c,vec3(.24,.66,.1)));}
 gl_FragColor=vec4(clamp(.39*pow(.137/exp(lum*.04),.36),.25,.67),0.,0.,1.);
 }`)
 const post=quad(`
 uniform sampler2D frame,depth,drops,reflection;
 varying vec2 q;
 uniform float clock,gain;
 uniform vec2 res;
 float z(vec2 uv){return .05/(1.-texture2D(depth,uv).x*.9996153846);}
 float interleaved(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
 vec3 tone(vec3 v){return clamp((v*(2.51*v+.03))/(v*(2.43*v+.59)+.14),0.,1.);}
 void main(){
 vec2 p=q*2.-1.;
 float r=dot(p,p);
 vec2 uv=.5+.5*p*(1.-.031*r);
 float d=z(uv),ao=0.;
 vec2 dir=vec2(.707,.707);
 float noise=interleaved(gl_FragCoord.xy);
 for(int i=0;i<10;i++){
   vec2 ofs=dir*(.0015+.0021*float(i)+noise*.002)*min(1.,5./d);
   float h1=d-z(uv+ofs),h2=d-z(uv-ofs);
   ao+=max(0.,clamp(h1/(length(ofs)*d+.002),-1.,1.)+clamp(h2/(length(ofs)*d+.002),-1.,1.)-.18)*(1.-smoothstep(.16,.72,max(abs(h1),abs(h2))));
   dir=mat2(.3624,.932,-.932,.3624)*dir;
 }
 vec4 still=texture2D(frame,uv);
 vec4 fx=texture2D(drops,uv);
 vec3 C=still.rgb;
 float wet=1.-still.a;
 if(fx.a>.002&&wet>.01){
   vec2 tilt=(fx.rg-.5*fx.a)*2.;
   vec2 m=vec2(uv.x,1.-uv.y);
   vec2 delta=tilt*vec2(.022,-.044)*min(1.,4./d);
   vec3 reflected=textureLod(reflection,clamp(m+delta,.001,.999),.7).rgb;
   vec3 plainReflection=textureLod(reflection,m,.7).rgb;
   float grazing=clamp(1.-1.56/max(1.57,d),0.,1.);
   C=max(vec3(.0),C+wet*((.18+.75*pow(grazing,4.))*(reflected-plainReflection)+.062*tilt.y*reflected));
   C+=vec3(.011,.016,.026)*length(tilt)*wet;
 }
 C+=fx.b*(fx.a>.002?wet:1.)*mix(vec3(.83,.93,1.08),vec3(1.,.83,.62),smoothstep(.08,.4,C.r))*1.28;
 C*=1.-min(.49,ao*.073);
 vec3 glow=vec3(0.);
 for(int i=2;i<=6;i++){
   vec3 g=textureLod(frame,uv,float(i)).rgb;
   glow+=max(vec3(0.),g-.38)*.067;
 }
 C=(C+glow)*gain*(1.-r*.133);
 C=tone(C*vec3(1.025,1.,1.008));
 C=pow(C,vec3(.454545));
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy+clock,vec2(.06711056,.00583715))))-.5;
 C+=grain*(.029-.013*C.g);
 gl_FragColor=vec4(C,1.);
 }`)
 const pixel=new Uint8Array(4)
 let target=1,first=true,pending=false
 return (time,dt,measure)=>{
  if(measure&&!pending){
    renderer.setRenderTarget(probe);renderer.render(meter,cam)
    if(first){
      renderer.readRenderTargetPixels(probe,0,0,1,1,pixel)
      U.gain.value=target=pixel[0]/100;first=false
    }else{
      pending=true
      renderer.readRenderTargetPixelsAsync(probe,0,0,1,1,pixel)
        .then(()=>{target=pixel[0]/100}).catch(()=>{}).finally(()=>{pending=false})
    }
  }
  U.gain.value+=(target-U.gain.value)*(1-Math.exp(-dt*2.3))
  U.clock.value=time
  renderer.setRenderTarget(null);renderer.render(post,cam)
 }
}
