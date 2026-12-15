// Cast iron lids with raised cherry-blossom rosettes and a notched outer ring.
export function manholes({T,scene,center,mat}){
 const c=document.createElement('canvas')
 c.width=c.height=768
 const p=c.getContext('2d')
 p.translate(384,384)
 p.fillStyle='#564f4d';p.fillRect(-384,-384,768,768)
 function ring(x,y,r,w,color){
   p.lineWidth=w;p.strokeStyle=color;p.beginPath();p.arc(x,y,r,0,Math.PI*2);p.stroke()
 }
 function relief(x,y,r,width){
  ring(x,y+3,r,width+6,'#231f1f')
  ring(x,y-2,r,width+3,'#a8a29b')
  ring(x,y,r,width,'#625e59')
 }
 for(let i=0;i<5;i++)relief(0,0,[49,269,318,343,369][i],i===4?19:8)
 for(let y=-5;y<=5;y++)for(let x=-4;x<=4;x++){
   const a=(x+(y%2)*.5)*61,b=y*53
   if(Math.hypot(a,b)>248||Math.hypot(a,b)<60)continue
   relief(a,b,18,5)
   for(let k=0;k<6;k++){
    let t=k*Math.PI/3
    p.fillStyle='#83807a';p.fillRect(a+Math.cos(t)*24-3,b+Math.sin(t)*24-3,6,6)
   }
 }
 for(let i=0;i<64;i++){
  p.rotate(Math.PI/32)
  if(i%32<2){p.fillStyle='#161415';p.fillRect(277,-16,35,39)}
  else if(i%32<26) {p.fillStyle='#88827f';p.fillRect(278,-8,31,16)}
 }
 p.fillStyle='#c4bdb5';p.font='bold 34px "Noto Sans CJK JP",sans-serif';p.textAlign='center'
 p.fillText('汚 水',0,12)
 let seed=44
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 for(let i=0;i<54000;i++){
  p.fillStyle=i%2?'#160f0d47':'#ecdfcf29'
  p.fillRect(rand()*768-384,rand()*768-384,rand()*5,rand()*3)
 }
 const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8
 const iron=new T.MeshStandardMaterial({map:texture,roughness:.27})
 for(const [d,x] of [[4.34,1.03],[13.4,-.87],[26.7,-1.12],[37,.3],[44,1.08],[-4,-.35]]){
   for(const [r,y,m] of [[.375,.001,mat(0x1c1c21)],[.359,.003,iron]]){
     const mesh=new T.Mesh(new T.CircleGeometry(r,56),m)
     mesh.position.set(center(d)+x,y,-d);mesh.rotation.x=-Math.PI/2;scene.add(mesh)
   }
 }
}
