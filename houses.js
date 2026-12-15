// Timber and postwar stucco houses. Dimensions in metres.
import * as THREE from 'three';

function randomStream(seed) {
  return () => ((seed = (Math.imul(seed,1664525)+1013904223) >>> 0) / 4294967296);
}

// A different view through each translucent sash. Painted in linear light in
// the shader, with a baked interior behind folds in the fabric and frosted glass.
function pane(kind) {
  const rand = randomStream(79521+kind);
  const canvas = document.createElement('canvas');
  canvas.width=512; canvas.height=384;
  const ctx=canvas.getContext('2d'), on=kind>0;
  const glow=ctx.createRadialGradient(198+rand()*90,55,4,240,116,372);
  const palette=[
    ['#8395bf','#6f7897','#374059','#1d202b'],
    ['#fff3d0','#ffce86','#d88446','#703521'],
    ['#fffde6','#ffdfa3','#c49971','#714435'],
    ['#ffdc90','#e99d54','#905031','#41261a'],
    ['#ffebc7','#ffcc8a','#df9850','#814326']
  ][kind];
  palette.forEach((v,i)=>glow.addColorStop([0,.25,.68,1][i],v));
  ctx.fillStyle=glow;ctx.fillRect(0,0,512,384);
  ctx.save();
  ctx.fillStyle=on?'#392019':'#0f1423';
  ctx.filter=on?'blur(13px)':'blur(4px)';
  ctx.globalAlpha=on?.48:.7;
  for(let j=0;j<10;j++){
    const x=rand()*512-67, y=(on?260:120)+rand()*180;
    ctx.fillRect(x,y,40+rand()*140,400);
  }
  if(on) {
    ctx.fillRect(460,-80,52,460);
    ctx.fillRect(-12,0,60,444);
    ctx.fillRect(80+rand()*175,-40,12,490);
  } else {
    ctx.strokeStyle='#181927';ctx.lineWidth=5;
    for(let j=0;j<5;j++){
      const y=rand()*120;
      ctx.beginPath();ctx.moveTo(-20,y);ctx.quadraticCurveTo(250,120+y,555,150+y);ctx.stroke();
    }
  }
  ctx.restore();
  for(let j=0;j<512;j++) {
    const f=Math.sin(j*.19+1.8*Math.cos(j*.037))*.55+.36*Math.sin(j*.48)+Math.sin(j*.088)*.22;
    ctx.fillStyle=f>0?'#fff3ce':'#23141c';
    ctx.globalAlpha=Math.abs(f)*(on?.19:.055);ctx.fillRect(j,0,1,384);
  }
  ctx.fillStyle='#241516';
  if(kind===2 || kind===0)for(let j=0;j<384;j+=11){ctx.globalAlpha=kind===2?.34:.13;ctx.fillRect(0,j,512,3);}
  if(kind===4){
    ctx.globalAlpha=.58;
    for(let j=0;j<512;j+=64)ctx.fillRect(j,0,4,390);
    for(let j=0;j<384;j+=76)ctx.fillRect(0,j,512,4);
  }
  ctx.globalAlpha=.36;
  for(const t of [0,1,2,3]){
    ctx.fillRect(t*2,t*2,512-t*4,2);
    ctx.fillRect(t*2,384-t*2-2,512-t*4,2);
    ctx.fillRect(t*2,0,2,384);
    ctx.fillRect(510-t*2,0,2,384);
  }
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  return new THREE.MeshBasicMaterial({map,color:new THREE.Color().setScalar([.34,2.65,1.48,.83,2][kind])});
}

