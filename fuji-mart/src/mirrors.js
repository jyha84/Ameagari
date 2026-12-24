import * as T from 'three';

// The two cars are parked. A cached view for each lighting setup gives the correct
// rear seats, tinted back glass and scenery without six extra passes per frame.
export function createMirrors(scene, renderer, front, HDR) {
  const sets = new Map();
  function capture(kei) {
    const yaw = kei ? -0.022 : Math.PI + 0.027;
    const toWorld = (x, y, z) =>
      new T.Vector3(x, y, z)
        .applyAxisAngle(new T.Vector3(0, 1, 0), yaw)
        .add(new T.Vector3(kei ? -5.5 : 8.25, 0, 5.45));
    let result = [];
    for (let side of [0, -1, 1]) {
      const center = side === 0;
      const p = center
        ? toWorld(0, kei ? 1.572 : 1.269, kei ? 0.935 : 0.265)
        : toWorld(side * (kei ? 0.849 : 1.019), kei ? 1.117 : 1.041, kei ? 0.988 : 0.613);
      const w = center ? 0.209 : 0.185,
        h = center ? 0.058 : 0.102;
      const eye = new T.PerspectiveCamera(center ? 15 : 31, w / h, 0.055, 6000);
      eye.position.copy(p);
      eye.rotation.set(center ? -0.08 : -0.138, yaw - side * 0.183, 0, 'YXZ');
      const target = new T.WebGLRenderTarget(center ? 384 : 192, 108, {
        type: HDR ? T.HalfFloatType : T.UnsignedByteType,
      });
      renderer.setRenderTarget(target);
      renderer.render(scene, eye);
      target.texture.repeat.x = -1;
      target.texture.offset.x = 1;
      const m = new T.Mesh(
        new T.PlaneGeometry(w, h),
        new T.MeshBasicMaterial({ map: target.texture, color: 0xb5bbc3 }),
      );
      m.position.copy(p);
      m.rotation.y = yaw + Math.PI;
      m.userData.buffer=target;
      result.push(m);
    }
    return result;
  }
  let last = -2;
  return (index,refresh=false) => {
    if(refresh){
      for(const set of sets.values()) for(const obj of set){
        scene.remove(obj); obj.geometry.dispose(); obj.material.dispose(); obj.userData.buffer.dispose();
      }
      sets.clear();last=-2;
    }
    if (index === last) return;
    last = index;
    for (let set of sets.values()) for (let obj of set) obj.visible = false;
    if (index !== 1 && index !== 3) return;
    if (!sets.has(index)) {
      const prev = renderer.getRenderTarget(),
        vis = front?.visible;
      if (front) front.visible = false;
      try {
        const meshes = capture(index === 1);
        sets.set(index, meshes);
        scene.add(...meshes);
      } finally {
        renderer.setRenderTarget(prev);
        if (front) front.visible = vis;
      }
    }
    for (let obj of sets.get(index)) obj.visible = true;
  };
}
