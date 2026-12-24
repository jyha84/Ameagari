import * as T from 'three';

// Original artwork. All printing is drawn at runtime in sRGB and lit in linear space.
let seed = 15287;
function rnd() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}
const pick = (a) => a[Math.floor(rnd() * a.length)];
const font = '"Helvetica Neue",Arial,"Noto Sans CJK JP", "Yu Gothic",sans-serif';
function text(c, s, x, y, size, col = '#fff', max = 900, weight = 900, align = 'center') {
  c.font = weight + ' ' + size + 'px ' + font;
  c.fillStyle = col;
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.fillText(s, x, y, max);
}
function rect(c, x, y, w, h, col) {
  c.fillStyle = col;
  c.fillRect(x, y, w, h);
}
function disk(c, x, y, r, col, sy = 1) {
  c.fillStyle = col;
  c.beginPath();
  c.ellipse(x, y, r, r * sy, 0, 0, Math.PI * 2);
  c.fill();
}
function poly(c, col, ...xy) {
  c.fillStyle = col;
  c.beginPath();
  for (let i = 0; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1]);
  c.closePath();
  c.fill();
}
function fade(c, x, y, x2, y2, ...cols) {
  const g = c.createLinearGradient(x, y, x2, y2);
  cols.forEach((s, i) => g.addColorStop(i / (cols.length - 1), s));
  return g;
}
function canvas(w, h, draw) {
  // Scale vector artwork before rasterizing, keeping the atlas set below 50 MiB.
  const scale =
    w >= 2048
      ? w === h
        ? 0.5
        : 0.75
      : w === 1536
        ? 2 / 3
        : w === 1024 && h === 1024
          ? 0.75
          : w === 768
            ? 0.75
            : 1;
  const sheet = document.createElement('canvas');
  sheet.width = Math.round(w * scale);
  sheet.height = Math.round(h * scale);
  const c = sheet.getContext('2d');
  c.scale(scale, scale);
  draw(c);
  const tex = new T.CanvasTexture(sheet);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
function mark(c, x, y, s) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  disk(c, 76, 14, 13, '#ff3438');
  poly(c, '#fff', 0, 48, 20, 34, 39, 5, 59, 5, 76, 30, 100, 48, 75, 46, 56, 32, 52, 41, 36, 33, 19, 45);
  poly(c, '#0061c8', 27, 30, 44, 12, 47, 17, 53, 12, 67, 31, 53, 23, 51, 31, 41, 24);
  c.restore();
}
let pole;
export function signTexture() {
  return (pole ||= canvas(1024, 1024, (c) => {
    rect(c, 0, 0, 1024, 1024, fade(c, 0, 0, 0, 1024, '#0073d6', '#004cca'));
    mark(c, 154, 125, 7.15);
    text(c, 'FUJI MART', 512, 635, 166, 'white', 900);
    text(c, 'フ ジ マ ー ト', 512, 797, 76, 'white', 690);
    for (const y of [0, 939]) {
      rect(c, 0, y, 1024, 85, 'white');
      rect(c, 0, y + 22, 1024, 41, '#01cbd9');
    }
  }));
}
function fascia(center) {
  return canvas(center ? 3072 : 1024, 512, (c) => {
    const w = center ? 3072 : 1024;
    rect(c, 0, 0, w, 512, fade(c, 0, 0, 0, 512, '#00449d', '#0065da', '#0054c4', '#0039a2'));
    for (const y of [0, 445]) {
      rect(c, 0, y, w, 67, '#fcffff');
      rect(c, 0, y + 18, w, 31, '#00c8d9');
    }
    if (center) {
      mark(c, 133, 115, 5.7);
      text(c, 'FUJI MART', 1815, 266, 357, 'white', 2100);
    }
    rect(
      c,
      0,
      0,
      w,
      512,
      fade(c, 0, 0, 0, 512, '#00184750', '#00000000', '#00000000', '#00000000', '#000f3338'),
    );
  });
}
function panels() {
  return canvas(1024, 1024, (c) => {
    rect(
      c,
      0,
      0,
      1024,
      1024,
      fade(c, 0, 0, 0, 1024, '#94928d', '#ece9e1', '#e4e3dd', '#d1d3cf', '#aba8a0'),
    );
    for (let i = 0; i < 800; i++) {
      const x = rnd() * 1024,
        y = 128 * Math.floor(rnd() * 8),
        h = 8 + rnd() ** 5 * 230;
      rect(c, x, y, 1 + rnd() * 12, h, fade(c, x, y, x, y + h, '#382e2419', '#372e2300'));
    }
    for (let k = 0; k < 1024; k += 128) {
      rect(c, 0, k, 1024, 4, '#524b46');
      rect(c, 0, k + 4, 1024, 3, '#fcfbf3');
      rect(c, k * 2, 0, 3, 1024, '#787066');
      rect(c, k * 2 + 3, 0, 3, 1024, '#fcfbf3');
    }
    for (let i = 0; i < 50000; i++)
      rect(c, rnd() * 1024, rnd() * 1024, 1 + rnd() * 2, 2, pick(['#44353628', '#fff3']));
  });
}
const packColor = [
  '#d8291b',
  '#f3a927',
  '#0b7160',
  '#813834',
  '#395497',
  '#fce966',
  '#83c249',
  '#e7e5bd',
  '#80142a',
  '#0b332d',
  '#164da4',
  '#edddd0',
  '#d42a2e',
  '#e99617',
];
const names = [
  '濃茶',
  '天然水',
  'POTATO',
  'ミルク',
  '珈琲',
  'SODA',
  '抹茶',
  '爽快',
  'Café',
  '旨辛',
  'レモン',
  '富士',
  'SALT',
  'BLACK',
  'クラフト',
  '塩味',
];
function products() {
  return canvas(2048, 2048, (c) => {
    for (let i = 0; i < 64; i++) {
      c.save();
      c.translate((i % 8) * 256, Math.floor(i / 8) * 256);
      const col = pick(packColor),
        bg = pick(packColor);
      rect(c, 0, 0, 256, 256, fade(c, 0, 0, 0, 256, col, col, bg));
      for (let n = 0; n < 6; n++) rect(c, 0, rnd() * 240, 256, rnd() * 21, '#fff2');
      for (let n = 0; n < 6; n++)
        disk(
          c,
          80 + rnd() * 100,
          134 + rnd() * 71,
          17 + rnd() * 35,
          pick(['#f3d79e', '#916146', '#ffe9c0', bg, '#efaf51', '#fef7ed']),
          0.8,
        );
      c.save();
      c.translate(128, 82);
      c.rotate(-rnd() * 0.18);
      rect(c, -120, -46, 240, 90, i % 3 ? '#ffffffe0' : '#131825ce');
      text(c, names[i % 16], 0, 1, 73, i % 3 ? '#302121' : '#fff', 221);
      c.restore();
      text(
        c,
        pick([
          'FRESH  •  SELECT',
          '国産原料使用',
          'LIMITED EDITION',
          'おいしさ、そのまま',
          'MADE IN JAPAN',
        ]),
        128,
        18,
        16,
        'white',
        190,
      );
      rect(c, 8, 218, 236, 29, col);
      text(c, 'FUJI  MART    ・   ' + (i + 100) + ' g', 128, 233, 16, 'white', 220);
      rect(
        c,
        0,
        0,
        256,
        256,
        fade(c, 0, 0, 256, 0, '#19152182', '#ffffff26', '#0000', '#0000', '#251d2455'),
      );
      for (const y of [0, 247]) rect(c, 0, y, 256, 9, '#0005');
      c.restore();
    }
  });
}
function posters() {
  return canvas(2048, 1536, (c) => {
    for (let i = 0; i < 8; i++) {
      c.save();
      c.translate((i % 4) * 512, i > 3 ? 768 : 0);
      c.beginPath();
      c.rect(0, 0, 512, 768);
      c.clip();
      const base = ['#122e3d', '#d12015', '#164b32', '#d85522', '#336882', '#a72645', '#481f18', '#126d91'][
        i
      ];
      const accent = [
        '#dda35f',
        '#f6a622',
        '#94ac52',
        '#ef8a15',
        '#62c9d5',
        '#ff929d',
        '#9a633d',
        '#056fed',
      ][i];
      const title = [
        '香る珈琲',
        '揚げたて',
        '手巻おむすび',
        'おでん',
        '天然水',
        'いちごフェア',
        '深煎り',
        '富士山',
      ][i];
      rect(c, 0, 0, 512, 768, fade(c, 0, 0, 0, 768, base, accent, base));
      for (let n = 0; n < 180; n++) disk(c, rnd() * 512, rnd() * 768, 0.2 + rnd() ** 5 * 18, '#fff2');
      text(c, 'F U J I   M A R T    /    S E L E C T', 256, 37, 24, '#fff', 414);
      c.shadowColor = '#25070777';
      c.shadowBlur = 7;
      c.shadowOffsetY = 4;
      text(c, title, 256, 130, 99, 'white', 455);
      text(
        c,
        [
          'こだわりの一杯を。',
          'サクッとジューシー！',
          '国産米 100% 使用',
          'だし香る、冬の味',
          '富士のめぐみ',
          'とろける甘さ',
          '贅沢なひととき',
          '日本の美しい風景',
        ][i],
        256,
        221,
        34,
        'white',
        402,
        600,
      );
      c.shadowBlur = 0;
      c.shadowOffsetY = 0;
      disk(c, 251, 555, 187, '#21130655', 0.22);
      if (i === 0 || i === 6) {
        poly(
          c,
          fade(c, 125, 0, 392, 0, '#42352e', '#eeece4', '#fff', '#b8ada2', '#4f4544'),
          120,
          342,
          392,
          342,
          353,
          560,
          159,
          560,
        );
        disk(c, 256, 342, 136, 'white', 0.27);
        disk(c, 256, 343, 123, '#452517', 0.24);
        disk(c, 256, 346, 116, '#ac642e', 0.22);
        disk(c, 256, 347, 107, '#2c150e', 0.215);
        mark(c, 204, 400, 1);
        text(c, 'FUJI MART', 254, 477, 26, '#262835');
      } else if (i === 2) {
        c.lineJoin = 'round';
        c.lineWidth = 85;
        c.strokeStyle = 'white';
        c.beginPath();
        c.moveTo(117, 520);
        c.lineTo(256, 323);
        c.lineTo(395, 520);
        c.closePath();
        c.stroke();
        c.fillStyle = 'white';
        c.fill();
        for (let j = 0; j < 1800; j++) {
          const y = rnd() * 224;
          disk(c, 256 + (rnd() - 0.5) * (44 + y * 1.3), 304 + y, 2 + rnd() * 5, '#a5a39a55', 0.6);
        }
        rect(c, 184, 430, 144, 132, fade(c, 184, 0, 328, 0, '#0a120d', '#354535', '#0d110c'));
      } else if (i === 4 || i === 7) {
        mark(c, 68, 312, 3.8);
        text(c, 'FUJI', 248, 544, 92, 'white', 320);
      } else {
        disk(c, 256, 475, 211, '#d4cdc0', 0.52);
        disk(c, 256, 465, 205, '#fcfcf0', 0.5);
        disk(c, 256, 464, 172, '#a46237', 0.42);
        for (let j = 0; j < 9; j++) {
          const x = 135 + (j % 3) * 105 + rnd() * 28,
            y = 355 + Math.floor(j / 3) * 56 + rnd() * 30;
          let g = c.createRadialGradient(x - 10, y - 19, 2, x, y, 72);
          g.addColorStop(0, i === 5 ? '#ff9988' : '#ffdf92');
          g.addColorStop(0.65, i === 5 ? '#d11921' : '#ce6718');
          g.addColorStop(1, '#63130a');
          disk(c, x, y, 67, g, 0.78);
          for (let j = 0; j < 360; j++) {
            const a = rnd() * 6.283,
              d = rnd() * 56;
            disk(
              c,
              x + Math.cos(a) * d,
              y + Math.sin(a) * d * 0.8,
              rnd() * 5,
              pick(['#fff4', '#6b201053', '#fedc684a']),
            );
          }
        }
      }
      rect(c, 0, 595, 512, 123, base);
      text(c, '期間限定', 103, 658, 35, '#fff', 171);
      text(c, [120, 220, 150, 98, 100, 328, 160, 280][i] + '円', 350, 657, 88, '#ffe666', 240);
      rect(c, 0, 718, 512, 50, '#fff');
      text(c, 'お近くのフジマートで  •  写真はイメージです', 256, 744, 18, '#342929', 491);
      c.restore();
    }
  });
}

