// Power distribution, municipal hardware, and feeder lines.
// Coordinates are metres, +Z faces a walker entering from the south.
import * as T from 'three';
const V=(...a)=>new T.Vector3(...a);
const pi=Math.PI, up=V(0,1,0);
function painted(w,h,draw,glow=0){
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  let p=canvas.getContext('2d');draw(p,w,h);
  let map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace; map.anisotropy=4;
  return glow?new T.MeshBasicMaterial({map,color:new T.Color().setScalar(glow)}):new T.MeshStandardMaterial({map,roughness:.57});
}
function notice(p,w,h){
  p.fillStyle='#e9e5dd';p.fillRect(0,0,w,h);
  p.fillStyle='#376367';p.fillRect(5,6,w-10,h-12);
  p.fillStyle='#f4f8f3';p.font='bold 74px "Noto Sans CJK KR",sans-serif';p.textAlign='center';
  [...'을지로삼가'].forEach((c,i)=>p.fillText(c,w/2,84+i*79));
  p.fillRect(16,h-103,w-32,3);p.font='bold 73px "Noto Sans CJK KR",sans-serif';p.fillText('14',w/2,h-27);
}
export function utilities(c){
  const mat=(color,roughness=.63,metalness=.15)=>new T.MeshStandardMaterial({color,roughness,metalness});
  const lit=(a,b,d)=>new T.MeshBasicMaterial({color:new T.Color(a,b,d)});
  const iron=mat(0x5b6463,.5,.4), rubber=mat(0x15131a,.92),trim=mat(0x32363a),porcelain=mat(0xd2c9b3,.31),alloy=mat(0xadafac,.34,.55),
      amber=lit(1.3,.3,.025), milk=lit(22,9,2.5),shade=mat(0x3d5654,.33,.44),lampEdge=lit(2,.67,.12),head=lit(42,38,28),reflector=lit(.85,.81,.73);
  const address=painted(128,512,notice);
  const warning=painted(256,128,(p,w,h)=>{
    p.fillStyle='#242125';p.fillRect(0,0,w,h);p.fillStyle='#d2a325';
    for(let i=-4;i<9;i++){p.beginPath();p.moveTo(i*32,h);p.lineTo(i*32+72,0);p.lineTo(i*32+89,0);p.lineTo(i*32+17,h);p.fill()}
  });
  const unit=new T.BoxGeometry();
  function put(g,geo,m,x=0,y=0,z=0){
    let o=new T.Mesh(geo,m);g.add(o);o.position.set(x,y,z);return o;
  }
  const box=(g,m,x,y,z,w,h,d)=>{let o=put(g,unit,m,x,y,z);o.scale.set(w,h,d);return o};
  const cyl=(g,m,x,y,z,r,h,b=r,n=8)=>put(g,new T.CylinderGeometry(r,b,h,n),m,x,y,z);
  function rod(g,m,A,B,r,n=5){
    let a=V(...A),b=V(...B),v=b.clone().sub(a),o=cyl(g,m,...a.lerp(b,.5).toArray(),r,v.length(),r,n);
    o.quaternion.setFromUnitVectors(up,v.normalize()); return o;
  }
  function sag(g,A,B,r=.012,drop=.6,n=9){
    let a=V(...A),b=V(...B),mid=a.clone().lerp(b,.5);mid.y-=drop*2;
    put(g,new T.TubeGeometry(new T.QuadraticBezierCurve3(a,mid,b),n,r,3,false),rubber)
  }
  const {scene,light,center}=c;
  function lamp(g,u){
    const x=u*1.02,y=4.35;
    const curve=new T.CatmullRomCurve3([[0,y+.34,0],[u*.32,y+.36,0],[u*.82,y+.63,0],[x,y+.55,0],[x,y+.21,0]].map(a=>V(...a)));
    put(g,new T.TubeGeometry(curve,14,.027,7,false),shade);
    rod(g,iron,[0,y+.10,0],[u*.71,y+.59,0],.014);
    for(let h of [.1,.34])cyl(g,iron,0,y+h,0,.163,.074,.163,12);
    cyl(g,shade,x,y+.203,0,.065,.17,.08,16);
    cyl(g,shade,x,y+.11,0,.079,.111,.283,20);
    cyl(g,iron,x,y+.057,0,.288,.021,.288,20);
    cyl(g,lampEdge,x,y+.041,0,.28,.009,.28,20);
    put(g,new T.SphereGeometry(.156,18,10),milk,x,y+.04,0).scale.y=1.08;
    light(g,x,y-.07,0,0xffbe77,13,8,'street');
  }
  const shaft=c.mat(0xdbdad4,'concrete'),cap=mat(0x727877);
  function pole(d,u,k){
    let g=new T.Group(),x=center(d)-u*2.33;
    g.position.set(x,0,-d);scene.add(g);
    const hv=u==1;
    const height=hv?10.2:7.2;
    cyl(g,shaft,0,height/2,0,.102,height,.185,16);
    cyl(g,trim,0,.093,0,.2,.19,.202,14);
    cyl(g,warning,0,.74,0,.192,.99,.195,24);
    for(let y of [.24,1.225])cyl(g,iron,0,y,0,.196,.049,.196,20);
    if(d===6.6||d===15.3||d===31||d===-12||d===49||d===65)lamp(g,u);
    if(d===6.6||d===31){
      let o=put(g,new T.PlaneGeometry(.168,.75),address,.119,1.941,.15);
      o.rotation.y=.61;
      box(g,trim,.114,1.942,.144,.176,.758,.012).rotation.y=.61;
      for(let y of [1.64,2.24])cyl(g,iron,0,y,0,.177,.034,.178,14);
    }
    for(let y of [5.34,5.79,6.2,6.97]){
      cyl(g,cap,0,y,0,.151,.104,.151,10);
      box(g,iron,0,y,0,.89,.066,.071);
      rod(g,iron,[0,y-.31,0],[u*.36,y,0],.016);
    }
    if(hv){
      for(let y of [8.92,9.87]){
        box(g,iron,0,y,0,2.39,.095,.103);
        for(let v of [-1,1]){
          rod(g,iron,[0,y-.65,0],[v*.88,y,0],.023);
          for(let f of [1,.43]){
            let b=f*v;
            cyl(g,trim,b,y+.13,0,.022,.25);
            for(let z=0;z<3;z++)cyl(g,porcelain,b,y+.091+z*.056,0,.044,.051,.079,7);
          }
        }
      }
      if(k%2===1)for(let side of [-1,1]){
        let x=.43*side;
        box(g,iron,x*.55,7.24,0,.78,.1,.32);
        cyl(g,cap,x,7.804,0,.271,1.04,.271,14);
        for(let y of [7.31,8.29,8.36])cyl(g,iron,x,y,0,.295,.053,.295,14);
        for(let t of [-1,1]){
          cyl(g,porcelain,x,8.496,t*.14,.04,.24,.071);
          sag(g,[x,8.61,t*.14],[side,9.15,0],.017,.22,5);
        }
        box(g,porcelain,x,7.95,.267,.158,.082,.012);
        sag(g,[x,7.72,.24],[u*.32,6.97,0],.031,.65);
      }
    }
    box(g,cap,-u*.235,3.14,0,.23,.63,.288);
    for(let t=0;t<5;t++)box(g,trim,-u*.235,3.23+t*.028,.146,.14,.011,.012);
    for(let i=0;i<13;i++){
      let y=2.58+i*.322;
      box(g,iron,0,y,(i%2?1:-1)*.226,.032,.034,.176);
    }
    for(let s of [-1,1]){
      rod(g,rubber,[u*.114,.18,.108*s],[u*.114,6.2,.108*s],.031);
      sag(g,[0,6.36,0],[u*.61,5.79,s*.1],.022,.47);
    }
    put(g,new T.TorusGeometry(.252,.024,4,17),rubber,.33*u,5.37,-.08);
    box(g,trim,u*.321,5.26,.042,.41,.17,.16);
    return {x,d,u};
  }
  const L=[-12,6.6,31,49,69].map((d,i)=>pole(d,1,i));
  const R=[-18,-3,15.3,39,65].map((d,i)=>pole(d,-1,i));
  for(let chain of [L,R]){
    for(let j=1;j<chain.length;j++){
      let a=chain[j-1],b=chain[j],u=a.u;
      let levels=[[.29,5.38,.51,.038],[.35,5.85,.45,.025],[-.22,5.84,.82,.023],[.27,6.24,.64,.017],[.41,6.24,.67,.013],[-.37,7,.69,.014],[.37,7,.53,.019]];
      if(chain===L)for(let h of [9.16,10.11])for(let x of [-1,-.43,.43,1])levels.push([x,h,.55+.062*x,.017]);
      for(const [dx,h,s,r] of levels)sag(scene,[a.x+u*dx,h,-a.d],[b.x+u*dx,h,-b.d],r,s*(b.d-a.d)/19);
      for(let i=0;i<6;i++){
        let t=(i+.52)/6,d=a.d+(b.d-a.d)*t;
        let x=a.x+(b.x-a.x)*t+u*.29;
        let y=5.38-4*.51*(b.d-a.d)/19*t*(1-t);
        box(scene,trim,x,y,-d,.133,.125,.22);
      }
    }
    for(let a of chain){
      for(let s of [-1,1]){
        let d=a.d+s*7.8;
        for(let j=0;j<2;j++)sag(scene,[a.x-.27*a.u,6.2-j*.39,-a.d],[center(d)-4.56*a.u,5.53-j*.18,-d],.013,.63+j*.24);
      }
    }
  }
  for(let i=0;i<5;i++){
    let a=L[i],b=R[i];
    for(let j=0;j<3;j++)sag(scene,[a.x+.36,7-j*.40,-a.d],[b.x-.35,7-j*.4,-b.d],.016-j*.002,.38+j*.093);
    // Follow the same quadratic sag as the lowest crossing cables.
    function bead(end,t,ya,yb,drop){
      const x=(1-t)*(a.x+.36)+t*(end.x-.35)
      const y=(1-t)*ya+t*yb-4*drop*t*(1-t)
      const d=a.d*(1-t)+end.d*t
      if(d>=-12&&d<55&&Math.abs(d-22)>2.45&&Math.abs(x-center(d))<1.7)
        c.drip(scene,x,y,-d,'wire')
    }
    bead(b,i===1?.272:.48,6.2,6.2,.566)
    b=R[i+1];if(!b)continue;
    bead(b,.47,5.79,5.40,.65)
    for(let j=0;j<2;j++)sag(scene,[a.x+.36,6.21-j*.42,-a.d],[b.x-.35,5.85-j*.45,-b.d],.015,.52+j*.13);
  }
}
