import {weatherPanel} from './controls.js';
import {panoramas} from './panoramas.js';
// When WebGL 2 is unavailable, present actual frame captures from the same build.
import wide from '../views/0.webp';
import van from '../views/1.webp';
import counter from '../views/2.webp';
import entrance from '../views/3.webp';
import street from '../views/4.webp';
import kei from '../views/5.webp';
import driver from '../views/6.webp';
import sedan from '../views/7.webp';
import driver2 from '../views/8.webp';
import rear from '../views/9.webp';
export function gallery() {
  const photos = [wide, van, counter, entrance, street, kei, driver, sedan, driver2, rear];
  const names = [
    '도로 건너편',
    '주차장 왼쪽',
    '계산대 쪽',
    '유리 출입구',
    '횡단보도',
    '경차 앞유리',
    '경차 운전석',
    '세단 앞유리',
    '세단 운전석',
    '세단 뒷유리',
  ];
  const $ = (id) => document.getElementById(id);
  for (let id of ['world', 'pad', 'cover', 'tip', 'info']) $(id).hidden = true;
  let i = 0, panorama = wide;
  const photo = new Image();
  photo.style.cssText = 'display:block;width:100vw;height:100dvh;object-fit:contain;touch-action:none';
  document.body.prepend(photo);
  const note = document.createElement('div');
  note.style.cssText =
    'position:fixed;bottom:76px;left:16px;max-width:calc(100% - 32px);padding:10px 14px;background:#091426ab;border:1px solid #fff3;border-radius:12px;font-size:13px;line-height:1.65;color:#fffd;pointer-events:none';
  document.body.append(note);
  function show(j) {
    i = (j + photos.length) % photos.length;
    $('car').setAttribute('aria-pressed', String(i >= 5));
    photo.src = i===0 ? panorama : photos[i];
    $('weather').hidden = i!==0;
    if(i!==0)panel.close();
    photo.alt = names[i];
    note.innerHTML =
      '<b>사진 보기　' +
      (i + 1) +
      ' / ' +
      photos.length +
      '　·　' +
      names[i] +
      '</b><br>직접 걸으려면 WebGL 2와 하드웨어 가속을 켜 주세요.';
  }
  document.querySelector('.dial').hidden=true;
  document.querySelector('.timeRow label').textContent='전경 사진 · 시각';
  document.querySelector('.timeRow').style.marginBottom='10px';
  const panel=weatherPanel((time,mode)=>{
    panorama=panoramas[mode+time/60] || wide;
    show(0);
  });
  $('car').onclick = () => show(i < 5 ? 5 : i + 1);
  const prev = $('place').cloneNode(true);
  prev.id = 'prev';
  prev.setAttribute('aria-label', '이전 사진');
  prev.title = '이전 사진';
  prev.textContent = '←';
  $('place').before(prev);
  prev.onclick = () => show(i - 1);
  $('place').textContent = '→';
  $('place').title = '다음 사진';
  $('place').setAttribute('aria-label', '다음 사진');
  $('place').onclick = () => show(i + 1);
  $('photo').onclick = () => {
    const a = document.createElement('a');
    a.href = photo.src;
    a.download = 'Fuji-Mart-' + (i + 1) + '.webp';
    a.click();
  };
  if (!document.fullscreenEnabled) $('screen').hidden = true;
  $('screen').onclick = () =>
    document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
  let start = 0;
  photo.onpointerdown = (e) => {
    start = e.clientX;
    photo.setPointerCapture(e.pointerId);
  };
  photo.ondragstart = () => false;
  photo.onpointerup = (e) => show(i + (e.clientX - start > 35 ? -1 : 1));
  window.addEventListener('keydown', (e) => {
    if(e.code==='KeyT'){if(i) show(0);panel.toggle();return;}
    if(panel.open()){if(e.code==='Escape')panel.close();return;}
    if (['KeyV', 'ArrowRight', 'KeyD'].includes(e.code)) show(i + 1);
    if (['ArrowLeft', 'KeyA'].includes(e.code)) show(i - 1);
    if (e.code === 'KeyC') $('car').click();
    if (e.code === 'KeyR' || e.code === 'Escape') show(0);
    if (e.code === 'KeyP') $('photo').click();
    if (e.code === 'KeyF') $('screen').click();
  });
}
