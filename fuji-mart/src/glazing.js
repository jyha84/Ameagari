import * as T from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';

// A second planar camera reflects traffic and the opposite skyline.
// The two mirror cameras never call each other.
export function glazing(scene, road) {
  const glass = new Reflector(new T.PlaneGeometry(17.31, 2.82), {
    textureWidth: 512,
    textureHeight: 288,
    multisample: 0,
    shader: {
      name: 'Fresnel reflection on storefront',
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
      vertexShader: `
     uniform mat4 textureMatrix;
     varying vec4 proj;
     varying vec3 toEye;
     void main(){
       vec4 world=modelMatrix*vec4(position,1.);
       proj=textureMatrix*vec4(position,1.);
       toEye=cameraPosition-world.xyz;
       gl_Position=projectionMatrix*viewMatrix*world;
     }`,
      fragmentShader: `
     uniform sampler2D tDiffuse;
     varying vec3 toEye;
     varying vec4 proj;
     void main(){
       vec3 ray=normalize(toEye);
       vec2 uv=proj.xy/proj.w;
       vec3 reflection=texture2D(tDiffuse,uv).rgb;
       float fresnel=.106+.58*pow(1.-abs(ray.z),3.);
       float mask=1.-smoothstep(.058,.36,ray.y);
       gl_FragColor=vec4(reflection*vec3(.89,1.,1.13),mask*fresnel);
     }`,
    },
  });
  glass.position.set(0, 1.86, 0.122);
  glass.material.transparent = true;
  glass.material.depthWrite = false;
  glass.renderOrder = 12;
  const update = glass.onBeforeRender;
  glass.onBeforeRender = function (renderer, world, eye) {
    if (eye === road.camera) return;
    const save = road.visible;
    road.visible = false;
    update.call(glass, renderer, world, eye);
    road.visible = save;
  };
  scene.add(glass);
  return glass;
}