// One indexed draw per surface family. UV crops let many packages share one batch.
const full = [0, 0, 1, 1];
const tile = (id, n, m = n) => [
  ((id % n) + 0.008) / n,
  1 - (Math.floor(id / n) + 0.992) / m,
  ((id % n) + 0.992) / n,
  1 - (Math.floor(id / n) + 0.008) / m,
];
const sides = [
  [4, 5, 7, 6, 0, 0, 1, 1],
  [1, 0, 2, 3, 0, 0, -1, 0.78],
  [5, 1, 3, 7, 1, 0, 0, 0.75],
  [0, 4, 6, 2, -1, 0, 0, 0.67],
  [6, 7, 3, 2, 0, 1, 0, 1.16],
  [0, 1, 5, 4, 0, -1, 0, 0.57],
];
function batch(scene) {
  const bank = new Map();
  const white = new T.MeshBasicMaterial({ vertexColors: true });
  const color = new T.Color();
  function box(x, y, z, w, h, d, hex = 0xffffff, k = 1, mat = white, uv = full, yaw = 0, pitch = 0) {
    const st = Math.sin(yaw),
      ct = Math.cos(yaw),
      sp = Math.sin(pitch),
      cp = Math.cos(pitch);
    if (!bank.has(mat)) bank.set(mat, { p: [], n: [], c: [], t: [], i: [] });
    const { p, n, c, t, i } = bank.get(mat);
    color.set(hex);
    // Soft falloff beneath the shelf above, warmer light from the central rows.
    const interior = z < -0.25 && z > -9.75 && y < 3.17 && Math.abs(x) < 9.7 && d > 0 && k < 2;
    const transmitted = interior
      ? 0.42 + 0.53 * Math.min(1, y * 0.62) + 0.21 * Math.cos((z + 0.96) * 3.189)
      : 1;
    const warmth = interior ? Math.max(0, 1 + z * 0.14) : 0;
    for (let face = 0; face < (d === 0 ? 1 : 6); face++) {
      const f = sides[face],
        idx = p.length / 3,
        v = f[5] * cp - f[6] * sp,
        q = f[5] * sp + f[6] * cp;
      const ao = k * (d ? f[7] : 1);
      for (let j = 0; j < 4; j++) {
        const a = f[j],
          X = (a & 1 ? 0.5 : -0.5) * w,
          Y = (a & 2 ? 0.5 : -0.5) * h,
          Z = (a & 4 ? 0.5 : -0.5) * d;
        const u = Z * cp + Y * sp;
        p.push(x + X * ct + u * st, y + Y * cp - Z * sp, z - X * st + u * ct);
        n.push(f[4] * ct + q * st, v, -f[4] * st + q * ct);
        const b = ao * (a & 2 || !d ? 1 : 0.85) * transmitted;
        c.push(color.r * b * (1 + 0.125 * warmth), color.g * b, color.b * b * (1 - 0.12 * warmth));
        t.push(uv[j === 1 || j === 2 ? 2 : 0], uv[j > 1 ? 3 : 1]);
      }
      i.push(idx, idx + 1, idx + 2, idx, idx + 2, idx + 3);
    }
  }
  function flush() {
    for (const [m, a] of bank) {
      const g = new T.BufferGeometry();
      for (const [src, name, size] of [
        ['p', 'position', 3],
        ['n', 'normal', 3],
        ['c', 'color', 3],
        ['t', 'uv', 2],
      ])
        g.setAttribute(name, new T.Float32BufferAttribute(a[src], size));
      g.setIndex(a.i);
      const mesh = new T.Mesh(g, m);
      mesh.name = 'Fuji Mart / ' + (m.name || 'Fittings');
      scene.add(mesh);
    }
    bank.clear();
  }
  return { box, flush };
}
export function shop(scene) {
  seed = 15287;
  const { box, flush } = batch(scene);
  const ink = (name, map, params = {}) => {
    const m = new T.MeshBasicMaterial({ vertexColors: true, map, ...params });
    m.name = name;
    return m;
  };
  const white = 0xffffff,
    steel = 0x87919a,
    trim = 0x263344,
    seal = 0x101824,
    blue = 0x045ccc;
  const ad = ink('Seasonal print', posters()),
    bag = ink('Product labels', products());
  const longSign = ink('Illuminated band', fascia(false)),
    mainSign = ink('Store name', fascia(true));
  const tiled = panels();
  tiled.wrapS = tiled.wrapT = T.RepeatWrapping;
  const wall = new T.MeshStandardMaterial({ vertexColors: true, map: tiled, roughness: 0.82 });
  const pane = ink(
    'Glazing tint',
    canvas(256, 512, (c) => {
      rect(c, 0, 0, 256, 512, fade(c, 0, 0, 0, 512, '#3c6fa4', '#86adc5', '#8992ad', '#273650', '#132031'));
      for (let j = 0; j < 300; j++)
        disk(c, rnd() * 256, rnd() * 512, 0.1 + rnd() * 0.7, '#fff8', 1 + rnd() * 2);
    }),
    { transparent: true, opacity: 0.056, depthWrite: false },
  );
  const glaze = new T.MeshStandardMaterial({
    color: 0x41587d,
    transparent: true,
    vertexColors: true,
    opacity: 0.165,
    metalness: 0.78,
    roughness: 0.08,
    depthWrite: false,
    envMapIntensity: 1.8,
  });
  const shadow = ink(
    'Floor contact',
    canvas(128, 128, (c) => {
      let g = c.createRadialGradient(64, 64, 8, 64, 64, 65);
      g.addColorStop(0, '#1c1010bd');
      g.addColorStop(0.65, '#22181c75');
      g.addColorStop(1, '#170e1e00');
      rect(c, 0, 0, 128, 128, g);
    }),
    { transparent: true, depthWrite: false },
  );
  const label = (s, bg, col = 'white', size = 88, sub = '') =>
    ink(
      s,
      canvas(768, 160, (c) => {
        rect(c, 0, 0, 768, 160, bg);
        text(c, s, 384, sub ? 58 : 80, size, col, 705);
        if (sub) text(c, sub, 384, 127, 38, col, 699, 600);
      }),
    );
  const price = ink(
    'Pricing tape',
    canvas(1024, 64, (c) => {
      rect(c, 0, 0, 1024, 64, '#e3e0ce');
      for (let i = 0; i < 8; i++) {
        const x = i * 128;
        rect(c, x + 7, 3, 115, 58, pick(['#fffdf4', '#ffe74f', '#ffd260', '#fff4da']));
        rect(c, x + 7, 4, 114, 14, '#e5201d');
        text(c, 'おすすめ商品', x + 64, 11, 11, '#fff', 100);
        text(c, pick([108, 128, 130, 218, 180, 156, 160]) + '円', x + 64, 41, 33, '#292123', 104);
      }
    }),
  );
  const right = Math.PI / 2;
  const soft = (x, z, w, d) => box(x, 0.134, z, w, d, 0, white, 1, shadow, full, 0, -right);
  const print = (x, y, z, w, h, m, k = 1, uv = full, yaw = 0, pitch = 0) =>
    box(x, y, z, w, h, 0, white, k, m, uv, yaw, pitch);
  // Structural shell, porcelain cladding, roof coping, aluminium eaves and lit band.
  box(0, 0.056, -5, 20, 0.144, 10, 0x5f6669);
  box(0, 2.02, -9.92, 20, 3.9, 0.19, 0xe8dccc, 0.72);
  for (const s of [-1, 1]) {
    box(s * 9.93, 1.84, -5, 0.16, 3.68, 10, 0xe6e1cc, 0.59);
    box(s * 10.017, 1.78, -5, 10, 3.56, 0, white, 1, wall, [0, 0, 6, 2.15], s * right);
    box(s * 9.35, 1.78, -0.07, 1.3, 3.56, 0.15, 0xc2bbb4);
    box(s * 9.35, 1.78, 0.013, 1.3, 3.56, 0, white, 1, wall, [0, 0, 0.8, 2.15]);
    box(s * 9.35, 0.22, 0.037, 1.3, 0.18, 0.05, 0x625e54, 0.67);
    box(s * 10.03, 0.17, -5, 0.095, 0.34, 10, 0x53545a, 0.6);
    box(s * 10.06, 3.98, -5, 0.15, 1.2, 10, 0x7d8793, 0.58);
    print(s * 10.143, 4.04, -0.8, 4.23, 1.04, longSign, 1.82, full, s * right);
    box(s * 10.053, 2.03, -3, 0.12, 4.06, 0.15, 0x636979, 0.75);
    for (let k = 0; k < 4; k++) box(s * 10.06, 0.4 + k * 0.94, -3, 0.145, 0.05, 0.174, trim);
    for (let k = 0; k < 6; k++) box(s * 10.15, 4.05, -3.2 - 1.21 * k, 0.015, 1.03, 0.028, 0x3d4651, 0.73);
  }
  box(0, 3.416, -4.32, 20.25, 0.15, 11.4, 0xdddedf, 0.7);
  box(0, 4.03, -4.34, 20.27, 1.1, 11.32, trim, 0.8);
  box(0, 4.602, -4.35, 20.36, 0.087, 11.51, 0x384454);
  box(0, 4.625, 1.418, 20.36, 0.018, 0.018, 0x8b8292, 0.52);
  box(0, 3.473, 1.326, 20.31, 0.088, 0.098, trim);
  box(0, 3.426, 1.353, 20.31, 0.018, 0.06, 0xbac4cd, 0.94);
  print(0, 4.04, 1.339, 6.32, 1.04, mainSign, 2.13);
  for (const s of [-1, 1]) {
    print(s * 6.65, 4.04, 1.339, 6.98, 1.04, longSign, 2.13);
    for (let i = 0; i < 4; i++) box(s * (3.167 + i * 1.74), 4.04, 1.35, 0.012, 1.04, 0.016, 0x175eb6, 1.1);
    box(s * 10.138, 4.03, 1.337, 0.05, 1.1, 0.057, trim);
  }
  for (let i = 0; i <= 22; i++) box(-9.9 + i * 0.9, 3.337, 0.65, 0.008, 0.01, 1.36, 0x807568);
  for (let i = 0; i < 10; i++) {
    const x = -9 + i * 2;
    box(x, 3.333, 0.74, 0.3, 0.034, 0.24, 0x595858);
    box(x, 3.313, 0.74, 0.244, 0.022, 0.19, 0xfff5e0, 10.8);
  }
  // Tiled interior with shadowing and fluorescent fixtures.
  const ceramic = canvas(256, 256, (c) => {
    rect(c, 0, 0, 256, 256, fade(c, 0, 0, 256, 256, '#ede9dd', '#e9e3d9', '#dcd9cb'));
    rect(c, 0, 0, 256, 3, '#aba69d');
    rect(c, 0, 0, 3, 256, '#bcb5ac');
    for (let i = 0; i < 2000; i++) rect(c, 256 * rnd(), 256 * rnd(), 1, 1, '#57555521');
  });
  ceramic.wrapS = ceramic.wrapT = T.RepeatWrapping;
  const tileMat = ink('Ceramic', ceramic);
  print(0, 0.13, -4.88, 19.8, 9.91, tileMat, 0.79, [0, 0, 33, 16.5], 0, -right);
  print(0, 3.336, -4.93, 19.8, 9.87, tileMat, 0.57, [0, 0, 33, 16.5], 0, right);
  for (let row = 0; row < 5; row++)
    for (let i = 0; i < 10; i++) {
      const x = -8.94 + i * 1.98,
        z = -0.96 - row * 1.97;
      box(x, 3.29, z, 1.86, 0.085, 0.33, 0x79746c, 1.03);
      box(x, 3.255, z, 1.8, 0.054, 0.29, 0xfdf5eb, 1.67);
      for (let q of [-1, 1])
        box(x, 3.221, z + 0.072 * q, 1.75, 0.027, 0.088, row % 3 ? 0xfff9ef : 0xf1faff, 9.8);
    }
  for (let i of [-6, 0, 6]) {
    box(i, 3.303, -3.85, 0.89, 0.09, 0.89, 0xe0e0dc);
    box(i, 3.25, -3.85, 0.72, 0.023, 0.72, 0x746d6b);
    for (let k = 0; k < 10; k++) box(i, 3.231, -4.17 + k * 0.071, 0.7, 0.016, 0.037, 0xc8bfba);
  }
  // Back wall. Rounded PET bottles, caps, highlights and cool-glass cases.
  const drinks = ink(
    'Drinks',
    canvas(2048, 1024, (c) => {
      for (let row = 0; row < 8; row++) {
        const y = row * 128;
        rect(c, 0, y, 2048, 128, fade(c, 0, y, 0, y + 128, '#234255', '#afd9e7', '#85b5bb', '#243940'));
        let col, cap, name, high, bev;
        for (let j = 0; j < 32; j++) {
          const x = j * 64 + 32;
          if (j % 3 === 0) {
            col = pick(packColor);
            cap = pick(['#fff1d5', '#dd2b24', '#3573bd', '#4a9838']);
            name = pick(names);
            high = pick([86, 96, 103, 109]);
            bev = pick(['#946526', '#9cc5de', '#efa728', '#432517', '#aca944', '#ccf4dd']);
          }
          c.save();
          c.translate(x, y + 124);
          const pet = row < 5;
          rect(c, -11, -high - 10, 22, 11, cap);
          c.beginPath();
          c.roundRect(-24, -high, 48, high, pet ? [23, 23, 5, 5] : 4);
          c.fillStyle = bev;
          c.fill();
          c.clip();
          rect(c, -25, -high * 0.79, 50, high * 0.63, col);
          rect(c, -24, -high * 0.65, 48, 22, '#ffffefed');
          text(c, name, 0, -high * 0.54, 14, '#272629', 45);
          rect(c, -24, -high * 0.33, 46, 3, '#ffffd9');
          for (let i = 0; i < 4; i++) rect(c, -24, -3 - 3 * i, 48, 1, '#fff5');
          rect(
            c,
            -24,
            -high,
            48,
            high,
            fade(c, -24, 0, 24, 0, '#0009', '#fff8', '#fff0', '#0000', '#0003', '#000b'),
          );
          rect(c, -16, -high, 3, high, '#ffffff6e');
          c.restore();
        }
      }
    }),
  );
  const menu = [
    label('ド リ ン ク   DRINKS', '#0061bd'),
    label('お 酒   •   ビール', '#193768'),
    label('お弁当   おにぎり', '#bd4023'),
    label('デザート   SWEETS', '#ae3e52'),
    label('パン  ・  サンドイッチ', '#b65828'),
    label('たばこ   TOBACCO', '#304155'),
  ];
  for (let i = 0; i < 13; i++) {
    const x = -8.64 + i * 1.44;
    box(x, 1.39, -9.26, 1.43, 2.51, 0.85, 0x28343e);
    box(x, 2.45, -8.75, 1.43, 0.34, 0.19, 0xe6ecdc, 1.23);
    print(x, 2.45, -8.646, 1.38, 0.29, menu[i < 5 ? 1 : 0], 1.48);
    soft(x, -8.99, 2.4, 1.7);
    for (let j = 0; j < 6; j++) {
      const y = 0.38 + j * 0.303;
      print(
        x,
        y + 0.138,
        -8.798,
        1.34,
        0.295,
        drinks,
        1.57,
        tile(Math.floor(rnd() * 4) + Math.floor(rnd() * 8) * 4, 4, 8),
      );
      box(x, y, -8.76, 1.36, 0.032, 0.16, 0xe0dfe0, 1.06);
      print(x, y, -8.677, 1.33, 0.042, price, 1.15);
    }
    for (let j = 0; j < 5; j++) box(x, 0.188 + j * 0.028, -8.822, 1.3, 0.012, 0.031, 0x131723);
    for (const s of [-1, 1]) {
      box(x + s * 0.69, 1.3, -8.71, 0.05, 1.97, 0.099, seal);
      box(x + s * 0.646, 1.3, -8.712, 0.018, 1.94, 0.04, 0xebfaff, 3.1);
    }
    box(x, 1.3, -8.67, 0.028, 1.94, 0.045, trim);
    box(x - 0.04, 1.32, -8.61, 0.029, 0.62, 0.08, steel);
    print(x, 1.3, -8.636, 1.35, 1.9, pane);
    box(x, 2.74, -9.57, 1.43, 0.027, 0.24, 0xeefaff, 2.48);
  }

  // Merchandising aisles, boxed goods and snack pouches on both sides.
  const specials = label('今 週 の お 買 得   ！', '#d81f29', '#fff599', 80);
  const curry = label('カップ麺   •   スナック', '#eeefeb', '#184482', 80);
  function rack(x, z, length, height, head) {
    soft(x, z, 2.22, length * 1.58);
    box(x, 0.225, z, 1.05, 0.19, length, 0x3a3540, 0.83);
    box(x, 0.38 + height * 0.5, z, head ? 0.96 : 0.21, height, length - 0.2, 0x655e57, 0.91);
    const count = Math.round(height / 0.265);
    for (let r = 0; r < count; r++) {
      const y = 0.32 + (r * height) / count;
      const len = head ? 1.08 : length;
      box(x, y, z, 1.08, 0.042, length, 0xf3ede2, 1.02);
      for (const s of head ? [1] : [-1, 1]) {
        const k = head ? 0 : right * s;
        const fx = head ? x : x + 0.547 * s,
          fz = head ? z + length * 0.5 + 0.005 : z;
        print(fx, y, fz, len, 0.052, price, 1.16, full, k);
        const n = Math.floor(len / (0.106 + rnd() * 0.065));
        let crop, h, b;
        for (let j = 0; j < n; j++) {
          if (j === 0 || rnd() < 0.42) {
            crop = tile(Math.floor(rnd() * 64), 8);
            h = (height / count - 0.06) * (0.67 + rnd() * 0.33);
            b = 0.81 + rnd() * 0.52;
          }
          const off = len * ((j + 0.5) / n - 0.5),
            pz = 0.09 + rnd() * 0.039 + (rnd() > 0.92 ? 0.096 : 0);
          const a = head ? fx + off : fx - pz * s,
            d = head ? fz - pz : fz - off;
          const w = (len / n) * (0.85 + rnd() * 0.13),
            v = h * (0.96 + rnd() * 0.069);
          box(a, y + 0.026 + v * 0.5, d, w, v, 0.161, white, b, bag, crop, k + (rnd() - 0.5) * 0.18);
        }
      }
    }
    if (head) {
      box(x, 0.39 + height, z, 0.99, 0.172, 0.12, 0xedeee5, 1.12);
      print(x, 0.39 + height, z + 0.062, 0.96, 0.16, rnd() < 0.45 ? specials : curry, 1.11);
    }
  }
  for (const x of [-8.09, -5.89, -3.69, 0.88, 3.04, 5.26, 7.53]) {
    const z = x > 2.9 ? -5.87 : -4.7,
      l = x > 2.9 ? 2.61 : 4.58,
      h = x > 2.9 ? 1.48 : 1.21 + rnd() * 0.18;
    rack(x, z, l, h, false);
    rack(x, z + l / 2 + 0.245, 0.473, h, true);
  }
  for (const x of [-8, -5.2, -2.45, 1.2, 4.45, 7.75]) {
    const z = x > 2.9 ? -4.1 : -2;
    for (const s of [-1, 1]) box(x + s * 0.56, 3.03, z, 0.008, 0.61, 0.008, steel);
    box(x, 2.596, z, 1.49, 0.319, 0.078, 0xe2dbca, 1.22);
    print(x, 2.596, z + 0.041, 1.44, 0.29, menu[Math.floor(rnd() * 6)], 1.48);
  }
  // Magazine tiers, wire rails, printed spines, top masthead.
  const books = ink(
    'Magazine covers',
    canvas(1536, 1536, (c) => {
      for (let j = 0; j < 24; j++) {
        const bg = pick(packColor);
        c.save();
        c.translate((j % 6) * 256, Math.floor(j / 6) * 384);
        c.beginPath();
        c.rect(0, 0, 256, 384);
        c.clip();
        rect(c, 0, 0, 256, 384, fade(c, 0, 0, 0, 384, bg, '#f0cdc1', '#f8e7bf', pick(packColor)));
        disk(c, 133, 190, 70, '#231818', 1.4);
        disk(c, 135, 184, 56, '#f4c7aa', 1.29);
        disk(c, 123, 129, 55, '#211918', 0.67);
        disk(c, 161, 183, 6, '#473325', 0.56);
        disk(c, 114, 183, 6, '#473325', 0.56);
        disk(c, 137, 222, 10, '#bd5a57', 0.48);
        disk(c, 136, 364, 96, pick(packColor), 1.12);
        text(
          c,
          pick(['STYLE', '月刊 誌', '旅日和', 'MOTO', 'TOKYO', '野球', 'life', '週刊誌']),
          128,
          49,
          79,
          j % 3 ? 'white' : '#ffe326',
          241,
        );
        text(c, '2026   vol. ' + (j + 1) + '   •    SPECIAL', 128, 98, 16, 'white', 229);
        for (let n = 0; n < 9; n++) {
          const x = n > 4 ? 215 : 39,
            y = 135 + Math.floor(n % 5) * 33;
          rect(c, x - 36, y, 72, 24, pick(packColor));
          text(c, pick(['特集', '春夏', '東京', '旅', '速報', 'ニュース']), x, y + 12, 20, 'white', 64);
        }
        text(c, pick(['完全保存版', '最新情報', '週末の旅', '注目の街']), 128, 327, 50, '#fffdcc', 239);
        rect(c, 8, 357, 61, 22, '#fffcf1');
        for (let n = 0; n < 24; n++) rect(c, 12 + n * 2, 359, rnd() * 2, 18, 'black');
        c.restore();
      }
    }),
  );
  const rackLogo = label('雑誌  ・  新聞    /   MAGAZINES', '#f9f6ef', '#124482', 73);
  for (const x of [-7.24, -5.72]) {
    box(x, 0.24, -0.91, 1.47, 0.22, 0.74, trim);
    soft(x, -0.92, 2.18, 1.24);
    for (let row = 0; row < 4; row++) {
      const y = 0.36 + row * 0.214,
        z = -0.71 - row * 0.126;
      box(x, (0.34 + y) * 0.5, z - 0.055, 1.49, y - 0.34, 0.13, 0xb9aa90);
      box(x, y, z, 1.5, 0.05, 0.16, 0xfff5e6);
      for (let i = 0; i < 7; i++) {
        const xx = x + 0.211 * (i - 3);
        box(xx, y + 0.172, z - 0.04, 0.2, 0.285, 0.064, 0xdad2b9, 1.06, undefined, full, 0, -0.24);
        print(
          xx,
          y + 0.18,
          z + 0.001,
          0.196,
          0.282,
          books,
          1.29,
          tile((i + row * 7 + Math.floor(-x * 7)) % 24, 6, 4),
          0,
          -0.24,
        );
      }
      box(x, y + 0.065, z + 0.075, 1.48, 0.011, 0.012, steel);
      for (const s of [-1, 1]) box(x + s * 0.73, y + 0.032, z + 0.075, 0.016, 0.072, 0.013, steel);
    }
    box(x, 1.46, -1.169, 1.49, 0.203, 0.065, trim);
    print(x, 1.46, -1.132, 1.45, 0.184, rackLogo, 1.23);
  }
  // Oak checkout, POS terminals, hot-food display, espresso station and lottery.
  const oak = ink(
    'Ash veneer',
    canvas(512, 256, (c) => {
      rect(c, 0, 0, 512, 256, '#c99965');
      for (let n = 0; n < 500; n++)
        rect(c, rnd() * 512, 0, rnd() * 7, 256, pick(['#4e230f13', '#fff6d914']));
      for (let n = 0; n < 8; n++) rect(c, n * 64, 0, 2, 256, '#4b2b207e');
    }),
  );
  const pos = ink(
    'Point of sale screen',
    canvas(512, 256, (c) => {
      rect(c, 0, 0, 512, 256, '#083570');
      rect(c, 0, 50, 512, 148, '#e2f9fe');
      text(c, 'FUJI MART    /    セルフレジ', 256, 26, 28, 'white', 475);
      text(c, 'お支払い方法', 256, 91, 55, '#186593');
      for (let j = 0; j < 4; j++) rect(c, j * 126 + 17, 135, 106, 44, pick(packColor));
      text(c, '現金    ・    クレジット    ・    電子マネー', 256, 222, 23, 'white', 464);
    }),
  );
  const coffee = label('FUJI   CAFÉ', '#352019', '#fff3d4', 106);
  const hot = label('できたて  •  揚げもの', '#d82816', '#fffcdc', 81);
  soft(5.19, -2.1, 8.2, 1.92);
  box(5.33, 0.58, -2.06, 6.31, 0.89, 0.89, 0x5e5147);
  box(5.33, 1.04, -2.05, 6.44, 0.084, 1.015, 0xf8f4dd, 1.29);
  for (let i = 0; i < 5; i++) print(2.814 + 1.257 * i, 0.633, -1.61, 1.249, 0.709, oak, 0.99);
  box(5.33, 0.993, -1.59, 6.29, 0.022, 0.03, 0xffd5a3, 2.52);
  box(5.33, 0.246, -1.59, 6.29, 0.042, 0.03, trim);
  for (let i = 0; i < 2; i++) {
    const x = 3.02 + 1.58 * i;
    box(x, 1.16, -2, 0.614, 0.159, 0.526, 0xe2dec7);
    box(x, 1.324, -2, 0.105, 0.224, 0.14, trim);
    box(x, 1.468, -2, 0.558, 0.33, 0.105, seal, 1, undefined, full, 0, -0.13);
    print(x, 1.476, -1.944, 0.521, 0.272, pos, 1.81, full, 0, -0.13);
    box(x + 0.382, 1.201, -1.735, 0.145, 0.22, 0.16, trim);
    box(x + 0.382, 1.286, -1.646, 0.136, 0.114, 0.06, 0xa4abb1, 1, undefined, full, 0, -0.35);
    box(x + 0.382, 1.294, -1.606, 0.097, 0.069, 0.01, 0x32c5bd, 1.95, undefined, full, 0, -0.35);
    box(x, 2.93, -1.65, 0.021, 0.795, 0.02, steel);
    box(x, 2.46, -1.65, 0.33, 0.372, 0.093, 0x142845);
    print(x, 2.46, -1.599, 0.31, 0.346, label('レジ  ' + (i + 1), '#075ec0', 'white', 155), 1.68);
  }
  box(5.95, 1.522, -2.11, 1.18, 0.88, 0.41, 0x482412);
  for (let i = 0; i < 4; i++) {
    const y = 1.122 + i * 0.198;
    box(5.95, y, -1.902, 1.18, 0.036, 0.542, 0xbc8a42, 1.19);
    print(5.95, y, -1.628, 1.126, 0.041, price, 1.35);
    for (let j = 0; j < 7; j++) {
      box(
        5.48 + j * 0.155,
        y + 0.065,
        -1.79,
        0.135,
        0.095,
        0.213,
        pick([0xe59736, 0xd46121, 0xffb93d, 0xfaa637]),
        1.52 + rnd() * 0.46,
        undefined,
        full,
        rnd() * 0.36,
      );
    }
    box(5.95, y + 0.169, -1.727, 1.141, 0.024, 0.043, 0xffed9b, 4.91);
  }
  print(5.95, 1.521, -1.614, 1.165, 0.799, pane);
  print(5.95, 1.94, -1.61, 1.171, 0.175, hot, 1.61);
  for (const x of [5.364, 6.536]) box(x, 1.549, -1.619, 0.027, 0.893, 0.064, trim);
  for (const x of [7.109, 7.84]) {
    box(x, 1.59, -2, 0.668, 1.009, 0.685, seal);
    box(x, 1.884, -1.624, 0.643, 0.387, 0.09, 0xd2d7dc);
    print(x, 1.88, -1.576, 0.522, 0.26, pos, 1.72);
    box(x, 1.403, -1.649, 0.541, 0.429, 0.04, 0x483e3a);
    box(x, 1.641, -1.566, 0.2, 0.101, 0.164, 0xd2c4ab);
    box(x, 1.14, -1.618, 0.628, 0.082, 0.256, steel);
    for (const s of [-1, 1]) {
      box(x + s * 0.309, 1.38, -1.595, 0.034, 0.471, 0.078, 0xb9b5b0);
      box(x + s * 0.21, 1.39, -1.618, 0.009, 0.388, 0.016, 0xffe6c1, 4.6);
    }
  }
  box(7.473, 2.244, -1.726, 1.405, 0.292, 0.28, seal);
  print(7.473, 2.24, -1.577, 1.38, 0.268, coffee, 1.61);
  // Full-height storefront. Recessed gaskets, anodized stops, sliding track and decals.
  for (const [x, w, n] of [
    [-5.85, 5.7, 4],
    [4.45, 8.5, 6],
  ]) {
    box(x, 0.269, 0, w, 0.296, 0.196, 0x747476, 0.72);
    box(x, 0.421, 0.028, w, 0.039, 0.18, 0xabb2b9, 0.88);
    for (let j = 0; j <= n; j++) {
      const xx = x - w * 0.5 + (w * j) / n;
      box(xx, 1.878, 0, 0.088, 2.938, 0.135, seal);
      box(xx, 1.878, 0.066, 0.063, 2.931, 0.062, 0x717a80, 0.87);
      box(xx - 0.026, 1.878, 0.098, 0.008, 2.931, 0.005, 0xd4dce0, 0.88);
      box(xx, 1.878, -0.072, 0.055, 2.931, 0.022, 0xd4d4cc, 1.03);
    }
    print(x, 1.88, 0.002, w, 2.864, pane);
    print(x, 1.88, 0.007, w, 2.864, glaze);
    for (const y of [0.481, 2.81, 3.278]) {
      box(x, y, 0.012, w, 0.064, 0.118, trim);
      box(x, y + 0.018, 0.075, w, 0.012, 0.013, steel);
    }
    for (const y of [0.745, 0.781]) box(x, y, 0.024, w, 0.018, 0.006, y < 0.77 ? blue : 0x06beca, 1.23);
  }
  const entrance = label('い ら っ し ゃ い ま せ', '#0055b4', 'white', 66, 'W E L C O M E');
  const arrow = label(' ◀   自 動 ド ア   ▶ ', '#f9fcfe', '#0459c4', 73);
  const service = label('酒   たばこ   ATM   24H', '#f8f9fe', '#004ca8', 76);
  const atm = label('銀行 ATM', '#d01e31', '#fff', 108);
  box(-1.4, 0.135, 0.019, 3.201, 0.022, 0.365, 0x73757c);
  box(-1.4, 2.656, 0.014, 3.22, 0.221, 0.254, 0x495362, 0.88);
  box(-1.4, 2.559, 0.09, 3.22, 0.023, 0.138, 0xc8cad3, 0.91);
  box(-1.4, 2.653, 0.152, 0.219, 0.081, 0.061, seal);
  box(-1.4, 2.658, 0.187, 0.012, 0.012, 0.013, 0x1dfa7c, 3.2);
  box(-1.4, 2.99, 0.009, 3.21, 0.479, 0.174, 0xd1d5db, 1.18);
  print(-1.4, 2.987, 0.102, 2.313, 0.458, entrance, 1.58);
  box(-1.4, 3.27, 0, 3.23, 0.098, 0.171, trim);
  box(-1.4, 0.149, -0.8, 2.71, 0.028, 1.367, 0x354960);
  for (const s of [-1, 1]) {
    const x = -1.4 + s * 0.802;
    for (const j of [-1, 1]) {
      const t = x + j * 0.401,
        z = s * j > 0 ? -0.036 : 0.065;
      print(t, 1.353, z, 0.796, 2.304, pane);
      print(t, 1.353, z + 0.012, 0.796, 2.304, glaze);
      box(t, 1.062, z + 0.022, 0.795, 0.076, 0.007, 0xeef4ed, 1.19);
      box(t, 1.015, z + 0.023, 0.795, 0.027, 0.008, blue, 1.22);
      print(t, 1.218, z + 0.027, 0.448, 0.098, arrow, 1.14);
      for (const y of [0.192, 2.483]) {
        box(t, y, z, 0.807, 0.099, 0.108, trim);
        box(t, y + 0.033, z + 0.059, 0.811, 0.011, 0.01, steel);
      }
      for (const u of [-1, 1]) {
        box(t + 0.381 * u, 1.34, z, 0.043, 2.373, 0.079, trim);
        box(t + 0.381 * u + 0.015, 1.34, z + 0.044, 0.008, 2.373, 0.012, 0xc4c9cd, 0.8);
      }
    }
  }
  // Seasonal promotions suspended behind the glass, printed posters and service vinyl.
  for (const [x, index, y, w] of [
    [-7.952, 1, 1.855, 0.774],
    [-3.716, 2, 1.858, 0.658],
    [0.909, 5, 1.848, 0.723],
    [6.573, 0, 1.877, 0.771],
    [7.997, 4, 1.785, 0.636],
  ]) {
    const h = w * 1.5;
    for (const s of [-1, 1]) {
      const top = y + h * 0.5;
      box(x + s * w * 0.371, (top + 3.33) * 0.5, -0.163, 0.005, 3.33 - top, 0.006, steel);
      box(x, y + s * h * 0.5, -0.162, w + 0.037, 0.018, 0.019, steel);
    }
    box(x, y, -0.17, w + 0.012, h, 0.012, 0xfdf8e7);
    print(x, y, -0.158, w, h, ad, 1.12, tile(index, 4, 2));
  }
  print(-4.423, 3.02, 0.096, 2.185, 0.368, service, 1.46);
  print(2.329, 3.021, 0.09, 1.106, 0.303, atm, 1.46);
  for (const [x, id] of [
    [-2.62, 3],
    [-0.181, 0],
    [-3.715, 6],
    [5.18, 2],
    [7.96, 5],
  ]) {
    print(x, 0.702, 0.093, 0.362, 0.524, ad, 1.03, tile(id, 4, 2));
  }
  // Entry decals and a camera under the soffit.
  const decals = ink(
    'Entry decals',
    canvas(512, 256, (c) => {
      rect(c, 0, 0, 512, 256, '#edece7');
      for (let i = 0; i < 6; i++) {
        const x = (i % 3) * 168 + 8,
          y = 8 + Math.floor(i / 3) * 79;
        rect(c, x, y, 160, 71, ['#193780', '#c6352f', '#1b8649', '#315892', '#13151a', '#405f98'][i]);
        text(
          c,
          ['カード', '電子マネー', '交通系IC', 'ATM', 'Wi-Fi', 'QR決済'][i],
          x + 80,
          y + 36,
          31,
          '#fff',
          148,
        );
      }
      text(c, '各種キャッシュレス決済 対応', 256, 207, 32, '#2b3240', 472);
    }),
  );
  print(-2.594, 1.576, 0.027, 0.389, 0.191, decals, 1.15);
  const warning = label('防犯カメラ作動中', '#f5efcf', '#bc1d17', 80);
  print(-0.201, 1.52, 0.027, 0.352, 0.077, warning, 1.24);
  for (const x of [-3.248, 8.53]) {
    box(x, 3.29, 0.414, 0.15, 0.078, 0.152, 0xe8e3d8);
    box(x, 3.18, 0.414, 0.037, 0.182, 0.037, 0x918c82);
    box(x, 3.088, 0.434, 0.142, 0.126, 0.286, 0xebe6de, 1, undefined, full, 0, 0.422);
    box(x, 3.025, 0.569, 0.121, 0.095, 0.046, 0x2d3538, 1, undefined, full, 0, 0.422);
    box(x, 3.014, 0.593, 0.058, 0.058, 0.018, 0x090e1c, 1, undefined, full, 0, 0.422);
    box(x + 0.049, 3.04, 0.599, 0.008, 0.008, 0.008, 0xff3212, 2.34);
  }
  flush();
}
