import * as T from 'three';
export function optics(renderer, scene, camera, road, HDR) {
  const type = HDR ? T.HalfFloatType : T.UnsignedByteType;
  const target = new T.WebGLRenderTarget(1, 1, { type });
  target.depthTexture = new T.DepthTexture(1, 1, T.UnsignedIntType);
  const glare = new T.WebGLRenderTarget(1, 1, {
    type,
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: T.LinearMipMapLinearFilter,
  });
  const metering = () => new T.WebGLRenderTarget(1, 1, { type, depthBuffer: false });
  let prior = metering(),
    now = metering();
  const post = new T.Scene(),
    lens = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const plane = new T.Mesh(new T.PlaneGeometry(2, 2));
  post.add(plane);
  const uniforms = {
    depthTex: { value: target.depthTexture },
    src: { value: target.texture },
    glow: { value: glare.texture },
    last: { value: prior.texture },
    delta: { value: 0.016 },
    pixel: { value: new T.Vector2() },
    t: { value: 0 },
  };
  const shader = (body) =>
    new T.ShaderMaterial({
      uniforms,
      depthWrite: false,
      depthTest: false,
      vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:
        `varying vec2 v;
   uniform sampler2D src,glow,last,depthTex;
   uniform vec2 pixel;
   uniform float t,delta;
   float luma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
   ` + body,
    });
  // Alpha carries log luminance. The downsample pyramid doubles as the light meter.
  const extract = shader(`
 void main(){
    vec3 c=vec3(0.);
    for(int i=-1;i<2;i++) for(int j=-1;j<2;j++) c+=texture2D(src,v+pixel*vec2(i,j)).rgb/9.;
    float l=luma(c);
    gl_FragColor=vec4(c*smoothstep(.42,1.55,l),clamp((log2(l+.009)+7.)*.1,0.,1.));
 }`);
  const meter = shader(`
 void main(){
    float avg=textureLod(glow,vec2(.5),11.).a;
    float center=textureLod(glow,vec2(.5),5.).a;
    float lv=mix(avg,center,.41)*10.-7.;
    float goal=clamp(.98*exp2(( -2.8-lv)*.33),.54,1.55);
    float p=texture2D(last,vec2(.5)).x*2.;
    float factor=p<.01?1.:1.-exp(-delta*(p>goal?2.7:1.3));
    gl_FragColor=vec4(.5*mix(p,goal,factor),0.,0.,1.);
 }`);
  const film = shader(`
 // Opposing depth samples cancel the slope of continuous walls and floors.
 float eyeZ(vec2 p){
   float depth=texture2D(depthTex,p).x;
   return .055/max(.000009167,1.-depth*.9999908333);
 }
 float horizon(float z,float neighbor,float radius){
   float d=z-neighbor;
   return clamp(d/(radius*.91+.002),-1.,1.)*(1.-smoothstep(.16,.58,abs(d)));
 }
 float contact(vec2 p){
   float z=eyeZ(p);
   if(z>42.)return 1.;
   float occ=0.;
   vec2 ray=vec2(.78,.626);
   for(int j=0;j<6;j++){
     float r=.023+float(j)*.039;
     vec2 ofs=ray*pixel*min(32.,max(1.4,r/(pixel.y*z)));
     float v=horizon(z,eyeZ(p+ofs),r)+horizon(z,eyeZ(p-ofs),r);
     occ+=clamp(v-.075,0.,1.);
     ray=mat2(.3827,.9239,-.9239,.3827)*ray;
   }
   return 1.-.087*occ*(1.-smoothstep(23.,42.,z));
 }
 vec3 tone(vec3 c){
    c=max(c-.006,0.);
    vec3 y=c*(2.17*c+.23)/(c*(2.12*c+1.04)+.185);
    y=mix(vec3(luma(y)),y,1.11);
    return pow(clamp(y,0.,1.),vec3(.45455));
 }
 vec3 bloom(vec2 p,float level){
    vec2 d=exp2(level)*pixel*1.8;
    return .25*(textureLod(glow,p+d,level).rgb+textureLod(glow,p-d,level).rgb+
    textureLod(glow,p+vec2(d.x,-d.y),level).rgb+textureLod(glow,p+vec2(-d.x,d.y),level).rgb);
 }
 void main(){
    vec2 q=v-.5;float r=dot(q,q);
    vec2 p=.5+q*(.985-.052*r);
    vec2 halfpx=pixel*.55;
    vec3 c=texture2D(src,p).rgb;
    vec3 a=texture2D(src,p+halfpx).rgb,b=texture2D(src,p-halfpx).rgb;
    vec3 d=texture2D(src,p+vec2(halfpx.x,-halfpx.y)).rgb,e=texture2D(src,p+vec2(-halfpx.x,halfpx.y)).rgb;
    vec3 aa=(a+b+d+e)*.25;
    c=mix(c,aa,.24+.34*smoothstep(.08,.55,abs(luma(c-aa))));
    c.r=mix(c.r,texture2D(src,p+q*r*.0022).r,.39);
    c.b=mix(c.b,texture2D(src,p-q*r*.0022).b,.39);
    vec3 halo=bloom(p,0.)*.105+bloom(p,1.6)*.116+bloom(p,3.2)*.094+bloom(p,4.6)*.075;
    float exposure=texture2D(last,vec2(.5)).x*2.;
    vec3 outColor=tone((c*contact(p)+halo)*exposure*(1.04-.74*r));
    float noise=fract(52.982*fract(dot(gl_FragCoord.xy+fract(t)*17.,vec2(.06711056,.00583715))))-.5;
    gl_FragColor=vec4(outColor+noise*.025,1.);
 }`);
  function renderTo(pass, out) {
    plane.material = pass;
    renderer.setRenderTarget(out);
    renderer.render(post, lens);
  }
  function resize(w, h, scale) {
    renderer.setSize(w, h, false);
    target.setSize(w, h);
    uniforms.pixel.value.set(1 / w, 1 / h);
    glare.setSize(Math.ceil(w / 3), Math.ceil(h / 3));
    const mirror = road.getRenderTarget();
    mirror.texture.type = type;
    mirror.setSize(Math.floor(w * scale), Math.floor(h * scale));
  }
  function draw(dt, time) {
    uniforms.t.value = time;
    uniforms.delta.value = dt;
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderTo(extract, glare);
    uniforms.last.value = prior.texture;
    renderTo(meter, now);
    uniforms.last.value = now.texture;
    renderTo(film, null);
    [prior, now] = [now, prior];
  }
  return { resize, draw };
}
