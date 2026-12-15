export function gallery(error){
 console.warn(error)
 const layer=document.createElement('div')
 layer.className='album'
 layer.innerHTML='<img src="euljiro/preview.jpg" alt="을지로 골목 렌더 화면"><div class="title"><b>을지로</b><small> EULJIRO · SEOUL</small></div><section><p>지금은 미리보기입니다.<br>직접 걸으려면 WebGL 2와 그래픽 가속이 켜진 브라우저에서 열어 주세요.</p></section>'
 layer.append(document.getElementById('audio'))
 document.body.replaceChildren(layer)
}
