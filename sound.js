import {sampleDrop} from './drops.js'

// Dry close-up sound of water striking stone and a short rising bubble resonance.
function droplet(ctx,index){
 const rate=ctx.sampleRate
 const buf=ctx.createBuffer(1,Math.ceil(.24*rate),rate),a=buf.getChannelData(0)
 let smooth=0,last=0
 const f=[750,1140,930,1360,620,1020][index]
 for(let i=0;i<a.length;i++){
   const t=i/rate
   smooth+=.54*(Math.random()*2-1-smooth)
   last+=.096*(smooth-last)
   const contact=(smooth-last)*Math.exp(-58*t)*1.27
   const u=Math.max(0,t-.004)
   const bubble=Math.sin(2*Math.PI*f*u*(1+2.6*u))*Math.exp(-80*u)
   const tail=Math.sin(2*Math.PI*f*1.77*u)*Math.exp(-116*u)
   a[i]=(1-Math.exp(-2500*t))*contact+(.35*bubble+.13*tail)*(1-Math.exp(-1600*u))
 }
 return buf
}

export function impact(camera,source,time,dt){
 const dx=source.p.x-camera.position.x,dz=source.p.z-camera.position.z
 const d2=dx*dx+dz*dz
 if(d2>=64)return
 const {age}=sampleDrop(source,time)
 if(age<0||age>=dt)return
 const m=camera.matrixWorld.elements
 return {pan:(dx*m[0]+dz*m[8])/Math.sqrt(d2+1.4),
    gain:(source.kind==='porch'?.18:.47)*(1-d2/64)/(1+.22*d2)}
}

export function ambience(){
 const button=document.getElementById('audio')
 let ctx,master,ready=false,playing=false,requested=false,loading,bank
 function show(){
   const label=playing?(ready?'소리 끄기':'소리 준비 중'):'소리 켜기'
   button.title=label+' (M)'
   button.setAttribute('aria-label',label)
   button.setAttribute('aria-pressed',String(playing))
   button.classList.toggle('active',playing)
 }
 async function load(){
   const tracks=await Promise.all(['rain','lane'].map(async name=>{
     const path='assets/'+name+'.mp3'
     const reply=await fetch(window.inline?.[path]||path)
     if(!reply.ok)throw Error(path)
     return ctx.decodeAudioData(await reply.arrayBuffer())
   }))
   bank=Array.from({length:6},(_,i)=>droplet(ctx,i))
   tracks.forEach((buffer,i)=>{
     const src=ctx.createBufferSource(),gain=ctx.createGain()
     src.buffer=buffer
     src.loop=true
     gain.gain.value=i===0?1:.90
     src.connect(gain).connect(master)
     src.start()
   })
   ready=true
 }
 function fade(){
   if(!ctx)return
   master.gain.setTargetAtTime(playing&&ready&&!document.hidden?.77:0,ctx.currentTime,playing?.13:.025)
 }
 async function toggle(){
   requested=true
   playing=!playing
   show()
   if(!playing){fade();return}
   try{
     if(!ctx){
       ctx=new (window.AudioContext||window.webkitAudioContext)()
       master=ctx.createGain()
       master.gain.value=0
       master.connect(ctx.destination)
     }
     await ctx.resume()
     await (loading??=load())
     fade();show()
   }catch(error){
     console.warn('Audio',error)
     loading=null;playing=false;show()
     button.title='소리를 켤 수 없습니다. 다시 눌러 보세요.'
   }
 }
 button.onclick=toggle
 button.addEventListener('keydown',e=>{
    if(e.code==='Space'||e.code==='Enter')e.stopPropagation()
 })
 function first(e){
   if(!requested&&(e.target.closest?.('#view,#rain,#walk,.album')&&!button.contains(e.target)))toggle()
 }
 window.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')first(e)})
 window.addEventListener('pointerup',first)
 window.addEventListener('click',first)
 window.addEventListener('keydown',e=>{
   if(e.repeat||e.ctrlKey||e.altKey||e.metaKey)return
   if(e.code==='KeyM')toggle()
   else if(!requested&&/^(Key[WASD]|Arrow\w+|Space|Digit[1-6])$/.test(e.code))toggle()
 })
 document.addEventListener('visibilitychange',()=>{
   if(!ctx)return
   fade()
   if(document.hidden)ctx.suspend().catch(()=>{})
   else if(playing)ctx.resume().catch(()=>{playing=false;show()})
 })
 show()
 return (cam,sources,time,dt)=>{
    if(!playing||!ready||document.hidden||ctx.state!=='running')return
    for(const source of sources){
      const hit=impact(cam,source,time,dt)
      if(!hit)continue
      const note=ctx.createBufferSource(),pan=ctx.createStereoPanner(),level=ctx.createGain()
      note.buffer=bank[Math.floor(Math.random()*bank.length)]
      note.playbackRate.value=.92+Math.random()*.18
      pan.pan.value=hit.pan
      level.gain.value=hit.gain
      note.connect(level).connect(pan).connect(master)
      note.start()
    }
 }
}