function roof(c,g,near,span,r,top,pitch,wall,finish,fascia,wood,dark,pipe) {
  const {box,rod}=c;
  const half=span*.5, height=r*pitch;
  const slope=Math.atan(pitch), R=r+.55, X=half+.34;
  // The triangle closes the space between the two timber-framed floors and roof.
  for (const s of [-1,1]) {
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position',new THREE.Float32BufferAttribute([
      half*s,top,-s*r, half*s,top,s*r, half*s,top+height,0
    ],3));
    geom.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,r*.67,0,r*.333,height*.333],2));
    geom.setIndex([0,2,1]);geom.computeVertexNormals();
    g.add(new THREE.Mesh(geom,wall));
    const face=half*s;
    box(g,wood,face,top,0,.075,.14,2*r);
    box(g,wood,face,top+height*.5,0,.072,height,.106);
    const ventY=top+height*.4;
    box(g,dark,face+s*.045,ventY,0,.054,.4,1.06);
    for(let j=-2;j<=2;j++)box(g,wood,face+s*.08,ventY+.08*j,0,.06,.035,1.12);
    for(const j of [-1,1]) {
      box(g,wood,face,top+height*.29,j*r*.4,.052,.58*height,.083);
      box(g,fascia,X*s,top+height-R*pitch*.5+.03,j*R*.5,.13,.20,R/Math.cos(slope)+.13,slope*j);
      box(g,finish,X*s,top+height-R*pitch*.5+.16,j*R*.5,.17,.10,R/Math.cos(slope)+.21,slope*j);
    }
    // Sloped soffit with a close-spaced projecting rafter line under each eave.
    const E=top+height-pitch*R;
    box(g,wood,0,top+height-pitch*R*.5+.02,s*R*.5,2*X,.145,R/Math.cos(slope),s*slope);
    box(g,fascia,0,E,s*(R-.028),2*X,.175,.096);
    if(near)for(let x=-half+.05;x<half;x+=.46)
      box(g,wood,x,E-.023,s*(R-.26),.079,.104,.5/Math.cos(slope),s*slope);
    rod(g,pipe,[-X,E-.066,s*(R+.083)],[X,E-.066,s*(R+.083)],.074);
    if(near)for(let x=-half+.15;x<half;x+=.74)
      box(g,fascia,x,E-.12,s*(R+.03),.045,.06,.216);
    // Concave pan and roll profile of overlapping kawara tiles.
    const n=Math.round(2*X/.286), pts=[], uv=[], ix=[];
    const profile=near?[[0,0],[.32,-.012],[.64,.0],[.78,.047],[.89,.059],[.97,.042]]:[[0,0],[.72,.01],[.89,.045]];
    for(let i=0; i<=n*profile.length; i++) {
      const [f,dy]=profile[i%profile.length];
      const x=(Math.floor(i/profile.length)+f)*2*X/n-X;
      const y=top+height+dy+.105, t=i*3;
      pts.push(x,y,0,x,y-R*pitch,R*s,x,E+.022,R*s);
      uv.push(x/3,0,x/3,R/3,x/3,(R+.08)/3);
      if(i)for(let j=0;j<2;j++) {
        const a=t-3+j,b=t+j;
        if(s===1)ix.push(a,a+1,b,b,a+1,b+1);
        else ix.push(a,b,a+1,b,b+1,a+1);
      }
    }
    const tiles=new THREE.BufferGeometry();
    tiles.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
    tiles.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));tiles.setIndex(ix);
    tiles.computeVertexNormals();g.add(new THREE.Mesh(tiles,finish));
    if(near)for(let z=.28;z<R;z+=.285)box(g,finish,0,top+height+.107-z*pitch,z*s,X*2,.025,.044);
    box(g,fascia,s*(X+.02),top+height+.26,0,.13,.34,.34);
    rod(g,finish,[s*X,top+height+.37,0],[s*(X+.16),top+height+.37,0],.117);
  }
  for(let j=0;j<3;j++)box(g,finish,0,top+height+.15+j*.07,0,2*X+.08,.068,.35-.043*j);
  rod(g,finish,[-X,top+height+.36,0],[X,top+height+.36,0],.107);
}

