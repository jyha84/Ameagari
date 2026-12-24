import {air,atmosphereGLSL} from './climate.js';
import * as T from 'three';

/**
 * The volcano uses an eroded radial heightfield, with a separate high resolution
 * surface atlas for the snow mask and micro-relief. No external imagery.
 */
function volcano(map) {
  const W = 1728,
    H = 440,
    side = 2.21,
    size = 635;
  let seed = 140944;
  const noise = new Float32Array(65536);
  for (let i = 0; i < noise.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    noise[i] = seed / 2147483648 - 1;
  }
  function n(x, y) {
    let a = Math.floor(x),
      b = Math.floor(y);
    let u = x - a,
      v = y - b;
    u *= u * (3 - 2 * u);
    v *= v * (3 - 2 * v);
    const i = a & 255,
      j = (a + 1) & 255,
      k = (b & 255) << 8,
      l = ((b + 1) & 255) << 8;
    return (
      (noise[k + i] * (1 - u) + noise[k + j] * u) * (1 - v) +
      (noise[l + i] * (1 - u) + noise[l + j] * u) * v
    );
  }
  const sat = (x) => Math.max(0, Math.min(1, x));
  function curve(a, b, x) {
    const f = sat((x - a) / (b - a));
    return f * f * (3 - 2 * f);
  }
  const N = (W + 1) * (H + 1),
    field = new Float32Array(N),
    mask = new Float32Array(N);
  // Angular samples follow the fall line. Radial samples are densest at the rim.
  function angle(i) {
    return ((i / W) * 2 - 1) * side;
  }
  function radius(j) {
    const t = j / H;
    return 0.058 + 1.34 * t + 2.9 * t * t;
  }
  const alphas = Array.from({ length: W + 1 }, (_, i) => angle(i));
  for (let j = 0; j <= H; j++) {
    const r = radius(j),
      w = Math.log(0.38 + r),
      lo = Math.exp(-0.631 * (r - 0.13)) * 0.988 - 0.044 * r;
    const talus = 0.58 + 0.52 * r,
      m = (0.66 + 0.5 * r) / (1 + 0.2 * r * r);
    for (let i = 0; i <= W; i++) {
      const a = alphas[i],
        k = j * (W + 1) + i;
      const u = a + 0.045 * n(a * 4 + 10, w * 3) + 0.011 * n(a * 15, w * 5) + 0.003 * n(a * 74, w * 13);
      // Large lava lobes, dark secondary ravines and snow-filled fluting.
      const lobe = n(u * 5 + 9, 1.25 * w + 54),
        spine = n(u * 14, w * 2.35),
        ravine = 1 - Math.abs(n(u * 32 + 17, w * 4.1)),
        flute = 1 - Math.abs(n(u * 72, w * 8.3 + 27)),
        fan = n(u * 137 + 60, w * 18),
        grit = n(u * 263, w * 46),
        stone = n(a * 269, w * 167);
      const ridge =
        0.035 * lobe +
        0.02 * spine -
        0.032 * ravine * ravine -
        0.014 * flute * flute +
        0.005 * fan +
        0.002 * grit;
      const notch = 0.13 + 0.005 * n(a * 7, 61) + 0.003 * n(a * 28, 11);
      const rim = 0.008 * n(a * 4, 19) + 0.004 * n(a * 21, 46) + 0.002 * n(a * 53, 2);
      const y =
        lo +
        m * ridge * (0.23 + 0.64 * curve(0.12, 0.48, r)) +
        rim * curve(0.44, 0.1, r) -
        0.108 * curve(notch, notch - 0.046, r) +
        0.0013 * stone;
      field[k] = y;
      const scree =
        spine * 0.063 +
        lobe * 0.073 -
        (ravine - 0.5) * 0.13 -
        (flute - 0.5) * 0.148 +
        fan * 0.053 +
        grit * 0.031;
      mask[k] =
        y - 0.61 - talus * scree + 0.026 * stone + 0.033 * n(a * 21, w * 20) + 0.014 * n(a * 61, w * 54);
    }
  }
  const data = new Uint8Array(4 * N);
  for (let j = 0; j <= H; j++) {
    const r = radius(j),
      dr = radius(j + 1) - radius(j - 1),
      da = ((4 * side) / W) * r;
    for (let i = 0; i <= W; i++) {
      const k = j * (W + 1) + i,
        a = alphas[i],
        x = Math.sin(a),
        z = Math.cos(a);
      const radial = ((field[k + W + 1] ?? field[k]) - (field[k - W - 1] ?? field[k])) / dr;
      const cross = ((field[k + 1] ?? field[k]) - (field[k - 1] ?? field[k])) / da;
      // Clamp windward snow cover where exposed basalt cliffs break through.
      const cover = curve(
        -0.036,
        0.035,
        mask[k] - 0.128 * Math.max(0, Math.abs(cross) - 0.53) - 0.118 * Math.max(0, -radial - 0.93),
      );
      const nx = -radial * x - cross * z,
        nz = -radial * z + cross * x;
      const inv = 1 / Math.sqrt(1 + nx * nx + nz * nz);
      data[4 * k] = (nx * inv * 0.5 + 0.5) * 255;
      data[4 * k + 1] = (nz * inv * 0.5 + 0.5) * 255;
      data[4 * k + 2] = cover * 255;
      data[4 * k + 3] =
        255 *
        sat(
          0.52 +
            (field[k] - (0.988 * Math.exp(-0.631 * (r - 0.13)) - 0.044 * r)) * 7 +
            0.19 * noise[(i + j * 241) & 65535],
        );
    }
  }
  const atlas = new T.DataTexture(data, W + 1, H + 1, T.RGBAFormat);
  atlas.magFilter = T.LinearFilter;
  atlas.minFilter = T.LinearMipmapLinearFilter;
  atlas.generateMipmaps = true;
  atlas.anisotropy = 4;
  atlas.needsUpdate = true;
  const pos = [],
    uv = [],
    idx = [];
  const step = 6,
    row = W / step + 1;
  for (let j = 0; j <= H; j += j < 48 ? 4 : 8) {
    const r = radius(j);
    for (let i = 0; i <= W; i += step) {
      const a = angle(i),
        k = pos.length / 3;
      pos.push(Math.sin(a) * r * size, field[j * (W + 1) + i] * size, Math.cos(a) * r * size * 0.51);
      uv.push((i + 0.5) / (W + 1), (j + 0.5) / (H + 1));
      if (i * j > 0) idx.push(k - row - 1, k - 1, k, k - row - 1, k, k - row);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const mat = new T.ShaderMaterial({
    uniforms: { ...air, atlas: { value: atlas }, noiseMap: { value: map } },
    vertexShader: `
      varying vec2 st;
      varying float height; varying vec3 eyeRay;
      void main(){
        eyeRay=(modelMatrix*vec4(position,1.)).xyz-cameraPosition; st=uv; height=position.y/635.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader: `
      ${cloudGLSL}
      uniform sampler2D atlas;
      varying vec2 st;
      varying float height; varying vec3 eyeRay;
      void main(){
        vec4 details=texture2D(atlas,st);
        vec2 q=details.xy*2.-1.;
        vec3 normal=vec3(q.x,sqrt(max(0.,1.-dot(q,q))),q.y);
        float snow=details.z;
        vec3 sun=normalize(vec3(sunDir.x,max(.14,sunDir.y),.23));
        float rim=1.-smoothstep(.27,.69,sunDir.x>0.?1.-st.x:st.x);
        float facing=dot(normal,sun)*.78+.64*rim-.245;
        float relief=details.w;
        float warmth=smoothstep(.64,.96,height+.095*(relief-.5));
        float light=smoothstep(-.05,.59,facing)*warmth*smoothstep(.21,.55,relief);
        vec3 sky=mix(vec3(.027,.032,.066),vec3(.23,.295,.564),snow);
        vec3 glow=mix(vec3(.143,.053,.037),vec3(1.57,.426,.14),snow);
        vec3 stone=sky*(.38+.49*normal.y+.28*relief)+glow*light;
        vec3 air=mix(vec3(.50,.34,.392),vec3(.165,.208,.384),smoothstep(.01,.56,height));
        float haze=clamp(.054+1.04*exp(-3.65*max(height,0.)),0.,1.);
        vec3 color=mix(stone,air,haze);
        // Thin valley mist in front of the lower slopes, tapering toward the ridge.
        vec2 ray=eyeRay.xy/abs(eyeRay.z);
        vec2 p=ray*vec2(4.,54.)+vec2(64.,24.);
        float density=cloud(p);
        float plume=cloud(p*vec2(3.8,2.3)+density*1.3);
        float band=1.-smoothstep(.012,.077,abs(.144-ray.y));
        float mist=smoothstep(.49,.72,density*.53+plume*.47)*band;
        vec3 dust=mix(vec3(.65,.347,.29),vec3(.252,.23,.315),smoothstep(-.6,.47,ray.x));
        color=mix(color,dust,mist*.47);
        float lambert=max(0.,dot(normal,normalize(sun+vec3(0.,.03,.32))));
        vec3 daylightRock=mix(vec3(.08,.122,.17),vec3(.76,.94,1.25),snow)*(.55+.51*relief);
        daylightRock+=mix(vec3(.08,.081,.08),vec3(1.25,1.14,.97),snow)*lambert*(1.-clouds*.72);
        color=mix(color,mix(daylightRock,vec3(.57,.77,1.04),.15+.82*haze),daylight);
        color=mix(color,mix(stone*.145-glow*light*.145,vec3(.023,.037,.092),haze),night);
        vec3 bank=airColor*(.91+.31*daylight);
        color=mix(color,bank,(1.-daylight-night)*clouds*.53);
        float curtain=clamp(mistiness*(1.15+.73*(1.-height)) + clouds*(.12+.13*plume),0.,1.);
        color=mix(color,bank,curtain);
        gl_FragColor=vec4(color,1.);
      }
    `,
  });
  const obj = new T.Mesh(geo, mat);
  obj.name = '富士山 • winter fluting';
  obj.position.set(60, 0, -1703);
  return obj;
}

/** Infinite skydome. Two cloud decks are intersected along the view ray. */
function makeSkyNoise() {
  const noise = new Uint8Array(512 * 512);
  let seed = 117345;
  for (let i = 0; i < noise.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    noise[i] = seed >>> 24;
  }
  const map = new T.DataTexture(noise, 512, 512, T.RedFormat);
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

const cloudGLSL = atmosphereGLSL+`      uniform sampler2D noiseMap;
      float cloud(vec2 p){
        mat2 rot=mat2(1.62,1.28,-1.28,1.62);
        float value=.0,weight=.52;
        for(int i=0;i<6;i++){
          value+=weight*texture2D(noiseMap,p/512.).r;
          p=rot*p+vec2(13.1,-4.5);weight*=.51;
        }
        return value;
      }
`;
function atmosphere(map) {
  const material = new T.ShaderMaterial({
    uniforms: { ...air, noiseMap: { value: map } },
    depthWrite: false,
    side: T.BackSide,
    vertexShader: `
      varying vec3 ray;
      void main(){
        ray=position;
        vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position=clip.xyww;
      }
    `,
    fragmentShader: `
      varying vec3 ray;
      ${cloudGLSL}
      void main(){
        vec3 d=normalize(ray);
        float h=max(0.,d.y);
        vec3 sun=sunDir;
        float toward=clamp(.5+.5*dot(d,sun),0.,1.);
        vec3 apricot=mix(vec3(.55,.356,.44),vec3(1.5,.545,.255),pow(toward,1.6));
        vec3 rose=mix(vec3(.321,.196,.422),vec3(1.29,.37,.205),pow(toward,2.));
        vec3 sky=mix(apricot,rose,smoothstep(.005,.173,h));
        sky=mix(sky,vec3(.106,.165,.391),smoothstep(.114,.338,h));
        sky=mix(sky,vec3(.009,.042,.146),smoothstep(.18,.535,h));
        sky=mix(sky,vec3(.009,.02,.078),smoothstep(.49,.943,h));
        sky+=vec3(4.,2.,.72)*pow(toward,58.)+vec3(6.,3.,1.2)*pow(toward,538.);
        vec2 p=d.xz/(.08+h);
        float cirrus=cloud(p*vec2(1.3,4.7)+vec2(21.5,45.1));
        float strands=cloud(p*vec2(3.8,32.)+cirrus*vec2(4.,2.));
        float openSky=1.-smoothstep(.04,.31,length(d.xy-vec2(.028,.387)));
        float veil=smoothstep(.475,.78,cirrus*.72+strands*.28);
        sky+=veil*(1.-.89*openSky)*vec3(.505,.191,.135)*(.22+toward)*(1.-smoothstep(.25,.61,h));
        float upper=smoothstep(.46,.745,h);
        vec2 tile=79.*p;
        float mag=textureLod(noiseMap,(floor(tile)+.5)/512.,0.).r;
        vec2 offset=fract(vec2(mag*233.21,mag*745.61))*.6+.2;
        float spark=1.-smoothstep(.0,.108,length(fract(tile)-offset));
        sky+=upper*(vec3(.019,.021,.042)*veil+spark*max(0.,mag-.9965)*vec3(61.,58.,53.));
        vec2 layer=p*vec2(2.28,3.84)+vec2(55.7,40.7);
        float density=cloud(layer);
        float m=cloud(layer*2.9+vec2(0.,density));
        float body=density*.696+.304*m;
        float cover=smoothstep(.513,.603,body)*(1.-smoothstep(.19,.49,h));
        float edge=smoothstep(.51,.695,body)*.68+.32*m;
        vec3 shadow=vec3(.048,.06,.144)+vec3(.15,.046,.025)*toward;
        vec3 lit=vec3(.53,.227,.292)+vec3(1.44,.265,.012)*toward;
        vec3 vapor=mix(lit,shadow,edge)*(.95-h);
        sky=mix(sky,vapor,cover*(1.-.95*openSky)*.97*smoothstep(.015,.105,h));
        sky=mix(vec3(.36,.267,.32),sky,smoothstep(-.06,.045,d.y));
        float disk=length(d-sun);
        vec3 blue=mix(vec3(.85,1.17,1.56),vec3(.046,.233,.735),smoothstep(.01,.53,h));
        blue=mix(blue,vec3(.046,.146,.53),smoothstep(.58,1.,h));
        blue+=vec3(2.6,2.32,1.86)*pow(toward,34.);
        blue=mix(blue,vec3(1.36,1.46,1.58)*(1.25-.51*edge),
                 smoothstep(.55,.71,body)*.87*(1.-openSky*.9)+veil*.065);
        sky=mix(sky,sky*vec3(.91,1.075,1.35),smoothstep(.1,.6,sun.x));
        sky=mix(sky,blue,daylight);
        sky+=vec3(8.,5.,2.)*(1.-smoothstep(.008,.012,disk))*smoothstep(-.01,.09,sun.y);
        vec3 deep=mix(vec3(.038,.047,.11),vec3(.002,.007,.028),smoothstep(.0,.46,h));
        float stars=spark*smoothstep(.978,1.,mag)*smoothstep(.1,.42,h);
        deep+=stars*vec3(.71,.84,1.)+vec3(.009,.009,.019)*veil;
        vec3 moon=normalize(vec3(.57+.36*sun.x,.48-.14*sun.x,-1.));
        float dist=length(d-moon);
        deep+=vec3(.54,.69,1.)*(2.9*(1.-smoothstep(.012,.014,dist))+.063*exp(-dist*13.));
        deep=mix(deep,vec3(.023,.027,.054),cover*.63);
        sky=mix(sky,deep,night);
        float deck=smoothstep(.24,.76,body*.79+cirrus*.21);
        vec3 grey=airColor*(.63+.47*daylight+.51*(1.-h)+(.46-.94*deck)*(1.-mistiness));
        sky=mix(sky,grey,clouds);
        sky=mix(sky,airColor,smoothstep(.2,.83,mistiness)*(1.-smoothstep(.28,.76,h)));
        gl_FragColor=vec4(sky,1.);
      }
    `,
  });
  const dome = new T.Mesh(new T.SphereGeometry(1, 40, 22), material);
  dome.name = '黄昏 • two cloud decks';
  dome.frustumCulled = false;
  dome.renderOrder = 1000;
  return dome;
}
export function vista(scene) {
  const map = makeSkyNoise();
  scene.add(volcano(map), atmosphere(map));
}
