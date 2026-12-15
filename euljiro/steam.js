// Thin plumes above tabletop grills, composited into the dynamic droplet pass.
// Keep the expensive static street and reflection caches intact while standing still.
import * as T from 'three'
export function kitchen(plumes,hdr,res){
 const layer=new T.Scene()
 const shader=new T.ShaderMaterial({
   uniforms:{clock:{value:0},depth:{value:hdr.depthTexture},res:{value:res}},
   transparent:true,depthTest:false,depthWrite:false,blending:T.CustomBlending,
   blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
   vertexShader:`varying vec2 st;varying float seed;
     void main(){
       st=uv;seed=instanceMatrix[3].z;
       vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
       p.xy+=vec2(position.x*.86,(position.y+.5)*.91);
       gl_Position=projectionMatrix*p;
     }`,
   fragmentShader:`varying vec2 st;varying float seed;
   uniform float clock;uniform sampler2D depth;uniform vec2 res;
   float hash(vec2 a){a=fract(a*vec2(.103,.131));a+=dot(a,a.yx+17.83);return fract((a.x+a.y)*a.y);}
   float fog(vec2 p){vec2 f=fract(p),i=floor(p);f=f*f*(3.-f*2.);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
   void main(){
    if(gl_FragCoord.z>texture2D(depth,gl_FragCoord.xy/res).r+.000001)discard;
    float t=clock+seed,y=st.y;
    float x=st.x-.5-.13*y*sin(t*1.4-5.*y)-.09*y;
    vec2 p=vec2(x*6.+seed,y*3.-1.08*t);
    float a=.5*fog(p)+.32*fog(p*2.3)+.18*fog(p*4.5);
    x+=.14*(a-.5);
    float d=x/(.105+y*.27);
    float density=smoothstep(.23,.81,a)*exp(-d*d*2.)*(1.-smoothstep(.18,1.,y))*smoothstep(.0,.16,y);
    gl_FragColor=vec4(0.,0.,.135*density,0.);
   }`
 })
 const sprites=new T.InstancedMesh(new T.PlaneGeometry(1,1),shader,plumes.length)
 sprites.frustumCulled=false;layer.add(sprites)
 const m=new T.Matrix4()
 return (renderer,cam,time,target)=>{
   sprites.count=0
   for(const p of plumes)if(p.distanceToSquared(cam.position)<196)sprites.setMatrixAt(sprites.count++,m.makeTranslation(p.x,p.y,p.z))
   if(!sprites.count)return
   sprites.instanceMatrix.needsUpdate=true;shader.uniforms.clock.value=time
   const clear=renderer.autoClear
   renderer.autoClear=false;renderer.setRenderTarget(target);renderer.render(layer,cam);renderer.autoClear=clear
 }
}
