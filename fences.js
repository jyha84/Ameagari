// Garden walls, threshold fittings and drainage. All graphics are drawn locally.
import * as T from 'three';
import {canopy} from './drops.js'

function painted(w,h,draw,roughness=.46) {
  const el=document.createElement('canvas');
  el.width=w;el.height=h;
  draw(el.getContext('2d'),w,h);
  const map=new T.CanvasTexture(el);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return new T.MeshStandardMaterial({map,roughness});
}

function grille(){
  return painted(512,512,(p,w,h)=>{
    p.fillStyle='#bcbcb1';p.fillRect(0,0,w,h);
    p.translate(256,256);
    const disc=(r,color)=>{p.fillStyle=color;p.beginPath();p.arc(0,0,r,0,Math.PI*2);p.fill()};
    disc(254,'#888982');disc(249,'#d1d2ca');disc(238,'#7d7e78');disc(232,'#191c1b');
    for(let k=0;k<3;k++){
      p.rotate(2*Math.PI/3);p.beginPath();p.moveTo(-30,0);
      p.bezierCurveTo(-62,-78,-210,-88,-126,-178);
      p.bezierCurveTo(-56,-241,88,-203,67,-133);
      p.quadraticCurveTo(42,-92,35,0);p.closePath();
      p.fillStyle='#414445';p.fill();
    }
    for(let j=0;j<12;j++) {
      p.rotate(Math.PI/6);p.fillStyle='#101416';p.fillRect(-3,0,9,232);
      p.fillStyle='#969995';p.fillRect(-3,0,5,232);
    }
    for(let d=42;d<236;d+=12){
      p.strokeStyle='#252729';p.lineWidth=5;p.beginPath();p.arc(0,2,d,0,2*Math.PI);p.stroke();
      p.strokeStyle='#bbbdb5';p.lineWidth=3;p.beginPath();p.arc(0,0,d,0,2*Math.PI);p.stroke();
    }
    disc(54,'#787973');disc(51,'#c9ccc5');disc(43,'#b4b5a9');
    for(const x of [-230,230])for(const y of [-230,230]){
      p.save();p.translate(x,y);disc(7,'#6c6e69');disc(5,'#a7a69e');p.restore();
    }
  });
}

