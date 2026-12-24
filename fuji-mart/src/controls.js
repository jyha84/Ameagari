const $=id=>document.getElementById(id);
const glyphs={
  clear:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  cloudy:'<path d="M7 18a4.6 4.6 0 0 1-.6-9.2A6.4 6.4 0 0 1 18.8 11 3.6 3.6 0 0 1 18 18Z"/>',
  wet:'<path d="M5 12a4.6 4.6 0 0 1 7-5M4 4l1 1m4-3v1M1.5 9h1M10 20a3.7 3.7 0 1 1 .2-7.4 4.9 4.9 0 0 1 9.4 1.5A3 3 0 0 1 19 20Z"/>',
  rain:'<path d="M6 14a4 4 0 0 1 0-8 6 6 0 0 1 11.5 2A3 3 0 0 1 19 14H6Zm2 3-1 2m6-2-2 4m7-4-1 2"/>',
  snow:'<path d="M12 2v20M3.34 7l17.32 10M3.34 17l17.32-10M9 4l3 3 3-3M9 20l3-3 3 3M4 10l3.5-.6L7 6m10 12-.5-3.5 3.5-.6M7 18l.5-3.5-3.5-.6M17 6l-.5 3.5 3.5.6"/>',
  fog:'<path d="M4 10a4 4 0 0 1 4-3 5 5 0 0 1 9.5 1q2.5 0 3.5 2M3 13h14M7 17h14M4 21h10"/>'
};
const modes={wet:'비 갠 뒤',clear:'맑음',cloudy:'구름',rain:'비',snow:'눈',fog:'안개'};
function icon(id){ return '<svg aria-hidden="true" viewBox="0 0 24 24">'+glyphs[id]+'</svg>'; }
const clock=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
export function weatherPanel(apply){
  let time=1080, mode='wet';
  const p=$('weatherPanel'), b=$('conditions'), bar=$('hour');
  function show(open){
    p.hidden=!open; b.setAttribute('aria-expanded', String(open));
    if(open) { $('help').hidden=true; $('tip').style.opacity=0; }
  }
  const update=()=>{
    $('current').textContent=clock(time);
    $('conditionLabel').innerHTML=icon(mode)+'<span>'+modes[mode]+'</span><b>'+clock(time)+'</b>';
    bar.value=time; bar.setAttribute('aria-valuetext',clock(time));
    $('skyMarker').style.left=(100*time/1430)+'%';
    for(const el of p.querySelectorAll('[data-mode]')) el.setAttribute('aria-pressed',String(el.dataset.mode===mode));
    for(const el of p.querySelectorAll('[data-hour]')) el.setAttribute('aria-pressed',String(+el.dataset.hour===time));
    apply(time,mode);
  };
  for(const [key,name] of Object.entries(modes)){
    const el=document.createElement('button');
    el.dataset.mode=key; el.innerHTML=icon(key)+name;
    el.onclick=()=>{mode=key; update();};
    $('skies').append(el);
  }
  for(const el of p.querySelectorAll('[data-hour]')) el.onclick=()=>{time=+el.dataset.hour; update();};
  bar.oninput=()=>{time=+bar.value;update();};
  b.onclick=()=>show(p.hidden);
  $('closeWeather').onclick=()=>{show(false);b.focus()};
  $('restoreWeather').onclick=()=>{time=1080;mode='wet';update()};
  addEventListener('pointerdown',e=>{if(!p.contains(e.target)&&!b.contains(e.target))show(false);});
  update();
  $('weather').hidden=false;
  return {toggle:()=>show(p.hidden), close:()=>show(false), open:()=>!p.hidden};
}
