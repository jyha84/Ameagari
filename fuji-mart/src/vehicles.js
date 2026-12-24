import {air} from './climate.js';
import * as T from 'three';
import { cabin } from './cabin.js';

// One probe between the cars. The six faces refresh when the weather or time
// changes. The shader projects rays back onto the nearby storefront.
export function streetProbe(scene, renderer, road, hdr) {
  const target = new T.WebGLCubeRenderTarget(256, {
    type: hdr ? T.HalfFloatType : T.UnsignedByteType,
    minFilter: T.LinearMipMapLinearFilter,
    generateMipmaps: true,
  });
  const c = new T.CubeCamera(0.1, 6000, target);
  c.position.set(0, 1.32, 5.45);
  const base = new T.Mesh(new T.PlaneGeometry(120, 110), new T.MeshBasicMaterial({ color: 0x272a36 }));
  base.rotation.x = -Math.PI / 2;
  const stage = new T.Scene();
  stage.fog=scene.fog;
  stage.add(base);
  // Keep a separate list so the cars and reflective planes cannot feed back.
  for(const obj of scene.children) if(obj!==road) stage.children.push(obj);
  function refresh(){
    stage.environment=scene.environment;
    stage.environmentIntensity=scene.environmentIntensity;
    c.update(renderer,stage);
  }
  refresh();
  return {texture:target.texture, refresh};
}

