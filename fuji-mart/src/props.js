import { vehicles } from './vehicles.js';
// Fujikawaguchiko roadside furnishings. All dimensions in metres.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { signTexture } from './shop.js';

export function props(scene, surroundings) {
  const pi = Math.PI,
    both = [-1, 1],
    V = (...a) => new T.Vector3(...a),
    UP = V(0, 1, 0);
  let seed = 18054;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  let frame = new T.Matrix4();
  const batches = new Map(),
    prim = new T.BoxGeometry(),
    flat = new T.PlaneGeometry();
  const xf = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
    new T.Matrix4().compose(
      V(x, y, z),
      new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')),
      V(sx, sy, sz),
    );
  function group(x, y, z, a, draw) {
    const f = frame;
    frame = f.clone().multiply(xf(x, y, z, 0, a));
    draw();
    frame = f;
  }
  const finish = (r, m = 0, o = {}) =>
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: r,
      metalness: m,
      side: T.DoubleSide,
      ...o,
    });
  const unlit = (intensity, map = null, o = {}) =>
    new T.MeshBasicMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      color: new T.Color().setScalar(intensity),
      map,
      ...o,
    });
  const matte = finish(0.71),
    steel = finish(0.35, 0.68),
    chrome = finish(0.19, 0.89),
    paint = finish(0.22, 0.46),
    glass = finish(0.13, 0.57, { envMapIntensity: 1.6 });
  const black = 0x131722,
    seal = 0x252b38,
    zinc = 0xa6a7a8,
    alum = 0xc4cbd1,
    ash = 0x797d81,
    ivory = 0xece9dd,
    safety = 0xed642c,
    yellow = 0xffbe38;
  const ink = unlit(0.86),
    glow = unlit(2.85),
    lamp = unlit(8),
    led = unlit(14),
    red = 0xff3722;
  function put(g, c, m = matte, t) {
    if (g.index) g = g.toNonIndexed();
    else g = g.clone();
    if (t) g.applyMatrix4(t);
    g.applyMatrix4(frame);
    const n = g.attributes.position.count,
      color = new T.Color(c),
      arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) color.toArray(arr, 3 * i);
    g.setAttribute('color', new T.BufferAttribute(arr, 3));
    if (!g.attributes.uv) g.setAttribute('uv', new T.BufferAttribute(new Float32Array(2 * n), 2));
    if (!batches.has(m)) batches.set(m, []);
    batches.get(m).push(g);
  }
  const b = (x, y, z, w, h, d, c, m, rx, ry, rz) => put(prim, c, m, xf(x, y, z, rx, ry, rz, w, h, d));
  const round = (x, y, z, w, h, d, r, c, m, rx, ry, rz) =>
    put(new RoundedBoxGeometry(w, h, d, 1, r), c, m, xf(x, y, z, rx, ry, rz));
  const plane = (x, y, z, w, h, c, m, rx, ry, rz) => put(flat, c, m, xf(x, y, z, rx, ry, rz, w, h, 1));
  const cyl = (x, y, z, r, h, c, m, rx, rz, n = 14, r2 = r) =>
    put(new T.CylinderGeometry(r2, r, h, n), c, m, xf(x, y, z, rx, 0, rz));
  const ring = (x, y, z, r, d, c, m, a = 0, n = 24) =>
    put(new T.TorusGeometry(r, d, 6, n), c, m, xf(0 + x, y, z, 0, a));
  function tube(p, q, r, c, m, n = 7) {
    const a = V(...p),
      d = V(...q).sub(a),
      h = d.length(),
      t = new T.Matrix4().compose(
        a.addScaledVector(d, 0.5),
        new T.Quaternion().setFromUnitVectors(UP, d.normalize()),
        V(1, 1, 1),
      );
    put(new T.CylinderGeometry(r, r, h, n, 1, true), c, m, t);
  }
  function path(coords, r, c, m, n = 6) {
    for (let j = 1; j < coords.length; j++) tube(coords[j - 1], coords[j], r, c, m, n);
  }
  function quad(a, d, e, f, c, m) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute([...a, ...d, ...e, ...a, ...e, ...f], 3));
    g.computeVertexNormals();
    put(g, c, m);
  }
  function canvas(w, h, fn) {
    const el = document.createElement('canvas');
    el.width = w;
    el.height = h;
    const p = el.getContext('2d');
    const fill = (x, y, a, b, c) => {
      p.fillStyle = c;
      p.fillRect(x, y, a, b);
    };
    const label = (s, x, y, t, c, weight = 800) => {
      p.fillStyle = c;
      p.textBaseline = 'middle';
      p.textAlign = 'center';
      p.font = weight + ' ' + t + 'px Arial,"Noto Sans CJK JP",sans-serif';
      p.fillText(s, x, y);
    };
    fn(p, fill, label, w, h);
    const tx = new T.CanvasTexture(el);
    tx.colorSpace = T.SRGBColorSpace;
    tx.anisotropy = 4;
    return tx;
  }
  const ao = unlit(
    1,
    canvas(128, 128, (p, fill) => {
      let g = p.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, '#00020cf5');
      g.addColorStop(0.53, '#00020cb2');
      g.addColorStop(1, '#01020900');
      fill(0, 0, 128, 128, g);
    }),
    {
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    },
  );
  const shadow = (x, y, z, w, d) => plane(x, y + 0.006, z, w, d, 0xffffff, ao, -pi / 2);
  function license(kei) {
    return unlit(
      0.84,
      canvas(384, 192, (p, F, L) => {
        F(0, 0, 384, 192, kei ? '#ffd941' : '#f6f8ea');
        let c = kei ? '#12131c' : '#143f35';
        L(kei ? '富士山  580' : '山梨  331', 192, 38, 44, c);
        L(kei ? 'ぬ' : 'わ', 33, 122, 49, c);
        L(kei ? '81-35' : '37-76', 221, 127, 102, c);
        for (let k of [48, 336]) {
          p.beginPath();
          p.arc(k, 26, 7, 0, 7);
          p.fillStyle = '#999';
          p.fill();
        }
      }),
    );
  }

  vehicles({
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
  });
  // Square lantern, service blades and sign support.
  group(-10.4, 0, 10.3, 0.176, () => {
    shadow(0, 0, 0, 2.3, 1.48);
    b(0, 0.212, 0, 0.707, 0.424, 0.707, 0x8c8881);
    b(0, 0.432, 0, 0.531, 0.041, 0.521, ash, steel);
    for (let i of both)
      for (let k of both) cyl(0.207 * i, 0.485, 0.2 * k, 0.031, 0.074, ash, steel, 0, 0, 6);
    b(0, 3.743, 0, 0.283, 6.66, 0.284, alum, steel);
    for (let i of both) {
      b(0.174 * i, 3.417, 0, 0.038, 5.99, 0.082, ash, steel);
      b(0.099 * i, 3.97, 0.144, 0.014, 5.472, 0.012, zinc, steel);
    }
    const mark = unlit(2.12, signTexture());
    b(0, 7.13, 0, 2.656, 2.656, 0.462, 0xb9c0c7, steel);
    b(0, 7.13, 0, 2.602, 2.602, 0.493, ivory, ink);
    const service = unlit(
      1.56,
      canvas(1024, 245, (p, F, L) => {
        F(0, 0, 1024, 245, '#f6f4e9');
        L('酒', 120, 116, 171, '#093c85');
        F(251, 36, 4, 167, '#c0bfbd');
        L('たばこ', 462, 125, 111, '#b73831');
        F(670, 21, 330, 203, '#ed5229');
        L('ATM', 835, 133, 127, '#fffcf7');
      }),
    );
    b(0, 5.396, 0, 2.61, 0.678, 0.36, alum, steel);
    const parking = unlit(
      0.98,
      canvas(640, 236, (p, F, L) => {
        F(0, 0, 640, 236, '#1259b4');
        L('P', 119, 126, 218, 'white');
        L('24H', 343, 122, 101, 'white');
        L('➜', 532, 120, 126, 'white');
      }),
    );
    b(0, 4.638, 0, 1.895, 0.688, 0.312, zinc, steel);
    for (let i of both) {
      const a = i === 1 ? 0 : pi;
      plane(0, 7.13, 0.251 * i, 2.56, 2.56, 0xffffff, mark, 0, a);
      plane(0, 5.396, 0.183 * i, 2.532, 0.606, 0xffffff, service, 0, a);
      plane(0, 4.638, 0.159 * i, 1.792, 0.645, 0xffffff, parking, 0, a);
    }
    b(0.185, 1.612, 0.092, 0.19, 0.37, 0.144, seal, steel);
    b(0.185, 1.612, 0.171, 0.144, 0.253, 0.019, ash, steel);
    for (let k of [0.93, 1.14, 1.35]) b(0, k, 0, 0.309, 0.052, 0.294, yellow, ink);
  });

  const cable = 0x171923,
    ceramic = 0x879a9e;
  const concrete = finish(0.87, 0.01, {
    map: canvas(256, 1024, (p, F) => {
      F(0, 0, 256, 1024, '#aca59c');
      for (let i = 0; i < 130; i++) F(rand() * 256, 0, rand() * 11, 1024, 'rgba(33,24,17,.034)');
      for (let i = 0; i < 31000; i++)
        F(
          rand() * 256,
          rand() * 1024,
          1 + rand() * 1.6,
          1 + rand() * 4,
          rand() > 0.5 ? '#211d1620' : '#fffdd92a',
        );
      for (let j = 0; j < 13; j++) F(0, j * 84, 256, 1.5, '#584f453c');
    }),
  });
  const serial = unlit(
    0.55,
    canvas(128, 256, (p, F, L) => {
      F(0, 0, 128, 256, '#ebe8e1');
      F(0, 0, 128, 62, '#195590');
      L('河口湖', 64, 32, 35, 'white');
      L('北 16', 64, 103, 40, '#253747');
      L('A 307', 64, 153, 36, '#202c38');
      L('東京電力', 64, 222, 23, '#243b49');
    }),
  );
  function pole(x, z, h, transformer, detail) {
    group(x, z > 23 ? 0.12 : 0, z, 0, () => {
      shadow(0, 0, 0, 1.13, 0.86);
      cyl(0, h / 2, 0, 0.204, h, 0xf3f5fb, concrete, 0, 0, 17, 0.123);
      cyl(0, 0.069, 0, 0.224, 0.138, ash);
      for (let y of [1.54, 2.09, h - 3.94, h - 3.45, h - 2.51, h - 1.55, h - 0.48])
        cyl(0, y, 0, 0.211 - y * 0.0064, 0.044, ash, steel);
      if (detail) {
        for (let k = 0; k < 18; k++)
          b((k % 2 ? 1 : -1) * 0.228, 2.6 + k * 0.416, 0, 0.182, 0.022, 0.026, ash, steel);
        cyl(0, 0.835, 0, 0.207, 1.13, seal);
        for (let i = 0; i < 12; i++) {
          let a = (i * pi) / 6;
          b(Math.sin(a) * 0.208, 0.835, Math.cos(a) * 0.208, 0.053, 0.885, 0.01, 0xe4b63a, matte, 0, a);
        }
        plane(0, 1.834, 0.205, 0.17, 0.34, 0xffffff, serial);
        tube([0.122, 0.123, 0.173], [0.075, h - 3.25, 0.127], 0.022, seal);
        b(0.187, 2.511, 0.163, 0.221, 0.361, 0.173, zinc, steel);
        for (let k of [0, 0.143]) ring(0.316, 5.9 + k, 0.102, 0.317, 0.023, cable);
      }
      for (let y of [h - 0.42, h - 1.56, h - 3.39]) {
        const s = y < h - 2 ? 0.64 : 1.16;
        b(0, y, 0, 0.121, 0.095, s * 2.1, ash, steel);
        for (let i of both) {
          tube([0, y - 0.441, 0], [0, y, 0.64 * i * s], 0.021, ash, steel);
          cyl(0, y + 0.121, i * s, 0.034, 0.203, seal, steel, 0, 0, 8);
          for (let j = 0; j < 3; j++)
            cyl(0, y + 0.133 + j * 0.051, i * s, 0.072, 0.037, ceramic, paint, 0, 0, 10);
        }
        cyl(0, y + 0.125, 0, 0.077, 0.203, ceramic, paint);
      }
      if (transformer) {
        for (let i of both) {
          const y = h - 2.318,
            a = i * 0.404;
          b(0, y - 0.49, 0, 1.34, 0.12, 0.404, ash, steel);
          cyl(a, y, 0, 0.265, 0.825, 0x92979d, steel);
          for (let dy of [-0.379, 0.283, 0.404]) cyl(a, y + dy, 0, 0.288, 0.039, alum, steel);
          for (let k of both) {
            cyl(a + k * 0.096, y + 0.504, 0, 0.034, 0.203, seal, steel);
            path(
              [
                [a + k * 0.096, y + 0.6, 0],
                [a + k * 0.172, y + 0.877, -0.141],
                [a + k * 0.172, y + 1.048, -0.354],
                [0, h - 1.331, k * 1.16],
              ],
              0.014,
              cable,
            );
          }
          path(
            [
              [a, y - 0.37, 0.204],
              [a, y - 0.69, 0.323],
              [a * 0.42, y - 0.911, 0.345],
              [0, h - 3.326, 0.473],
            ],
            0.026,
            cable,
          );
        }
      }
    });
  }
  function sagwire(a, d, sag, r, steps = 17, c = cable) {
    const xyz = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      xyz.push([
        a[0] + (d[0] - a[0]) * t,
        a[1] + (d[1] - a[1]) * t - 4 * t * (1 - t) * sag,
        a[2] + (d[2] - a[2]) * t,
      ]);
    }
    path(xyz, r, c, matte, 5);
  }
  const utility = [
    [-57, 14.37, 10.7],
    [-36, 14.38, 10.87],
    [-17.25, 14.44, 12.25],
    [16.5, 14.42, 12.51],
    [38, 14.39, 10.82],
    [60, 14.42, 10.7],
  ];
  utility.forEach(([x, z, h], j) => {
    pole(x, z, h, j % 3 === 0, Math.abs(x) < 23);
    if (!j) return;
    const [u, v, g] = utility[j - 1];
    for (let [off, y, s, r] of [
      [-1.16, 0.19, 0.62, 0.023],
      [0, 0.19, 0.63, 0.022],
      [1.16, 0.19, 0.64, 0.023],
      [1.16, 1.33, 0.67, 0.022],
      [-1.16, 1.33, 0.72, 0.022],
      [-0.64, 3.154, 1.335, 0.029],
      [0.64, 3.154, 1.234, 0.026],
      [0.617, 3.154, 1.336, 0.018],
      [0, 3.154, 1.144, 0.018],
    ]) {
      sagwire([u, g - y, v + off], [x, h - y, z + off], s * ((x - u) / 33.75), r);
    }
  });
  for (let [x, z, h] of [utility[2], utility[3]]) {
    for (let d of [0, 0.104])
      sagwire([x, h - 3.163, 13.8], [Math.sign(x) * 9, 4.302 + d, -0.27], 0.806 + d, 0.016);
    for (let d of [0, 0.24, 0.37])
      sagwire([x, h - 3.163, 15.046], [x * 0.72 + d, 7.1, 33], 1 + d * 0.48, 0.017);
    sagwire([x, h - 3.46, 14.42], [x + 5 * Math.sign(x), 0.09, 14.42], 0.09, 0.018);
    tube([x + 5 * Math.sign(x), 0.09, 14.42], [x + 3.941 * Math.sign(x), 1.75, 14.42], 0.041, yellow);
  }
  function streetlight(x, z, dir) {
    group(x, 0, z, dir < 0 ? pi : 0, () => {
      shadow(0, 0, 0, 0.894, 0.814);
      cyl(0, 0.192, 0, 0.171, 0.385, ash);
      cyl(0, 3.28, 0, 0.089, 6.59, 0x7c8085, steel, 0, 0, 12, 0.056);
      path(
        [
          [0, 6.57, 0],
          [0, 6.858, 0.081],
          [0, 6.944, 0.27],
          [0, 6.963, 1.34],
        ],
        0.054,
        ash,
        steel,
      );
      tube([0, 6.235, 0], [0, 6.925, 0.812], 0.024, ash, steel);
      round(0, 6.911, 1.473, 0.344, 0.144, 0.783, 0.052, ash, steel);
      b(0, 6.828, 1.478, 0.299, 0.049, 0.638, 0xffca90, lamp);
      b(0, 6.791, 1.488, 0.249, 0.028, 0.544, 0xffdbab, led);
      for (let y of [0.454, 0.676, 1.324]) cyl(0, y, 0, 0.096, 0.062, alum, steel);
    });
  }
  streetlight(-12, 14.73, 1);
  streetlight(11.95, 14.73, -1);
  streetlight(-25, 23.461, -1);
  streetlight(27, 23.461, -1);

  // Corrugated guardrail, riveted at each post.
  function rail(x, e, z, y) {
    const n = Math.ceil((e - x) / 3.25);
    for (let i = 0; i <= n; i++) {
      const a = x + (i * (e - x)) / n;
      cyl(a, y + 0.369, z, 0.064, 0.738, 0xd1d2ca, steel, 0, 0, 10);
      cyl(a, y + 0.741, z, 0.067, 0.022, 0xa9aba5, steel, 0, 0, 10);
      if (i % 2 === 0 || i === n) {
        b(a, y + 0.777, z, 0.039, 0.153, 0.04, ash, steel);
        cyl(a, y + 0.884, z, 0.059, 0.028, 0xe3e0cf, paint, pi / 2);
        cyl(a, y + 0.884, z, 0.046, 0.034, 0xffb536, ink, pi / 2);
      }
      for (let dy of [0.482, 0.619]) cyl(a, y + dy, z - 0.153, 0.021, 0.022, ash, steel, pi / 2, 0, 6);
      shadow(a, y, z, 0.719, 0.485);
    }
    const profile = [
      [0.383, -0.076],
      [0.456, -0.156],
      [0.499, -0.156],
      [0.552, -0.094],
      [0.602, -0.156],
      [0.656, -0.156],
      [0.724, -0.079],
    ];
    for (let j = 1; j < profile.length; j++) {
      const [a, d] = profile[j - 1],
        [g, h] = profile[j];
      quad(
        [x - 0.33, y + a, z + d],
        [e + 0.33, y + a, z + d],
        [e + 0.33, y + g, z + h],
        [x - 0.33, y + g, z + h],
        j % 2 ? 0xbab8b0 : 0xd7d8d0,
        matte,
      );
    }
  }
  rail(-50, -6.55, 23.434, 0.12);
  rail(12.593, 50, 23.434, 0.12);
  rail(-51, -19.5, 14.719, 0);
  rail(20.5, 53, 14.719, 0);

  // Convex traffic mirror, orange hood and caution placard.
  group(13.963, 0, 14.15, -0.702, () => {
    shadow(0, 0, 0, 0.77, 0.69);
    cyl(0, 0.082, 0, 0.145, 0.164, ash);
    cyl(0, 1.637, 0, 0.063, 3.274, safety, paint);
    for (let k of [2.81, 3.08]) {
      cyl(0, k, 0, 0.081, 0.052, ash, steel);
      tube([0, k, 0], [0.469, 3.009, 0.091], 0.043, safety, paint);
    }
    cyl(0.471, 3.029, 0.098, 0.461, 0.123, safety, paint, pi / 2, 0, 36);
    ring(0.471, 3.029, 0.163, 0.429, 0.036, safety, paint, 0, 32);
    put(
      new T.SphereGeometry(0.984, 32, 9, 0, 2 * pi, 0, 0.428),
      0xe4edfa,
      chrome,
      xf(0.471, 3.029, -0.716, pi / 2),
    );
    let warning = unlit(
      0.91,
      canvas(128, 480, (p, F, L) => {
        F(0, 0, 128, 480, 'white');
        for (let i = 0; i < 4; i++) L('左右確認'[i], 64, 60 + 116 * i, 102, '#c0291e');
      }),
    );
    b(0, 1.748, 0.062, 0.193, 0.711, 0.025, zinc, steel);
    plane(0, 1.748, 0.081, 0.18, 0.675, 0xffffff, warning);
  });
  function sign(x, z, angle, crossing) {
    group(x, z > 23 ? .12 : 0, z, angle, () => {
      cyl(0, 1.509, 0, 0.041, 3.018, alum, steel);
      for (let i of [2.48, 2.798]) b(0, i, 0, 0.293, 0.043, 0.087, ash, steel);
      shadow(0, 0, 0, 0.551, 0.54);
      const image = canvas(512, 512, (p, F, L) => {
        function polygon(coords, c) {
          p.fillStyle = c;
          p.beginPath();
          for (let [x, y] of coords) p.lineTo(x, y);
          p.closePath();
          p.fill();
        }
        function dot(x, y, r, c) {
          p.fillStyle = c;
          p.beginPath();
          p.arc(x, y, r, 0, 7);
          p.fill();
        }
        if (crossing) {
          polygon(
            [
              [247, 4],
              [265, 4],
              [502, 238],
              [502, 497],
              [10, 497],
              [10, 238],
            ],
            '#fbfcfd',
          );
          polygon(
            [
              [256, 27],
              [485, 248],
              [485, 480],
              [27, 480],
              [27, 248],
            ],
            '#1455a4',
          );
          dot(305, 159, 28, 'white');
          polygon(
            [
              [254, 185],
              [299, 197],
              [287, 262],
              [348, 273],
              [344, 295],
              [271, 286],
              [259, 250],
              [249, 288],
              [308, 326],
              [305, 392],
              [268, 392],
              [266, 343],
              [225, 319],
              [204, 359],
              [156, 390],
              [140, 365],
              [184, 329],
              [207, 239],
              [181, 253],
              [172, 297],
              [151, 293],
              [162, 232],
            ],
            'white',
          );
          for (let j = 0; j < 5; j++) F(74 + j * 76, 411, 51, 32, 'white');
        } else {
          dot(256, 256, 254, '#e8eff5');
          dot(256, 256, 247, '#d32226');
          dot(256, 256, 201, '#fcfaf2');
          L('40', 253, 277, 275, '#123c85');
        }
      });
      plane(0, 2.735, 0.071, 0.734, 0.734, 0xffffff, unlit(0.71, image, { alphaTest: 0.5, side:T.FrontSide }));
      // Preserve the silhouette on the blank galvanized rear face.
      const silhouette = image.image;
      const rear = canvas(512,512,(p)=>{
        p.drawImage(silhouette,0,0);
        p.globalCompositeOperation='source-in';
        p.fillStyle='#9ba3af';p.fillRect(0,0,512,512);
      });
      plane(0,2.735,.062,.734,.734,0xffffff,finish(.47,.51,{map:rear,alphaTest:.5,side:T.BackSide}));
      for(const height of [2.56,2.87]) b(0,height,.046,.48,.036,.027,alum,steel);
    });
  }
  sign(-13.66, 14.55, -1.29, false);
  sign(7.64, 14.55, -1.24, true);
  sign(11.62, 23.47, 1.90, true);

  // Original drinks, sampled as a high density backlit display.
  function vendingFace(blue) {
    return canvas(1536, 1152, (p, F, L, w, h) => {
      let grad = (x, y, a, b, ...colors) => {
        const g = p.createLinearGradient(x, y, a, b);
        colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c));
        return g;
      };
      const drinks = [
        ['#9b1821', 'SODA', '#fbffe8'],
        ['#11347f', 'BLUE', '#f6fcff'],
        ['#e99726', 'みかん', '#fffceb'],
        ['#fffbe7', '珈琲', '#763e19'],
        ['#201b26', 'BLACK', '#e2cb8d'],
        ['#e5ffff', '富士の水', '#1263af'],
        ['#e9f0ad', '緑茶', '#315526'],
        ['#818928', 'ほうじ茶', '#fff7de'],
        ['#1a5e2a', '濃い茶', '#fff5db'],
        ['#0c8ca2', '＋イオン', '#ffffff'],
        ['#e0e1e8', 'カフェ', '#274863'],
        ['#591e22', '微糖', '#ffc659'],
      ];
      for (let i = 0; i < 3; i++) {
        let y = i * 384;
        F(0, y, w, 384, grad(0, y, 0, y + 326, '#c8e3f0', '#faffff', '#cbd6d5', '#666573'));
        F(0, y + 9, w, 13, '#fff');
        let seedDrink = 0;
        for (let j = 0; j < 12; j++) {
          if (j === 0 || rand() > 0.43)
            seedDrink = (Math.floor(rand() * 8) + i * 3 + (blue ? 3 : 0)) % drinks.length;
          let [c, name, font] = drinks[seedDrink];
          let bottle = [0, 2, 5, 6, 7, 8, 9].includes(seedDrink);
          const x = 2 + 128 * j,
            base = bottle ? y + 83 : y + 117 + rand() * 39,
            H = y + 297 - base;
          if (bottle) {
            F(x + 45, base - 43, 38, 29, c);
            F(x + 45, base - 21, 38, 19, '#aac2c5');
            F(x + 33, base - 6, 63, 21, c);
          }
          p.fillStyle = c;
          p.beginPath();
          p.roundRect(x + 19, base, 90, H, bottle ? 24 : 9);
          p.fill();
          F(x + 21, base + 9, 86, 4, font);
          F(x + 21, base + H - 17, 86, 4, font);
          if (/[亜-龠]/.test(name) && name.length < 4) {
            for (let k = 0; k < name.length; k++)
              L(name[k], x + 65, base + H / 2 + (k - (name.length - 1) / 2) * 40, 39, font);
          } else {
            p.save();
            p.translate(x + 64, base + H * 0.48);
            p.rotate(-0.22);
            L(name, 0, 0, Math.min(27, 140 / name.length), font);
            p.restore();
          }
          F(
            x + 18,
            base,
            92,
            H,
            grad(
              x + 18,
              0,
              x + 110,
              0,
              '#19162577',
              '#ffffff09',
              '#ffffff7b',
              '#ffffff00',
              '#110f1928',
              '#130e1a99',
            ),
          );
          F(x + 22, base + H - 5, 83, 6, '#bac2c8');
          const hot = i === 2 && j < 7;
          F(x + 7, y + 305, 115, 33, hot ? '#ce2922' : '#1662ac');
          L(hot ? 'あったかい' : 'つめた～い', x + 66, y + 322, 18, '#fff');
          F(x + 7, y + 338, 115, 41, '#eff3f4');
          L('¥' + (120 + (j % 5) * 10), x + 65, y + 358, 31, '#161f24');
        }
        F(0, y + 382, w, 2, '#484c56');
      }
      F(
        0,
        0,
        w,
        h,
        grad(100, 0, 1450, 730, '#ffffff02', '#ffffff37', '#ffffff00', '#ffffff08', '#ffffff32'),
      );
    });
  }
  function vending(blue) {
    const c = blue ? 0x1175bc : 0xcd172b,
      edge = blue ? 0x0b4c92 : 0x970d1b;
    shadow(0, 0, 0, 1.74, 1.32);
    for (let i of both) {
      b(i * 0.405, 0.051, 0, 0.144, 0.102, 0.703, ash);
      b(i * 0.405, 0.135, 0, 0.089, 0.081, 0.576, seal);
    }
    round(0, 0.988, 0, 1.18, 1.741, 0.698, 0.05, c, paint);
    b(0, 1, 0.348, 1.17, 1.67, 0.051, edge, paint);
    round(0, 1.012, 0.39, 1.154, 1.681, 0.117, 0.049, c, paint);
    b(0, 1.381, 0.458, 1.082, 0.858, 0.022, seal, paint);
    b(0, 1.381, 0.466, 1.059, 0.828, 0.021, ivory, glow);
    plane(0, 1.381, 0.479, 1.052, 0.811, 0xffffff, unlit(1.33, vendingFace(blue)));
    for (let i = 0; i < 3; i++) {
      let y = 1.714 - i * 0.269;
      b(0, y + 0.061, 0.484, 1.054, 0.008, 0.024, 0xe2faff, lamp);
      b(0, y - 0.194, 0.486, 1.057, 0.027, 0.03, 0x566578, steel);
      for (let k = 0; k < 12; k++)
        b(
          (k - 5.5) * 0.0875,
          y - 0.194,
          0.505,
          0.046,
          0.012,
          0.009,
          i === 2 && k < 7 ? 0xff865e : 0x51dcff,
          glow,
        );
    }
    b(0.329, 0.76, 0.461, 0.363, 0.338, 0.04, black, paint);
    b(0.333, 0.766, 0.483, 0.332, 0.304, 0.011, ash, steel);
    b(0.28, 0.848, 0.491, 0.177, 0.069, 0.017, black);
    const available = unlit(
      2,
      canvas(240, 88, (p, F, L) => {
        F(0, 0, 240, 88, '#201e20');
        L('販売中', 120, 43, 53, '#ff624a');
      }),
    );
    plane(0.28, 0.848, 0.501, 0.164, 0.063, 0xffffff, available);
    cyl(0.424, 0.831, 0.501, 0.042, 0.023, alum, chrome, pi / 2);
    b(0.424, 0.831, 0.517, 0.009, 0.061, 0.014, black);
    b(0.287, 0.747, 0.498, 0.174, 0.038, 0.028, black);
    b(0.287, 0.746, 0.514, 0.145, 0.007, 0.009, 0x67fd99, glow);
    b(0.415, 0.722, 0.511, 0.087, 0.018, 0.038, 0xfc8c20, ink, 0, 0, 0.285);
    b(0.296, 0.65, 0.498, 0.177, 0.044, 0.021, seal);
    for (let i = 0; i < 8; i++) b(0.49, 0.207 + 0.016 * i, 0.454, 0.095, 0.009, 0.011, seal);
    round(-0.021, 0.418, 0.465, 0.861, 0.239, 0.092, 0.042, seal, steel);
    b(-0.021, 0.418, 0.511, 0.809, 0.192, 0.022, black);
    b(-0.021, 0.444, 0.525, 0.797, 0.126, 0.016, 0x324457, glass, -0.102);
    b(-0.021, 0.336, 0.521, 0.798, 0.019, 0.036, ash, steel);
    const brand = unlit(
      0.84,
      canvas(768, 384, (p, F, L) => {
        F(0, 0, 768, 384, blue ? '#0b519d' : '#c92324');
        p.lineWidth = 11;
        p.strokeStyle = '#ffffef';
        p.beginPath();
        p.moveTo(56, 275);
        p.bezierCurveTo(316, 146, 524, 375, 724, 204);
        p.stroke();
        L(blue ? 'SUI  水' : 'VITA!', 386, 156, 142, '#fff');
        L(blue ? '富士山の天然水' : 'おいしい毎日', 382, 317, 40, '#fff');
      }),
    );
    plane(-0.209, 0.763, 0.451, 0.574, 0.287, 0xffffff, brand);
    for (let i of both) plane(i * 0.593, 1.043, 0, 0.551, 0.275, 0xffffff, brand, 0, (i * pi) / 2);
  }
  group(-9.3, 0.12, 0.772, 0, () => vending(false));
  group(-8.062, 0.12, 0.772, 0, () => vending(true));

  for (let k = 0; k < 3; k++)
    group(0.754 + 0.54 * k, 0.12, 0.735, 0, () => {
      const c = ['#214782', '#289571', '#c94d43'][k];
      shadow(0, 0, 0, 0.778, 0.947);
      b(0, 0.067, 0, 0.439, 0.134, 0.466, seal);
      round(0, 0.445, 0, 0.518, 0.761, 0.496, 0.032, 0xc6ccca, paint);
      b(0, 0.789, 0, 0.521, 0.019, 0.51, ash, steel);
      round(0, 0.892, -0.007, 0.518, 0.242, 0.518, 0.037, ivory, paint);
      b(0, 0.884, 0.254, 0.492, 0.181, 0.017, c, paint);
      if (k < 2) {
        for (let i of both) cyl(0.105 * i, 0.891, 0.272, 0.069, 0.018, black, matte, pi / 2, 0, 20);
      } else round(0, 0.892, 0.272, 0.364, 0.117, 0.021, 0.01, black);
      const tag = unlit(
        0.76,
        canvas(512, 288, (p, F, L) => {
          F(0, 0, 512, 288, '#fdfcf2');
          F(0, 0, 512, 118, c);
          L(['びん・缶', 'ペットボトル', 'もえるゴミ'][k], 256, 61, 65, 'white');
          L(['BOTTLES / CANS', 'PET BOTTLES', 'BURNABLE'][k], 256, 167, 40, '#283248');
          L('分別にご協力ください', 256, 238, 30, c);
        }),
      );
      plane(0, 0.586, 0.253, 0.399, 0.221, 0xffffff, tag);
      b(0, 0.276, 0.25, 0.107, 0.026, 0.012, seal);
      b(0, 0.189, 0.249, 0.455, 0.013, 0.009, ash);
    });

  // Printed nobori. Pleated cloth with scalloped trailing edges and sewn loops.
  function bannerArt(k) {
    const palette = ['#c4182e', '#104d88', '#dd4828', '#194f47'],
      c = palette[k];
    return canvas(512, 1536, (p, F, L, w, h) => {
      F(0, 0, w, h, c);
      for (let j = -3; j <= 4; j++) F(j * 89, 0, 7, h, '#ffffff0a');
      F(20, 21, 472, 137, '#fffcf5');
      L('FUJI MART', 256, 90, 77, c);
      const msg = ['炭火焼鳥', '淹れたて珈琲', 'おでん', '新米おにぎり'][k];
      const size = [202, 141, 230, 137][k];
      const badge = ['店内調理', '一杯ずつ', 'あつあつ', '国産米'][k];
      p.save();
      p.translate(80, 298);
      p.rotate(-0.08);
      p.fillStyle = '#ffda53';
      p.beginPath();
      p.ellipse(0, 0, 67, 108, 0, 0, 7);
      p.fill();
      for (let j = 0; j < badge.length; j++)
        L(badge[j], 0, (j - (badge.length - 1) * 0.5) * 45, 43, '#751b1c');
      p.restore();
      p.save();
      p.translate(277, 212);
      p.rotate(0.029);
      for (let j = 0; j < msg.length; j++) {
        L(msg[j], 7, size * (j + 0.5) + 9, size, '#18081c56');
        L(msg[j], 0, size * (j + 0.5), size, '#fffdf2');
      }
      p.restore();
      p.fillStyle = '#fff8dd';
      p.beginPath();
      p.ellipse(265, 1263, 213, 134, -0.11, 0, 7);
      p.fill();
      function disk(x, y, a, b, c) {
        p.fillStyle = c;
        p.beginPath();
        p.ellipse(x, y, a, b, 0, 0, 7);
        p.fill();
      }
      if (k === 1) {
        disk(265, 1256, 110, 95, '#bca083');
        F(155, 1139, 221, 126, '#ebdfc5');
        disk(265, 1139, 110, 63, '#fffffa');
        disk(265, 1139, 96, 51, '#76370d');
        disk(265, 1141, 89, 44, '#351609');
        F(242, 1196, 49, 69, '#2b4554');
      } else if (k === 3) {
        p.fillStyle = 'white';
        p.beginPath();
        p.roundRect(165, 1134, 189, 184, 48);
        p.fill();
        F(210, 1227, 105, 102, '#182420');
        disk(261, 1190, 33, 28, '#ca4e23');
      } else {
        for (let i = 0; i < 3; i++) {
          p.save();
          p.translate(95 + i * 132, 1267);
          p.rotate(0.453);
          F(-4, -156, 8, 344, '#ac7841');
          for (let j = -1; j < 2; j++) {
            let a =
              k === 2 ? ['#f6c888', '#ad732f', '#b88f5d'][i] : ['#ae411c', '#e98e37', '#a3330b'][j + 1];
            disk(0, j * 64, 58, 49, a);
            disk(-21, j * 64 - 13, 17, 11, '#fff9ab8c');
            for (let q = 0; q < 15; q++)
              disk((rand() - 0.5) * 77, j * 64 + (rand() - 0.5) * 46, rand() * 4, rand() * 5, '#56332476');
          }
          p.restore();
        }
      }
      F(0, 1431, w, 78, '#ffc73e');
      L('好 評 発 売 中', 256, 1471, 54, '#621e1f');
    });
  }
  for (let [x, a, k] of [
    [-6.892, 0.413, 0],
    [-2.942, -0.304, 1],
    [4.231, 0.487, 2],
    [8.891, -0.707, 3],
  ])
    group(x, 0.12, 1.671, a, () => {
      shadow(0, 0, 0, 0.886, 0.736);
      round(0, 0.079, 0, 0.474, 0.158, 0.404, 0.051, 0xc0c4cc);
      cyl(0, 0.183, 0, 0.082, 0.106, ash);
      cyl(0, 1.274, 0, 0.016, 2.531, ivory, paint, 0, 0, 9);
      cyl(0, 2.572, 0, 0.036, 0.092, alum, steel);
      b(0.288, 2.501, 0, 0.756, 0.022, 0.022, ivory);
      const geo = new T.PlaneGeometry(0.575, 1.79, 12, 19),
        pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let u = geo.attributes.uv.getX(i),
          v = geo.attributes.uv.getY(i);
        pos.setXYZ(
          i,
          pos.getX(i) + 0.338 + 0.043 * (1 - v),
          pos.getY(i) + 1.562 + 0.025 * Math.sin(5 * u) * u * (1 - v),
          u * (0.051 * Math.sin(11 * u + 3 * v + k) + 0.124 * (1 - v)),
        );
      }
      geo.computeVertexNormals();
      const tex = bannerArt(k);
      put(
        geo,
        0xffffff,
        finish(0.944, 0, { map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.221 }),
      );
      for (let i = 0; i < 5; i++) b(0.041, 2.377 - 0.411 * i, 0, 0.105, 0.049, 0.008, ivory);
      for (let i = 0; i < 3; i++) b(0.116 + 0.217 * i, 2.473, 0, 0.052, 0.073, 0.013, ivory);
    });
  function bicycle(color, withBasket) {
    const tubeFrame = (coords, r = 0.017, c = color) =>
      path(
        coords.map(([x, y]) => [x, y, 0]),
        r,
        c,
        paint,
      );
    for (let i of both) {
      const x = i * 0.526;
      shadow(x, 0, 0, 0.535, 0.259);
      ring(x, 0.343, 0, 0.322, 0.021, black, matte, 0, 32);
      ring(x, 0.343, 0, 0.298, 0.011, alum, chrome);
      cyl(x, 0.343, 0, 0.031, 0.146, ash, steel, pi / 2);
      for (let k = 0; k < 14; k++) {
        const a = (k * pi) / 7;
        tube(
          [x, 0.343, k % 2 ? 0.052 : -0.052],
          [x + 0.301 * Math.cos(a), 0.343 + 0.301 * Math.sin(a), 0],
          0.0031,
          zinc,
          steel,
          3,
        );
      }
      put(new T.TorusGeometry(0.363, 0.014, 5, 13, 2.43), ash, steel, xf(x, 0.343, 0, 0, 0, 0.35));
    }
    tubeFrame(
      [
        [-0.526, 0.343],
        [-0.079, 0.269],
        [0.331, 0.634],
        [0.361, 0.739],
      ],
      0.022,
    );
    tubeFrame(
      [
        [-0.526, 0.343],
        [-0.18, 0.665],
        [-0.079, 0.269],
      ],
      0.014,
    );
    tubeFrame(
      [
        [-0.198, 0.798],
        [-0.18, 0.665],
        [-0.079, 0.269],
      ],
      0.014,
      alum,
    );
    tubeFrame(
      [
        [-0.181, 0.611],
        [0.036, 0.521],
        [0.335, 0.727],
      ],
      0.019,
    );
    tubeFrame(
      [
        [0.526, 0.343],
        [0.385, 0.712],
        [0.329, 0.885],
        [0.338, 0.996],
      ],
      0.019,
      alum,
    );
    ring(-0.076, 0.268, 0.068, 0.102, 0.013, ash, steel);
    for (let i of both) {
      tube([-0.53, 0.341 + i * 0.04, 0.068], [-0.071, 0.272 + i * 0.097, 0.068], 0.006, black);
      tube(
        [-0.078, 0.269, 0.117 * i],
        [-0.078 + 0.119 * i, 0.269 - 0.085 * i, 0.122 * i],
        0.014,
        ash,
        steel,
      );
      b(-0.078 + 0.119 * i, 0.269 - 0.085 * i, 0.151 * i, 0.061, 0.022, 0.091, black);
      path(
        [
          [0.338, 0.996, 0],
          [0.33, 0.996, 0.173 * i],
          [0.21, 1.026, 0.244 * i],
        ],
        0.013,
        alum,
        chrome,
      );
      tube([0.229, 1.026, 0.235 * i], [0.128, 1.037, 0.26 * i], 0.019, black);
    }
    round(-0.205, 0.834, 0, 0.242, 0.081, 0.178, 0.038, seal, matte);
    tube([-0.08, 0.278, -0.042], [-0.174, 0.015, -0.23], 0.011, ash, steel);
    b(-0.585, 0.741, 0, 0.446, 0.018, 0.184, zinc, steel);
    tube([-0.701, 0.738, 0], [-0.529, 0.343, 0], 0.009, ash, steel);
    b(-0.794, 0.71, 0, 0.026, 0.061, 0.08, 0x8e1620, paint);
    cyl(0.749, 0.674, 0, 0.043, 0.061, alum, chrome, 0, pi / 2);
    if (withBasket) {
      for (let i of both) {
        for (let j = 0; j < 4; j++) {
          let w = 0.12 + j * 0.017,
            h = 0.741 + 0.073 * j;
          b(0.543 + i * w, h, 0, 0.011, 0.009, w * 2, seal, steel);
          b(0.543, h, i * w, w * 2, 0.009, 0.011, seal, steel);
        }
        for (let j = -2; j <= 2; j++) {
          tube(
            [0.543 + i * 0.12, 0.741, j * 0.059],
            [0.543 + i * 0.171, 0.96, j * 0.085],
            0.005,
            seal,
            steel,
            4,
          );
          tube(
            [0.543 + j * 0.059, 0.741, i * 0.12],
            [0.543 + j * 0.085, 0.96, i * 0.171],
            0.005,
            seal,
            steel,
            4,
          );
        }
      }
      b(0.543, 0.729, 0, 0.254, 0.026, 0.234, seal, steel);
      tube([0.543, 0.729, 0], [0.524, 0.343, 0], 0.01, zinc, steel);
    }
  }
  group(16.359, 0, 2.433, 0, () => {
    for (let x of [-1.351, 1.351]) {
      cyl(x, 0.423, -0.712, 0.037, 0.846, zinc, steel);
      cyl(x, 0.053, -0.712, 0.074, 0.106, ash);
    }
    tube([-1.351, 0.811, -0.712], [1.351, 0.811, -0.712], 0.041, zinc, steel);
    b(0, 1.009, -0.709, 0.739, 0.374, 0.056, ash, steel);
    const bikeTag = unlit(
      0.64,
      canvas(544, 256, (p, F, L) => {
        F(0, 0, 544, 256, '#155e94');
        L('駐輪場', 272, 92, 138, 'white');
        L('BICYCLES', 272, 211, 60, 'white');
      }),
    );
    plane(0, 1.009, -0.677, 0.704, 0.339, 0xffffff, bikeTag);
    for (let x of [-0.975, -0.329, 0.329, 0.975]) {
      for (let i of both) {
        tube([x + i * 0.067, 0.061, -0.279], [x + i * 0.067, 0.365, -0.772], 0.018, ash, steel);
        b(x + i * 0.067, 0.053, -0.472, 0.036, 0.105, 0.619, ash, steel);
      }
    }
    group(-0.975, 0, 0.067, 1.354, () => bicycle(0xe3bf79, true));
    group(-0.329, 0, 0.061, 1.512, () => bicycle(0x2d4659, true));
    group(0.975, 0, 0.077, 1.643, () => bicycle(0x913533, false));
  });
  for (let z of [-1.82, -3.041])
    group(10.416, 0, z, pi / 2, () => {
      shadow(0, 0, 0, 1.496, 0.954);
      for (let i of both) b(i * 0.354, 0.071, 0, 0.111, 0.142, 0.49, ash);
      round(0, 0.576, 0, 1.097, 0.867, 0.419, 0.022, 0xc6c4b9);
      b(0.321, 0.578, 0.214, 0.011, 0.826, 0.012, ash);
      b(0.412, 0.848, 0.213, 0.149, 0.061, 0.02, 0x274b7e);
      cyl(-0.104, 0.581, 0.218, 0.342, 0.014, seal, matte, pi / 2, 0, 32);
      cyl(-0.104, 0.581, 0.228, 0.091, 0.017, ash, steel, pi / 2);
      for (let i = 1; i <= 7; i++) ring(-0.104, 0.581, 0.239, 0.044 * i, 0.005, alum, steel);
      for (let i = 0; i < 6; i++) {
        let a = (i * pi) / 6,
          u = 0.342 * Math.cos(a),
          v = 0.342 * Math.sin(a);
        tube([-0.104 - u, 0.581 - v, 0.244], [-0.104 + u, 0.581 + v, 0.244], 0.004, alum, steel, 5);
      }
      for (let k = 0; k < 18; k++) b(-0.551, 0.295 + 0.032 * k, 0, 0.014, 0.011, 0.34, ash);
      path(
        [
          [0.536, 0.375, 0],
          [0.654, 0.375, 0],
          [0.654, 0.375, -0.28],
          [0.654, 2.641, -0.28],
          [0.654, 2.641, -0.418],
        ],
        0.033,
        0xb4aa93,
      );
    });
  for (let [x, z] of [
    [-14.6, 3.072],
    [-15.02, 4.91],
    [12.15, 1.412],
    [-9.476, 10.322],
  ]) {
    shadow(x, 0, z, 0.795, 0.628);
    b(x, 0.031, z, 0.373, 0.062, 0.373, seal, matte, 0, rand() * 0.36);
    cyl(x, 0.362, z, 0.163, 0.618, 0xf04017, paint, 0, 0, 15, 0.033);
    for (let j = 0; j < 2; j++)
      cyl(x, 0.361 + 0.163 * j, z, 0.112 - 0.034 * j, 0.084, ivory, matte, 0, 0, 15, 0.094 - 0.034 * j);
  }
  for (const [material, geos] of batches) {
    const geometry = mergeGeometries(geos),
      mesh = new T.Mesh(geometry, material);
    mesh.name = 'Roadside • ' + (material.map ? 'artwork' : 'fittings');
    scene.add(mesh);
    for (let g of geos) g.dispose();
  }
  batches.clear();
}
