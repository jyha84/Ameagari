import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export function village(scene) {
  let seed = 7352;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  let solid = [],
    lit = [];
  function place(g, col, light = false) {
    let c = new T.Color(col),
      size = g.attributes.position.count,
      arr = new Float32Array(size * 3);
    for (let j = 0; j < size; j++) c.toArray(arr, j * 3);
    g.setAttribute('color', new T.BufferAttribute(arr, 3));
    (light ? lit : solid).push(g.index ? g.toNonIndexed() : g);
  }
  function box(x, y, z, w, h, d, col, ry = 0, rz = 0, l = false) {
    place(new T.BoxGeometry(w, h, d).rotateZ(rz).rotateY(ry).translate(x, y, z), col, l);
  }
  // Multiple ridgelines in the haze, cold to warm as they recede.
  for (let j = 0; j < 3; j++) {
    let v = [],
      c = [],
      r = 140 + j * 100;
    for (let k = 0; k <= 1400; k++) {
      const a = (k * Math.PI) / 700,
        x = r * Math.sin(a),
        z = -r * Math.cos(a);
      let y =
        r *
        (0.049 +
          0.024 * j +
          0.023 * Math.sin(9 * a + 2 * j) +
          0.016 * Math.sin(17 * a - j) +
          rand() * 0.009 +
          0.003 * Math.sin(84 * a));
      v.push(x, -5, z, x, y, z);
      c.push(0.12, 0.124, 0.18, 0.026 + 0.041 * j, 0.041 + 0.032 * j, 0.094 + 0.041 * j);
    }
    let g = new T.BufferGeometry(),
      ids = [];
    for (let i = 0; i < 2800; i += 2) ids.push(i, i + 1, i + 3, i, i + 3, i + 2);
    g.setIndex(ids);
    g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
    const ridge = new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false}));
    ridge.userData.ridge=true;
    scene.add(ridge);
  }
  function home(x, z, angle) {
    let w = 5 + rand() * 3,
      h = rand() < 0.12 ? 3.2 : 5.3 + rand() * 1.25,
      d = 5 + rand() * 3;
    const ca = Math.cos(angle),
      sa = Math.sin(angle);
    function part(a, b, c, W, H, D, col, roll = 0, on = false) {
      box(x + a * ca + c * sa, b, z + c * ca - a * sa, W, H, D, col, angle, roll, on);
    }
    let plaster = [0x706966, 0x948b7c, 0x767578, 0x807a73, 0x625960][Math.floor(rand() * 5)];
    part(0, h * 0.5, 0, w, h, d, plaster);
    part(0, 0.29, 0, w + 0.13, 0.58, d + 0.13, 0x413e43);
    for (let i of [-1, 1]) {
      part(i * w * 0.25, h + 0.45, 0, w * 0.56 + 0.52, 0.18, d + 1, 0x242533, -i * 0.305);
      part(i * (w / 2 - 0.06), h / 2, d / 2, 0.11, h, 0.12, 0x373542);
    }
    part(0, h + 0.37, 0, w * 0.56, 0.73, d - 0.05, plaster);
    part(0, h + 1.04, 0, 0.21, 0.2, d + 1.15, 0x242430);
    for (let t = 1; t < h - 1; t += 2.7) {
      part(0, t + 1.52, d / 2 + 0.23, w + 0.18, 0.1, 0.69, 0x292e37);
      for (let k of [-1, 1]) {
        let a = k * w * 0.23;
        part(a, t + 0.55, d * 0.5, w * 0.304, 1.35, 0.09, 0x22222b);
        let on = rand() < 0.31;
        for (let o of [-1, 1])
          part(
            a + o * w * 0.066,
            t + 0.56,
            d * 0.5 + 0.05,
            w * 0.123,
            1.15,
            0.04,
            on ? (rand() < 0.7 ? 0xf1ad6b : 0xffda9f) : 0x24334d,
            0,
            on,
          );
        part(a, t + 0.57, d * 0.5 + 0.1, 0.026, 1.15, 0.025, 0x44414a);
      }
      if (t > 3) {
        part(0, t - 0.18, d * 0.5 + 0.32, w * 0.84, 0.14, 0.91, 0x393339);
        for (let n = -12; n <= 12; n++)
          part(w * n * 0.034, t + 0.24, d / 2 + 0.75, 0.041, 0.84, 0.04, 0x2a2a35);
        part(0, t + 0.65, d / 2 + 0.75, w * 0.84, 0.055, 0.07, 0x2a2a35);
      }
    }
    if (Math.abs(x) > 13) {
      part(1, h + 1.3, 0, 0.075, 2.46, 0.075, 0x1b1b22);
      for (let n = -2; n <= 2; n++) part(1, h + 2.47, n * 0.18, 0.77, 0.032, 0.038, 0x20202a);
      part(1, h + 2.47, 0, 0.03, 0.03, 0.94, 0x22222a);
    }
  }
  // Silhouettes of Japanese cedar, generated branch by branch for the alpha cards.
  const cvs = document.createElement('canvas');
  cvs.width = 512;
  cvs.height = 1024;
  const ctx = cvs.getContext('2d');
  function twig(x, y, u, v, width, n) {
    let a = ((rand() * 0.25 + 0.74) * 255) | 0;
    ctx.strokeStyle = 'rgb(' + a + ',' + a + ',' + a + ')';
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + u, y + v);
    ctx.stroke();
    if (n < 1) return;
    for (let j = 0; j < 7; j++) {
      let f = (j + rand()) / 7;
      twig(
        x + f * u,
        y + f * v,
        u * (0.15 + rand() * 0.14),
        v * 0.24 + (rand() - 0.55) * Math.abs(u) * 0.48,
        width * 0.65,
        n - 1,
      );
    }
  }
  ctx.fillStyle = '#aaa';
  ctx.beginPath();
  ctx.moveTo(243, 1024);
  ctx.lineTo(256, 18);
  ctx.lineTo(270, 1024);
  ctx.fill();
  for (let j = 0; j < 240; j++) {
    let y = 22 + rand() * 794,
      w =
        (0.39 + rand() * 0.61) *
        (Math.pow(y / 835, 0.78) * 189) *
        (1 + 0.21 * Math.cos(y * 0.068)) *
        (j % 2 ? 1 : -1);
    twig(256, y, w, Math.abs(w) * (0.045 + rand() * 0.35), 3.55, 3);
  }
  const map = new T.CanvasTexture(cvs);
  const mats = new T.MeshBasicMaterial({ map, alphaTest: 0.32, side: T.DoubleSide, vertexColors: true });
  let trees = [];
  function cedar(x, z, h) {
    let tint = new T.Color([0x0e1a18, 0x182922, 0x1e2230, 0x17252a][(rand() * 4) | 0]);
    for (let j = 0; j < 3; j++) {
      let g = new T.PlaneGeometry(h * (0.31 + rand() * 0.27), h)
        .rotateY(j * 1.047 + rand() * 0.1)
        .translate(x, h * 0.49, z);
      let arr = [];
      for (let k = 0; k < 4; k++) arr.push(...tint.toArray());
      g.setAttribute('color', new T.Float32BufferAttribute(arr, 3));
      trees.push(g);
    }
  }
  for (let i = -6; i <= 6; i++) {
    home(i * 9, -21 - rand() * 6, (rand() - 0.5) * 0.45);
    home(i * 9 + 2, 39 + rand() * 3, Math.PI + (rand() - 0.5) * 0.5);
    for (let j = 0; j < 5; j++) {
      cedar(i * 9 + rand() * 7, -30 - rand() * 15, 5 + rand() * 6);
      cedar(i * 9 + rand() * 9, 33 + rand() * 4, 4 + rand() * 6);
    }
  }
  for (let i of [-1, 1]) {
    for (let j = -1; j < 2; j++) {
      home(i * (25 + rand() * 2), 9 * j + 0.2, -i * 1.4);
      for (let n = 0; n < 4; n++) cedar(i * (20 + rand() * 2), 9 * j + rand() * 6 - 3, 4 + rand() * 6);
    }
    for (let k = 0; k < 7; k++) cedar(i * (10 + rand() * 8), -9 - rand() * 7, 5 + rand() * 6);
    for (let k = 0; k < 5; k++) home(i * (35 + k * 11), 7 + rand() * 3, 0);
    box(i * 19.4, 0.6, -2, 0.35, 1.2, 32, 0x484548);
    box(i * 19.4, 1.22, -2, 0.46, 0.09, 32, 0x33343a);
  }
  box(0, 0.51, 31.6, 150, 1.02, 0.24, 0x444753);
  box(0, 1.05, 31.6, 150, 0.12, 0.34, 0x272c36);
  scene.add(new T.Mesh(mergeGeometries(trees), mats));
  scene.add(new T.Mesh(mergeGeometries(solid), new T.MeshLambertMaterial({ vertexColors: true })));
  scene.add(new T.Mesh(mergeGeometries(lit), new T.MeshBasicMaterial({ vertexColors: true })));
}
