import {air, atmosphereGLSL} from './climate.js';
import * as T from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

let seed = 679;
const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
function bitmap(w, h) {
  let c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c.getContext('2d');
}
function tex(ctx, repeat = false) {
  let t = new T.CanvasTexture(ctx.canvas);
  if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
  t.flipY = false;
  t.anisotropy = 4;
  return t;
}
// Packed tile. Aggregate, drainage basins, and two independent sizes of normal breakup.
function aggregate() {
  const N = 1024,
    ctx = bitmap(N, N),
    im = ctx.createImageData(N, N);
  function layer(n) {
    let arr = Float32Array.from({ length: n * n }, () => random() - 0.5);
    return (x, y) => {
      x *= n / N;
      y *= n / N;
      let i = x | 0,
        j = y | 0,
        u = x - i,
        v = y - j;
      u = u * u * (3 - 2 * u);
      v = v * v * (3 - 2 * v);
      const a = j * n,
        b = ((j + 1) % n) * n,
        k = (i + 1) % n;
      return (
        (arr[a + i] * (1 - u) + arr[a + k] * u) * (1 - v) + (arr[b + i] * (1 - u) + arr[b + k] * u) * v
      );
    };
  }
  let [a, b, c, d, e, f, g, h] = [3, 6, 12, 24, 48, 96, 192, 420].map(layer);
  for (let y = 0, i = 0; y < N; y++)
    for (let x = 0; x < N; x++, i += 4) {
      let grain = random() - 0.5,
        coarse = g(x, y),
        fine = h(x, y),
        chip = f(x, y);
      im.data[i] = 128 + grain * 154 + fine * 118 + coarse * 65 + e(x, y) * 32;
      im.data[i + 1] =
        126 +
        170 * a(x, y) +
        104 * b(x, y) +
        67 * c(x, y) +
        40 * d(x, y) +
        25 * e(x, y) +
        13 * chip +
        8 * coarse;
      im.data[i + 2] = 126 + 110 * coarse + 80 * chip + 60 * grain + 75 * d(x, y) + 47 * fine;
      im.data[i + 3] = 255;
    }
  ctx.putImageData(im, 0, 0);
  return tex(ctx, true);
}
// Map channels: road paint, original pavement brightness, ochre dye.
function roadMap() {
  let ctx = bitmap(4096, 2048);
  ctx.scale(64, 64);
  ctx.translate(32, 6);
  const rect = (x, z, w, l, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(x, z, w, l);
  };
  const stripe = '#ff8900',
    orange = '#ff83ff';
  rect(-32, -6, 64, 32, '#008600');
  rect(-32, 15, 64, 8, '#006e00');
  for (let i = -5; i <= 5; i++) {
    let x = 2.75 * i + 1.375;
    for (let q of [-0.088, 0.088]) rect(x + q - 0.04, 2.13, 0.08, 5.5, stripe);
    rect(x - 0.126, 7.56, 0.252, 0.08, stripe);
  }
  rect(-32, 14.96, 64, 0.05, '#004800');
  rect(-32, 15.37, 64, 0.125, stripe);
  rect(-32, 22.52, 64, 0.125, stripe);
  rect(-32, 18.94, 39.2, 0.12, orange);
  rect(11.85, 18.94, 21, 0.12, orange);
  for (let j = 0; j < 9; j++) rect(8, 15.42 + j * 0.84, 3.25, 0.42, stripe);
  // Looking from the south sidewalk: +X along the store, -X on this side.
  rect(6.2, 15.48, 0.4, 3.46, stripe);
  rect(12.7, 19.06, 0.4, 3.46, stripe);
  for (let j = -30; j < 35; j += 4) rect(j, 15.55, 1.75, 0.07, '#a07900');
  for (let x of [-3.6, 18.9]) {
    ctx.save();
    ctx.translate(x, x < 0 ? 17.2 : 20.8);
    ctx.scale(x < 0 ? 1 : -1, 1);
    ctx.beginPath();
    ctx.moveTo(-1.45, 0);
    ctx.lineTo(0, -0.66);
    ctx.lineTo(1.45, 0);
    ctx.lineTo(0, 0.66);
    ctx.closePath();
    ctx.strokeStyle = stripe;
    ctx.lineWidth = 0.09;
    ctx.stroke();
    ctx.restore();
  }
  for (let j = 0; j < 115; j++) {
    ctx.strokeStyle = 'rgba(0,20,0,.034)';
    ctx.lineWidth = 0.04 + random() * 0.22;
    ctx.beginPath();
    if (j < 50) {
      let z = 16.4 + 1.68 * (j % 4) + random() * 0.48;
      ctx.moveTo(-32, z);
      ctx.bezierCurveTo(-9, z + random() - 0.5, 9, z - 0.35, 32, z + 0.2);
    } else {
      let x = (Math.floor(random() * 10) - 4) * 2.75 + (random() > 0.5 ? 0.65 : -0.65) + random() * 0.19;
      ctx.moveTo(x, 3);
      ctx.bezierCurveTo(x, 9, x + 0.1, 11, x + 10 * (random() - 0.5), 14);
    }
    ctx.stroke();
  }
  function crack(x, z, angle, count, scale) {
    let pts = [[x, z]];
    for (let i = 0; i < count; i++) {
      angle += random() * 0.74 - 0.37;
      x += Math.cos(angle) * 0.135 + (random() - 0.5) * 0.11;
      z += Math.sin(angle) * 0.135 + (random() - 0.5) * 0.11;
      pts.push([x, z]);
      if (scale > 0.65 && random() < 0.054)
        crack(x, z, angle + random() * 3 - 1.5, 7 + random() * 16, 0.55);
    }
    ctx.beginPath();
    for (let p of pts) ctx.lineTo(...p);
    for (let [w, c] of [
      [0.078, 'rgba(0,38,0,.27)'],
      [0.024, 'rgba(0,11,0,.91)'],
    ]) {
      ctx.strokeStyle = c;
      ctx.lineWidth = scale * w;
      ctx.stroke();
    }
  }
  for (let i = 0; i < 80; i++)
    crack(random() * 52 - 26, 2 + random() * 21, random() * 6, 5 + random() * 36, 0.45 + random() * 0.85);
  for (let i = 0; i < 6400; i++) {
    let z = random() > 0.5 ? 15 : 22.98;
    rect(
      random() * 64 - 32,
      z + (random() - 0.5) * random() * 0.82,
      random() * 0.05,
      random() * 0.043,
      '#30764f',
    );
  }
  return tex(ctx);
}
export function pavement(scene, gi) {
  let grit = aggregate(),
    markings = roadMap();
  const shader = {
    name: 'Rain on macadam',
    uniforms: {
      tDiffuse: { value: null },
      textureMatrix: { value: null },
      color: { value: null },
      grit: { value: null },
      markings: { value: null },
      gi: { value: null },
    },
    vertexShader: `
   uniform mat4 textureMatrix;
   varying vec4 coord; varying vec3 wp;
   void main(){
     coord=textureMatrix*vec4(position,1.);
     wp=(modelMatrix*vec4(position,1.)).xyz;
     gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
   }`,
    fragmentShader: `
   uniform sampler2D tDiffuse,grit,markings,gi;
   ${atmosphereGLSL}
   vec2 ripple(vec2 p){
     vec2 g=floor(p),d=fract(p)-.5;
     vec3 h=fract(vec3(g.xyx)*vec3(.1031,.103,.0973));
     h+=dot(h,h.yzx+33.33);
     vec3 r=fract((h.xxy+h.yzz)*h.zyx);
     d-=(r.xy-.5)*.28;
     float cycle=fract(elapsed*1.63+r.z);
     float phase=(length(d)-cycle*.35)*71.;
     return d*exp(-abs(phase)*.38)*sin(phase)*(1.-cycle)*.198;
   }
   varying vec4 coord; varying vec3 wp;
   void main(){
     vec2 p=wp.xz;
     vec3 V=normalize(cameraPosition-wp);
     vec3 a=texture2D(grit,p/6.3).rgb;
     vec3 b=texture2D(grit,p.yx/13.5+vec2(.61,.14)).rgb;
     vec3 c=texture2D(grit,p/31.7).rgb;
     vec3 m=texture2D(markings,(p+vec2(32.,6.))/vec2(64.,32.)).rgb;
     float micro=texture2D(grit,p/2.3,-.65).r;
     float stone=clamp(a.r*.66+b.r*.43+micro*.59-.36,.02,1.);
     float basin=dot(vec3(a.g,b.g,c.g),vec3(.34,.41,.25))+.05*(stone-.5);
     float paint=m.r*smoothstep(.10,.43,stone+.19*(b.b-.5));
     float pool=smoothstep(.553,.602,basin);
     float wet=clamp((basin-.28)*3.6,0.,1.);
     pool*=moisture*moisture;
     wet*=moisture;
     float frost=snowing*smoothstep(.36,.61,basin*.6+stone*.4)*(1.-.74*paint);
     pool*=1.-frost;
     float rough=clamp((.91-.44*wet+.17*paint+.56*(stone-.5))*(1.-.97*pool),.015,1.);
     vec2 slope=vec2(a.b+b.r-1.,a.r+b.b-1.)+vec2(c.r-.5,c.b-.5)*.37;
     vec2 uv=coord.xy/coord.w;
     float wave=.0026+.089*rough*rough;
     uv+=slope*vec2(.39,1.87)*wave;
     if(rain>.01 && length(p-cameraPosition.xz)<19.){
       uv+=(ripple(p*2.47)+ripple(p.yx*1.83+.6))*(.26+.74*pool);
     }
     float blur=.039*rough*rough;
     vec3 spec=vec3(0.);
     for(int i=-4;i<=4;i++){
       float f=float(i);
       spec+=texture2D(tDiffuse,uv+vec2(sin(f*7.4)*.37,f)*blur).rgb*(5.-abs(f))*.04;
     }
     vec3 irradiance=texture2D(gi,(p+vec2(32.,8.))/vec2(64.,40.)).rgb;
     vec3 tint=mix(vec3(.061,.063,.07),mix(vec3(.63,.61,.54),vec3(.85,.32,.035),m.b),paint);
     float fre=.045+.86*pow(1.-clamp(V.y,0.,1.),4.);
     float reflectivity=mix(.017+.22*wet*wet,.79,pool)*fre;
     reflectivity+=.012*wet;
     tint=mix(tint,vec3(.56,.62,.68),frost*.91);
     float occlusion=1.-.78*exp(-pow(abs((p.x+5.5)/.91),4.)-pow(abs((p.y-5.45)/1.83),4.))
                          -.78*exp(-pow(abs((p.x-8.25)/1.08),4.)-pow(abs((p.y-5.45)/2.38),4.));
     if(daylight>.001){
       // Soft sky fill remains in the shadows cast by the parked cars and poles.
       vec2 drift=vec2(-sunDir.x,.24)/max(.32,sunDir.y);
       float shade=0.;
       for(int i=0;i<4;i++){
         float k=float(i)/3.;
         vec2 u=p-drift*k*1.5;
         vec2 a1=abs(u-vec2(-5.5,5.45))-vec2(.71,1.59);
         vec2 a2=abs(u-vec2(8.25,5.45))-vec2(.84,2.06);
         float sd=min(max(a1.x,a1.y),max(a2.x,a2.y));
         shade=max(shade,1.-smoothstep(-.11,.19+.12*k,sd));
       }
       vec2 post=p-vec2(-10.4,10.3);
       vec2 ray=drift*7.;
       float along=clamp(dot(post,ray)/dot(ray,ray),0.,1.);
       shade=max(shade,1.-smoothstep(.08,.25+.09*along,length(post-ray*along)));
       vec2 board=abs(post-ray)-vec2(1.22,.33);
       shade=max(shade,1.-smoothstep(-.09,.29,max(board.x,board.y)));
       occlusion*=1.-.57*shade*(1.-clouds)*daylight;
     }
     vec3 body=tint*(.27+1.32*stone)*pow(m.g*1.93,2.)*(1.-.55*wet)*(irradiance+ambientRoad*occlusion);
     vec3 color=body*(1.-reflectivity)+spec*reflectivity*(.42+1.07*stone);
     gl_FragColor=vec4(mix(color,airColor,smoothstep(24.-mistiness*23.,155.-mistiness*122.,length(p-cameraPosition.xz))*.84),1.);
   }`,
  };
  const road = new Reflector(new T.PlaneGeometry(500, 240), {
    shader,
    textureWidth: 800,
    textureHeight: 450,
    multisample: 0,
  });
  Object.assign(road.material.uniforms,air);
  road.rotation.x = -Math.PI * 0.5;
  road.renderOrder = -2;
  road.material.uniforms.grit.value = grit;
  road.material.uniforms.markings.value = markings;
  road.material.uniforms.gi.value = gi;
  scene.add(road);
  // Sidewalk joints, wheel stops, catch basins and drain channels
  const buckets = new Map();
  function block(x, y, z, w, h, l, color) {
    let g = new T.BoxGeometry(w, h, l).translate(x, y, z);
    if (!buckets.has(color)) buckets.set(color, []);
    buckets.get(color).push(g);
  }
  for (let x = -10.5; x < 11; x++) {
    block(x, 0.052, 0.94, 0.991, 0.135, 2.11, 0x989491);
    block(x, 0.054, 1.925, 0.99, 0.137, 0.145, 0xb4b1a4);
  }
  for (let x = -74; x < 74; x++) {
    block(x + 0.5, 0.05, 27, 0.99, 0.135, 7.8, 0x676571);
    block(x + 0.5, 0.05, 23.1, 0.99, 0.14, 0.2, 0x9d9692);
    for (let z of [14.8, 22.82]) {
      if ((x + 2) % 5 === 0) {
        block(x + 0.5, 0.004, z, 1, 0.008, 0.31, 0x11151c);
        for (let k = 0; k < 23; k++) block(x + 0.026 + k * 0.043, 0.01, z, 0.018, 0.007, 0.308, 0x63646a);
        for (let dz of [-0.11, 0, 0.11]) block(x + 0.5, 0.01, z + dz, 1, 0.007, 0.014, 0x686566);
      } else block(x + 0.5, 0.001, z, 0.986, 0.008, 0.305, 0x595859);
    }
  }
  for (let i = -5; i <= 5; i++)
    for (let d of [-0.76, 0.76]) {
      let x = i * 2.75 + d,
        z = 3.25;
      block(x, 0.062, z, 0.595, 0.124, 0.162, 0x848280);
      block(x, 0.138, z, 0.558, 0.033, 0.105, 0x93908a);
      block(x, 0.065, z + 0.082, 0.229, 0.061, 0.009, 0xe6af40);
      block(x, 0.004, z, 0.68, 0.008, 0.23, 0x25222a);
    }
  for (let [color, gs] of buckets) {
    let mat = new T.MeshStandardMaterial({ color, roughness: 0.81 });
    mat.onBeforeCompile = (s) => {
      s.uniforms.gravel = { value: grit };
      s.vertexShader =
        'varying vec3 feet;\n' +
        s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfeet=position;');
      s.fragmentShader =
        'uniform sampler2D gravel; varying vec3 feet;\n' +
        s.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
     vec3 v=texture2D(gravel,feet.xz/3.2+feet.yy).rgb;diffuseColor.rgb*=.33+v.r*.59+v.g*.54;`,
        );
    };
    scene.add(new T.Mesh(mergeGeometries(gs), mat));
  }
  return road;
}
