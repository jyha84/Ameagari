// A shared hand-lettered lightbox atlas. All text and prices are fictional.
export function signage(T){
 const canvas=document.createElement('canvas')
 const W=3072,H=3072
 canvas.width=W;canvas.height=H
 const p=canvas.getContext('2d'),texture=new T.CanvasTexture(canvas)
 texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8
 const material=new T.MeshBasicMaterial({map:texture})
 let row=0,x=0,max=0,seed=18
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const cache=new Map()
 function art(key,w,h,draw){
  if(cache.has(key))return cache.get(key)
  if(x+w+6>W){x=0;row+=max+6;max=0}
  if(row+h>H)throw Error('Sign atlas exceeded')
  p.save();p.translate(x,row)
  p.beginPath();p.rect(0,0,w,h);p.clip()
  const fill=(color,X,Y,a,b)=>{p.fillStyle=color;p.fillRect(X,Y,a,b)}
  const type=(str,X,Y,size,color,limit,serif=false,stroke=0)=>{
    p.font='900 '+size+'px '+(serif?'"Noto Serif CJK KR","Batang",serif':'"Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif')
    p.textAlign='center';p.textBaseline='middle';p.fillStyle=color
    if(stroke){p.lineWidth=stroke;p.strokeStyle=color;p.strokeText(str,X,Y,limit)}
    p.fillText(str,X,Y,limit)
  }
  draw(fill,type)
  const gr=p.createLinearGradient(0,0,w,h)
  gr.addColorStop(0,'#26172240');gr.addColorStop(.4,'#faffff06');gr.addColorStop(.92,'#1a102523')
  fill(gr,0,0,w,h)
  for(let i=0;i<w*h/80;i++)fill('#13080a18',rand()*w,rand()*h,rand()*2+.5,rand()*3)
  p.restore()
  const a=[(x+1)/W,1-(row+h-1)/H,(w-2)/W,(h-2)/H]
  cache.set(key,a);x+=w+6;max=Math.max(max,h)
  return a
 }
 function plane(g,a,X,Y,Z,w,h,ry=0,brightness=1){
   const geo=new T.PlaneGeometry(w,h),uv=geo.attributes.uv
   for(let j=0;j<4;j++)uv.setXY(j,a[0]+uv.getX(j)*a[2],a[1]+uv.getY(j)*a[3])
   const m=material.clone();m.color.setScalar(brightness)
   const mesh=new T.Mesh(geo,m);mesh.position.set(X,Y,Z);mesh.rotation.y=ry;g.add(mesh)
   return mesh
 }
 function horizontal(name,items,bg,fg,idx){
   return art('h'+name,640,106,(fill,type)=>{
     fill(bg,0,0,640,106)
     fill(fg,4,6,632,2);fill(fg,4,97,632,2)
     const wide=idx%3===1
     if(wide){
       type(name,320,49,79,fg,580,true,2)
     }else{
       fill(fg,21,20,62,65);type('본',52,36,24,bg,42);type('점',52,65,24,bg,42)
       type(name,276,48,71,fg,347,idx%3===0,2.5)
       type(items.split(' · ')[0],546,34,27,fg,140)
       type(items.split(' · ')[1],546,69,26,fg,140)
     }
   })
 }
 function vertical(name,bg,fg,idx){
   return art('v'+name,116,480,(fill,type)=>{
     const neon=idx%3===0&&fg!=='#fcffd4'
     fill(neon?'#130f1a':bg,0,0,116,480)
     p.shadowColor=fg;p.shadowBlur=neon?5:0
     for(let j of [5,108])fill(fg,j,5,3,470)
     for(let j of [5,472])fill(fg,5,j,106,3)
     let chars=[...name],step=393/chars.length
     chars.forEach((s,i)=>type(s,58,12+(i+.5)*step,Math.min(86,step*.94),fg,86,idx%2===0,3))
     p.shadowBlur=0;fill(fg,10,409,96,57);type(idx%2?'1F':'영업중',58,436,32,bg,87,false,1)
   })
 }
 function menu(items){
    return art('m'+items,168,236,(fill,type)=>{
      fill('#ffefc8',0,0,168,236);fill('#991c0e',4,4,160,43)
      type('차 림 표',84,23,25,'#fff2d9',140)
      const labels=items.split(' · ').concat(['계란말이','소 주','생맥주'])
      labels.forEach((s,i)=>{
        type(s,54,65+i*34,19,'#271519',90)
        type(['13,000','9,000','8,000','5,000','4,500'][i],132,65+i*34,17,'#9d240e',53)
        fill('#9d502f',8,82+i*34,152,1)
      })
    })
 }
 return {art,plane,horizontal,vertical,menu}
}
