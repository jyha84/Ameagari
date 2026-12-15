// Postwar workshops over street-level businesses. Local +Z faces the alley.
export function upper(c) {
  const {T,box,rod,mat,lots}=c
  let seed=397441
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
  const pick=v=>v[Math.floor(rand()*v.length)]
  // Three metres of stretcher bond or glazed tile. Integral courses wrap
  // exactly so the side walls can continue through long runs.
  function masonry(tile){
    const cv=document.createElement('canvas'),N=cv.width=cv.height=768
    const ctx=cv.getContext('2d'),cols=tile?30:14,rows=tile?30:40,w=N/cols,h=N/rows
    ctx.fillStyle=tile?'#595957':'#937e77'
    ctx.fillRect(0,0,N,N)
    for(let j=0;j<rows;j++)for(let k=0;k<cols;k++){
      const x=(k-(tile?0:(j%2)*.5))*w,y=j*h
      const f=.76+.27*rand(),base=tile?[212,210,199]:pick([[158,75,52],[147,69,52],[150,85,68],[126,65,45]])
      const color='rgb('+base.map(a=>Math.floor(a*f)).join(',')+')'
      for(let q=0;q<=(x<0?1:0);q++){
        let X=x+q*N
        ctx.fillStyle=color;ctx.fillRect(X+1,y+1,w-2,h-2)
        ctx.fillStyle='rgba(10,7,3,.36)';ctx.fillRect(X,y,w,1.7)
        ctx.fillRect(X,y,1.3,h)
        ctx.fillStyle='rgba(252,246,226,.23)';ctx.fillRect(X+1,y+h-2,w-2,1.1)
      }
    }
    for(let k=0;k<530;k++){
      let x=rand()*N, y=rand()*N, d=6+rand()*136
      let stain=ctx.createLinearGradient(0,y,0,y+d)
      stain.addColorStop(0,'rgba(35,25,15,'+(.045+rand()*.14)+')');stain.addColorStop(1,'rgba(28,21,15,0)')
      ctx.fillStyle=stain;ctx.fillRect(x,y,1+rand()**3*22,d)
    }
    const image=ctx.getImageData(0,0,N,N),p=image.data
    for(let j=0;j<p.length;j+=4){
      const a=(rand()-.5)*(tile?20:48)
      p[j]+=a;p[j+1]+=a;p[j+2]+=a
    }
    ctx.putImageData(image,0,0)
    const t=new T.CanvasTexture(cv);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
    return t
  }
  const brick=masonry(false),tile=masonry(true)
  const dark=mat(0x293038),shadow=mat(0x10171a),iron=mat(0x544e47,null,.5)
  const lightSteel=mat(0xafa99c,null,.31),rust=mat(0x8f4d33,null,.78),zinc=mat(0x7c8381,null,.44)
  const pipe=mat(0xbfb9a5),edge=mat(0xc0b7a5,'concrete'),cement=mat(0x8f8c80,'concrete')
  const acWhite=mat(0xf2ebd8,null,.49)
  for(const {g,i,s,w} of lots){
    const id=(i+3)*2+(s>0?1:0),detailed=i>=-1&&i<=6
    const B=(m,x,y,z,a,b,d,rx,ry,rz)=>box(g,m,x,y,z,a,b,d,rx,ry,rz)
    const R=(m,a,b,r,n=7)=>rod(g,m,a,b,r,n)
    const floors=[1,2,3,2,1,3,2,1,2,2,3,1,2][id%13],story=2.74+rand()*.38
    const roof=3.52+floors*story,face=rand()*.12-.13
    const style=[2,1,3,0,1,0,0,1,3,2,1,0,3][id%13]
    const wall=style<2?new T.MeshStandardMaterial({map:style?tile:brick,roughness:style?.55:.86,
      color:style?pick([0xf7e9cf,0xb3c7cc,0xe3e4d7]):pick([0xffffff,0xe1cdba,0xc7b4b2])})
      :mat(pick([0xc1b9a3,0x969d9b,0x9daeb6,0xcdb394]),style===2?'concrete':'stucco')
    const shell=B(wall,0,(3.52+roof)/2,face-3,w-.01,roof-3.52,6)
    if(style<2){
      shell.geometry=shell.geometry.clone()
      const uv=shell.geometry.attributes.uv,normal=shell.geometry.attributes.normal
      for(let j=0;j<uv.count;j++){
        uv.setXY(j,uv.getX(j)*(Math.abs(normal.getX(j))>.5?6:w)/3,uv.getY(j)*(roof-3.52)/3)
      }
    }
    const frame=pick([iron,zinc,lightSteel,dark]),trim=style<2?cement:edge
    const side=id%3===1?-1:1
    const z=face+.071
    // Columns and grime at the seams where the parcels meet
    for(let x of [-1,1]){
      B(trim,x*(w*.5-.095),(3.52+roof)/2,z-.05,.19,roof-3.52,.115)
      B(iron,x*(w*.5-.013),(3.52+roof)/2,z,.021,roof-3.52,.022)
    }
    B(trim,0,3.606,z-.018,w,.17,.24)
    for(let k=0;k<floors;k++){
      const y=3.52+story*k,sy=y+.88+rand()*.15,wh=1.35+rand()*.36
      const bays=style===0?3:id%3===0?1:2
      const strip=w-(bays===1?1.08:1.30)
      if(k)B(trim,0,y+.07,z-.022,w,.136,.155)
      for(let b=0;b<bays;b++){
        const x=(b+.5-bays*.5)*strip/bays+.08*side,ww=strip/bays-(style===0?.26:.15)
        const panes=bays===1?6:bays===2?3:2
        B(shadow,x,sy+wh*.5,z-.022,ww+.105,wh+.11,.093)
        B(trim,x,sy-.065,z+.044,ww+.22,.105,.21)
        const lit=rand()<.25
        const glow=pick([0xffb664,0xffedbc,0xceedff,0xffdfa2])
        for(let j=0;j<panes;j++){
          const px=x+(j+.5-panes*.5)*ww/panes
          const tint=lit?mat(0x685340,null,.24,glow,.30+rand()*.54)
            :mat(pick([0x293344,0x273547,0x141f2c]),null,.15,0x7292c5,rand()*.085)
          B(tint,px,sy+wh*.5,z+.032,ww/panes-.019,wh,.033)
          if(lit)B(mat(0xbbada1,null,.31,glow,1.75),px,sy+wh*.78,z+.054,ww/panes*.77,.039,.015)
          if(detailed&&rand()<.28){
            const blind=lit?mat(0x827760,null,.59,glow,.145):zinc
            const n=4+Math.floor(rand()*10)
            for(let r=0;r<n;r++)B(blind,px,sy+wh-.066-r*.091,z+.067,ww/panes-.038,.071,.025,-.21)
          }
          if(j)B(frame,px-.5*ww/panes,sy+wh*.5,z+.077,.043,wh,.067)
        }
        for(let h of [0,wh*.723,wh])B(frame,x,sy+h,z+.071,ww+.06,.047,.073)
        for(let a of [-1,1])B(frame,x+a*ww*.5,sy+wh*.5,z+.071,.04,wh,.068)
        if(detailed&&rand()<.34){
          for(let q of [.05,.19,.34,.51])B(iron,x,sy+q,z+.26,ww+.19,.025,.025)
          for(let a of [-1,0,1]){
            B(iron,x+a*ww*.5,sy+.23,z+.26,.03,.59,.03)
            B(iron,x+a*ww*.5,sy-.037,z+.17,.035,.035,.22)
          }
        }
      }
      if(detailed&&(k===0||rand()<.4)){
        // Condenser, steel bracket, fan cage, control panel and return line.
        const x=(w*.5-1.18)*side*(k%2?-1:1),cy=y+.52,cz=z+.297
        B(acWhite,x,cy,cz,.93,.587,.403)
        for(let a of [-1,1]){
          B(rust,x+a*.311,cy-.325,cz-.044,.047,.064,.63)
          B(iron,x+a*.311,cy,cz-.249,.046,.76,.046)
          R(zinc,[x+a*.311,cy-.39,cz+.196],[x+a*.311,cy-.025,cz-.242],.019,4)
        }
        const gx=x-.12,gz=cz+.217
        R(shadow,[gx,cy,gz-.02],[gx,cy,gz],.239,20)
        R(zinc,[gx,cy,gz],[gx,cy,gz+.02],.061,10)
        for(let j=-6;j<=6;j++){
          const yy=j*.034,span=Math.sqrt(.234**2-yy**2)
          B(lightSteel,gx,cy+yy,gz+.018,span*2,.012,.01)
        }
        for(let a of [-1,0,1])B(zinc,gx+.108*a,cy,gz+.028,.011,.42,.012)
        B(zinc,x+.168,cy,gz,.009,.57,.011)
        B(mat(id%2?0x435a9c:0xb1372b),x+.32,cy+.198,gz,.163,.051,.013)
        for(let j=0;j<5;j++)B(dark,x+.31,cy-.083-.027*j,gz,.19,.01,.013)
        R(pipe,[x+.445,cy-.119,cz],[x+.59,cy-.159,z+.094],.041)
        R(pipe,[x+.59,cy-.159,z+.094],[x+.6,cy+.287,z],.038)
      }
    }
    const drainx=-side*(w*.5-.227),drain=pick([pipe,rust,zinc])
    R(drain,[drainx,3.52,z+.136],[drainx,roof+.052,z+.136],.068,9)
    R(drain,[drainx,roof+.052,z+.136],[drainx,roof+.17,z-.055],.069,9)
    for(let y=3.89;y<roof;y+=1.413)B(iron,drainx,y,z+.113,.173,.05,.219)
    if(detailed){
      for(let j=0;j<3;j++){
        let x=side*(w*.5-.259-.053*j)
        R(j===0?rust:dark,[x,3.52,z+.114],[x,roof-.223-j*.04,z+.114],.016,5)
        B(iron,x,roof-.223-j*.04,z+.114,.53,.03,.03)
      }
      B(zinc,side*(w*.5-.296),4.82,z+.107,.302,.48,.213)
      B(shadow,side*(w*.5-.296),4.82,z+.227,.219,.153,.025)
    }
    B(trim,0,roof+.109,face-.016,w+.067,.22,.326)
    B(dark,0,roof+.254,face,w+.127,.065,.403)
    B(iron,0,roof-.025,z+.062,w,.048,.246)
    if(id%3!==2){
      for(let y of [.52,.94])B(zinc,0,roof+y,-.221,w-.44,.035,.045)
      for(let j=0;j<=6;j++)B(iron,(j/6-.5)*(w-.51),roof+.592,-.221,.044,.754,.044)
    }
    if(id%4===0){
      const x=w*.18
      B(cement,x,roof+.35,-1.51,1.84,.7,1.89)
      const blue=mat(0x327492,null,.38)
      R(blue,[x,roof+.7,-1.51],[x,roof+2.3,-1.51],.841,20)
      for(let j=0;j<5;j++)R(zinc,[x,roof+.86+j*.325,-1.51],[x,roof+.90+j*.325,-1.51],.855,20)
      R(blue,[x,roof+2.3,-1.51],[x,roof+2.46,-1.51],.29,13)
    }else if(id%3===0){
      const x=-w*.175
      R(iron,[x,roof,-.82],[x,roof+2.64,-.82],.027)
      R(zinc,[x-.71,roof+2.56,-.82],[x+.81,roof+2.56,-.82],.018)
      for(let j=0;j<6;j++)R(zinc,[x-.59+.23*j,roof+2.56,-1.43],[x-.59+.23*j,roof+2.56,-.27],.014,5)
    }
  }
}
