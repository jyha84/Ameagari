import * as T from 'three'

// Narrow timber canopies. The outer drip lip projects over the open gutter.
export function canopy(c,lot,gap,h){
 const {box,rod,mat}=c
 const beam=mat(0x564138,'wood'),cap=mat(0x465054,null,.46),trim=mat(0x312826)
 {
   const {g,i,s,w}=lot
   if(!(s>0?[-1,0,2,4,5]:[0,1,3,5]).includes(i))return
   const index=(i+2)*2+(s===1?1:0),gate=-w*.21
   const a=gap+.365
   const y=2.34+(index%3)*.067
   for(const sign of [-1,1]){
     const x=gate+sign*(gap+.15)
     box(g,beam,x,(h+y)/2,-.229,.126,y-h+.18,.111)
     box(g,beam,x,y-.045,.286,.109,.103,1.40)
     rod(g,beam,[x,y-.43,-.218],[x,y-.09,.49],.054,4)
   }
   const width=2*a+.15
   box(g,beam,gate,y+.014,.01,width,.127,.15)
   box(g,beam,gate,y+.02,.906,width,.099,.11)
   box(g,cap,gate,y+.169,.338,width+.102,.074,1.51,.165)
   box(g,trim,gate,y+.015,1.082,width+.11,.074,.054)
   for(let k=0;k<=10;k++){
     const x=gate+(k/10-.5)*(width+.074)
     box(g,cap,x,y+.215,.338,.027,.027,1.51,.165)
   }
   for(let k=0;k<2;k++){
     const x=gate+(k?-.74:.79)*a
     c.drip(g,x,y-.023,1.095,'eave')
   }
 }
}

// A static, feathered depression map keeps recurrent impacts in little pools.
// Existing road noise breaks up the waterline. No animated mask or texture upload.
export function poolMap(sources){
 const w=384,h=2048,data=new Uint8Array(w*h)
 for(const {p,kind} of sources){
   if(kind==='porch')continue
   const u=(p.x+4)*32,v=(p.z+52)*32
   for(let y=Math.max(0,Math.floor(v-24));y<Math.min(h,v+25);y++)
   for(let x=Math.max(0,Math.floor(u-21));x<Math.min(w,u+22);x++){
     const dx=(x+.5-u)/32,dz=(y+.5-v)/32
     const r=Math.hypot(dx+.1*dz,dz*.83)
     data[y*w+x]=Math.max(data[y*w+x],Math.round(255*(1-T.MathUtils.smoothstep(r,.18,.58))))
   }
 }
 const tex=new T.DataTexture(data,w,h,T.RedFormat)
 tex.minFilter=tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 return tex
}

