// A miniature nursery. All the foliage is painted once to a cutout atlas.
// Give the canopy outward-facing, spherically interpolated lighting normals
// so that individual intersecting sprays don't look like flat paper.
function nursery(T, r) {
  const cvs = document.createElement('canvas');
  cvs.width = 2048; cvs.height = 1024;
  const ctx = cvs.getContext('2d');
  function line(x,y,u,v,t,color) {
    ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(u,v);
    ctx.strokeStyle = color; ctx.lineWidth = t; ctx.stroke();
  }
  function blade(x,y,a,len,diam,hue,l,sat=29) {
    const color=k=>'hsl('+hue+','+sat+'%,'+(l*k)+'%)';
    const bend=r(-.25,.25)*diam;
    ctx.save(); ctx.translate(x,y); ctx.rotate(a);
    ctx.beginPath(); ctx.moveTo(0,0);
    for(let i of [1,-1]) {
      ctx.bezierCurveTo(len*.16,diam*i*.54,len*.54,diam*i*.64+bend,len,bend);
      ctx.lineTo(0,0); ctx.fillStyle=color(i===1?1:r(.56,.9)); ctx.fill(); ctx.beginPath();ctx.moveTo(0,0);
    }
    if(diam>8) line(0,0,len*.86,bend*.8,diam*.03,color(1.3));
    if(diam>36) for(let j=1;j<6;j++) for(let i of [1,-1]) {
      let t=j*.133;
      line(t*len,t*bend,(t+.18)*len,t*bend+diam*i*.29*Math.sin(t*3.1+.36),1.4,color(.97));
    }
    ctx.restore();
  }
  for(let cell=0;cell<8;cell++) {
    ctx.save();ctx.translate((cell%4)*512+256,Math.floor(cell/4)*512+256);
    ctx.beginPath();ctx.rect(-247,-247,494,494);ctx.clip();
    if(cell===7) { // Single, folded leaf for larger foreground plants
      blade(-233,0,0,462,177,97,48);
    } else if(cell===6) { // Mopheads of hydrangeas
      for(let j=0;j<175;j++){
        const d=Math.sqrt(r())*198, a=r(0,6.28),x=Math.cos(a)*d,y=Math.sin(a)*d,L= r(62,90)-d*.11;
        for(let k=0;k<4;k++) blade(x,y,a+k*1.57,r(21,34),r(19,38),r(215,285),L,14);
        ctx.fillStyle='#fdefbc';ctx.fillRect(x-3,y-3,6,6);
      }
    } else {
      const pine=cell===3||cell===4, shrub=cell===5;
      const count=shrub?6:pine?23:cell===0?18:cell===1?12:8;
      for(let j=0;j<count;j++){
        const a=(j*2.4+r(-.3,.3)), d=r(87,shrub?153:201);
        const x=Math.cos(a)*d,y=Math.sin(a)*d;
        const hue=pine?r(97,135):r(69,116);
        line(0,0,x,y,shrub?7:r(1.5,4),'#53432a');
        for(let k=0;k<(pine?7:shrub?6:11);k++){
          const f=r(.24,1.08), b=a+(k%2?1:-1)*r(.25,1.58);
          const u=x*f+Math.cos(b)*r(6,30),v=y*f+Math.sin(b)*r(6,30);
          line(x*f,y*f,u,v,1.8,'#534432');
          if(pine){
            const b2=(cell===4?b:-1.57)+r(-.9,.9);
            for(let n=0;n<17;n++) blade(u,v,b2+r(-1,1),r(21,59),r(1.4,4.2),hue,r(19,48));
          } else {
            const l=shrub?r(58,107):r(26,56);
            blade(u,v,b,l,l*r(.34,.76),hue+r(-9,9),r(27,53));
          }
        }
      }
    }
    ctx.restore();
  }
  const tex=new T.CanvasTexture(cvs); tex.colorSpace=T.SRGBColorSpace;
  tex.anisotropy=2;
  return tex;
}

import * as T from 'three';
const v=(...a)=>new T.Vector3(...a);
const up=v(0,1,0), pi=Math.PI;
const add=(p,x,y,z)=>v(p.x+x,p.y+y,p.z+z);

