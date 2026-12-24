import * as T from 'three';

// The emitting planes and road are static. Integrate the cosine-weighted
// diffuse transfer once, then sample the resulting field at render time.
export function lights(scene, renderer, HDR) {
  const sky = new T.HemisphereLight(0xa1c6ff, 0x534451, 1.35);
  scene.add(sky);
  const rim = new T.DirectionalLight(0xffb089, 1.21);
  rim.position.set(-14, 6, -3);
  scene.add(rim);
  // Convolve the very same sky and volcano used by the visible camera.
  const dome = new T.Scene();
  for (const child of scene.children) if(child.isMesh) {
    const m=new T.Mesh(child.geometry,child.material);
    m.position.copy(child.position);
    m.renderOrder=child.renderOrder;
    m.frustumCulled=false;
    dome.add(m);
  }
  let env = null;
  const pm=HDR ? new T.PMREMGenerator(renderer) : null;
  function refresh(){
    if(!pm) return;
    const prior = env;
    env = pm.fromScene(dome,0,.15,6000,{size:128});
    scene.environment = env.texture;
    prior?.dispose();
  }
  scene.environmentIntensity=.42;
  refresh();
  function lamp(color, intensity, x, y, z, d) {
    const l = new T.PointLight(color, intensity, d, 2);
    l.position.set(x, y, z);
    scene.add(l);
  }
  for (let x of [-7, 0, 7]) lamp(0xffeed3, 13, x, 3.06, 1.57, 7);
  lamp(0x8ecbff, 4, -10.4, 4.8, 10.3, 7);
  lamp(0xffba70, 31, 11.95, 6.6, 13.25, 13);
  lamp(0xffbb76, 30, -12, 6.6, 16.2, 13);
  // Sources are [position, normal, RGB radiance * patch area, squared smoothing radius].
  const sources = [];
  for (let i = 0; i < 20; i++) {
    for (let j = 0; j < 3; j++) sources.push([i - 9.5, 0.63 + j, 0.05, 0, 0, 1, 1.88, 1.72, 1.28, 0.32]);
    sources.push([i - 9.5, 4, 1.35, 0, 0, 1, 0.36, 1.15, 2.7, 0.5]);
  }
  sources.push([-8.6, 1.45, 1.34, 0, 0, 1, 4.8, 7.4, 9, 0.38], [-10.4, 5.1, 10.3, 0, 0, 1, 3, 8, 19, 1]);
  for (let x of [-12, 11.95, -25, 27])
    sources.push([x, 6.8, Math.abs(x) > 20 ? 22 : x > 0 ? 13.25 : 16.2, 0, -1, 0, 80, 36, 14, 1]);
  const w = 256,
    h = 160,
    floor = new Float32Array(w * h * 4);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      let x = (i + 0.5) / 4 - 32,
        z = (j + 0.5) / 4 - 8,
        r = 0,
        g = 0,
        b = 0;
      for (let s of sources) {
        let dx = x - s[0],
          dz = z - s[2],
          dy = -s[1];
        const cosine = dz * s[5] + dy * s[4];
        if (cosine <= 0) continue;
        let d2 = dx * dx + dy * dy + dz * dz + s[9],
          a = (-dy * cosine) / (d2 * d2);
        r += a * s[6];
        g += a * s[7];
        b += a * s[8];
      }
      for (let q of [-1, 1]) {
        let dz = z - 7.16,
          dx = x + 5.5 - q * 0.53;
        if (dz > 0) {
          let f = 15 * Math.exp((-dx * dx) / (0.27 + dz * dz * 0.083) - 0.43 * dz) * Math.min(1, dz * 1.8);
          r += f;
          g += f * 0.86;
          b += f * 0.64;
        }
        let l = 4.5 / (1 + (x - 8.25 - q * 0.57) ** 2 + (z - 7.9) ** 2 * 1.7);
        r += l;
        g += l * 0.025;
        b += l * 0.008;
      }
      const occlusion = (cx, cz, sx, sz) =>
        1 - 0.94 * Math.exp(-(((x - cx) / sx) ** 4 + ((z - cz) / sz) ** 4));
      let k = occlusion(-5.5, 5.45, 0.87, 1.78) * occlusion(8.25, 5.45, 1.05, 2.3);
      let id = (j * w + i) * 4;
      floor[id] = r * k;
      floor[id + 1] = g * k;
      floor[id + 2] = b * k;
      floor[id + 3] = 1;
    }
  function make(field, X, Y, range) {
    const arr = HDR
      ? Uint16Array.from(field, (v) => T.DataUtils.toHalfFloat(v))
      : Uint8Array.from(field, (v) => Math.min(255, (255 * v) / range));
    let t = new T.DataTexture(arr, X, Y, T.RGBAFormat, HDR ? T.HalfFloatType : T.UnsignedByteType);
    t.magFilter = t.minFilter = T.LinearFilter;
    t.needsUpdate = true;
    return t;
  }
  // Integrate diffuse exitance from floor patches at three probe heights.
  // A Lambertian patch sends L=E*rho/pi back up into the scene.
  let patches = [];
  for (let j = 8; j < 132; j += 4)
    for (let i = 28; i < 228; i += 4) {
      const x = i / 4 - 31.5,
        z = j / 4 - 7.5,
        p = ((j + 2) * w + i + 2) * 4;
      if (floor[p] + floor[p + 2] < 0.055) continue;
      let reflectance = (z < 2 && z > 0 && Math.abs(x) < 11 ? 0.46 : 0.115) / Math.PI;
      patches.push([x, z, reflectance * floor[p], reflectance * floor[p + 1], reflectance * floor[p + 2]]);
    }
  const probes = new Float32Array(64 * 40 * 3 * 4);
  for (let n = 0; n < 3; n++)
    for (let j = 0; j < 40; j++)
      for (let i = 0; i < 64; i++) {
        const id = 4 * ((n * 40 + j) * 64 + i),
          y = [0.65, 2.35, 5.4][n];
        for (let p of patches) {
          let d2 = (p[0] - i + 31.5) ** 2 + (p[1] - j + 7.5) ** 2 + y * y + 0.25;
          if (d2 > 225) continue;
          const f = y / (d2 * Math.sqrt(d2));
          probes[id] += f * p[2];
          probes[id + 1] += f * p[3];
          probes[id + 2] += f * p[4];
        }
        probes[id + 3] = 1;
      }
  const bounce = make(probes, 64, 120, 1);
  function applyGI() {
    let seen = new Set();
    scene.traverse((obj) => {
      if (!obj.material) return;
      for (const m of [obj.material].flat()) {
        if (seen.has(m) || !(m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial))
          continue;
        seen.add(m);
        const original = m.onBeforeCompile,
          key = m.customProgramCacheKey();
        m.customProgramCacheKey = () => key + '-radiosity';
        m.onBeforeCompile = function (shader, renderer) {
          original.call(this, shader, renderer);
          shader.uniforms.probes = { value: bounce };
          shader.fragmentShader =
            'uniform sampler2D probes;\n' +
            shader.fragmentShader.replace(
              '#include <lights_fragment_end>',
              `
         vec3 pointWS=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
         vec2 px=clamp((pointWS.xz+vec2(32.,8.))/vec2(64.,40.),vec2(.008,.013),vec2(.992,.987));
         px.y/=3.;
         vec3 bounceLow=texture2D(probes,px).rgb;
         vec3 bounceMid=texture2D(probes,px+vec2(0.,.333333)).rgb;
         vec3 bounceHigh=texture2D(probes,px+vec2(0.,.666667)).rgb;
         vec3 indirect=mix(mix(bounceLow,bounceMid,smoothstep(.65,2.35,pointWS.y)),bounceHigh,smoothstep(2.35,5.4,pointWS.y));
         irradiance+=indirect*(.8-.69*(vec4(normal,0.)*viewMatrix).y);
         #include <lights_fragment_end>`,
            );
        };
      }
    });
  }
  return { field: make(floor, w, h, 1), applyGI, sky, rim, refresh };
}
