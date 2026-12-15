// Street-side hof tables, moulded stools and the remnants of a late supper.
// Positions are in metres relative to each shop front.
export function pocha(c){
 const {T,box,rod,mat,lots}=c,pi=Math.PI,tau=2*pi
 const steel=mat(0xa7a9ae,null,.21),al=mat(0xd5d6cf,null,.24),chrome=mat(0xe3e6ea,null,.13)
 const black=mat(0x282730,null,.54),iron=mat(0x414348,null,.46)
 const red=mat(0xe71c13,null,.24),blue=mat(0x1268c7,null,.29),cherry=mat(0xc01317,null,.32)
 const white=mat(0xf8f3d6,null,.3),glass=mat(0x128145,null,.095,0x0c5631,.072)
 const barley=mat(0xffab26,null,.15,0xff8400,.084),kimchi=mat(0xd7350e),leaf=mat(0x6e923e)
 const cache=new Map()
 let seed=10246
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function mesh(g,geometry,m,x,y,z){
   const p=new T.Mesh(geometry,m);p.position.set(x,y,z);g.add(p);return p
 }
 // Profiles travel from the underside up the outer wall, then inwards.
 function turn(g,m,x,y,z,profile,sides=12){
   const id=sides+';'+profile
   if(!cache.has(id))cache.set(id,new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),sides))
   return mesh(g,cache.get(id),m,x,y,z)
 }
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=96
 const pen=canvas.getContext('2d'),fade=pen.createRadialGradient(48,48,0,48,48,48)
 for(const [u,a] of [[0,.91],[.24,.78],[.5,.5],[.75,.14],[1,0]])fade.addColorStop(u,'rgba(0,0,0,'+a+')')
 pen.fillStyle=fade;pen.fillRect(0,0,96,96)
 const shade=new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false})
 const plane=new T.PlaneGeometry(1,1).rotateX(-pi/2)
 function shadow(g,x,z,d,y=.003){mesh(g,plane,shade,x,y,z).scale.set(d,1,d)}
 // One curved stool leg. A wide apron narrows to a rib at ground level.
 function legShape(){
   const pos=[],idx=[]
   const bands=[[.194,0,.21],[.189,.034,.19],[.166,.273,.15],[.157,.319,.26],[.156,.345,.49],[.155,.355,pi/4]]
   for(const [r,y,w] of bands)for(let j=-1;j<=1;j++)pos.push(r*Math.sin(w*j),y,r*Math.cos(w*j))
   for(let i=0;i<bands.length-1;i++)for(let k=0;k<2;k++){
     const a=i*3+k;idx.push(a,a+1,a+3,a+1,a+4,a+3,a+3,a+1,a,a+3,a+4,a+1)
   }
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx)
   // Opposite faces need independent normals.
   const geom=geo.toNonIndexed();geom.computeVertexNormals();return geom
 }
 const rib=legShape()
 function stool(g,x,z,m,detailed){
   const h=new T.Group()
   g.add(h);h.position.set(x,0,z);h.rotation.y=rnd()*pi
   shadow(h,0,0,.69)
   turn(h,m,0,0,0,[[.023,.401],[.148,.391],[.155,.35],[.156,.406],[.151,.418],[.024,.418],[.023,.401]],detailed?16:10)
   turn(h,m,0,0,0,[[.183,.103],[.186,.108],[.183,.135],[.18,.135]],12)
   for(let k=0;k<4;k++){
      const theta=k*pi/2
      mesh(h,rib,m,0,0,0).rotation.y=theta
      if(detailed){
       shadow(h,.184*Math.sin(theta),.184*Math.cos(theta),.143,.004)
       box(h,m,.18*Math.sin(theta),.158,.18*Math.cos(theta),.012,.318,.012,-.10,theta).rotation.order='YXZ'
      }
   }
 }
 function bottle(h,x,z,m){
   turn(h,m,x,0,z,[[.026,0],[.032,.006],[.032,.123],[.029,.137],[.015,.154],[.012,.19],[.014,.204],[.012,.212],[.007,.212]],10)
   turn(h,white,x,0,z,[[.0326,.037],[.0326,.11]],10)
   turn(h,glass,x,0,z,[[.0329,.049],[.0329,.06]],10)
   turn(h,al,x,0,z,[[.0143,.194],[.0143,.201]],10)
   shadow(h,x,z,.121,.001)
 }
 const handle=new T.TorusGeometry(.038,.006,5,9,pi)
 function beer(h,x,z){
   turn(h,al,x,0,z,[[.032,0],[.039,.007],[.039,.019]],12)
   turn(h,barley,x,0,z,[[.038,.018],[.043,.126]],12)
   turn(h,white,x,0,z,[[.043,.126],[.044,.144],[.04,.146],[0,.144]],12)
   mesh(h,handle,al,x+.033,.075,z).rotation.z=-pi/2
   shadow(h,x,z,.13,.001)
 }
 function plate(h,x,z,r,m){
   turn(h,white,x,0,z,[[r*.54,0],[r,.027],[r*.92,.03],[r*.66,.018],[0,.018]],12)
   for(let k=0;k<6;k++){
    const a=k*2.42,b=.43*r
    box(h,m,x+b*Math.sin(a),.03+.009*rnd(),z+b*Math.cos(a),r*.55,.017,r*.37,.24,a,.4*rnd())
   }
   shadow(h,x,z,r*2.6,.001)
 }
 function table(g,x,z,mode,detail){
   const t=new T.Group()
   g.add(t);t.position.set(x,0,z)
   const grill=mode===1,top=mode===0?blue:steel
   shadow(t,0,0,1.56)
   if(grill){
     turn(t,iron,0,0,0,[[.266,0],[.266,.68]],18)
     for(const y of [.015,.208,.472,.652])turn(t,steel,0,y,0,[[.266,0],[.274,.006],[.274,.016],[.266,.02]],18)
     shadow(t,0,0,.85,.004)
   }else{
     for(let i=0;i<4;i++){
       const a=pi*(i+.5)*.5,u=Math.cos(a),v=Math.sin(a)
       rod(t,steel,[u*.354,.008,v*.354],[u*.21,.68,v*.21],.017,6)
       rod(t,black,[u*.354,0,v*.354],[u*.346,.036,v*.346],.02,6)
       shadow(t,u*.354,v*.354,.156,.004)
     }
     for(const k of [-1,1])rod(t,iron,[-.23,.224,-.23*k],[.23,.224,.23*k],.012,5)
   }
   const r=grill?.464:.437
   turn(t,top,0,0,0,[[0,.666],[r-.012,.666],[r,.676],[r,.715],[r-.009,.723],[0,.723]],detail?26:16)
   turn(t,mode===0?blue:chrome,0,0,0,[[r+.001,.699],[r+.001,.711]],detail?26:16)
   const h=new T.Group();t.add(h);h.position.y=.723;h.rotation.y=(rnd()-.5)*1.7
   if(grill){
     c.plumes.push(h.localToWorld(new T.Vector3(0,.056,0)))
     turn(h,black,0,0,0,[[.198,0],[.193,.029],[0,.029]],18)
     turn(h,al,0,0,0,[[.207,0],[.198,.032],[.174,.032],[.17,.026]],18)
     if(detail)for(let j=-7;j<=7;j++){
       const b=j*.022,a=Math.sqrt(.029-b*b)
       rod(h,iron,[b,.034,-a],[b,.034,a],.004,4)
     }
     for(let j=0;j<5;j++)box(h,mat(0xbb6b41),Math.sin(j*2)*.087,.046,Math.cos(j*2)*.09,.064,.017,.032,.02,j,.07)
   }else plate(h,-.04,0,.138,mat(0xd4934c))
   bottle(h,.123,-.262,glass)
   if(detail){
     if(rnd()>.4)bottle(h,.219,-.229,glass)
     beer(h,-.293,.018)
     beer(h,.248,.102)
     plate(h,.012,.298,.083,kimchi)
     plate(h,-.161,-.225,.082,leaf)
     if(rnd()>.54)plate(h,.295,-.085,.073,kimchi)
     turn(h,steel,-.041,0,-.327,[[.04,0],[.042,.12],[.034,.12]],10)
     for(let i=0;i<7;i++)rod(h,i%2?al:mat(0xd8bb91),[-.041,.03,-.327],[-.078+.075*rnd(),.204+.04*rnd(),-.365+.072*rnd()],.003,4)
     for(let i=0;i<2;i++)rod(h,chrome,[.10,.006,.225+i*.011],[.32,.006,.168+i*.011],.003,4)
   }
   const m=rnd()>.15?red:cherry
   for(const side of [-1,1])stool(t,side*(.575+.087*rnd()),rnd()*.285-.134,m,detail)
   if(rnd()>.3)stool(t,rnd()*.285-.124,-.578,m,detail)
   if(rnd()>.56)stool(t,rnd()*.284-.15,.574,m,detail)
 }
 for(const {g,i,s,open} of lots){
   if(!open)continue
   const mode=((i+4)*7+s+1)%3
   const detail=i>=-1&&i<=5
   for(const side of [-1,1]){
     if(side===1&&(i>5||i<-1||i>=3&&rnd()<.4))continue
     table(g,side*(1.09+.16*rnd()),1.401+.070*rnd(),mode,detail)
   }
 }
}