export function gardens(c){
  let seed=667232;
  const r=(lo=0,hi=1)=>lo+(hi-lo)*((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const pick=arr=>arr[Math.floor(r()*arr.length)];
  const rgb=(color,k=1)=>new T.Color(color).multiplyScalar(k);
  const tex=nursery(T,r);
  let g,near;
  function stream(){
    const pos=[],norm=[],uv=[],tint=[],tri=[];
    return {
      start:()=>pos.length/3,
      put(p,n,color,u=0,vv=0){
        const P=p.clone().applyMatrix4(g.matrixWorld);
        const N=n.clone().transformDirection(g.matrixWorld);
        pos.push(P.x,P.y,P.z); norm.push(N.x,N.y,N.z);
        uv.push(u,vv);tint.push(color.r,color.g,color.b);
      },
      quad(a,b,d,e){tri.push(a,b,d,a,d,e)},
      draw(mat,name,shadow=true) {
        const geom=new T.BufferGeometry();
        for(let [key,arr,stride] of [['position',pos,3],['normal',norm,3],['uv',uv,2],['color',tint,3]])
          geom.setAttribute(key,new T.Float32BufferAttribute(arr,stride));
        geom.setIndex(tri);
        const mesh=new T.Mesh(geom,mat);
        mesh.name=name; mesh.castShadow=mesh.receiveShadow=shadow;
        mesh.userData.garden=true;
        c.scene.add(mesh);
      }
    };
  }
  const solid=stream(),leaf=stream(),shade=stream();
  // Build a single lathed body from a radius/height profile.
  function loft(origin,axis,profile,sides,col,bark=false){
    const A=axis.clone().normalize(), B=v().crossVectors(A,Math.abs(A.y)>.96?v(0,0,1):up).normalize(),C=v().crossVectors(A,B);
    let start=solid.start();
    for(let i=0;i<sides;i++){
      const t=i*pi*2/sides;
      const normal=B.clone().multiplyScalar(Math.cos(t)).addScaledVector(C,Math.sin(t));
      const noise=bark?r(.44,1.23):r(.89,1.03);
      for(let j=0;j<profile.length;j++){
        const [radius,h,brightness,paint]=profile[j];
        const [ra,ha]=profile[Math.max(j-1,0)], [rb,hb]=profile[Math.min(j+1,profile.length-1)];
        const n=normal.clone().multiplyScalar(hb-ha).addScaledVector(A,ra-rb).normalize();
        const furrow=bark&&sides>6?Math.sin(i*32.2+j*3.21+origin.y*6.29):0;
        const p=origin.clone().addScaledVector(normal,radius*(1+.064*furrow)).addScaledVector(A,h);
        solid.put(p,n,rgb(paint||col,noise*brightness*(1+.22*furrow)));
        const a=start+i*profile.length+j,b=start+((i+1)%sides)*profile.length+j;
        if(j) solid.quad(a-1,b-1,b,a);
      }
    }
  }
  function twig(from,to,base,end,shade=1){
    let axis=to.clone().sub(from),len=axis.length();
    if(base>.039){
      // A flared collar at the fork blends the two overlapping tapered tubes.
      const shape=[[base*.66,-base*.69,.44*shade],[base*1.17,-base*.1,.71*shade],
                  [base,base*.97,.84*shade],[.5*(base+end),len*.49,shade],
                  [end*1.15,len,shade],[end*.26,len+end*.94,.67*shade]];
      const savedSeed=seed;
      loft(from,axis,shape,base>.08?19:11,0x5d5042,true);
      seed=savedSeed;
      for(let i=0;i<(base>.08?9:6);i++) r();
    } else {
      loft(from,axis,[[base,-base*.37,.65*shade],[end,len+end*.58,shade]],base>.032?6:4,0x615544,true);
    }
  }
  function card(center,dir,side,index,tint,n){
    const a=leaf.start();
    for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      const p=center.clone().addScaledVector(dir,i).addScaledVector(side,j);
      const N=n.clone().addScaledVector(dir,.4*i).addScaledVector(side,.4*j).normalize();
      leaf.put(p,N,tint,((index%4)+(i>0?1:0))*.25,(1-Math.floor(index/4)+(j>0?1:0))*.5);
    }
    leaf.quad(a,a+1,a+2,a+3);
  }
  function spray(center,span,cell,tone,flatness=1,yaw=r(0,pi*2)){
    const D=v(Math.cos(yaw),r(-.28,.28)*flatness,Math.sin(yaw)).normalize();
    const B=v().crossVectors(D,up).normalize().multiplyScalar(r(-.82,.82)).addScaledVector(up,r(.54,1)).normalize();
    B.y*=flatness;
    const n=v().crossVectors(D,B).normalize();
    if(n.y<0)n.negate();
    n.y+=.37;n.normalize();
    card(center,D.multiplyScalar(span),B.multiplyScalar(span),cell,tone,n);
  }
  function foot(x,z,rad) {
    const a=shade.start();
    for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]])
      shade.put(v(x+rad*i,.025,z+rad*j),up,rgb(0x080a0a),(i+1)/2,(j+1)/2);
    shade.quad(a,a+1,a+2,a+3);
  }
  function tree(x,z,height,pine){
    const base=v(x,.09,z);
    const drift=r(-.13,.13)*height;
    const tint=pick(pine?[0x9ea974,0x91a07c,0xb1b881]:[0xb2b681,0xd8d696,0x92af81,0xa4ad91,0xd7b061]);
    const scale=height/6.7;
    const segments=pine?9:7;
    let trunk=base;
    for(let i=1;i<=segments;i++){
      const f=i/segments;
      const crown=v(x+drift*f+r(-.22,.22),height*f,z+.77*f+.48*Math.sin(f*2.7)+r(-.16,.18));
      twig(trunk,crown,scale*(.184*(1-f)+.035),scale*(.182*(1-f)+.012));
      trunk=crown;
      if(f<.39) continue;
      const shape=.28+.8*(1-Math.pow(f-.46,2)*3);
      for(let j=0;j<(pine?2:3);j++){
        const angle=2*pi*j/(pine?2:3)+i*2.41+r(-.46,.46);
        const dx=Math.cos(angle),dz=Math.sin(angle);
        const len=r(1.4,2.65)*scale*shape;
        const far=v(crown.x+dx*len,crown.y+len*(pine?r(.02,.3):r(.26,1.02)),Math.max(-1.09,crown.z+dz*len));
        const bend=crown.clone().lerp(far,.46).add(v(r(-.26,.26),r(-.34,.16),r(-.2,.2)));
        twig(crown,bend,.077*scale*shape,.051*scale*shape);
        twig(bend,far,.054*scale*shape,.022*scale*shape);
        const shoots=near?6:4;
        for(let k=0;k<shoots;k++){
          const start=bend.clone().lerp(far,k/shoots);
          const direction=r(-1.22,1.22)+angle;
          const breadth=r(.38,.96)*scale;
          const tip=add(start,breadth*Math.cos(direction),breadth*(pine?r(.18,.41):r(.45,1.35)),breadth*Math.sin(direction));
          tip.z=Math.max(-.94,tip.z);
          twig(start,tip,.024*scale,.006*scale);
          const span=(pine?.63:.86)*scale*r(.73,1.23);
          const b=(.51+.6*f)*r(.72,1.3);
          for(let q=0;q<(near?6:4);q++){
            const dy=r(-.29,.36);
            const p=add(tip,r(-.39,.39)*span,dy*span*(pine?.45:1),r(-.39,.39)*span);
            const cell=pine?(q%2?3:4):(q<2?0:q<4?1:2);
            spray(p,span*r(.84,1.15),cell,rgb(tint,(1.16+dy)*b),pine?.54:1);
          }
        }
      }
    }
  }
  function leaves(p,scale,count,tint) {
    for(let j=0;j<count;j++){
      const a=j*2.4+r(-.25,.25),d=r(.53,1.12)*scale;
      const angle=(j/count)*1.34+r(-.06,.21);
      const dir=v(Math.cos(a)*Math.cos(angle),Math.sin(angle),Math.sin(a)*Math.cos(angle)).multiplyScalar(d*.5);
      const side=v(-Math.sin(a),r(-.37,.37),Math.cos(a)).multiplyScalar(d*r(.11,.24));
      card(p.clone().add(dir),dir,side,7,rgb(tint,r(.84,1.31)),up);
    }
  }
  function bush(p,h,flowers){
    const tint=pick([0x9bae70,0xe1e7ad,0xa6b982,0xcfc981]);
    const blossom=pick([0xaaa1ff,0xff8791,0xffded5,0xcfdbff,0xf55b80]);
    const n=near?9:5;
    for(let j=0;j<n;j++){
      const a=j*2.4;
      const rad=h*r(.12,.49);
      const tip=add(p,Math.sin(a)*rad,h*r(.48,.96),Math.cos(a)*rad*.66);
      twig(p,tip,.012*h+.004,.004*h);
      for(let k=0;k<4;k++){
        const t=.42+.19*k;
        const q=p.clone().lerp(tip,t);
        spray(q,h*r(.23,.4),h>1?1:5,rgb(tint,(t+.26)*r(.77,1.19)));
      }
      if(flowers && j%2===0){
        const end=add(tip,0,h*.135,0);
        const d=Math.min(.104,h*.139);
        for(let k=0;k<3;k++) spray(end,d,6,rgb(blossom,1.37),1,k*2.4);
      }
    }
  }
  const potColors=[0x9e5033,0xa24e2d,0x763d2c,0xb06546,0xc9c2ac,0x364846,0x757969,0x505763,0x43414a];
  function pot(x,z,R){
    const h=R*r(1.14,2.01);
    const p=v(x,0,z), col=pick(potColors);
    foot(x,z,R*1.58);
    const rim=pick([col,col,col,0xe3d8c3]);
    const profile=[
      [.65*R,-.006,.3],[.7*R,h*.13,.67],[.906*R,h*.74,.88],
      [.91*R,h*.79,.58],[R,h*.8,.84,rim],[R,h,1.16,rim],
      [.9*R,h,1,rim],[.89*R,h*.89,.57],[.002,h*.89,.69,0x261913]
    ];
    loft(p,up,near?profile:profile.filter((_,i)=>![1,2,6].includes(i)),near?15:9,col);
    const start=v(x,h*.86,z);
    if(r()<.46) leaves(start,R*r(1.5,3.4),near?25:14,pick([0xa3ba87,0xc8c66e,0xa2b681]));
    else bush(start,R*r(2.21,4.68),r()<.58);
  }
  const trough=c.mat(0xada38d),lip=c.mat(0xd2cab5),dirt=c.mat(0x2b2019);
  function planter(x,z,l){
    c.box(g,trough,x,.108,z,l,.22,.295);
    c.box(g,lip,x,.218,z,l+.038,.043,.329);
    c.box(g,dirt,x,.242,z,l-.027,.012,.267);
    for(let i=0;i<4;i++){
      const X=x+(i-1.5)*l*.24;
      foot(X,z,.27);
      if(i===1||i===3) leaves(v(X,.233,z),.31,18,0xa3ba87);
      else bush(v(X,.233,z),r(.29,.39),true);
    }
  }
  for(const lot of c.lots) {
    const {i,s,w}=lot;
    g=lot.g; near=lot.near;
    g.updateWorldMatrix(true,false);
    seed=33453+(i+3)*651+s*321;
    const specimen=(s>0?[0,2,5,7]:[-1,1,3,4,6]).includes(i);
    if(specimen) {
      const pine=s>0?i===2||i===7:i===1||i===4;
      tree(w*(i===0?.06:.31),-.92,i===0?6.15:r(4.51,6.62),pine);
    }
    // Clipped hedges and shrubs, deliberately asymmetric around the door.
    for(let j=0;j<(near?5:3);j++){
      const x=w*(j*.085+.015);
      bush(v(x,.095,r(-1.13,-.63)),r(1.14,2.29),false);
    }
    if(i%3!==2||s>0){
      const n=near?Math.floor(r(3,7)):2;
      let x=-w*.056;
      if((i+s+5)%4===0||i===0&&s<0){
        planter(.19,.216,1.02);x=.76;
      }
      for(let j=0;j<n;j++){
        const rad=r(.106,.202);
        x+=rad;
        if(x+rad>w*(i===1&&s===1?.21:.436)) break;
        const P=v(x,0,.26).applyMatrix4(g.matrixWorld);
        const posts=s>0?[-18,-3,16,39,65]:[-12,5.5,31,49,69];
        if(posts.some(d=>Math.abs(P.z+d)<.23+rad)){
          x+=.46+rad;
          continue;
        }
        pot(x,.09+rad+r(-.028,.072),rad);
        x+=rad+r(.037,.195);
      }
    }
    if(!near) continue;
    for(let j=0;j<26;j++){
      const x=w*r(-.47,.49);
      if(Math.abs(x+w*.21)<.84)continue;
      const orig=v(x,.012,r(.06,.19));
      leaves(orig,r(.046,.17),9,0x9dac67);
    }
    // Windblown leaves just inside the gutter.
    for(let j=0;j<24;j++){
      const a=r(0,pi*2),d=r(.018,.054);
      const p=v(w*r(-.48,.48),r(.005,.008),r(.36,1.08));
      const dir=v(Math.cos(a)*d,.002,Math.sin(a)*d);
      const side=v(-Math.sin(a)*d*.47,.001,Math.cos(a)*d*.47);
      card(p,dir,side,7,rgb(pick([0xf79846,0xffea64,0x998451,0xf6aa71]),1.4),up);
    }
  }
  const shadow=document.createElement('canvas');
  shadow.width=shadow.height=64;
  const ctx=shadow.getContext('2d'),grad=ctx.createRadialGradient(32,32,0,32,32,32);
  grad.addColorStop(0,'white');grad.addColorStop(.45,'rgba(255,255,255,.81)');grad.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=grad;ctx.fillRect(0,0,64,64);
  solid.draw(new T.MeshStandardMaterial({vertexColors:true,roughness:.82}),'Pottery and wood');
  const foliage=new T.MeshStandardMaterial({vertexColors:true,roughness:.72,map:tex,alphaTest:.31,side:T.DoubleSide});
  leaf.draw(foliage,'Garden canopy');
  shade.draw(new T.MeshBasicMaterial({map:new T.CanvasTexture(shadow),transparent:true,opacity:.79,depthWrite:false,side:T.DoubleSide,vertexColors:true}),'Pot shadows',false);
}
