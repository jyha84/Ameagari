import {drips,poolMap} from './drops.js'
import {gallery} from './fallback.js'
import * as T from 'three'
import {textures,world,center,vec} from './world.js'
import {road,sky} from './surface.js'
import {film} from './film.js'
import {controls} from './camera.js'
const $=id=>document.getElementById(id)
import {ambience} from './sound.js'
const audio=ambience()
const fail=gallery
async function init(){
 const canvas=$('view')
 const context=canvas.getContext('webgl2',{alpha:false,powerPreference:'high-performance'})
 if(!context){gallery('WebGL 2 unavailable');return}
 const renderer=new T.WebGLRenderer({canvas,context,antialias:false,powerPreference:'high-performance',alpha:false})
 renderer.debug.onShaderError=(gl,program,vs,fs)=>{throw new Error(gl.getShaderInfoLog(vs)+gl.getShaderInfoLog(fs))}
 const half=renderer.extensions.has('EXT_color_buffer_float')
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(68,1,.05,130),mirrorCam=cam.clone(),res=new T.Vector2()
 const rt={type:half?T.HalfFloatType:T.UnsignedByteType,minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true}
 const mirror=new T.WebGLRenderTarget(2,2,rt),hdr=new T.WebGLRenderTarget(2,2,{...rt,depthTexture:new T.DepthTexture(2,2)})
 const tex=await textures()
 $('step').textContent='골목의 간접광을 계산하고 있습니다'
 await new Promise(f=>setTimeout(f,30))
 const {gi,lights,sources}=world(tex,scene)
 const water=drips(sources,hdr,res)
 const pavement=road(T,gi,tex,mirror,res,center,poolMap(sources))
 scene.add(sky(T,tex))
 // Capture the actual facades and sky for reflections on the parked car.
 const env=new T.WebGLCubeRenderTarget(192,rt)
 const capture=new T.CubeCamera(1.86,110,env)
 capture.position.set(center(22)+.62,1.1,-22)
 for(const m of scene.children)if(m.userData.finish)m.visible=false
 const ground=new T.Mesh(new T.PlaneGeometry(150,150),new T.MeshBasicMaterial({color:0x24212c}))
 ground.rotation.x=-Math.PI/2;scene.add(ground)
 capture.update(renderer,scene);gi.environment.value=env.texture
 scene.remove(ground);ground.geometry.dispose();ground.material.dispose()
 for(const m of scene.children)m.visible=true
 scene.add(pavement)
 addHalos(scene,lights)
 const update=controls(cam,canvas),composite=film(renderer,hdr,res,water.texture,mirror.texture)
 let grade=matchMedia('(pointer:coarse)').matches?0:1,dirty=true
 if(grade===0)$('quality').textContent='저전력'
 function resize(){
   const w=innerWidth,h=innerHeight,p=Math.min(Math.max(grade===2?1.5:1,devicePixelRatio),Math.sqrt([390000,1320000,3200000][grade]/(w*h)))
   renderer.setSize(Math.round(w*p),Math.round(h*p),false)
   renderer.getDrawingBufferSize(res)
   cam.aspect=w/h;cam.fov=w/h<1?83:66;cam.updateProjectionMatrix()
   const samples=grade===0?0:Math.min(grade===1?2:4,renderer.capabilities.maxSamples)
   if(hdr.samples!==samples){hdr.dispose();hdr.samples=samples}
   hdr.setSize(res.x,res.y);mirror.setSize(Math.round(res.x*.62),Math.round(res.y*.62))
   dirty=true
 }
 resize();window.onresize=resize
 $('quality').onclick=()=>{grade=(grade+1)%3;$('quality').textContent=['저전력','표준','고화질'][grade];resize()}
 const dir=vec(),up=vec()
 let previous=performance.now(),sample=-1,rendered=-1,elapsed=0,prev=new T.Matrix4()
 function draw(ms){
  const dt=Math.min(.14,(ms-previous)/1000),time=ms/1000;previous=ms
  const moved=update(dt,time)
  elapsed+=dt
  cam.updateMatrixWorld()
  audio(cam,sources,elapsed,dt)
  const changed=dirty||moved||!prev.equals(cam.matrixWorld)
  if(changed){
   prev.copy(cam.matrixWorld)
   mirrorCam.projectionMatrix.copy(cam.projectionMatrix)
   mirrorCam.position.copy(cam.position);mirrorCam.position.y*=-1
   cam.getWorldDirection(dir);dir.y*=-1
   up.set(0,1,0).applyQuaternion(cam.quaternion);up.y*=-1
   mirrorCam.up.copy(up).negate()
   mirrorCam.lookAt(dir.add(mirrorCam.position))
   pavement.visible=false;renderer.setRenderTarget(mirror);renderer.render(scene,mirrorCam)
   pavement.visible=true;renderer.setRenderTarget(hdr);renderer.render(scene,cam)
   dirty=false
  }
  if(changed||time-rendered>1/(grade===0?25:60)-.001){
    water.render(renderer,cam,elapsed)
    const measure=time-sample>.34&&changed
    composite(time,Math.min(.14,time-rendered),measure)
    rendered=time
    if(measure)sample=time
  }
  $('loader').style.display='none'
  requestAnimationFrame(draw)
 }
 requestAnimationFrame(function first(t){try{draw(t)}catch(e){fail(e)}})
}
init().catch(fail)

function addHalos(scene,lights){
 const data=document.createElement('canvas');data.width=data.height=128
 const ctx=data.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64)
 for(const [x,a] of [[0,1],[.09,.55],[.18,.26],[.31,.133],[.59,.037],[1,0]])g.addColorStop(x,'rgba(255,255,255,'+a+')')
 ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
 const t=new T.CanvasTexture(data)
 for(const {kind,p,col} of lights){
   if(kind==='window')continue
   const head=kind==='head',size=head?1.56:kind==='street'?2.05:.68
   const mat=new T.SpriteMaterial({map:t,color:col.clone().multiplyScalar(head?.98:.82),depthWrite:false,blending:T.AdditiveBlending})
   const h=new T.Sprite(mat);h.position.copy(p);h.position.y+=head?0:.06
   h.scale.set(size,size,1);scene.add(h)
 }
}
