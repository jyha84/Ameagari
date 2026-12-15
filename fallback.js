// These are views captured from this program on a WebGL 2 browser.
export function gallery(error){
 console.warn(error)
 const $=id=>document.getElementById(id)
 $('loader').style.display='none'
 const layer=document.createElement('div')
 layer.className='album'
 layer.innerHTML='<img alt="비 갠 골목의 렌더 화면"><video muted playsinline loop hidden aria-label="처마에서 물방울이 떨어지는 장면"></video><div class="title"><b>雨あがり</b><small>AFTER THE RAIN</small></div><section><nav><button aria-label="이전 장면">←</button><span></span><button aria-label="다음 장면">→</button></nav><p>지금은 스크린샷으로 보는 중입니다.<br>직접 걸으려면 WebGL 2와 그래픽 가속을 켠 브라우저에서 열어 주세요.</p></section>'
 const speaker=$('audio')
 document.body.replaceChildren(layer)
 const names=['골목 입구','자전거 옆','헤드라이트','돌아본 길','가로등 아래','처마 아래']
 const movie=layer.querySelector('video')
 movie.muted=true
 let i=0
 const show=n=>{
   i=(n+names.length)%names.length
   const url='assets/view'+(i+1)+'.jpg'
   layer.querySelector('img').src=window.inline?.[url]||url
   movie.pause();movie.hidden=true
   const label=layer.querySelector('p').firstChild
   label.textContent='지금은 스크린샷으로 보는 중입니다.'
   if(i===5){
     const url='assets/ripples.mp4'
     if(!movie.src)movie.src=window.inline?.[url]||url
     movie.play().then(()=>{
       if(i===5){movie.hidden=false;label.textContent='지금은 녹화 영상으로 보는 중입니다.'}
     }).catch(()=>{})
   }
   layer.querySelector('span').textContent='0'+(i+1)+'　'+names[i]
 }
 const [left,right]=layer.querySelectorAll('button')
 left.onclick=()=>show(i-1);right.onclick=()=>show(i+1)
 window.addEventListener('keydown',e=>{
  if(e.code==='ArrowLeft')show(i-1)
  if(e.code==='ArrowRight')show(i+1)
  if(e.key>='1'&&e.key<='6')show(Number(e.key)-1)
 })
 layer.append(speaker)
 show(0)
}