export const fallTime=h=>Math.sqrt(2*h/9.81)
export function sampleDrop(source,time){
 const {p,kind,offset,period}=source
 const floor=kind==='porch'?.14:0
 const h=p.y-floor,fall=fallTime(h)
 const cycle=((time+offset)%period+period)%period
 const age=cycle-fall
 return {age,y:floor+Math.max(0,h-4.905*cycle*cycle),speed:9.81*cycle}
}
export function drips(sources,hdr,res){
 const overlay=new T.WebGLRenderTarget(2,2,{depthBuffer:false})
 const scene=new T.Scene()
 const depth={value:hdr.depthTexture},size={value:res}
 const plane=new T.PlaneGeometry(1,1)
 const common=`
 uniform sampler2D depth;
 uniform vec2 size;
 varying vec2 v;
 void clipHidden(){
   float d=texture2D(depth,gl_FragCoord.xy/size).r;
   if(gl_FragCoord.z>d+.000002)discard;
 }`
 // The radial derivative of a damped wave packet, in camera-oriented axes.
 // RG stores its slope, B the splash highlight and A the layer opacity.
 const ring=(source)=>{
   const material=new T.ShaderMaterial({
     depthWrite:false,depthTest:false,uniforms:{depth,size,age:{value:0}},
     vertexShader:`varying vec2 v;
       void main(){
        v=position.xy*1.44;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
       }`,
     fragmentShader:common+`
      uniform float age;
      void main(){
        // The road coverage in the HDR alpha channel occludes the ring.
        float r=length(v),w=.056+.021*age;
        float q=(r-.39*age)/w;
        if(q>1.15||q< -3.1)discard;
        float fade=(1.-smoothstep(.42,1.66,age))*smoothstep(.0,.044,age);
        float phase=6.283185*(q+.055*q*q);
        float wave=cos(phase)*exp(-1.07*(q+.53)*(q+.53))*fade;
        wave*=1.-smoothstep(.48,1.1,q);
        wave*=1.-smoothstep(.35,.93,fwidth(q));
        vec3 orient=mat3(viewMatrix)*vec3(v.x,0.,-v.y);
        vec2 n=vec2(orient.x,orient.z)/max(.005,r);
        float flash=exp(-abs(q)*4.)*fade*.019*(1.-smoothstep(.09,.65,age));
        gl_FragColor=vec4(.5+.49*wave*n,flash,1.);
      }`
   })
   const m=new T.Mesh(plane,material)
   m.scale.setScalar(1.44);m.rotation.x=-Math.PI/2;m.position.copy(source.p);m.position.y=.002
   m.frustumCulled=false;scene.add(m)
   return m
 }
 // Narrow wet glints with velocity-dependent shutter streaks. The fragment
 // depth test also hides drops behind walls when the background is cached.
 const spriteMat=new T.ShaderMaterial({
   depthTest:false,depthWrite:false,transparent:true,blending:T.CustomBlending,
   blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
   uniforms:{depth,size},
   vertexShader:`
    varying vec2 v;varying float brightness;
    uniform vec2 size;
    void main(){
      v=position.xy*2.;
      vec4 c=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
      float unit=-2.*c.z/(size.y*projectionMatrix[1][1]);
      vec2 span=vec2(instanceMatrix[0].x,instanceMatrix[1].y);
      brightness=instanceMatrix[2].z*min(1.,span.x/max(.00001,unit*1.45));
      c.xy+=position.xy*max(span,unit*vec2(2.3,2.));
      gl_Position=projectionMatrix*c;
    }`,
   fragmentShader:common+`
    varying float brightness;
    void main(){
     clipHidden();
     float shine=exp(-4.*v.x*v.x-2.5*(v.y+.24)*(v.y+.24))*(1.-smoothstep(.76,1.,abs(v.y)));
     gl_FragColor=vec4(0.,0.,brightness*shine,1.);
    }`
 })
 const sprites=new T.InstancedMesh(plane,spriteMat,sources.length*8)
 sprites.frustumCulled=false;sprites.instanceMatrix.setUsage(T.DynamicDrawUsage)
 const M=new T.Matrix4()
 function point(x,y,z,width,height,intensity){
   M.makeScale(width,height,intensity);M.setPosition(x,y,z)
   sprites.setMatrixAt(sprites.count++,M)
 }
 scene.add(sprites)
 const rings=sources.map(src=>src.kind==='porch'?null:ring(src))
 return {texture:overlay.texture,render(renderer,camera,time){
    overlay.setSize(res.x,res.y)
    sprites.count=0
    for(let j=0;j<sources.length;j++){
      const src=sources[j],{p,kind}=src,m=rings[j]
      if(m)m.visible=false
      if(Math.abs(camera.position.z-p.z)>13)continue
      const {age,y,speed}=sampleDrop(src,time)
      if(age<0)point(p.x,y,p.z,.014,.017+.009*speed,.57)
      else if(m&&age<1.66){
        m.visible=true;m.material.uniforms.age.value=age
        if(age<.22)for(let s=0;s<7;s++){
          const angle=s*2.4+j,vy=.51+.55*Math.abs(Math.sin(angle*3.2)),dy=vy*age-4.905*age*age
          if(dy<=0)continue
          const r=(.23+.1*(s%3))*age
          point(p.x+Math.cos(angle)*r,dy,p.z+Math.sin(angle)*r,.011,.015,.77*(1.-age/.22))
        }
      }
    }
    sprites.instanceMatrix.needsUpdate=true
    const alpha=renderer.getClearAlpha()
    renderer.setClearAlpha(0);renderer.setRenderTarget(overlay);renderer.render(scene,camera)
    renderer.setClearAlpha(alpha)
 }}
}