export function houses(c) {
  const {box,rod,mat,light}=c;
  const panes=[0,1,2,3,4].map(pane);
  const dark=mat(0x201d1a), metal=mat(0x615f59,null,.53), black=mat(0x2b2928,null,.45),
    foundation=mat(0xc0c0bd,'concrete'), timber=mat(0x77503b,null,.79),
    grey=mat(0x989896,null,.54), white=mat(0xd4d2c1,null,.7),
    bulb=mat(0xffcf8d,null,.45,0xffaa58,4.6);
  for(const lot of c.lots){
    const {g,i,s,w,near}=lot;
    const n=(i+3)*2+(s===1?1:0), rand=randomStream(22466+n*44113);
    const pick=a=>a[Math.floor(rand()*a.length)];
    const style=[3,1,4,0,2,3,2,1,0,3,1,4,0,3][n%14];
    const traditional=style===0||style===2, gable=style===3||style===0;
    const cladding=mat(pick([0xc2a189,0x988071,0xc7aa9d,0xe0c7ae,0xafa090]),'wood');
    const plaster=mat(pick([0xe6dbbf,0xe3dfc8,0xbabbad,0xe5ded4,0xb4c5c5,0xd8c09e]),'stucco');
    const walls=traditional?cladding:plaster, upper=style===0?cladding:plaster;
    const pipe=traditional?black:pick([grey,metal,white]);
    const frame=traditional?pick([dark,timber]):pick([metal,black,grey,black]);
    const beams=traditional?dark:pick([black,timber,metal]);
    const trim=traditional?dark:pick([black,white,metal]);
    const tile=mat(pick([0x858991,0x85858a,0x637387,0x796b65,0x63636a]),'tile',.72);
    const awning=mat(pick([0x485555,0x464649,0x554138,0x34464e]),null,.47);
    const F=-1.7, L=w-.90-rand()*.57, D=6.4, H=2.91+rand()*.23;
    const setBack=[.12,.45,.57,.18,.58][style]+rand()*.34;
    const U=F-setBack, M=L-(style===4?.82:0), V=D-setBack;
    const eave=H+2.48+rand()*.38;
    const B=(...a)=>box(g,...a), A=(...a)=>rod(g,...a);
    B(foundation,0,.24,F-D*.5,L+.06,.35,D+.09);
    B(walls,0,(H+.405)/2,F-D*.5,L,H-.405,D);
    B(upper,0,(H+eave)/2,U-V*.5,M,eave-H,V);
    B(beams,0,.43,F-D*.5,L+.08,.08,D+.094);
    B(beams,0,H-.14,F-D*.5,L+.085,.15,D+.106);
    for(const j of [-1,1]){
      B(beams,j*L*.5,(H+.41)/2,F,L*.011,H-.41,.08);
      B(beams,j*M*.5,(H+eave)/2,U,M*.011,eave-H,.08);
      if(traditional){
        B(beams,j*M*.22,(H+eave)/2,U,.08,eave-H,.061);
        B(beams,j*L*.028,(H+.41)/2,F,.09,H-.41,.08);
      }
      // Return walls are visible between adjacent buildings.
      for(let k=0;k<2;k++){
        const x=j*(k?M:L)*.5, y=k?H+1.32:1.75, z=(k?U:F)-1.88;
        B(frame,x,y,z,.081,1.16,1.65);
        B(panes[0],x+.048*j,y,z,.013,1.08,1.55);
        B(frame,x+.058*j,y,z,.044,1.11,.045);
        B(awning,x+.14*j,y+.68,z,.42,.052,1.91,0,0,-.13*j);
        if(near)B(trim,x+.076*j,y-.61,z,.2,.06,1.72);
      }
    }
    const roofGroup=new THREE.Group();roofGroup.position.set(0,eave,U-V/2);
    roofGroup.rotation.y=gable?Math.PI/2:0;g.add(roofGroup);
    const pitch=.33+rand()*.17;
    roof(c,roofGroup,near,gable?V:M,(gable?M:V)/2,0,pitch,upper,tile,trim,beams,dark,pipe);

    // Rooftop TV aerials and wind braces interrupt the ridge silhouette.
    if(near && (n%3===0 || n%5===0)){
      const apex=(gable?M:V)*.5*pitch+.315, u=-1.52, top=apex+1.95;
      const R=(p,q,r)=>rod(roofGroup,metal,p,q,r,5);
      R([u,apex,0],[u,top+.075,0],.021);
      for(const j of [-1,1]){
        R([u,apex+.7,0],[u+j*.42,apex-.655,j*1.04],.014);
        R([u,apex+1.46,0],[u-j*1.31,apex-1.18,j*2.16],.0045);
      }
      R([u-.66,top,0],[u+.71,top,0],.019);
      for(let h=0;h<9;h++){
        const x=u-.59+h*.153,z=.386-h*.019;
        R([x,top,-z],[x,top,z],.012);
      }
      R([u-.57,top-.142,-.46],[u-.57,top-.142,.46],.012);
      R([u-.57,top-.142,0],[u-.57,top+.04,0],.014);
    }

    function sash(x,y,f,b,h,k,ground=false) {
      B(dark,x,y,f+.04,b+.16,h+.14,.11);
      B(panes[k],x,y,f+.098,b,h,.02);
      if(k)light(g,x,y,f+.49,[0,0xffb66d,0xffcc88,0xff9755,0xffb569][k],[0,2.6,1.68,1.04,2.21][k],3.6);
      for(const j of [-1,1]){
        B(frame,x+j*(b*.5+.027),y,f+.113,.059,h+.08,.087);
        B(frame,x,y+j*(h*.5+.013),f+.127,b+.15,.048,.082);
      }
      const m=b>2.3?4:2;
      for(let j=1;j<m;j++)B(frame,x+b*(j/m-.5),y,f+.13,j===m/2?.056:.033,h,.068);
      B(frame,x,y-h*.125,f+.122,b,.037,.053);
      B(trim,x,y-h*.5-.057,f+.102,b+.24,.068,.28);
      if(ground&&near)for(let j=0;j<=12;j++)B(beams,x+b*(j/12-.5),y,f+.213,.025,h+.08,.036);
      if(near){
        B(frame,x+.033,y-.11,f+.172,.019,.163,.045);
        B(dark,x,y+h*.5+.094,f+.084,b+.17,.06,.26);
      }
    }
    const balcony=style===4||style===1||rand()>.71;
    for(let j of [-1,1]){
      const k=n===7&&j===1 ? 3 : (rand()>(j===1?.56:.49)?pick([1,2,3,4]):0);
      const b=M*[.335,.369,.328,.273,.31][style], x=j*M*.25, h=balcony?1.94:(style===3?1.12:1.36);
      sash(x,H+(balcony?1.07:1.39),U,b,h,k);
      if(!k&&rand()>.5){
        const p=b*pick([.41,.67,1]);
        B(metal,x+j*(b-p)*.5,H+(balcony?1.07:1.39),U+.188,p,h+.03,.071);
        const step=near?.084:.19;
        for(let z=.02;z<h;z+=step)B(frame,x+j*(b-p)*.5,H+(balcony?1.07:1.39)-h/2+z,U+.229,p,.013,.035);
      }
    }
    const downstairs=rand()>.36?pick([1,2,4]):0;
    if(style===3) {
      for(const j of [-1,1])sash(L*(.245+j*.097),1.76,F,L*.132,1.07,downstairs,false);
    } else {
      const z=style===1?.255:0;
      if(z){
        B(plaster,L*.245,1.57,F+.12,L*.36,1.38,.268);
        B(awning,L*.245,2.31,F+.215,L*.386,.054,.531,.15);
        B(beams,L*.245,.859,F+.14,L*.371,.083,.381);
      }
      sash(L*.245,z?1.57:1.67,F+z,L*(z?.307:.339),z?1.13:1.34,downstairs,style!==1);
    }
    const door=-w*.21;
    B(foundation,door,.183,F+.39,2.11,.16,.845);
    B(foundation,door,.146,F+.92,2.25,.083,.281);
    B(dark,door,1.356,F+.036,1.94,2.23,.15);
    const hall=rand()>.35?pick([1,2,3,4]):0;
    B(panes[hall],door,1.54,F+.112,1.77,1.685,.036);
    for(const j of [-1,1]){
      B(beams,door+j*.926,1.38,F+.154,.105,2.21,.12);
      B(cladding,door+j*.446,.508,F+.149,.856,.448,.058);
      B(frame,door,1.37+j*.692,F+.158,1.78,.071,.067);
    }
    B(beams,door,1.38,F+.172,.079,2.14,.064);
    const bars=[22,6,20,10,8][style];
    for(let j=1;j<bars;j++)B(frame,door+(j/bars-.5)*1.76,1.521,F+.154,.022,1.68,.043);
    if(style===1||style===4){
      for(const j of [-1,1]){
        B(frame,door+j*.645,1.167,F+.185,.241,1.8,.054);
        B(frame,door,1.25+j*.293,F+.182,1.773,.032,.036);
      }
      B(frame,door,1.04,F+.189,.204,1.53,.062);
    }
    B(trim,door,2.48,F+.092,2.08,.1,.24);
    B(metal,door+.072,1.08,F+.24,.037,.27,.039);
    for(const j of [-1,1])B(metal,door+.072,1.08+.11*j,F+.21,.033,.026,.087);
    const porch=n%3!==0;
    if(porch){
      const x=door+1.127;
      B(dark,x,1.92,F+.104,.215,.34,.163);
      B(bulb,x,1.92,F+.195,.166,.261,.116);
      B(metal,x,2.084,F+.168,.231,.071,.206);
      B(metal,x,1.77,F+.168,.212,.044,.209);
      light(g,x,1.9,F+.45,0xffab57,2.47,3.7);
    }
    if(hall)light(g,door,1.45,F+.52,0xffbb78,porch?1.9:1.42,3);

    // Standing seam porch roof, lintel and rain channel.
    const apex=H+.04, awF=F+.89, awD=awF-U;
    const awWidth=L+.51;
    B(awning,0,apex-awD*.128,U+awD*.5,awWidth,.075,awD*1.045,.25);
    B(beams,0,apex-awD*.255-.045,awF,awWidth,.11,.084);
    if(near)for(let x=-L*.5;x<L*.5;x+=.42){
      B(awning,x,apex-awD*.128+.054,U+awD*.5,.032,.045,awD*1.006,.25);
      B(beams,x,apex-awD*.255+.013,awF-.44,.048,.081,.89,.25);
    }
    A(pipe,[-awWidth*.5,apex-awD*.255-.08,awF+.078],[awWidth*.5,apex-awD*.255-.08,awF+.078],.055);
    if(near)c.drip(g,door+.43,apex-awD*.255-.135,awF+.078,'porch')
    if(balcony){
      const bw=M-.14, z=U+1.024, rail=pick([frame,metal,black]);
      B(trim,0,H+.063,U+.52,bw+.127,.099,1.13);
      B(beams,0,H+.144,z+.059,bw+.126,.119,.089);
      for(const j of [-1,1]) {
        B(rail,j*bw*.5,H+.682,U+.57,.067,1.087,1.014);
        B(rail,j*bw*.5,H+.678,z+.071,.069,1.068,.065);
        B(rail,j*bw*.5,H+1.213,U+.63,.088,.065,.981);
      }
      B(rail,0,H+1.205,z+.07,bw+.14,.062,.088);
      B(rail,0,H+.3,z+.07,bw+.087,.051,.056);
      if(style===4)B(mat(0x868180,null,.57),0,H+.681,z+.012,bw,.739,.044);
      const cnt=Math.ceil(bw/(near?.121:.238));
      for(let j=0;j<=cnt;j++){
        const main=j%10===0||j===cnt;
        B(rail,bw*(j/cnt-.5),H+(main?.677:.75),z+.071,main?.059:.023,main?1.067:.933,main?.065:.032);
      }
      if(near){
        for(const x of [-bw*.365,bw*.365]){
          B(trim,x,H+1.992,U+.406,.032,.044,.886);
          B(trim,x,H+2.077,U+.404,.037,.037,.874,.219);
        }
        A(grey,[-bw*.43,H+2.031,U+.77],[bw*.43,H+2.031,U+.77],.021);
      }
    }
    // Follow the downspout all the way to ground, with offsets around the eaves.
    const side=n%2?-1:1, x=side*(L/2-.13);
    const path=[[x,.125,F+.18],[x,H-.71,F+.18],[x,apex-awD*.255-.25,awF+.078],[x,apex-awD*.255-.067,awF+.078]];
    for(let j=1;j<path.length;j++)A(pipe,path[j-1],path[j],.052);
    for(const y of [.28,1.49,H-.77])B(metal,x,y,F+.124,.137,.043,.242);
    const q=-side*(M/2-.08);
    A(pipe,[q,H,U+.134],[q,eave-.58,U+.134],.049);
    A(pipe,[q,eave-.58,U+.134],[q,eave-.305,U+(gable?.27:.63)],.049);
    const gutterX=gable?-side*(M/2+.63):q;
    if(gable)A(pipe,[q,eave-.305,U+.27],[gutterX,eave-.305,U+.27],.048);
    A(pipe,[gutterX,eave-.35,U+(gable?.27:.63)],[gutterX,eave-.246,U+(gable?.27:.63)],.072);
    if(near) {
      // Service panel and small gas lines, foundation air vents.
      const p=.043*L;
      B(metal,p,1.68,F+.103,.311,.387,.196);
      B(grey,p,1.69,F+.173,.28,.341,.104);
      B(black,p,1.735,F+.234,.145,.081,.021);
      A(pipe,[p,1.79,F+.116],[p,H-.21,F+.116],.022);
      A(pipe,[p-.082,.126,F+.077],[p-.082,1.55,F+.077],.022);
      for(const j of [.165,.387]){
        B(dark,L*j,.297,F+.056,.49,.131,.035);
        for(let m=-2;m<=2;m++)B(metal,L*j+m*.083,.297,F+.078,.026,.13,.028);
      }
    }
  }
}