const surnames='森田 佐々木 宮本 田中 上野 山本 吉田 石川 伊藤 佐藤 高橋 清水 岡田 斎藤 青山 中村 井上 白川 木下 渡辺'.split(' ');
function plates(){
  return painted(1024,1024,p=>{
    p.textAlign='center';p.textBaseline='middle';
    for(let i=0;i<20;i++){
      p.save();p.translate((i%8)*128,(i>>3)*256);
      p.fillStyle=i%2?'#232627':'#d2c6ac';p.fillRect(0,0,128,256);
      p.strokeStyle=i%2?'#a6a59c':'#564a3a';p.lineWidth=3;p.strokeRect(7,7,114,242);
      p.font='bold 74px "Noto Serif CJK JP",serif';p.fillStyle=i%2?'#efeadb':'#22211e';
      const name=surnames[i];
      [...name].forEach((ch,k)=>p.fillText(ch,64,126+(k-(name.length-1)/2)*78));
      p.restore();
    }
    for (let i=0;i<8;i++) {
      p.save();p.translate(i*128,768);
      p.fillStyle=i%2?'#1d546d':'#0d534c';p.fillRect(0,0,128,256);
      p.fillStyle='#f5f4eb';p.fillRect(10,172,108,3);
      p.font='bold 39px "Noto Sans CJK JP",sans-serif';
      p.fillText('桜台',64,52);p.fillText('四丁目',64,113);
      p.font='bold 40px "Noto Sans CJK JP",sans-serif';p.fillText('14−'+(i+1),64,214);
      p.restore();
    }
    p.fillStyle='#913022';p.fillRect(512,512,256,256);
    p.fillStyle='#f7f1e3';p.font='bold 105px "Noto Sans CJK JP",sans-serif';p.fillText('〒',640,615);
    p.font='bold 35px "Noto Sans CJK JP",sans-serif';p.fillText('P O S T',640,704);
  });
}
function decal(g,m,x,y,z,w,h,idx) {
  const geom=new T.PlaneGeometry(w,h),uv=geom.attributes.uv;
  const u=idx%8/8,v=.75-(idx>>3)*.25;
  for(let j=0;j<4;j++)uv.setXY(j,u+.003+uv.getX(j)*((idx===20 ? .25 : .125)-.006),v+.003+uv.getY(j)*.244);
  const mesh=new T.Mesh(geom,m);mesh.position.set(x,y,z);g.add(mesh);
}
function drainage(c){
  const {scene,center,box,mat}=c;
  const slate=[0xb8b4ae,0xbab9b4,0x969389,0xa29d92].map(col=>mat(col,'concrete',.63));
  const iron=mat(0x464648,null,.37),ditch=mat(0x171816,null,.89),rim=mat(0x777674,null,.45);
  for(const s of [-1,1])for(let n=-42;n<117;n++){
    const d=(n+.5)*.6,x0=center(d-.3)+2.318*s,x1=center(d+.3)+2.318*s,
      x=(x0+x1)/2,yaw=-Math.atan2(x1-x0,.6),len=Math.hypot(x1-x0,.6);
    function b(m,a,z,w,h,l,y){
      box(scene,m,x+Math.cos(yaw)*a+Math.sin(yaw)*z,y,-d-Math.sin(yaw)*a+Math.cos(yaw)*z,w,h,l,0,yaw);
    }
    // The concrete lip, black joint and shallow channel are continuous along the curve.
    b(ditch,0,0,.57,.026,len+.001,-.011);
    b(slate[1],-.236*s,0,.076,.066,len-.002,-.024);
    b(slate[2],.361*s,0,.32,.079,len-.002,-.016);
    const drain=(n+46+s*4)%13===0;
    if (drain) {
      for(const dir of [-1,1])b(rim,.18*dir,0,.024,.02,len-.004,.006);
      for(let j=-7;j<=7;j++)b(iron,0,j*len/15,.34,.016,.019,.005);
      for(const dir of [-1,1])b(iron,.068*dir,0,.008,.011,len-.006,.005);
    } else {
      b(slate[(n*n+2*n+9+s)%4],0,0,.381,.058,len-.008,-.019);
      if(d<44&&d>-12)for(const dir of [-1,1])b(ditch,0,.246*dir,.109,.003,.024,.0102);
    }
  }
}
export function fences(c) {
  const {mat,box,rod,light}=c;
  let seed=23433;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const post=mat(0x453933,null,.62), zinc=mat(0xa8a59c,null,.39),dark=mat(0x202128,null,.57),
    pearl=mat(0xc6c4b6,null,.47), steel=mat(0x686967,null,.48),brass=mat(0xaa966b,null,.36),
    crevice=mat(0x161718),timber=mat(0x886450,'wood'), pillar=mat(0xd2cdc3,'concrete'),
    mortar=mat(0x747067,'concrete'), trim=mat(0xc0bcb2,'concrete',.77),walk=mat(0xd3cfc6,'concrete',.58),
    block=[0xbdbcb3,0xb1b1ac,0xc1bfb4,0xaaa99f,0x979c89,0x838974].map(q=>mat(q,'concrete')),
    cedar=[0xc79e82,0x866352,0xb8a296,0x887972].map(q=>mat(q,'wood',.78)),
    lamp=mat(0xffcb87,null,.28,0xffb164,5.5),red=mat(0x913022,null,.52),
    names=plates(),fan=grille();
  drainage(c);
  const bikeLot=c.lots.find(lot=>lot.s===1&&lot.i===1);
  if(bikeLot)mamachari(c,bikeLot);
  for(const {g,s,i,w,near} of c.lots) {
    const idx=(i+2)*2+(s===1?1:0), gate=-w*.21, gap=.64+(idx%3)*.065, col=idx%2?pillar:trim;
    const b=(m,x,y,z,a,h,d,rx=0,ry=0,rz=0)=>box(g,m,x,y,z,a,h,d,rx,ry,rz);
    b(mortar,0,.02,-4.2,w,.18,8.34);
    b(walk,gate,.069,-.45,2*gap,.098,1.1);
    for(let q=0;q<3;q++)b(walk,gate,.13,-.28-.55*q,2*gap-.04,.045,.541);
    const kind=[1,2,0,2,0,1,3,0,2,3,0,1,2,0,3,2,1,3,0,2][idx];
    const levels=[7,2,4,5][kind],H=levels*.196+.09;
    function wall(a,e){
      let len=e-a,x=(a+e)*.5;
      // Individually weathered 390 x 190 mm masonry blocks over a recessed mortar bed.
      b(mortar,x,H*.5,-.031,len,H,.144);
      if(near) {
        const n=Math.max(1,Math.round(len/.399)),dx=len/n;
        for(let row=0;row<levels;row++){
          for(let k=0;k<n;k++){
            const xx=a+(k+.5)*dx,y=.183+.196*row;
            const m=block[row<1?4+(k%2):Math.floor(rand()*4)];
            if(kind===0 && row===levels-2 && k%3===1) {
              b(m,xx,y,-.012,dx-.007,.188,.143);
              b(crevice,xx,y,.061,dx-.051,.133,.01);
              for(const side of [-1,1]) {
                b(m,xx+.119*side,y,.068,.022,.139,.013,0,0,.72*side);
                b(m,xx+.042*side,y,.068,.022,.139,.013,0,0,-.72*side);
              }
            }else b(m,xx,y,-.024+rand()*.003,dx-.007,.189,.168);
          }
        }
      } else b(block[1],x,H*.5,-.017,len,H,.17);
      b(block[5],x,.049,-.019,len,.098,.176);
      b(trim,x,H+.025,-.025,len+.01,.066,.224);
      if(kind===1||kind===2){
        const ht=(kind===1?1.73:1.54)+.11*(idx%3)-H;
        const n=Math.round(len/(kind===1?.137:.098)),dx=len/n;
        b(timber,x,H+.54*ht,-.094,len,ht-.054,.068);
        for(let k=0;k<n;k++){
          const xx=a+(k+.5)*dx;
          b(cedar[Math.floor(rand()*4)],xx,H+.54*ht,-.039,dx-.009,ht-.047,.066);
          if(kind===1&&k%2===0)b(timber,xx-dx*.48,H+.54*ht,.005,.033,ht-.05,.049);
        }
        for(let k=0;k<=len;k+=1.61)b(post,a+k+.024,H+.52*ht,-.098,.083,ht,.142);
        b(post,x,H+ht+.023,-.039,len+.032,.058,.168);
        b(steel,x,H+ht+.06,-.037,len+.045,.018,.177);
        if(kind===2)for(let y of [.23,.81])b(timber,x,H+ht*y,.022,len,.058,.047);
      }
      if(kind===3){
        const n=Math.ceil(len/.13);
        for(let k=0;k<n;k++)b(steel,a+(k+.5)*len/n,H+.31,-.019,.024,.498,.034);
        for(const ht of [.153,.54])b(post,x,H+ht,-.019,len,.043,.054);
      }
    }
    wall(-w*.5,gate-gap-.294);wall(gate+gap+.294,w*.5);
    const hcol=[1.54,1.74,1.63,1.39][kind],lit=idx%3!==1;
    canopy(c,{g,i,s,w},gap,hcol)
    for(const dir of [-1,1]){
      const px=gate+dir*(gap+.151);
      b(col,px,hcol*.5,-.04,.308,hcol,.324);
      b(mortar,px,.091,-.041,.336,.182,.342);
      b(trim,px,hcol+.032,-.04,.351,.066,.374);
      b(post,px,hcol+.073,-.04,.369,.024,.391);
      if(dir===1){
        b(steel,px,1.212,.141,.171,.317,.045);
        decal(g,names,px,1.212,.165,.162,.306,idx);
        b(dark,px,.929,.142,.126,.183,.052);
        b(steel,px,.961,.17,.096,.075,.01);
        b(crevice,px,.965,.176,.046,.044,.006);
        b(pearl,px,.889,.171,.064,.03,.008);
        if(lit){
          b(post,px,hcol+.108,-.019,.21,.058,.194);
          b(lamp,px,hcol+.211,-.019,.165,.156,.163);
          for(const dr of [-1,1])b(post,px+.076*dr,hcol+.211,.065,.014,.158,.018);
          b(post,px,hcol+.303,-.018,.228,.041,.215);
          b(steel,px,hcol+.335,-.018,.176,.024,.167);
          light(g,px,hcol+.2,.246,0xffb260,1.25,3.8,'porch');
        }
      }else {
        decal(g,names,px,1.24,.124,.126,.246,24+idx%8);
        const mailbox=idx%3?post:red;
        b(mailbox,px,.889,.188,.286,.31,.151);
        b(dark,px,.978,.267,.234,.034,.012);
        b(steel,px,1.001,.28,.261,.021,.049,.29);
        if(! (idx%3))decal(g,names,px,.85,.266,.135,.135,20);
        b(zinc,px+.107,.811,.269,.019,.019,.015);
      }
    }
    if(idx%5!==1)for(const dir of [-1,1]){
      const x=gate+dir*.5*gap,h=.985+.097*(idx%3);
      for (const k of [-1,1]) {
        b(post,x+k*(.5*gap-.026),.144+h*.5,-.052,.043,h,.058);
        b(post,x,.144+.5*h+k*(.5*h-.045),-.046,gap-.04,.065,.06);
      }
      const bars=idx%2?9:7;
      for(let k=0;k<bars;k++)b(idx%2?timber:steel,x+((k+.5)/bars-.5)*(gap-.079),.144+h*.5,-.051,idx%2?.057:.021,h-.119,.029);
      b(post,x,.929,-.035,gap-.042,.051,.045);
      b(brass,gate+dir*.051,.909,.018,.023,.143,.032);
    }
    // Condensing unit mounted on sleepers with a service hose and fan guard.
    if(near && ![2,7,8,11,13].includes(idx)) {
      const x=-w*.394,z=.251;
      for(const dir of [-1,1]){
        b(walk,x+dir*.287,.047,z,.091,.094,.399);
        b(dark,x+dir*.287,.102,z,.095,.018,.306);
      }
      b(pearl,x,.391,z,.796,.562,.326);
      b(zinc,x,.669,z,.814,.028,.337);
      b(pearl,x,.687,z,.816,.009,.339);
      const guard=new T.Mesh(new T.PlaneGeometry(.515,.515),fan);guard.position.set(x-.121,.392,z+.164);g.add(guard);
      b(steel,x+.177,.388,z+.164,.004,.538,.003);
      b(zinc,x+.288,.537,z+.167,.138,.056,.013);
      b(dark,x+.311,.549,z+.174,.079,.011,.003);
      b(red,x+.248,.549,z+.174,.021,.011,.003);
      for(let n=0;n<6;n++)b(steel,x+.286,.201+n*.018,z+.165,.103,.006,.005);
      for(let n=0;n<10;n++)b(steel,x-.399,.394,.137+n*.024,.005,.389,.011);
      b(zinc,x+.414,.269,z,.049,.231,.143);
      rod(g,zinc,[x+.419,.249,z],[x+.494,.273,z],.026);
      rod(g,pearl,[x+.494,.273,z],[x+.494,.298,-.081],.032);
    }
  }
}

