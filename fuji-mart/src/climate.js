import * as T from 'three';

// Linear-light daylight, twilight and night weights shared by every pass.
const scalar = (value=0) => ({ value });
export const air = {
  daylight: scalar(), night: scalar(), clouds: scalar(), mistiness: scalar(),
  rain: scalar(), snowing: scalar(), moisture: scalar(1), elapsed: scalar(),
  sunDir: {value:new T.Vector3(-.963,.015,-.36).normalize()},
  ambientRoad: {value:new T.Vector3(.21,.28,.5)},
  airColor: {value:new T.Color(0x998cab)}
};
export const atmosphereGLSL = `
 uniform float daylight,night,clouds,mistiness,rain,snowing,moisture,elapsed;
 uniform vec3 sunDir,ambientRoad,airColor;
`;
const presets = {
  clear: [0,0,0], cloudy:[.76,.06,.12], wet:[0,0,1],
  rain:[.94,.28,1], snow:[.84,.34,.56], fog:[.62,.86,.77]
};
export function conditions(scene,lights) {
  const {sky,rim} = lights;
  const twilight = new T.Color(0x998cab), noon=new T.Color(0xbcd9f9), midnight=new T.Color(0x1d2c4a);
  const lamps = [], distant = [];
  scene.traverse(obj=>{
    if(obj.isSprite) lamps.push([obj.material,obj.material.opacity]);
    if(obj.userData.ridge) distant.push(obj.material);
  });
  return (minutes,mode)=>{
    const [cloud, fog, wet] = presets[mode];
    const phase=(minutes/60-6)*Math.PI/12;
    const altitude=Math.sin(phase), east=Math.cos(phase);
    const day=T.MathUtils.smoothstep(altitude,0,.42);
    const night=T.MathUtils.smoothstep(-altitude,0,.33);
    const dusk=1-day-night;
    air.sunDir.value.set(east*.963,.015+altitude*.94,-.36-.28*altitude).normalize();
    air.daylight.value=day; air.night.value=night; air.clouds.value=cloud;
    air.moisture.value=wet; air.rain.value=+(mode==='rain');
    air.snowing.value=+(mode==='snow'); air.mistiness.value=fog;
    scene.fog.color.copy(twilight).lerp(noon,day).lerp(midnight,night);
    scene.fog.color.lerp(new T.Color(.28,.33,.41).multiplyScalar(1+.75*day-.86*night),cloud*.92);
    scene.fog.density=.00545+.041*fog+.0018*cloud;
    air.airColor.value.copy(scene.fog.color);
    sky.color.set(0xa1c6ff).lerp(new T.Color(0xddecff),day).lerp(new T.Color(0x709aff),night);
    sky.groundColor.set(0x534451).lerp(new T.Color(0xb1a799),day);
    sky.intensity=1.35*dusk+(.42+.28*cloud)*night+(3.9-.45*cloud)*day;
    rim.color.set(0xffb089).lerp(new T.Color(0xfff0d9),day).lerp(new T.Color(0xa3bdff),night);
    rim.intensity=(1.21*dusk+day*(2.2+2.8*altitude)+.32*night)*(1-.93*cloud);
    rim.position.copy(air.sunDir.value).multiplyScalar(14);
    rim.position.y=Math.max(3,6*dusk+13*altitude);
    rim.position.z+=day*7;
    scene.environmentIntensity=.42-.13*night+.13*day;
    air.ambientRoad.value.set(.21,.28,.5).multiplyScalar(dusk)
      .addScaledVector(new T.Vector3(1.58,1.72,1.92),day*(1-.45*cloud))
      .addScaledVector(new T.Vector3(.021,.036,.075),night);
    for(const [m,p] of lamps) m.opacity=p*(1-.72*day)*(1+fog*.38);
    for(const m of distant) m.color.setScalar(1+.95*day-.86*night).lerp(scene.fog.color.clone().multiplyScalar(6),Math.min(1,fog*2.7));
  };
}

// World-space precipitation. Each instance is a short tapered streak or a soft
// flake. Wrap around the observer, but never draw inside the shop or a cabin.
export function precipitation(scene,camera) {
  const g=new T.InstancedBufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0, 1,-1,0, -1,1,0, 1,1,0],3));
  g.setIndex([0,1,2,2,1,3]);
  let n=9300, s=52;
  g.setAttribute('seed',new T.InstancedBufferAttribute(Float32Array.from({length:n*4},()=>((s=Math.imul(s,1664525)+1013904223>>>0)>>>8)/16777216),4));
  const origin={value:camera.position};
  const mat=new T.ShaderMaterial({
    uniforms:{...air,origin},transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:atmosphereGLSL+`
      attribute vec4 seed;
      uniform vec3 origin;
      varying vec2 coord; varying float alpha;
      void main(){
        float t=elapsed;
        vec3 p=seed.xyz*vec3(38.,12.,38.);
        p.y=mod(p.y-t*mix(.63+seed.w*.8,9.+seed.w*4.,rain),12.);
        p.x+=t*mix(.43,1.25,rain)+snowing*.52*sin(1.9*t+seed.y*20.);
        p.z+=snowing*.29*cos(t+seed.w*20.);
        p.xz=mod(p.xz-origin.xz+19.,38.)-19.+origin.xz;
        bool covered=(abs(p.x)<10.7 && p.z<1.6 && p.z> -10. && p.y<4.5) ||
          (abs(p.x+5.5)<.78 && abs(p.z-5.45)<1.76 && p.y<1.8) ||
          (abs(p.x-8.25)<.94 && abs(p.z-5.45)<2.35 && p.y<1.48);
        vec4 view=viewMatrix*vec4(p,1.);
        float dist=length(p-origin);
        float r=mix(.006+.017*seed.w,.003+.003*seed.w,rain)+dist*.00038;
        coord=position.xy;
        view.xy+=coord*r;
        view.xyz+=mat3(viewMatrix)*vec3(-.13,1.,0.)*coord.y*rain*(.044+.118*seed.w);
        alpha=(covered?0.:1.)*smoothstep(.45,1.7,dist)*(1.-smoothstep(12.,19.,dist))*
          (.44+.56*seed.w)*mix(.84,.28,rain);
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:atmosphereGLSL+`
      varying vec2 coord; varying float alpha;
      void main(){
        float fall=1.-smoothstep(.04,1.,dot(coord,coord));
        gl_FragColor=vec4(vec3(.71,.82,1.)*(1.+daylight*.72-night*.37),fall*alpha);
      }`
  });
  const drops=new T.Mesh(g,mat);
  drops.visible=false; drops.frustumCulled=false; drops.renderOrder=30;
  scene.add(drops);
  return (time,q)=>{
    air.elapsed.value=time;
    drops.visible=air.rain.value+air.snowing.value>0;
    g.instanceCount=Math.round(n*[.43,.62,.81,1][q]);
    return drops.visible;
  };
}
