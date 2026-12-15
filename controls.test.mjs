import {controls} from './camera.js'
import * as T from 'three'
import {center} from './world.js'
import assert from 'node:assert/strict'
let targets={}, events={}
globalThis.document={body:{classList:{add(){},remove(){}}},getElementById(k){return targets[k]??={classList:{toggle(){}}}}}
globalThis.window={addEventListener(k,f){events[k]=f}}
for(let fps of [8,30,60,120]){
 const cam=new T.PerspectiveCamera()
 const update=controls(cam,{})
 targets.walk.onclick()
 let closest=20
 for(let i=0;i<fps*45;i++){
   update(1/fps,i/fps)
   const {x,z}=cam.position,d=-z
   if(Math.abs(d-22)<1.76)closest=Math.min(closest,center(22)+.62-x-.9)
   assert.ok(Math.abs(x-center(d))<1.8)
 }
 assert.ok(-cam.position.z>=50)
 assert.ok(closest>.21)
 console.log(fps,'fps simulated. End position',-cam.position.z,'minimum side clearance',closest)
}

// A ring can only start on the exact frame in which its bead reaches the pool.
import {sampleDrop,fallTime,poolMap} from './drops.js'
for(const [kind,y,floor] of [['porch',2.62,.14],['eave',2.31,0],['wire',5.58,0]]){
 const source={kind,p:new T.Vector3(1,y,-3),period:3.5,offset:.117}
 const t=fallTime(y-floor)-source.offset
 const before=sampleDrop(source,t-.001),hit=sampleDrop(source,t),after=sampleDrop(source,t+.001)
 assert.ok(before.y>floor&&before.age<0)
 assert.ok(Math.abs(hit.y-floor)<1e-10&&Math.abs(hit.age)<1e-10)
 assert.ok(after.y===floor&&after.age>0)
 assert.ok(Math.abs(sampleDrop(source,t+source.period).age)<1e-9)
 const tex=poolMap([source])
 assert.equal(tex.image.data[49*32*384+5*32],kind==='porch'?0:255)
 assert.equal(tex.image.data[0],0)
}
console.log('Drop timing, repeatability and pool placement passed.')

import {impact} from './sound.js'
{
 const cam=new T.PerspectiveCamera(),drop={kind:'eave',p:new T.Vector3(1,2.45,-1),period:3.7,offset:0}
 const t=fallTime(drop.p.y),dt=.016
 const hit=impact(cam,drop,t+.004,dt)
 assert.ok(hit.pan>0&&hit.gain>0)
 assert.equal(impact(cam,drop,t-.001,dt),undefined)
 assert.equal(impact(cam,drop,t+.020,dt),undefined)
 cam.rotation.y=Math.PI;cam.updateMatrixWorld()
 assert.ok(impact(cam,drop,t+.004,dt).pan<0)
 cam.position.z=4
 assert.ok(impact(cam,drop,t+.004,dt).gain<hit.gain)
 cam.position.z=12
 assert.equal(impact(cam,drop,t+.004,dt),undefined)
 console.log('Spatial audio timing, direction and attenuation passed.')
}

// The Euljiro walk shares input bindings, but the tables narrow its path.
import {controls as seoulControls} from './euljiro/camera.js'
import {center as alleyCenter} from './euljiro/world.js'
for(const fps of [8,30,60,120]){
 const camera=new T.PerspectiveCamera()
 const move=seoulControls(camera,{})
 targets.walk.onclick()
 for(let i=0;i<fps*45;i++){
   move(1/fps,i/fps)
   const {x,z}=camera.position
   assert.ok(Math.abs(x-alleyCenter(-z))<1.18)
 }
 assert.ok(-camera.position.z>=50)
 targets.rain.onclick()
 move(1/fps,46)
 assert.ok(Math.abs(camera.position.z+2.28)<.01)
}
console.log('Euljiro walk and street dining viewpoint passed.')