export function vehicles(tools) {
  const {
    group,
    put,
    plane,
    b,
    round,
    ring,
    quad,
    path,
    cyl,
    tube,
    xf,
    canvas,
    unlit,
    finish,
    license,
    shadow,
    matte,
    steel,
    chrome,
    ink,
    glow,
    lamp,
    led,
    paint,
    glass,
    surroundings,
  } = tools;
  const pi = Math.PI,
    both = [-1, 1],
    black = 0x11141b,
    seal = 0x20232a,
    alum = 0xb7bdc4,
    ivory = 0xeee9db,
    red = 0xff1b0b;
  const enamel = finish(0.265, 0.3, { envMapIntensity: 0.49 });
  const glassMat = finish(0.085, 0.28, {
    transparent: true,
    opacity: 0.15,
    depthWrite: false,
    envMapIntensity: 0.22,
  });
  const rubber = finish(0.84, 0.035),
    rim = finish(0.26, 0.66);
  for (let mat of [enamel, glassMat]) {
    let window = mat === glassMat;
    mat.customProgramCacheKey = () => (window ? 'windscreenV2' : 'clearcoatV2');
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.moisture = air.moisture;
      shader.uniforms.streetEnv = { value: surroundings };
      shader.fragmentShader =
        'uniform float moisture; uniform samplerCube streetEnv;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
     vec3 surface=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
     vec3 N=normalize((vec4(normal,0.)*viewMatrix).xyz);
     vec3 I=normalize(surface-cameraPosition);
     float grazing=pow(1.-abs(dot(I,N)),4.);
     vec3 R=reflect(I,N);
     vec3 hit=surface+R*((surface.z-1.38)/max(.001,-R.z));
     float wall=step(R.z,-.05)*(1.-smoothstep(9.7,10.52,abs(hit.x)))*(1.-smoothstep(4.41,4.84,hit.y))*smoothstep(-.65,.15,hit.y);
     vec3 direction=normalize(mix(R,normalize(hit-vec3(0.,1.32,5.45)),wall));
     vec3 reflected=textureLod(streetEnv,direction,${window ? '0.55' : '1.48'}).rgb;
     vec2 cell=vec2(surface.x+surface.z*.827,surface.y+surface.z*.4)*112.;
     vec2 local=fract(cell)-.5;
     float drop=fract(sin(dot(floor(cell),vec2(41.17,87.13)))*1387.4);
     float bead=moisture*(1.-smoothstep(.034,.17,length(local*vec2(1.,.7))))*step(.933,drop)*(1.-smoothstep(.32,1.1,length(fwidth(cell))));
     ${
       window
         ? `
     float interior=1.-step(.94,abs(cameraPosition.x-(surface.x<0.?-5.5:8.25)));
     interior*=1.-step(1.48,abs(cameraPosition.z-5.45));
     float band=smoothstep(surface.x<0.?1.53:1.29,surface.x<0.?1.73:1.412,surface.y);
     float strength=mix(.184+.44*grazing,.012,interior);
     vec2 coat=vec2(surface.x+surface.z*.61,surface.y)*vec2(68.,53.);
     float rnd=fract(sin(dot(floor(coat),vec2(41.448,72.712)))*12564.139);
     vec2 beading=fract(coat)-vec2(.42+.18*rnd,.51);
     float specDrop=moisture*smoothstep(.919,.98,rnd)*(1.-smoothstep(.048,.159,length(beading)));
     specDrop*=1.-smoothstep(.09,.33,length(fwidth(coat)));
     reflected*=1.+specDrop;
     float mirrorEdge=(1.-interior)*smoothstep(.90,1.74,surface.y);
     reflected+=vec3(.028,.069,.129)*mirrorEdge+specDrop*vec3(.43,.53,.61);
     
     diffuseColor.a=clamp(.105+strength*.72+.42*band+.28*bead+.09*mirrorEdge,.065,.74);
     outgoingLight=(reflected*strength*vec3(.86,.94,1.06)+vec3(.003,.006,.010)+bead*.13)/diffuseColor.a;
     `
         : `
     float underside=smoothstep(.115,.91,surface.y);
     float fres=.075+.43*grazing;
     vec3 lacquer=reflected*fres*(.43+.57*underside);
     outgoingLight=outgoingLight*(.38+.62*underside)+lacquer+bead*.066;
     `
     }
     #include <opaque_fragment>`,
        );
    };
  }
  // Tessellated patches with shared vertex normals give side panels and roof
  // a continuous crown. The arch opening follows the actual tire radius.
  function skin(nx, ny, point, col, material) {
    let verts = [],
      idx = [];
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++) {
        verts.push(...point(i / nx, j / ny));
        if (i && j) {
          let a = j * (nx + 1) + i;
          idx.push(a - nx - 2, a - nx - 1, a, a - nx - 2, a, a - 1);
        }
      }
    let g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    put(g, col, material);
  }
  const mix = (a, b, u) => a + (b - a) * u;
  const blend = (a, b, u) => a.map((x, k) => mix(x, b[k], u));
  const curve = (n, f, r, c, m) =>
    path(
      Array.from({ length: n + 1 }, (_, k) => f(k / n)),
      r,
      c,
      m,
      7,
    );
  function car(kei) {
    const s = kei ? 0.737 : 0.907,
      r = kei ? 0.291 : 0.322,
      axle = kei ? 1.16 : 1.369,
      L = kei ? 1.67 : 2.185;
    const col = kei ? 0xe4e2da : 0x681426,
      plate = license(kei);
    const RE = kei ? -1.578 : -1.638,
      FR = kei ? 1.345 : 0.978,
      RT = kei ? -1.493 : -0.928,
      FT = kei ? 0.971 : 0.24;
    const belt = (z) =>
      kei
        ? 1.002 - 0.014 * z - 0.076 * Math.pow(Math.max(0, (z - 1.29) / 0.38), 1.7)
        : 0.981 - 0.041 * z - 0.155 * Math.pow(Math.max(0, (z - 0.92) / 1.265), 1.6);
    const top = (z) =>
      kei
        ? 1.743 + 0.039 * (1 - ((z + 0.24) / 1.27) ** 4)
        : 1.353 + 0.065 * (1 - ((z + 0.344) / 0.584) ** 2);
    const end = (z) =>
      Math.pow(Math.max(0, Math.abs(z) / L - (kei ? 0.81 : 0.76)) / (kei ? 0.19 : 0.24), 3);
    const width = (z) => s - (kei ? 0.119 : 0.248) * end(z);
    const outer = (z, y) => {
      let h = belt(z);
      return (
        width(z) -
        0.027 * Math.pow(Math.max(0, (h - y) / 0.78), 2) -
        0.055 * Math.pow(Math.max(0, 1 - (h - y) / 0.107), 2) +
        0.008 * Math.exp(-(((y - h + 0.17) / 0.051) ** 2)) -
        0.014 * Math.exp(-(((y - 0.361) / 0.093) ** 2))
      );
    };
    const R = r + 0.045;
    const bottom = (z) => {
      let d = Math.abs(Math.abs(z) - axle);
      return d < R ? r + Math.sqrt(R * R - d * d) : 0.188 + 0.1 * end(z);
    };
    shadow(0, 0, 0, s * 3.75, L * 3.02);
    for (let sign of both) shadow(0, 0, sign * axle, s * 3.25, 1.45);
    round(0, 0.253, 0, s * 1.48, 0.148, 1.85 * L, 0.065, black, rubber);
    // Sides and return lips inside the open fenders.
    for (let i of both) {
      const point = (z, y, inset = 0) => [i * (outer(z, y) + inset), y, z];
      const split = [-L, -axle - R, -axle + R, axle - R, axle + R, L];
      for (let k = 0; k < 5; k++) {
        let wheel = k % 2 === 1;
        skin(
          wheel ? 32 : 22,
          18,
          (u, v) => {
            let z = mix(split[k], split[k + 1], wheel ? 0.5 - 0.5 * Math.cos(u * pi) : u);
            let y = mix(
              wheel ? r + R * Math.sin(u * pi) : 0.188 + 0.1 * end(z),
              belt(z),
              1 - (1 - v) ** 1.52,
            );
            return point(z, y);
          },
          col,
          enamel,
        );
      }
      for (let j of both) {
        const arc = (u) => {
          let a = u * pi,
            y = r + R * Math.sin(a),
            z = axle * j + R * Math.cos(a);
          return point(z, y, 0.001);
        };
        skin(
          32,
          1,
          (u, v) => {
            let a = arc(u);
            a[0] -= i * 0.22 * v;
            return a;
          },
          black,
          rubber,
        );
        curve(30, arc, kei ? 0.013 : 0.015, kei ? 0x393941 : col, kei ? rubber : enamel);
        for (let d of both) {
          let z = j * axle + d * R;
          let a = point(z, r);
          let bottom = point(z, 0.188 + 0.1 * end(z));
          tube(a, bottom, 0.012, seal, rubber);
        }
      }
      for (let z0 of kei ? [-0.874, 0.139, 1.054] : [-1.104, -0.367, 0.848]) {
        let l = bottom(z0) + 0.014;
        curve(
          14,
          (t) => {
            let z = z0 + 0.012 * Math.sin(t * pi);
            return point(z, mix(l, belt(z), t), 0.002);
          },
          0.0034,
          0x1b1920,
          rubber,
        );
      }
      for (let z of kei ? [-0.041, 0.292] : [-0.916, -0.184]) {
        let y = belt(z) - 0.161,
          x = i * outer(z, y);
        round(x, y, z, 0.022, 0.059, 0.201, 0.018, 0x282531, rubber);
        round(
          x + i * 0.021,
          y + 0.008,
          z,
          0.028,
          0.035,
          0.173,
          0.015,
          kei ? col : 0xb3ab9f,
          kei ? enamel : chrome,
        );
        b(x + i * 0.035, y + 0.009, z + 0.051, 0.004, 0.017, 0.018, seal);
      }
      curve(
        18,
        (t) => point(mix(-axle + R, axle - R, t), 0.229, 0.002),
        0.019,
        kei ? seal : col,
        kei ? rubber : enamel,
      );
      curve(20, (t) => point(mix(-axle + R, axle - R, t), 0.267, 0.003), 0.005, 0x797b80, steel);
      if (kei) {
        curve(12, (t) => point(mix(-1.49, -0.24, t), 0.794, 0.004), 0.009, seal, steel);
        curve(24, (t) => point(mix(-1.393, 1.336, t), 0.43, 0.005), 0.012, 0x5b5c62, steel);
        curve(24, (t) => point(mix(-1.393, 1.336, t), 0.455, 0.005), 0.004, 0xb3b1ac, chrome);
        round(i * 0.724, 0.743, 1.331, 0.025, 0.037, 0.136, 0.011, 0xe3b876, ink);
      }
    }
    for (let i of both) {
      let z = L * i;
      skin(
        26,
        19,
        (u, v) => {
          let y = mix(0.288, belt(z), v),
            q = 2 * u - 1;
          return [q * outer(z, y), y, z + i * 0.035 * (1 - q * q)];
        },
        col,
        enamel,
      );
      let z0 = i === 1 ? FR : RE;
      skin(
        20,
        24,
        (u, v) => {
          let zz = mix(z0, z, v),
            q = u * 2 - 1;
          return [
            q * outer(zz, belt(zz)),
            belt(zz) + 0.028 * (1 - q * q),
            zz + i * 0.035 * v ** 5 * (1 - q * q),
          ];
        },
        col,
        enamel,
      );
      curve(
        24,
        (t) => {
          let q = t * 2 - 1;
          return [
            q * outer(z, belt(z)),
            belt(z) + 0.025 * (1 - q * q) - 0.029,
            z + i * (0.009 + 0.035 * (1 - q * q)),
          ];
        },
        0.004,
        seal,
        rubber,
      );
      round(
        0,
        0.317,
        z * 0.992,
        2 * outer(z, 0.32) + 0.027,
        0.134,
        0.088,
        0.041,
        kei ? col : seal,
        kei ? enamel : matte,
      );
      curve(
        18,
        (t) => {
          let q = t * 2 - 1;
          return [q * outer(z, 0.324), 0.33 + 0.019 * q * q, z + i * (0.027 + 0.018 * (1 - q * q))];
        },
        0.009,
        seal,
        rubber,
      );
    }
    // Four independently curved windows. Black frit, paint and rubber are
    // separate from the optical layer, and the cabin has no opaque top cap.
    const sill = (t, side) => {
      let z = mix(RE, FR, t);
      return [side * outer(z, belt(z)), belt(z), z];
    };
    const roofEdge = (t, side) => {
      let z = mix(RT, FT, t);
      return [side * (kei ? 0.636 : 0.66 + 0.018 * Math.sin(t * pi)), top(z), z];
    };
    function flank(t, v, i) {
      const p = blend(sill(t, i), roofEdge(t, i), v);
      p[0] += i * (kei ? 0.014 : 0.026) * Math.sin(pi * v);
      return p;
    }
    function wind(u, v, front) {
      const q = u * 2 - 1,
        sgn = front ? 1 : -1,
        p = flank(front ? 1 : 0, v, 1);
      return [
        p[0] * q,
        p[1] + (0.027 + v * 0.017) * (1 - q * q),
        p[2] + sgn * (1 - q * q) * (0.035 + 0.036 * Math.sin(pi * v)),
      ];
    }
    for (let front of [true, false]) {
      const W = (u, v) => wind(u, v, front);
      skin(22, 10, W, 0x415565, glassMat);
      for (let i of [0, 1]) {
        curve(24, (u) => W(u, i), 0.019, 0x0c1116, rubber);
        curve(14, (v) => W(i, v), 0.04, seal, rubber);
        curve(
          14,
          (v) => {
            let [x, y, z] = W(i, v);
            return [x + (i ? 1 : -1) * 0.016, y, z + (front ? 0.009 : -0.009)];
          },
          0.034,
          col,
          enamel,
        );
      }
      if (!front)
        for (let j = 1; j <= 9; j++)
          curve(10, (u) => W(0.041 + 0.918 * u, j / 11), 0.0008, 0x503839, matte);
    }
    for (let i of both) {
      const S = (u, v) => flank(u, v, i);
      skin(22, 9, S, 0x40596a, glassMat);
      curve(24, (t) => S(t, 0), 0.026, seal, rubber);
      curve(
        24,
        (t) => {
          let p = S(t, 0.018);
          p[0] += i * 0.028;
          return p;
        },
        0.007,
        kei ? 0x515861 : alum,
        steel,
      );
      curve(20, (t) => S(t, 0.99), 0.037, col, enamel);
      for (let [t0, t1, w, color] of kei
        ? [
            [0.018, 0.017, 0.069, col],
            [0.309, 0.317, 0.036, black],
            [0.593, 0.65, 0.066, black],
          ]
        : [
            [0.075, 0.042, 0.125, col],
            [0.481, 0.522, 0.057, black],
          ]) {
        let line = (v) => S(mix(t0, t1, v), v);
        skin(
          5,
          9,
          (u, v) => {
            let p = S(Math.max(0, mix(t0, t1, v) + (w * (u * 2 - 1)) / mix(FR - RE, FT - RT, v)), v);
            p[0] += 0.009 * i;
            return p;
          },
          color,
          color === col ? enamel : rubber,
        );
        curve(10, line, 0.028, black, rubber);
        for (let sign of both)
          curve(
            9,
            (v) => S(Math.max(0, mix(t0, t1, v) + (sign * w) / mix(FR - RE, FT - RT, v)), v),
            0.005,
            seal,
            matte,
          );
      }
      if (!kei) {
        skin(
          7,
          7,
          (t, v) => {
            let p = S(0.146 * t * (1 - 0.38 * v), v);
            p[0] += 0.01 * i;
            return p;
          },
          col,
          enamel,
        );
        curve(15, (v) => S(0.146 * (1 - 0.38 * v), v), 0.016, 0x82818c, chrome);
      }
    }
    const roof = (u, t) => {
      let q = 2 * u - 1,
        p = roofEdge(t, 1);
      return [p[0] * q, p[1] + 0.044 * (1 - q * q), p[2] + 0.035 * (1 - q * q) * (t * 2 - 1)];
    };
    skin(22, 22, roof, col, enamel);
    skin(
      15,
      18,
      (u, t) => {
        let p = roof(u, t);
        p[1] -= 0.037;
        return p;
      },
      kei ? 0x69625a : 0x322f31,
      matte,
    );
    for (let i of [0, 1]) curve(18, (t) => roof(t, i), 0.033, col, enamel);
    if (kei)
      for (let u of [0.17, 0.34, 0.5, 0.66, 0.83])
        curve(14, (v) => roof(u, 0.064 + v * 0.85), 0.009, col, enamel);
    else round(0, 1.444, -0.66, 0.055, 0.086, 0.138, 0.026, col, enamel, -0.26);
    for (let d of both) {
      let u = d < 0 ? 0.26 : 0.73;
      let wipe = (t) => {
        let p = wind(u + t * 0.205, 0.067 + t * 0.016, true);
        p[2] += 0.018;
        return p;
      };
      curve(10, (t) => wipe(t * 2 - 1), 0.009, black, rubber);
      tube(wind(u - 0.11, 0.01, true), wipe(0), 0.009, black, steel);
    }
    cabin(tools, kei);
    // Lamp housings, bumper inserts, indicator lenses and plated blades.
    for (let sign of both) {
      const z = sign * (L + (kei && sign === 1 ? 0.066 : 0.042));
      if (kei) round(0, 0.548, z, 0.37, 0.193, 0.029, 0.017, black, matte);
      if (kei) plane(0, 0.548, z + sign * 0.016, 0.336, 0.168, 0xffffff, plate, 0, sign > 0 ? 0 : pi);
      if (kei)
        for (let d of both)
          cyl(0.113 * d, 0.607, z + sign * 0.018, 0.007, 0.008, alum, steel, pi / 2, 0, 8);
      if (kei || sign < 0) {
        ring(0, 0.781, z + sign * 0.007, 0.035, 0.006, ivory, chrome, 0, 32);
        b(0, 0.781, z + sign * 0.011, 0.059, 0.006, 0.008, ivory, chrome, 0, 0, 0.54);
      }
    }
    if (kei) {
      round(0, 0.76, 1.698, 0.823, 0.172, 0.046, 0.022, black, rubber);
      for (let i of both) {
        round(0.581 * i, 0.444, 1.647, 0.151, 0.126, 0.057, 0.028, seal, rubber, 0, i * 0.254);
        curve(
          15,
          (t) => {
            let z = 1.634 - 0.282 * t,
              x = 0.437 + 0.049 * t;
            return [i * x, belt(z) + 0.029 * (1 - (x / outer(z, belt(z))) ** 2), z];
          },
          0.0025,
          0x726c6a,
          matte,
        );
      }
      for (let j = 0; j < 4; j++) b(0, 0.698 + 0.038 * j, 1.725, 0.812, 0.012, 0.017, alum, chrome);
      round(0, 0.473, 1.7, 1.02, 0.17, 0.041, 0.032, black, rubber);
      for (let j = 0; j < 5; j++) b(0, 0.412 + 0.032 * j, 1.725, 0.951, 0.009, 0.011, 0x5c6065, steel);
      for (let i of both) {
        group(0.521 * i, 0.76, 1.656, 0.28 * i, () => {
          round(0, 0, 0, 0.333, 0.176, 0.084, 0.04, seal, rubber);
          round(0, 0, 0.036, 0.313, 0.156, 0.048, 0.021, alum, chrome);
          for (let j of both) {
            cyl(j * 0.061, 0, 0.061, 0.05, 0.023, 0x333433, steel, pi / 2, 0, 24);
            ring(j * 0.061, 0, 0.075, 0.046, 0.006, 0xffedcf, glow);
            cyl(j * 0.061, 0, 0.079, 0.031, 0.009, 0xffefcf, lamp, pi / 2, 0, 22);
            cyl(j * 0.061, 0, 0.086, 0.022, 0.008, 0xfffcf3, led, pi / 2, 0, 22);
          }
          b(0, 0.062, 0.069, 0.261, 0.009, 0.012, 0xffffff, glow);
          for (let k = 0; k < 3; k++)
            b(0.128 * i, -0.038 + k * 0.024, 0.064, 0.023, 0.015, 0.011, 0xffa144, glow);
        });
        group(i * 0.57, 0.448, 1.651, 0.28 * i, () => {
          round(0, 0, 0, 0.119, 0.099, 0.042, 0.018, seal, rubber);
          ring(0, 0, 0.024, 0.036, 0.005, alum, chrome);
          cyl(0, 0, 0.025, 0.028, 0.01, 0xffdda3, glow, pi / 2);
        });
        round(i * 0.549, 1.299, -1.602, 0.117, 0.637, 0.091, 0.042, 0x540e1b, paint);
        for (let n = 0; n < 12; n++)
          b(
            i * 0.548,
            1.062 + n * 0.042,
            -1.652,
            0.091,
            0.029,
            0.016,
            n === 4 ? 0xdad6c0 : red,
            n === 4 ? steel : glow,
          );
      }
      round(0, 0.69, -1.712, 0.226, 0.07, 0.034, 0.015, seal, rubber);
      b(0, 1.696, -1.56, 0.39, 0.026, 0.028, red, glow);
    } else {
      round(0, 0.472, 2.18, 1.256, 0.291, 0.096, 0.048, black, rubber);
      for (let i of both) {
        curve(
          26,
          (t) => {
            let z = 2.109 - 1.127 * t,
              x = 0.41 + 0.124 * t;
            return [i * x, belt(z) + 0.028 * (1 - (x / outer(z, belt(z))) ** 2), z];
          },
          0.0026,
          0x391e25,
          matte,
        );
        group(i * 0.698, 0.437, 2.093, i * 0.71, () => {
          round(0, 0, 0, 0.168, 0.108, 0.042, 0.02, black, rubber);
          for (let k = -1; k <= 1; k++) b(0, 0.027 * k, 0.021, 0.136, 0.009, 0.009, 0x706d71, steel);
        });
      }
      for (let j = 0; j < 32; j++) b(-0.557 + j * 0.036, 0.466, 2.23, 0.009, 0.214, 0.012, 0x707078, steel);
      round(0, 0.529, 2.239, 0.37, 0.19, 0.026, 0.015, black, matte);
      plane(0, 0.529, 2.255, 0.336, 0.168, 0xffffff, plate);
      ring(0, 0.678, 2.227, 0.043, 0.007, ivory, chrome);
      for (let i of both) {
        group(i * 0.584, 0.845, -2.152, -i * 0.3, () => {
          round(0, 0, 0, 0.47, 0.149, 0.093, 0.036, 0x3e0a15, enamel);
          round(0, 0, -0.048, 0.437, 0.107, 0.02, 0.01, 0x8c0b1e, paint);
          for (let d of both) b(0.008 * i, 0.034 * d, -0.064, 0.402, 0.016, 0.012, red, glow);
          b(0.21 * i, 0, -0.064, 0.019, 0.082, 0.014, red, glow);
          for (let k = 0; k < 9; k++)
            b((0.031 + k * 0.017) * i, 0, -0.064, 0.008, 0.027, 0.011, 0xea2612, ink);
          b(-0.107 * i, 0, -0.064, 0.138, 0.014, 0.012, 0xffd9ae, ink);
        });
        curve(
          12,
          (t) => [i * (outer(-2.089 + t * 0.361, 0.84) + 0.005), 0.84 + 0.04 * t, -2.089 + t * 0.361],
          0.016,
          red,
          glow,
        );
        round(i * 0.583, 0.398, -2.158, 0.177, 0.038, 0.037, 0.009, red, ink, 0, -i * 0.19);
        cyl(i * 0.542, 0.279, -2.154, 0.056, 0.167, alum, chrome, pi / 2, 0, 24);
        cyl(i * 0.542, 0.279, -2.24, 0.045, 0.01, black, rubber, pi / 2, 0, 24);
        group(i * 0.573, 0.658, 2.166, i * 0.41, () => {
          round(0, 0, 0, 0.385, 0.128, 0.108, 0.03, black, steel);
          for (let k of both) cyl(k * 0.062, 0.006, 0.059, 0.038, 0.016, 0xfff6eb, lamp, pi / 2, 0, 20);
          b(0.018 * i, -0.043, 0.056, 0.32, 0.009, 0.012, 0xfffeef, glow);
        });
      }
      b(0, 0.716, -2.237, 0.359, 0.012, 0.016, ivory, glow);
      b(0, 0.846, -2.229, 0.753, 0.015, 0.014, alum, chrome);
      round(0, 0.899, -2.224, 0.839, 0.037, 0.037, 0.015, 0x3f0a18, paint);
      b(0, 0.899, -2.247, 0.792, 0.009, 0.009, 0xfb1b15, glow);
      for (let i of both) {
        curve(
          17,
          (t) => [i * (outer(-2.128 + t * 0.461, 0.479) + 0.004), 0.477 + 0.038 * t, -2.128 + t * 0.461],
          0.009,
          0x362939,
          matte,
        );
        round(i * 0.582, 0.456, -2.175, 0.157, 0.027, 0.023, 0.009, 0xa91726, glow);
      }
      for (let i of both) {
        path(
          [
            [i * 0.399, 1.009, -2.205],
            [i * 0.386, 0.93, -2.213],
            [i * 0.371, 0.771, -2.219],
            [i * 0.413, 0.715, -2.211],
            [i * 0.456, 0.51, -2.211],
            [i * 0.439, 0.468, -2.214],
            [0, 0.468, -2.228],
          ],
          0.004,
          black,
          rubber,
        );
        for (let j = 0; j < 4; j++)
          b(i * (0.3 + j * 0.026), 0.726, -2.218, 0.017, 0.016, 0.009, alum, chrome);
      }
      round(0, 0.573, -2.214, 0.452, 0.191, 0.027, 0.013, 0x330a13, paint);
      plane(0, 0.557, -2.244, 0.337, 0.168, 0xffffff, plate, 0, pi);
      b(0, 1.082, -1.547, 0.302, 0.014, 0.013, red, glow);
      round(0, 1.046, -2.073, 1.46, 0.048, 0.144, 0.023, col, enamel);
    }
    for (let i of both) {
      const z = kei ? 1.071 : 0.696,
        y = kei ? 1.117 : 1.041;
      tube([i * (s - 0.048), y - 0.083, z - 0.016], [i * (s + 0.101), y - 0.03, z], 0.031, black, rubber);
      round(i * (s + 0.112), y, z, 0.229, 0.133, 0.127, 0.05, col, enamel);
      round(i * (s + 0.112), y, z - 0.047, 0.216, 0.128, 0.057, 0.027, black, rubber);
      round(i * (s + 0.112), y, z - 0.074, 0.193, 0.109, 0.014, 0.007, 0x566373, chrome);
      b(i * (s + 0.151), y - 0.009, z + 0.065, 0.124, 0.012, 0.011, 0xb8b5ae, steel);
      for (let k of both) {
        const z = k * axle,
          x = i * (s - 0.043),
          w = kei ? 0.169 : 0.206;
        shadow(x, 0, z, 0.5, 0.71);
        shadow(x, 0, z, 0.28, 0.45);
        const tire = 0x25242a;
        // Rounded sidewall, tread grooves and separate brake disc behind the alloy.
        cyl(x - i * 0.144, r, z, r - 0.007, 0.034, black, rubber, 0, pi / 2, 40);
        cyl(x, r, z, r - 0.013, w, tire, rubber, 0, pi / 2, 48);
        for (let f = -2; f <= 2; f++)
          cyl(x + f * w * 0.168 * i, r, z, r, w * 0.145, 0x201f24, rubber, 0, pi / 2, 48);
        let face = x + i * w * 0.5;
        ring(face - 0.026 * i, r, z, r - 0.035, 0.035, tire, rubber, pi / 2, 44);
        for (let f of [0.769, 0.862])
          ring(face + i * 0.006, r, z, r * f, 0.0026, 0x333135, rubber, pi / 2, 42);
        const D = r * (kei ? 0.636 : 0.716);
        cyl(face, r, z, D, 0.021, black, rubber, 0, pi / 2, 42);
        cyl(face + i * 0.011, r, z, D * 0.798, 0.012, 0x747071, steel, 0, pi / 2, 40);
        ring(face + i * 0.019, r, z, D * 0.644, 0.004, 0x56565a, steel, pi / 2, 40);
        round(
          face + i * 0.021,
          r,
          z + D * 0.647,
          0.029,
          0.108,
          0.061,
          0.013,
          kei ? 0x4b4850 : 0x8c2321,
          paint,
        );
        for (let n = 0; n < 5; n++) {
          let a = n * pi * 0.4;
          for (let side of both) {
            const spoke = (d, shift) => [
              face + i * (0.026 + 0.016 * d),
              r + D * d * Math.sin(a + side * shift),
              z + D * d * Math.cos(a + side * shift),
            ];
            let t0 = spoke(0.15, 0.014),
              t1 = spoke(0.984, 0.194);
            tube(t0, t1, kei ? 0.013 : 0.012, alum, rim, 6);
            tube(
              [t0[0] + 0.009 * i, t0[1], t0[2]],
              [t1[0] + 0.009 * i, t1[1], t1[2]],
              0.0055,
              0xdedddb,
              chrome,
              5,
            );
          }
        }
        ring(face + i * 0.04, r, z, D * 0.956, 0.011, alum, rim, pi / 2, 48);
        cyl(face + i * 0.033, r, z, 0.055, 0.025, alum, rim, 0, pi / 2, 24);
        cyl(face + i * 0.05, r, z, 0.029, 0.009, 0x414047, steel, 0, pi / 2, 24);
        for (let j = 0; j < 5; j++)
          cyl(
            face + i * 0.049,
            r + 0.042 * Math.sin(1.257 * j),
            z + 0.042 * Math.cos(1.257 * j),
            0.007,
            0.014,
            black,
            steel,
            0,
            pi / 2,
            6,
          );
      }
    }
  }
  group(-5.5, 0, 5.45, -0.022, () => car(true));
  group(8.25, 0, 5.45, pi + 0.027, () => car(false));
}
