import * as T from 'three';
// Small droplets on the lens scatter a fraction of the brightest practicals.
// Depth testing keeps the halo behind the bodywork as you walk past.
export function practicals(scene) {
  const N = 128,
    texels = new Uint8Array(N * N * 4);
  for (let j = 0, i = 0; j < N; j++)
    for (let k = 0; k < N; k++, i += 4) {
      let x = k / 64 - 1,
        y = j / 64 - 1,
        d = Math.hypot(x, y);
      let power = 0.49 * Math.exp(-38 * d * d) + 0.27 * Math.exp(-6 * d * d) + 0.44 * Math.exp(-8 * d);
      texels[i] = texels[i + 1] = texels[i + 2] = 255;
      texels[i + 3] = 255 * Math.min(1, power);
    }
  const map = new T.DataTexture(texels, N, N);
  map.needsUpdate = true;
  map.magFilter = map.minFilter = T.LinearFilter;
  function lamp(x, y, z, w, h, col, opacity) {
    let s = new T.Sprite(
      new T.SpriteMaterial({
        map,
        color: col,
        opacity,
        depthWrite: false,
        transparent: true,
        blending: T.AdditiveBlending,
      }),
    );
    s.position.set(x, y, z);
    s.scale.set(w, h, 1);
    scene.add(s);
  }
  for (let x of [-12, 11.95, -25, 27]) {
    let z = Math.abs(x) > 20 ? 21.96 : x > 0 ? 13.25 : 16.24;
    lamp(x, 6.755, z, 3, 3, 0xffb962, 0.72);
    lamp(x, 6.74, z, 6, 0.14, 0xffd899, 0.23);
  }
  for (let s of [-1, 1]) {
    let x = -5.54 + s * 0.535;
    lamp(x, 0.758, 7.231, 1.24, 1.12, 0xffefbf, 0.73);
    lamp(x, 0.751, 7.229, 3.8, 0.073, 0xffdf99, 0.48);
    lamp(8.31 + s * 0.59, 0.85, 7.725, 1.13, 0.8, 0xff1f12, 0.59);
  }
  for (let i = 0; i < 10; i++) lamp(-9 + i * 2, 3.277, 0.85, 1.66, 0.93, 0xffe9c0, 0.15);
}
