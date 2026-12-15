import * as T from 'three'
import {center,vec} from './world.js'
export function controls(cam,canvas){
 let manual=0
 let x=0,d=0,yaw=-.08,pitch=.038,speed=0,stride=0,moveX=0,moveY=0,auto=false,hand=true,roll=0
 const pressed=new Set(),$=s=>document.getElementById(s),joystick=$('stick')
 const change=()=>{document.body.classList.add('go')}
 const walk=v=>{auto=v;$('walk').classList.toggle('active',v);$('walk').ariaPressed=v}
 const place=(z,b,angle,tilt)=>{d=z;x=center(z)+b;yaw=angle;pitch=tilt;speed=0;walk(false)}
 const presets=[[0,-.43,-.139,.077],[8,-.9,-.65,-.06],[16,-.4,-.32,-.09],[27,.18,2.89,.06],[3,.32,.32,.57],[5.12,.07,-.74,-.296]]
 const jump=i=>{place(...presets[i]);change()}
 jump(0);document.body.classList.remove('go')
 $('walk').onclick=()=>{walk(!auto);change()}
 $('home').onclick=()=>jump(0)
 $('rain').onclick=()=>jump(5)
 $('full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>{})}
 $('hide').onclick=()=>{document.body.classList.toggle('hidden');change()}
 $('bob').onclick=()=>{hand=!hand;$('bob').classList.toggle('active',hand)}
 let look=null,motion=null,px,py,pad,origin
 canvas.onpointerdown=e=>{
  change()
  origin=[e.clientX,e.clientY]
  canvas.setPointerCapture(e.pointerId)
  if(e.pointerType!=='mouse'&&e.clientX<innerWidth*.42){
   motion=e.pointerId;walk(false);pad=[e.clientX,e.clientY]
   joystick.style.cssText='display:block;left:'+pad[0]+'px;top:'+pad[1]+'px'
  }else{look=e.pointerId;px=e.clientX;py=e.clientY}
 }
 canvas.onpointermove=e=>{
  if(e.pointerId===motion){
   let a=(e.clientX-pad[0])/45,b=(pad[1]-e.clientY)/45,r=Math.max(1,Math.hypot(a,b))
   moveX=a/r;moveY=b/r;joystick.firstChild.style.transform='translate('+moveX*32+'px,'+(-moveY*32)+'px)'
  }else if(e.pointerId===look){
   manual=performance.now();yaw-=(e.clientX-px)*.0031;pitch-=(e.clientY-py)*.0031;px=e.clientX;py=e.clientY
  }
 }
 canvas.onpointerup=e=>{
  if(origin&&document.body.classList.contains('hidden')&&Math.hypot(e.clientX-origin[0],e.clientY-origin[1])<5)document.body.classList.remove('hidden')
 }
 canvas.onlostpointercapture=e=>{if(e.pointerId===look)look=null;if(e.pointerId===motion){motion=null;moveX=moveY=0;joystick.style.display='none'}}
 window.addEventListener('keydown',e=>{
   if(e.target.tagName==='BUTTON')e.target.blur()
   if(e.repeat)return
   const k=e.code;pressed.add(k);change()
   if(k==='Space'){e.preventDefault();walk(!auto)}
   if(k==='KeyH')$('hide').click()
   if(k==='KeyB')$('bob').click()
   if(k==='KeyF')$('full').click()
   if(k==='KeyR')jump(0)
   if(/^Digit[1-6]/.test(k))jump(+k[5]-1)
   if(['KeyW','KeyA','KeyS','KeyD'].includes(k))walk(false)
 })
 window.addEventListener('blur',()=>pressed.clear())
 const key=k=>+pressed.has(k)
 return (dt,time)=>{
  const old=[x,d,yaw,pitch,speed]
  yaw+=(key('ArrowLeft')-key('ArrowRight'))*dt*1.35
  pitch=T.MathUtils.clamp(pitch+(key('ArrowUp')-key('ArrowDown'))*dt,-1.32,1.38)
  let mx=key('KeyD')-key('KeyA')+moveX,my=key('KeyW')-key('KeyS')+moveY
  const len=Math.max(1,Math.hypot(mx,my)),pace=key('ShiftLeft')?2.35:1.37
  let dx=(mx*Math.cos(yaw)-my*Math.sin(yaw))*pace/len,dd=(my*Math.cos(yaw)+mx*Math.sin(yaw))*pace/len
  if(auto){
    if(performance.now()-manual>3000&&!key('ArrowLeft')&&!key('ArrowRight')){
      const delta=-Math.atan2(center(d+8)-x,8)-yaw
      yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*.97))
      pitch+=(.036-pitch)*(1-Math.exp(-dt*.57))
    }
    dd=1.23
    const target=center(d+1.4)-.91*Math.exp(-(((d-22)/5)**4))
    dx=T.MathUtils.clamp((target-x)*1.1,-1.2,1.2)
    if(d>50)walk(false)
  }
  const ax=center(22)+.62
  let u=x+dx*dt,z=T.MathUtils.clamp(d+dd*dt,-9,51)
  if(Math.abs(u-ax)<1.16&&Math.abs(z-22)<1.99){
    if(Math.abs(d-22)>=1.99)z=d;else u=x
  }
  d=z;x=T.MathUtils.clamp(u,center(z)-1.72,center(z)+1.72)
  speed+=((Math.hypot(x-old[0],d-old[1])/(dt||1))-speed)*(1-Math.exp(-dt*9))
  stride+=speed*dt*4.67
  const k=hand*Math.min(speed*.86,1)
  roll+=(k*.006*Math.sin(stride)-roll)*(1-Math.exp(-dt*10))
  cam.position.set(x+k*.021*Math.sin(stride),1.566+k*.022*Math.sin(2*stride)-.015*k,-d)
  cam.rotation.set(pitch+.004*k*Math.cos(stride*2+.36),yaw+.004*k*Math.cos(stride),roll,'YXZ')
  return speed>.002||old[2]!==yaw||old[3]!==pitch
 }
}
