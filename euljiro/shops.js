import {signage} from './signs.js'
const names=[
 ['장터순대국','순대국 · 수육','순대국',3],['세운정밀','선반 · 밀링','세운공구',4],
 ['을지생맥주','노가리 · 먹태','생맥주',0],['대림곱창','야채곱창 · 막창','곱창',3],
 ['골목포차','닭발 · 오돌뼈','실내포차',2],['동신인쇄','명함 · 전단','인쇄',4],
 ['청계식당','불고기 · 백반','백반',5],['삼팔전집','모둠전 · 막걸리','막걸리',0],
 ['황소갈비','갈비 · 냉면','갈비',1],['동광전기','조명 · 배선','전기',4],
 ['경성반점','짜장 · 짬뽕','중화요리',0],['신일기계','금형 · 절삭','기계',4],
 ['광명전기','조명 · 전선','조명',5],['한양설렁탕','수육 · 설렁탕','설렁탕',0],
 ['을지골뱅이','골뱅이 · 생맥주','골뱅이',1],['청춘호프','마른안주 · 치킨','호프',5],
 ['삼일철공소','용접 · 절곡','철공소',4],['종로포차','어묵탕 · 닭꼬치','포장마차',0],
 ['고향삼겹살','삼겹살 · 목살','삼겹살',2],['대흥호프','골뱅이 · 노가리','맥주',3],
 ['문화인쇄','인쇄 · 제본','인쇄',4],['을지칼국수','칼국수 · 만두','국수',5],
 ['중앙닭발','불닭발 · 주먹밥','닭발',0],['신흥상사','공구 · 부품','공구',4]
]
const colors=[
 ['#b90813','#fff1c4',0xff361e,0x9e1217],['#ffe489','#bd160c',0xffad48,0xcb2516],
 ['#29152c','#ff487f',0xff2072,0x9f1734],['#123653','#60faff',0x28cfff,0x164b75],
 ['#d7d5bd','#173068',0x7eb3ff,0x475453],['#06504c','#fcffd4',0x29fbd6,0x06655f]
]
export function shops(c){
 const {T,box,rod,mat,scene,light,drip,lots,center}=c
 const {art,plane,horizontal,vertical,menu}=signage(T)
 const PI=Math.PI,steel=mat(0x9a9c9e,null,.31),black=mat(0x18171b,null,.42),frame=mat(0x34333a,null,.36)
 const concrete=mat(0xbdaf99,'concrete'),wood=mat(0xae7860,'wood'),glass=mat(0x32363f,null,.12)
 const lamp=mat(0xffe9b9,null,.24,0xffc884,5),lamp2=mat(0xe5f7ff,null,.2,0xbbebff,3.4)
 const ball=new T.SphereGeometry(.066,10,7)
 function bulb(g,x,y,z,m=lamp){
   const b=new T.Mesh(ball,m);b.position.set(x,y,z);g.add(b)
   rod(g,black,[x,y+.04,z],[x,y+.115,z],.031)
 }
 const tag=lot=>lot.i+2+(lot.s>0?12:0)
 for(const a of lots){
   const [name,items,label,k]=names[tag(a)], [bg,fg]=colors[k]
   a.fascia=horizontal(name,items,bg,fg,tag(a))
 }
 for(const a of lots){
   const [name,items,label,k]=names[tag(a)]
   const [bg,fg]=colors[k]
   a.blade=vertical(label,bg,fg,k===2?3:tag(a))
 }
 const beverage=art('cold',256,58,(f,t)=>{
   f('#eefeff',0,0,256,58);t('시 원 한   소 주',128,28,33,'#086648',214,false,1)
 })
 const beer=art('beer',240,74,(f,t)=>{
   f('#123263',0,0,240,74);t('생맥주  500cc',120,33,37,'#ffeb9e',212,false,1)
 })
 const openSign=art('open',240,90,(f,t)=>{
   f('#140e1c',0,0,240,90);f('#2aa1ed',5,6,230,77);f('#1c0d1b',9,10,222,69)
   t('영 업 중',120,42,52,'#ff3f38',181,false,2)
 })
 const district=art('district',400,94,(f,t)=>{
    f('#13458c',0,0,400,94);f('#f1f4e2',4,4,392,86);f('#13458c',6,6,388,82)
    t('을지로13길',202,32,41,'#fffeef',323,false,1);t('Eulji-ro 13-gil',197,72,23,'#fff',290)
 })
 const address=art('number',130,104,(f,t)=>{
    f('#143765',0,0,130,104);t('을지로13길',64,20,18,'#eee',117);t('24',65,65,60,'#fff',97)
 })
 for(const lot of lots){
   const {g,w,open,s,i,near}=lot,id=tag(lot)
   const [name,items,label,k]=names[id], [bg,fg,tint,cloth]=colors[k]
   const awning=mat(cloth,null,.68,cloth,.14)
   const X=w/2
   box(g,concrete,0,.012,-2.68,w+.08,.126,6.46)
   box(g,mat(0x605958,'concrete'),0,.046,.487,w,.067,.11)
   box(g,mat(0xa69983,'stucco'),0,1.76,-3.43,w+.05,3.53,2.1)
   box(g,concrete,0,2.98,-1.13,w+.03,1.08,2.34)
   for(const q of [-1,1]){
     box(g,concrete,q*(X-.135),1.76,-1.18,.28,3.52,2.67)
     box(g,frame,q*(X-.28),1.3,.116,.064,2.53,.045)
     rod(g,steel,[q*(X-.18),.08,.25],[q*(X-.18),3.5,.25],.033)
     for(const y of [.4,1.87,2.38])box(g,frame,q*(X-.18),y,.235,.122,.048,.1)
   }
   const signWidth=w-.38
   box(g,black,0,3.084,.168,signWidth+.05,.874,.31)
   box(g,steel,0,3.084,.295,signWidth+.018,.831,.085)
   plane(g,lot.fascia,0,3.084,.34,signWidth,.798,0,open?1.75:.28)
   const xx=s*(X-.59), yy=4.52+.36*(id%4),zz=1.46+.23*(id%3)
   const bh=2.42+.18*(id%3),bw=.69+.04*(id%3)
   for(const dy of [-.39,.39]){
     box(g,frame,xx,yy+dy*bh,zz*.5,.093,.082,zz)
     rod(g,steel,[xx,yy+dy*bh+.38,.025],[xx,yy+dy*bh,.71],.024)
   }
   box(g,black,xx,yy,zz,.242,bh+.085,bw+.082)
   box(g,mat(0xd9c4a7,null,.31,tint,open?.78:.075),xx,yy,zz,.258,bh,bw)
   for(let side of [-1,1])plane(g,lot.blade,xx+side*.131,yy,zz,bw,bh,side*PI/2,open?2.32:.42)
   if(!open){
      const shutter=mat(id%2?0x517479:0x847a69,null,.43)
      box(g,frame,0,1.29,-.025,w-.54,2.49,.12)
      for(let m=0;m<39;m++)box(g,shutter,0,.113+.063*m,.061,w-.65,.061,.042,-.115)
      box(g,black,0,.21,.091,w-.65,.037,.032)
      for(let a of [-1,1])box(g,steel,a*.41,1.28,.091,.24,.037,.063)
      plane(g,address,X-.2,1.8,.306,.234,.188,0,.59)
      continue
   }
   const roast=/곱창|갈비|삼겹살/.test(name),hof=/호프|맥주/.test(name)
   const warm=id%4!==1, bulbMat=warm?lamp:lamp2
   const beam=mat(0x452627,'wood')
   box(g,mat(0xc88759,'stucco',.57,warm?0xff8122:0xffd793,.175),0,1.33,-2.32,w-.54,2.59,.1)
   box(g,mat(0xe8c794,'tile',.54,0xffb568,.235),0,1.56,-2.249,w-.7,1.37,.018)
   box(g,wood,0,.51,-1.18,w-.67,.88,.66)
   box(g,steel,0,.956,-1.18,w-.667,.056,.75)
   box(g,frame,0,2.368,-.51,w-.58,.093,.11)
   for(const y of [1.32,1.84]){
      box(g,beam,0,y,-2.1,w-.72,.05,.31)
      if(near)for(let b=0;b<20;b++){
        if(Math.sin(b*6.82+id*2.81+y*4)<-.52)continue
        const bx=(b-9.5)*.187, bm=mat([0x215b32,0x72412c,0xded8bf,0x233632][(b+id)%4],null,.17)
        rod(g,bm,[bx,y+.025,-2.06],[bx,y+.2,-2.06],.049,6)
        rod(g,bm,[bx,y+.2,-2.06],[bx,y+.27,-2.06],.046,6,.018)
        rod(g,bm,[bx,y+.27,-2.06],[bx,y+.329,-2.06],.018,6)
        box(g,mat(0xf0d8af),bx,y+.117,-2.012,.066,.068,.006)
      }
   }
   for(let b=-2;b<=2;b++){
     const x=b*(w-.82)/5
     rod(g,black,[x,2.435,-.62],[x,2.166,-.62],.012)
     rod(g,id%2?awning:frame,[x,2.075,-.62],[x,2.199,-.62],.162,12,.057)
     bulb(g,x,2.045,-.62,bulbMat)
     box(g,bulbMat,x,2.388,-1.67,.67,.044,.08)
     if(near){
       if((b+id)%2===0||hof)continue
       const x0=x-.17
       if(b===-1||b===0)c.plumes.push(g.localToWorld(new T.Vector3(x0,1.195,-.96)))
       rod(g,steel,[x0,.98,-.96],[x0,1.152,-.96],.143,12)
       rod(g,steel,[x0,1.152,-.96],[x0,1.187,-.96],.154,12,.08)
       box(g,black,x0,1.196,-.96,.064,.02,.039)
     }
   }
   if(near){
     if(roast){
       const brass=mat(0xe18b3a,null,.21,0xd66824,.21)
       for(const x of [-1.34,0,1.34]){
         rod(g,steel,[x,1.72,-.26],[x,2.48,-.26],.113,10)
         for(let j=0;j<7;j++)rod(g,black,[x,1.84+j*.077,-.26],[x,1.86+j*.077,-.26],.118,10)
         rod(g,brass,[x,1.39,-.26],[x,1.78,-.26],.084,14)
         rod(g,brass,[x,1.25,-.26],[x,1.4,-.26],.21,16,.079)
         rod(g,black,[x,1.233,-.26],[x,1.257,-.26],.218,16)
       }
     }else{
       const rx=(id%2===0?1:-1)*(X-1.78)
       box(g,steel,rx,1.073,-.367,.842,2,.598)
       box(g,mat(0x516373,null,.17,0xa5ecfd,.42),rx,1.02,-.061,.729,1.57,.02)
       for(let j=0;j<5;j++){
         const y=.248+j*.316
         box(g,frame,rx,y,.027,.73,.039,.16)
         for(let n=-2;n<=2;n++){
           const x=rx+n*.124,m=mat(j===3?0x60391d:0x087637,null,.18,0x04ac4d,.086)
           rod(g,m,[x,y+.02,.016],[x,y+.19,.016],.041,7)
           rod(g,m,[x,y+.19,.016],[x,y+.247,.016],.04,7,.016)
           rod(g,m,[x,y+.247,.016],[x,y+.288,.016],.016,7)
           box(g,mat(0xe3f1d5,null,.29,0xe7ffee,.25),x,y+.117,.055,.068,.069,.01)
         }
       }
       for(const q of [-1,1])box(g,lamp2,rx+q*.36,1.017,.075,.017,1.55,.017)
       plane(g,hof?beer:beverage,rx,1.93,-.038,.757,.18,0,1.72)
     }
     if(id%3===0||hof){
       const wall=mat(0x252937,null,.18,0x703819,.18)
       const wd=(w-2.66)/4
       for(let n=0;n<4;n++){
         let x=(n-1.5)*wd
         box(g,steel,x-wd/2,1.54,.192,.041,1.55,.047)
         box(g,frame,x,1.92,.179,wd,.048,.045)
         if(n===0||n===3){
           box(g,wall,x,1.357,.135,wd-.047,1.095,.04)
           for(let j=-1;j<=1;j++)box(g,wood,x+j*wd/4,1.32,.166,.022,1.02,.024)
         }
       }
     }
   }
   // Folding shop doors stack at the jambs, leaving the counter visible.
   for(const q of [-1,1]){
     const x=q*(X-.805)
     box(g,frame,x,.38,.057,1.06,.62,.09)
     box(g,glass,x,1.53,-.026,1.04,1.67,.047)
     for(const z of [-.04,.06,.134]){
       box(g,steel,x,2.334,z,1.05,.048,.056)
       box(g,steel,x,.7,z,1.05,.044,.066)
       for(const dx of [-.49,.49])box(g,steel,x+dx,1.226,z,.048,2.32,.045)
     }
     if(q===-1&&id%2===0)plane(g,openSign,x,1.71,.184,.72,.27,0,2.12)
     else plane(g,menu(items),x,1.43,.176,.554,.78,0,.75)
     for(const p of [-.32,.32])box(g,steel,x+p,1.12,.177,.024,.42,.075)
     box(g,mat(0x6b2424),x,.862,.158,.95,.12,.045)
   }
   box(g,beam,0,.391,-.025,w-2.66,.63,.17)
   box(g,wood,0,.763,.04,w-2.56,.104,.32)
   for(let j=0;j<20;j++)box(g,wood,(w-2.7)*(j/20-.47),.386,.072,.044,.618,.044)
   if(id%3!==1){
     const strip=art('bar'+name,320,40,(f,t)=>{
       f(hof?'#0c4280':roast?'#211917':'#971311',0,0,320,40)
       t(hof?'생맥주  •  얼음잔  •  노가리':roast?'국내산 생고기  |  숯불구이':items+'  |  포장 가능',160,19,22,'#fff5de',306)
     })
     plane(g,strip,0,.508,.11,1.98,.233,0,.8)
   }
   for(let a of [-1,1])box(g,steel,a*(X-1.36),1.53,.04,.06,1.84,.095)
   const depth=id%3===0?1.18:(hof?1.62:1.89)
   const span=w-.55
   const pitch=.25
   box(g,awning,0,2.586-depth*.5*Math.tan(pitch),depth*.5,span,.055,depth/Math.cos(pitch),pitch)
   const lip=2.586-depth*Math.tan(pitch)
   box(g,awning,0,lip-.089,depth,span,.192,.05)
   for(const dl of [.02,.163])box(g,mat(0xf5d792),0,lip-dl,depth+.031,span,.014,.014)
   box(g,steel,0,lip-.036,depth-.041,span,.03,.044)
   for(let a=0;a<7;a++){
     const x=(a/6-.5)*(span-.13)
     rod(g,frame,[x,2.526,.01],[x,lip-.045,depth],.016)
     if(a===0||a===6){
       rod(g,steel,[x,1.925,.064],[x,lip-.036,depth-.08],.024)
       drip(g,x,lip-.19,depth,'eave')
     }
     if(a%2===1||id%2===0)bulb(g,x,lip-.133,depth-.159)
   }
   const sgn=art('aw'+name,364,44,(f,t)=>{
     f('#'+cloth.toString(16).padStart(6,'0'),0,0,364,44);t(name+'   |   '+items,182,20,25,'#fff3cc',351,false,.9)
   })
   for(const q of [-1,1])plane(g,sgn,q*span*.25,lip-.09,depth+.036,span*.395,.155,0,.87)
   light(g,0,1.94,1.18,hof?0xffd998:0xffac5d,7.85,4.85)
   light(g,xx,yy-.85,zz+.49,tint,10.6,6.5)
   light(g,.2,1.8,-.35,warm?0xffae62:0xffe2b0,6.7,3.37)
   if(i===0&&s<0){
      box(g,frame,-1,3.86,1.94,1.64,.435,.082)
      for(let a of [-1.57,-.43])rod(g,steel,[a,3.94,0],[a,3.94,1.91],.03)
      plane(g,district,-1,3.86,1.986,1.61,.395,0,1.12)
      const post=new T.Group()
      post.position.set(2.77,3.31,1.615);post.rotation.y=-1.14;g.add(post)
      box(post,steel,0,0,0,1.43,.366,.062)
      plane(post,district,0,0,.033,1.4,.342,0,1.05)
      rod(g,steel,[2.77,3.31,.16],[2.77,3.31,1.615],.045)
   
   }
 }
 // Pendant strings are anchored to the opposing shopfronts.
 for(const [d,y,dip] of [[4.8,4.37,1.04],[11,4.02,.82],[22,4.49,1.11],[29,4.15,.88],[43,4.19,.74],[57,4.6,1.2]]){
   const step=14
   let last
   for(let j=0;j<=step;j++){
     let t=j/step,h=y-4*dip*t*(1-t),z=d+.94*t,x=center(z)-4.18+8.36*t
     const pt=[x,h,-z]
     if(last)rod(scene,black,last,pt,.011,4)
     if(j&&j<step){
       rod(scene,black,pt,[x,h-.15,-z],.011,4)
       bulb(scene,x,h-.2,-z)
       if(j===7)light(scene,x,h-.19,-z,0xffbf68,3.5,5,'street')
     }
     last=pt
   }
 }
}
