// Diffuse light propagation volume. Each cell covers a quarter metre.
// Alpha stores a skylight visibility estimate. RGB is indirect irradiance.
export function bake(T,raw,lights){
 const W=96,H=44,D=384,S=W*H,N=S*D
 const sky=new Float32Array(N),solid=new Uint8Array(N)
 const bound=new T.Box3(),size=new T.Vector3()
 const clamp=(v,to)=>Math.min(to,Math.max(0,Math.floor(v)))
 raw.traverse(o=>{
   if(!o.isMesh||!o.geometry.isBoxGeometry&&o.geometry.type!=='BoxGeometry')return
   if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
   bound.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);bound.getSize(size)
   if(size.x*size.y*size.z<.029||size.y<.09)return
   const a=bound.min,b=bound.max
   const x0=clamp(4*a.x+36,W-1),x1=clamp(4*b.x+36,W-1)
   const y0=clamp(4*a.y+1,H-1),y1=clamp(4*b.y+1,H-1)
   const k=o.material.color,albedo=Math.floor(60+130*(.21*k.r+.72*k.g+.07*k.b))
   for(let z=clamp(-4*b.z+96,D-1);z<=clamp(-4*a.z+96,D-1);z++)
   for(let y=y0;y<=y1;y++)solid.fill(albedo,z*S+y*W+x0,z*S+y*W+x1+1)
 })
 for(let z=0;z<D;z++)solid.fill(76,z*S,z*S+W)
 sky.fill(1)
 for(let y=H-2;y>=0;y--)for(let z=1;z<D-1;z++)for(let x=1;x<W-1;x++){
    const i=z*S+y*W+x,t=i+W
    sky[i]=solid[i]?0:.24*sky[t]+.19*(sky[t+1]+sky[t-1]+sky[t-S]+sky[t+S])
 }
 const color=new Float32Array(3*N)
 // Inject flux into the first surface hit on each source-to-voxel ray.
 for(const {p,col,power,range,kind} of lights){
    const u=p.x*4+36,v=p.y*4+1,w=-p.z*4+96,R=range*4
    for(let z=clamp(w-R,D-1);z<=clamp(w+R,D-1);z++)
    for(let y=clamp(v-R,H-1);y<=clamp(v+R,H-1);y++)
    for(let x=clamp(u-R,W-1);x<=clamp(u+R,W-1);x++){
      const i=z*S+y*W+x
      if(!solid[i])continue
      let dx=x+.5-u,dy=y+.5-v,dz=z+.5-w,r2=dx*dx+dy*dy+dz*dz
      if(r2>R*R||kind==='head'&&dz>0)continue
      const r=Math.sqrt(r2),step=1/Math.max(1,r)
      let occ=false
      for(let h=1.3*step;h<1-.6*step;h+=step)
        if(solid[Math.floor(u+dx*h)+W*Math.floor(v+dy*h)+S*Math.floor(w+dz*h)]){occ=true;break}
      if(occ)continue
      const flux=power*(solid[i]/255)*Math.pow(1-r2/(R*R),2)/(1+r2/16)*.68
      color[3*i]+=col.r*flux;color[3*i+1]+=col.g*flux;color[3*i+2]+=col.b*flux
    }
 }
 // Conservative local diffusion in free space. Surface sources remain fixed.
 let a=color,b=a.slice()
 const relevant=[]
 for(let i=S+W;i<N-S-W;i++)if(!solid[i]&&i%S<30*W)relevant.push(i)
 const cells=Uint32Array.from(relevant)
 for(let n=0;n<10;n++){
   for(let j=0;j<cells.length;j++){
    let i=cells[j]*3
    for(let k=0;k<3;k++,i++)b[i]=.149*(a[i-3]+a[i+3]+a[i-3*W]+a[i+3*W]+a[i-3*S]+a[i+3*S])
   }
   let t=a;a=b;b=t
 }
 const data=new Uint8Array(N*4)
 for(let i=0;i<N;i++){
   for(let k=0;k<3;k++)data[4*i+k]=Math.min(255,255*Math.sqrt(a[3*i+k]))
   data[4*i+3]=255*sky[i]
 }
 const volume=new T.Data3DTexture(data,W,H,D)
 volume.minFilter=volume.magFilter=T.LinearFilter;volume.needsUpdate=true
 // Nearest light list per 2 m section, encoded as paired HDR texels.
 const table=new Float32Array(48*24*4)
 for(let j=0;j<48;j++){
  let l=[...lights].sort((a,b)=>Math.abs(a.p.z+j*2-23)/a.range-Math.abs(b.p.z+j*2-23)/b.range)
  l.slice(0,12).forEach(({p,col,power,range,kind},k)=>{
   table.set([...p.toArray(),range,...col.toArray().map(v=>v*power),kind==='head'?2:kind==='street'?1:0],j*96+k*8)
  })
 }
 const lut=new T.DataTexture(table,24,48,T.RGBAFormat,T.FloatType)
 lut.needsUpdate=true
 return {environment:{value:null},vol:{value:volume},lut:{value:lut}}
}
