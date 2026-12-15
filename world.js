import * as T from 'three'
import {houses} from './houses.js'
import {gardens} from './gardens.js'
import {utilities} from './utilities.js'
import {fences} from './fences.js'
import {manholes} from './street.js'
import {bake} from './gi.js'
import {surface} from './surface.js'

export const center=d=>2.65*Math.sin((d-16)*.084)+2.58
export const vec=(...p)=>new T.Vector3(...p)
export async function textures(){
 const loader=new T.TextureLoader(), tex={}
 await Promise.all(['sky',...['asphalt','concrete','wood','tile','stucco'].flatMap(x=>[x,x+'_n',x+'_r'])].map(async key=>{
 const t=await loader.loadAsync(window.inline?.['assets/'+key+'.jpg']||'assets/'+key+'.jpg')
 if(!key.includes('_')) t.colorSpace=T.SRGBColorSpace
 t.wrapS=T.RepeatWrapping
 if(key!=='sky') {t.wrapT=T.RepeatWrapping;t.anisotropy=4}
 tex[key]=t
 }))
 return tex
}

export function world(tex,scene){
 const raw=new T.Scene(), lights=[], lots=[], cache=new Map()
 const unit=new T.BoxGeometry(), axes=vec(0,1,0)
 function mat(col,name=null,roughness=1,emissive=0,intensity=1){
  const key=[col,name,roughness,emissive,intensity].join()
  if(!cache.has(key)){
   const m=new T.MeshStandardMaterial({color:col,map:tex[name]||null,roughness,emissive,emissiveIntensity:intensity})
   m.userData.name=name
   cache.set(key,m)
  }
  return cache.get(key)
 }
 function box(g,m,x,y,z,w,h,l,rx=0,ry=0,rz=0){
  const b=new T.Mesh(unit,m)
  b.scale.set(w,h,l);b.position.set(x,y,z);b.rotation.set(rx,ry,rz)
  g.add(b);return b
 }
 function rod(g,m,a,b,r,n=8,top=r){
  const dir=vec(...b).sub(vec(...a)), len=dir.length(), key='rod'+n+'_'+(top/r)
  if(!cache.has(key)) cache.set(key,new T.CylinderGeometry(top/r,1,1,n))
  const mesh=new T.Mesh(cache.get(key),m)
  mesh.position.copy(vec(...a)).lerp(vec(...b),.5);mesh.scale.set(r,len,r)
  mesh.quaternion.setFromUnitVectors(axes,dir.normalize());g.add(mesh);return mesh
 }
 function light(g,x,y,z,hex,power,range,kind='window'){
  lights.push({p:g.localToWorld(vec(x,y,z)),col:new T.Color(hex),power,range,kind})
 }
 for(const s of [-1,1]){
  const widths=s===1?[9.1,8.4,9.4,10,8.3,9.2,10.1,8.6,9.7,9.8]:[8.9,9.3,8.6,9.1,10.1,8.7,9.8,10.3,8.8,9.2]
  let a=(s===1?5:2)-widths[2]/2-widths[0]-widths[1]
  for(let i=-2;i<=7;i++){
    let b=a+widths[i+2],dx=center(b)-center(a),g=new T.Group(),d=(a+b)*.5
    g.position.set((center(a)+center(b))*.5+s*2.63,0,-d)
    g.rotation.y=-s*Math.PI*.5-Math.atan2(dx,b-a)
    raw.add(g);g.updateMatrixWorld()
    lots.push({g,i,s,d,w:Math.hypot(dx,b-a),near:i>=-1&&i<=4})
    a=b
  }
 }
 const sources=[]
 function drip(g,x,y,z,kind){
   const p=g.localToWorld(vec(x,y,z))
   const id=sources.length
   const period=(kind==='porch'?3.7:kind==='wire'?2.64:2.26)+.73*(1+Math.sin(id*19.33))
   const offset=period*((.59+id*.618034)%1)
   sources.push({p,kind,period,offset})
 }
 const c={T,scene:raw,box,rod,light,mat,lots,center,drip}
 houses(c);fences(c);gardens(c);utilities(c);manholes(c)
 // The lane terminates at offset rows of increasingly hazy buildings.
 for(let i=0;i<68;i++){
   const d=i<34?79:-27,x=(i%17-8)*4.3, h=5.2+Math.pow(Math.sin(i*4.34),8)*8
   const z=-d+(i%34>=17?Math.sign(-d)*8:0)
   box(raw,mat(0x878797),x,h/2,z,4.25,h,5)
   box(raw,mat(0x373440),x,h,z,4.5,.28,5.3)
   for(let a=-1;a<=1;a++)for(let j=1;j<h-1;j+=2.5)
     box(raw,mat(0x463848,null,1,(i+j*4+a)%6===2?0xffb878:0),x+a*1.3,j,z+Math.sign(d)*2.54,.72,1,.12)
 }
 raw.updateMatrixWorld(true)
 const gi=bake(T,raw,lights)
 const batches=new Map(),v=vec(),n=vec(),norm=new T.Matrix3(),zero=new T.Color(0)
 raw.traverse(o=>{
  if(!o.isMesh)return
  const m=o.material,geo=o.geometry
  const key=[m.userData.finish,m.map?.id,m.side,m.alphaTest,m.transparent,m.isMeshBasicMaterial].join('/')
  if(!batches.has(key))batches.set(key,{m,list:[],vc:0,ic:0})
  const b=batches.get(key)
  b.vc+=geo.attributes.position.count;b.ic+=geo.index?.count||geo.attributes.position.count;b.list.push(o)
 })
 let tris=0
 for(const {m,list,vc,ic} of batches.values()){
   const geo=new T.BufferGeometry(), idx=new Uint32Array(ic)
   const attr=(name,size)=>{const a=new T.BufferAttribute(new Float32Array(vc*size),size);geo.setAttribute(name,a);return a}
   const pos=attr('position',3),nor=attr('normal',3),uv=attr('uv',2),base=attr('dye',3),info=attr('coat',4)
   let start=0,j=0
   for(const o of list){
     const a=o.geometry.attributes,ix=o.geometry.index,ma=o.material,name=ma.userData.name
     const count=a.position.count,col=ma.color,em=ma.emissive||zero,glow=ma.emissiveIntensity||0
     norm.getNormalMatrix(o.matrixWorld)
     const f=name==='wood'?2:3
     for(let k=0;k<count;k++){
       const i=k+start
       v.fromBufferAttribute(a.position,k).applyMatrix4(o.matrixWorld)
       if(a.normal)n.fromBufferAttribute(a.normal,k).applyNormalMatrix(norm)
       else n.set(0,1,0)
       pos.setXYZ(i,v.x,v.y,v.z);nor.setXYZ(i,n.x,n.y,n.z)
       if(name&&o.geometry===unit){
          const side=Math.abs(n.x)>.58
          uv.setXY(i,(side?v.z:v.x)/f,(Math.abs(n.y)>.6?v.z:v.y)/f)
       }else if(a.uv)uv.setXY(i,a.uv.getX(k),a.uv.getY(k))
       const C=ma.vertexColors&&a.color
       base.setXYZ(i,col.r*(C?C.getX(k):1),col.g*(C?C.getY(k):1),col.b*(C?C.getZ(k):1))
       info.setXYZW(i,em.r*glow,em.g*glow,em.b*glow,ma.roughness||.8)
     }
     for(let k=0;k<(ix?.count||count);k++)idx[j++]=start+(ix?ix.getX(k):k)
     start+=count
   }
   geo.setIndex(new T.BufferAttribute(idx,1))
   const mesh=new T.Mesh(geo,surface(T,m,gi,tex))
   mesh.userData.finish=m.userData.finish;scene.add(mesh);tris+=ic/3
 }
 console.log('batches',batches.size,'triangles',tris,'lights',lights.length)
 return {gi,lights,sources}
}