// Step-through city bicycle with a wire shopping basket.
function mamachari(c,lot){
  const {mat,box,rod}=c, {g:yard,w}=lot;
  const g=new T.Group();g.position.set(.348*w,.014,.4);g.rotation.set(-.046,-.046,0);yard.add(g);
  const paint=mat(0x963d2f,null,.42),rubber=mat(0x181a1e,null,.87),chrome=mat(0xafb3b3,null,.32),
    wire=mat(0x636569,null,.52),black=mat(0x292829,null,.59),reflect=mat(0xf89329,null,.32),
    glass=mat(0xd5ddda,null,.17),tail=mat(0xea331a,null,.31);
  const line=(m,a,b,r=.009,n=6)=>rod(g,m,a,b,r,n);
  const strut=(m,x1,y1,x2,y2,r=.009,z=0,n=6)=>line(m,[x1,y1,z],[x2,y2,z],r,n);
  const hoop=(m,x,y,z,r,t,arc=2*Math.PI,tilt=0,N=36)=>{
    const mesh=new T.Mesh(new T.TorusGeometry(r,t,6,N,arc),m);
    mesh.position.set(x,y,z);mesh.rotation.z=tilt;g.add(mesh);
  };
  for(const u of [-1,1]){
    const x=u*.537,y=.33;
    hoop(rubber,x,y,0,.311,.018);
    hoop(chrome,x,y,0,.286,.009);
    hoop(paint,x,y,0,.342,.015,u===1?2.09:2.77,u===1?.83:.39,22);
    for(let j=0;j<24;j++){
      const a=j*Math.PI/12;
      line(wire,[x+.019*Math.cos(a+.9),y+.019*Math.sin(a+.9),(j%2?1:-1)*.023],
        [x+.286*Math.cos(a),y+.286*Math.sin(a),0],.0018,3);
    }
    box(g,reflect,x+.161,y+.151,.008,.056,.019,.01,0,0,.762);
    line(chrome,[x,y,-.058],[x,y,.058],.027,8);
    strut(chrome,x,y,x+u*.31,y+.155,.004,.022);
  }
  const crank=[-.116,.297,0];
  line(paint,crank,[-.26,.782,0],.021,8);
  line(paint,crank,[.23,.507,0],.028,8);
  strut(paint,.23,.507,.408,.804,.027);
  strut(paint,-.147,.434,.107,.541,.015);
  strut(paint,.107,.541,.369,.769,.015);
  strut(paint,.444,.654,.378,.869,.024);
  for(const u of [-1,1]){
    const z=.041*u;
    line(paint,[-.537,.33,z],[-.24,.693,0],.013);
    line(paint,[-.537,.33,z],[-.116,.297,z],.015);
    line(paint,[.537,.33,z],[.475,.472,z],.014);
    line(paint,[.475,.472,z],[.441,.668,u*.02],.016);
    strut(chrome,-.537,.33,-.66,.724,.006,z);
    strut(chrome,-.727,.724,-.253,.724,.009,z);
    strut(black,-.537,.33,-.647,.002,.009,z*1.9);
    line(chrome,[.537,.33,z],[.705,.802,z],.006);
    strut(chrome,-.116,.297,-.116+u*.072,.297+u*.136,.013,.078*u);
    box(g,black,-.116+u*.072,.297+u*.136,.119*u,.072,.023,.092);
  }
  for(let x=-.697;x<-.295;x+=.082)line(chrome,[x,.724,-.059],[x,.724,.059],.006);
  line(black,[-.647,.002,-.09],[-.647,.002,.09],.009);
  box(g,tail,-.84,.51,0,.024,.052,.045,0,0,-.47);
  line(chrome,[-.116,.297,-.08],[-.116,.297,.08],.023,9);
  line(paint,[-.116,.297,.056],[-.116,.297,.066],.102,22);
  line(paint,[-.537,.33,.056],[-.537,.33,.066],.059,14);
  box(g,paint,-.338,.339,.061,.401,.113,.014,0,0,.038);
  strut(black,-.534,.274,-.119,.195,.005,.056);
  strut(chrome,-.259,.782,-.285,.881,.016);
  const seat=new T.Mesh(new T.SphereGeometry(1,12,7),black);
  seat.scale.set(.126,.04,.093);seat.position.set(-.285,.88,0);g.add(seat);
  box(g,black,-.195,.89,0,.106,.037,.081,0,0,.039);
  strut(chrome,.378,.869,.332,1.043,.014);
  line(chrome,[.332,1.043,-.121],[.332,1.043,.121],.013);
  for(const u of [-1,1]){
    line(chrome,[.332,1.043,u*.121],[.212,1.126,u*.25],.012);
    line(rubber,[.212,1.126,u*.25],[.083,1.121,u*.26],.018);
    line(chrome,[.201,1.113,u*.246],[.131,1.064,u*.256],.007);
    line(black,[.205,1.11,u*.242],[.402,.853,u*.161],.003);
    line(black,[.402,.853,u*.161],[.478,.481,u*.049],.003);
  }
  strut(chrome,.388,.85,.51,.845,.009);
  box(g,wire,.628,.777,0,.255,.015,.285);
  for(const u of [-1,1]){
    for(const h of [0,.19,.239]){
      const x=.128+h*.168,z=.14+h*.169;
      line(wire,[.628-u*x,.78+h,-z],[.628-u*x,.78+h,z],.005);
      line(wire,[.628-x,.78+h,u*z],[.628+x,.78+h,u*z],.005);
    }
    for(let j=-5;j<=5;j++){
      line(wire,[.628-u*.128,.78,j*.028],[.628-u*.168,1.019,j*.036],.0024,4);
      line(wire,[.628-j*.0256,.78,u*.14],[.628-j*.0336,1.019,u*.18],.0024,4);
    }
  }
  line(chrome,[.508,.504,.063],[.606,.504,.063],.038,10);
  line(glass,[.606,.504,.063],[.616,.504,.063],.034,10);
}
