import {conditions, precipitation} from './climate.js';
import {weatherPanel} from './controls.js';
import { createMirrors } from './mirrors.js';
import { streetProbe } from './vehicles.js';
import { gallery } from './gallery.js';
import * as T from 'three';
import { glazing } from './glazing.js';
import { shop } from './shop.js';
import { props } from './props.js';
import { vista } from './vista.js';
import { village } from './village.js';
import { pavement } from './pavement.js';
import { practicals } from './practicals.js';
import { lights } from './light.js';
import { optics } from './optics.js';

const $ = (id) => document.getElementById(id),
  canvas = $('world'),
  mobile = matchMedia('(pointer:coarse)').matches;
const nextFrame = () => new Promise(requestAnimationFrame);
async function start() {
  await nextFrame();
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    powerPreference: 'high-performance',
  });
  if (!gl) return gallery();
  const renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: false, antialias: false });
  const HDR = !!(
    gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')
  );
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(52, 1, 0.055, 6000);
  scene.fog = new T.FogExp2(0x998cab, 0.00545);
  vista(scene);
  await nextFrame();
  const lighting = lights(scene, renderer, HDR);
  const road = pavement(scene, lighting.field);
  await nextFrame();
  village(scene);
  shop(scene);
  const probe = streetProbe(scene, renderer, road, HDR);
  props(scene,probe.texture);
  lighting.applyGI();
  practicals(scene);
  const front = HDR ? glazing(scene, road) : null;
  const mirrors = createMirrors(scene, renderer, front, HDR);
  const { resize, draw } = optics(renderer, scene, camera, road, HDR);
  let carIndex = -1,
    returnView = null;
  let quality = 3;
  const change = conditions(scene,lighting), falling = precipitation(scene,camera);
  let revision=0, settle=Infinity, captured='1080/wet', target=captured;
  const weather=weatherPanel((time,mode)=>{
    change(time,mode); revision++;
    target=time+'/'+mode;
    settle=performance.now()+240;
  });
  function size() {
    let aspect = innerWidth / innerHeight;
    let ratio = Math.min(
      [1, 1.25, 1.65, 2.2][quality],
      Math.max(1, devicePixelRatio) * (quality == 3 ? 1.55 : quality == 2 ? 1.16 : 1),
      Math.sqrt([490000, 990000, 2250000, 4650000][quality] / (innerWidth * innerHeight)),
    );
    let w = Math.max(4, Math.round(innerWidth * ratio)),
      h = Math.max(4, Math.round(innerHeight * ratio));
    camera.aspect = aspect;
    camera.fov = T.MathUtils.clamp(
      (2 * Math.atan((0.48 + 0.38 * T.MathUtils.smoothstep(aspect, 0.65, 1.33)) / aspect) * 180) / Math.PI,
      53,
      92,
    );
    if (carIndex === 1 || carIndex === 3) camera.fov = Math.max(80, camera.fov);
    if (front) {
      front.visible = quality >= 2;
      front.getRenderTarget().setSize(Math.ceil(w * 0.47), Math.ceil(h * 0.47));
    }
    camera.updateProjectionMatrix();
    resize(w, h, [0.46, 0.56, 0.72, 0.88][quality]);
    $('quality').textContent = '화질　' + ['가볍게', '균형', '높음', '최고'][quality] + '　▸';
  }
  size();
  addEventListener('resize', size);
  $('quality').onclick = () => {
    quality = (quality + 1) % 4;
    size();
  };
  let i = 0,
    x,
    z,
    yaw,
    pitch,
    dx = 0,
    dz = 0,
    head = 1.76,
    step = 0,
    bob = 0,
    shot = false;
  const places = [
    [1.08, 27.5, -0.015, 0.033],
    [-7.35, 14.05, -0.42, 0.047],
    [5.15, 11.25, 0.32, 0.076],
    [-1.6, 4.26, -0.12, 0.03],
    [9.55, 25.6, 0.345, 0.046],
  ];
  const vehicles = [
    [-7.57, 8.87, -0.54, -0.211, 1.55, '경차 앞유리'],
    [-5.813, 5.721, Math.PI - 0.022 + 0.237, -0.329, 1.389, '경차 운전석'],
    [10.56, 2.15, 2.524, -0.186, 1.47, '세단 앞유리'],
    [8.633, 5.641, 0.027 + 0.253, -0.331, 1.182, '세단 운전석'],
    [5.37, 8.73, -0.72, -0.197, 1.59, '세단 뒷유리'],
  ];
  let hideNotice;
  const inSeat = () => carIndex === 1 || carIndex === 3;
  function leave(restore = true) {
    if (carIndex < 0) return;
    if (restore && returnView) [x, z, yaw, pitch, head] = returnView;
    carIndex = -1;
    returnView = null;
    dx = dz = bob = 0;
    $('carLabel').hidden = true;
    $('car').removeAttribute('aria-pressed');
    $('pad').hidden = false;
    size();
  }
  function carView() {
    if (carIndex === vehicles.length - 1) {
      leave();
      return;
    }
    if (carIndex === -1) returnView = [x, z, yaw, pitch, head];
    carIndex++;
    [x, z, yaw, pitch, head] = vehicles[carIndex];
    dx = dz = bob = 0;
    $('help').hidden = true;
    $('tip').style.opacity = '0';
    $('pad').hidden = inSeat();
    stick = [0, 0];
    $('car').setAttribute('aria-pressed', 'true');
    $('carLabel').hidden = false;
    $('caption').textContent = vehicles[carIndex][5];
    clearTimeout(hideNotice);
    if (!inSeat()) hideNotice = setTimeout(() => ($('carLabel').hidden = true), 4500);
    size();
  }
  $('car').onclick = carView;
  $('out').onclick = () => leave();
  function go(j) {
    leave(false);
    i = j % places.length;
    [x, z, yaw, pitch] = places[i];
    head = floor() + 1.64;
    dx = dz = 0;
    $('help').hidden = true;
  }
  const floor = () => (z > 23 || (z < 2 && Math.abs(x) < 11) ? 0.12 : 0);
  go(0);
  $('reset').onclick = () => go(0);
  $('place').onclick = () => go(i + 1);
  $('photo').onclick = () => {
    shot = true;
  };
  $('screen').onclick = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.().catch(() => {});
  };
  if (!document.fullscreenEnabled) $('screen').hidden = true;
  $('info').onclick = () => {
    $('help').hidden = !$('help').hidden;
  };
  let keys = new Set(),
    stick = [0, 0],
    finger = null,
    sx = 0,
    sy = 0;
  const dismiss = () => ($('tip').style.opacity = '0');
  if (mobile) $('tip').textContent = '왼쪽 스틱으로 걷기　·　자동차 버튼으로 실내 보기';
  addEventListener('keydown', (e) => {
    if(e.target.id==='hour' && /^(Arrow|Home|End|Page)/.test(e.code))return;
    if(e.code==='KeyT' && $('weather').hidden)return;
    if(e.code==='Escape' && weather.open()){weather.close();return;}
    if(['KeyV','KeyC','KeyR','KeyH'].includes(e.code))weather.close();
    keys.add(e.code);
    dismiss();
    if (e.repeat) return;
    switch (e.code) {
      case 'KeyT': weather.toggle();break;
      case 'KeyR':
        go(0);
        break;
      case 'KeyC':
        carView();
        break;
      case 'KeyV':
        go(i + 1);
        break;
      case 'KeyP':
        shot = true;
        break;
      case 'KeyF':
        $('screen').click();
        break;
      case 'KeyH':
        document.querySelector('nav').hidden = !document.querySelector('nav').hidden;
        $('weather').hidden = document.querySelector('nav').hidden;
        $('carLabel').hidden = document.querySelector('nav').hidden || carIndex < 0;
        $('help').hidden = true;
        break;
      case 'Escape':
        leave();
        $('help').hidden = true;
        break;
    }
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => {
    keys.clear();
    stick = [0, 0];
    finger = null;
  });
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    finger = e.pointerId;
    sx = e.clientX;
    sy = e.clientY;
    dismiss();
    $('help').hidden = true;
  };
  canvas.onpointermove = (e) => {
    if (e.pointerId !== finger) return;
    const k = (e.pointerType === 'touch' ? 2.15 : 1.63) / Math.max(440, innerHeight);
    yaw -= (e.clientX - sx) * k;
    pitch -= (e.clientY - sy) * k;
    sx = e.clientX;
    sy = e.clientY;
  };
  canvas.onlostpointercapture = () => (finger = null);
  const pad = $('pad');
  pad.onpointerdown = (e) => {
    pad.setPointerCapture(e.pointerId);
    dismiss();
    stickMove(e);
  };
  function stickMove(e) {
    if (!pad.hasPointerCapture(e.pointerId)) return;
    let rect = pad.getBoundingClientRect(),
      a = e.clientX - rect.left - rect.width / 2,
      b = e.clientY - rect.top - rect.height / 2;
    const m = Math.max(35, Math.hypot(a, b));
    stick = [a / m, -b / m];
    $('nub').style.transform = 'translate(' + stick[0] * 34 + 'px,' + -stick[1] * 34 + 'px)';
  }
  pad.onpointermove = stickMove;
  pad.onlostpointercapture = () => {
    stick = [0, 0];
    $('nub').style.transform = 'none';
  };
  const walls = [
    [-6.64, -4.36, 3.42, 7.44],
    [7.04, 9.46, 2.95, 7.96],
    [-10.98, -9.82, 9.77, 10.83],
    [-10.18, -7.13, 0, 1.7],
    [0.2, 2.71, 0, 1.4],
    [14.82, 18.15, 0.32, 3.99],
    [-19, -5.9, 22.98, 23.68],
    [12.28, 19, 22.98, 23.68],
    ...[
      [12.15, 1.41],
      [-9.476, 10.322],
      [-14.6, 3.07],
      [-15.02, 4.91],
    ].map(([a, b]) => [a - 0.35, a + 0.35, b - 0.35, b + 0.35]),
    ...[-6.9, -2.95, 4.2, 8.8].map((a) => [a - 0.45, a + 0.47, 1.25, 2.15]),
    [11.3,11.94,23.14,23.79],
    ...[-12, 11.95, -13.66, 7.64, 16.5, -17.25, 13.96].map((a) => [a - 0.4, a + 0.4, 14.1, 15.07]),
  ];
  function valid(X, Z) {
    return (
      Math.abs(X) < 18.8 &&
      Z > 0.47 &&
      Z < 30.9 &&
      !walls.some(([a, b, c, d]) => X > a && X < b && Z > c && Z < d)
    );
  }
  function move(dt) {
    const key = (k) => +keys.has(k);
    yaw += dt * (key('ArrowLeft') - key('ArrowRight')) * 1.36;
    pitch = T.MathUtils.clamp(pitch + dt * (key('ArrowUp') - key('ArrowDown')) * 1.14, -1.35, 1.42);
    let fw = key('KeyW') - key('KeyS') + stick[1],
      rt = key('KeyD') - key('KeyA') + stick[0];
    if (inSeat()) {
      const origin = vehicles[carIndex][2];
      yaw = T.MathUtils.clamp(yaw, origin - 2.51, origin + 2.33);
      pitch = T.MathUtils.clamp(pitch, -1.26, 0.85);
      camera.position.set(x, head, z);
      camera.rotation.set(pitch, yaw, 0, 'YXZ');
      return;
    }
    if (carIndex >= 0 && (fw || rt)) leave(false);
    let s = (key('ShiftLeft') || key('ShiftRight') ? 4.25 : 2.12) / Math.max(1, Math.hypot(fw, rt));
    let sn = Math.sin(yaw),
      cs = Math.cos(yaw),
      smooth = 1 - Math.exp(-dt * 11);
    dx += ((rt * cs - fw * sn) * s - dx) * smooth;
    dz += ((-rt * sn - fw * cs) * s - dz) * smooth;
    if (valid(x + dx * dt, z)) x += dx * dt;
    else dx = 0;
    if (valid(x, z + dz * dt)) z += dz * dt;
    else dz = 0;
    let speed = Math.hypot(dx, dz);
    const rearTireStop =
      Math.abs(z - 3.25) < 0.165 &&
      Math.abs(x) < 14.9 &&
      Math.abs(Math.abs(x - 2.75 * Math.round(x / 2.75)) - 0.76) < 0.36;
    step += dt * (3.5 + speed * 0.96);
    bob += (Math.min(speed * 0.49, 1) - bob) * smooth;
    if (carIndex < 0) head += (1.64 + floor() + (rearTireStop ? 0.084 : 0) - head) * smooth;
    camera.position.set(
      x + Math.sin(step) * 0.024 * bob * cs,
      head + Math.sin(step * 2) * 0.029 * bob,
      z - Math.sin(step) * 0.024 * bob * sn,
    );
    camera.rotation.set(
      pitch + Math.sin(step * 2 + 0.28) * 0.004 * bob,
      yaw + Math.sin(step) * 0.003 * bob,
      -Math.sin(step) * 0.009 * bob,
      'YXZ',
    );
  }
  let prior = 0,
    frame = 0,
    until = Infinity,
    oldPose = '';
  // Once auto exposure settles, stop GPU work until the visitor moves again.
  // Keep input polling active so that photographs and resizing never stall.

  function animate(t) {
    let dt = prior ? Math.min(0.09, (t - prior) / 1000) : 0.016;
    prior = t;
    move(dt);
    let pose = [revision, x, z, pitch, yaw, head, bob, quality, innerWidth, innerHeight]
      .map((n) => n.toFixed(5))
      .join('/');
    if (pose !== oldPose) {
      until = t + 2450;
      oldPose = pose;
    }
    const active=falling(t*.001,quality);
    const refresh=target!==captured && (t>=settle || shot);
    if(refresh){
      lighting.refresh();
      probe.refresh();
      captured=target;
      until=t+2450;
    }
    if (!active && t > until && !shot) {
      requestAnimationFrame(animate);
      return;
    }
    mirrors(carIndex,refresh);
    draw(dt, t / 1000);
    if (frame++ === 0) {
      $('cover').style.opacity = '0';
      $('cover').style.pointerEvents = 'none';
      setTimeout(() => ($('cover').hidden = true), 700);
      setTimeout(dismiss, 6500);
      console.log('Fuji ready', HDR, renderer.info.memory);
    }
    if (shot) {
      shot = false;
      canvas.toBlob((blob) => {
        if (!blob) return;
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'Fuji-Mart-' + Date.now() + '.png';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 8000);
      });
    }
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
}
start().catch((e) => {
  console.error(e);
  $('load').textContent = e.message;
});
