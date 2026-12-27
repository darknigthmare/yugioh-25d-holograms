import * as T from 'three';

// In a second, smaller buffer paint only the part of the quays above
// the waterline. The clear pixels are transparent, so the existing sky,
// lighting and foam still work where there is nothing to reflect.
export function reflectCamera(mirror,source,height,vp){
  source.updateMatrixWorld();
  const eye=source.position;
  if(!Number.isFinite(height)||eye.y<=height+.06)return false;
  mirror.position.set(eye.x,2*height-eye.y,eye.z);
  const ahead=source.getWorldDirection(new T.Vector3());
  ahead.y*=-1;
  mirror.up.set(0,1,0).applyQuaternion(source.quaternion);
  mirror.up.y*=-1;
  mirror.lookAt(ahead.add(mirror.position));
  mirror.near=source.near;
  mirror.far=source.far;
  mirror.layers.mask=source.layers.mask;
  mirror.updateMatrixWorld();
  const p=mirror.projectionMatrix.copy(source.projectionMatrix);
  vp.multiplyMatrices(p,mirror.matrixWorldInverse);
  // Replace only the near clipping plane. A point on the water remains at
  // precisely the same projected XY as in the reflection sampler.
  const plane=new T.Plane(new T.Vector3(0,1,0),-height).applyMatrix4(mirror.matrixWorldInverse);
  const clip=new T.Vector4(...plane.normal.toArray(),plane.constant);
  const far=new T.Vector4(Math.sign(clip.x)||1,Math.sign(clip.y)||1,1,1).applyMatrix4(source.projectionMatrixInverse);
  const span=clip.dot(far);
  if(span<.001)return false;
  clip.multiplyScalar(2/span);
  const e=p.elements;
  e[2]=clip.x-e[3]; e[6]=clip.y-e[7]; e[10]=clip.z-e[11]; e[14]=clip.w-e[15];
  mirror.projectionMatrixInverse.copy(p).invert();
  return true;
}

export const reflectionUniforms=()=>({
  reflectedScene:{value:null},reflectedProjection:{value:new T.Matrix4()},reflectedAmount:{value:0}
});
export const reflectionShader=/* glsl */`
  uniform sampler2D reflectedScene;
  uniform mat4 reflectedProjection;
  uniform float reflectedAmount;
  vec3 quayReflection(vec3 under,vec3 point,vec2 drift,float falloff){
    if(reflectedAmount<.001)return under;
    vec4 projected=reflectedProjection*vec4(point,1.);
    vec2 sampleUv=projected.xy/max(.01,projected.w)*.5+.5;
    float shine=clamp(falloff,.0,1.);
    sampleUv+=drift*vec2(.079,.24)*(.72+shine);
    vec2 edge=min(sampleUv,1.-sampleUv);
    float amount=reflectedAmount*smoothstep(.0,.04,min(edge.x,edge.y))*(.44+.45*shine);
    vec4 c=texture2D(reflectedScene,sampleUv);
    // Keep dark bands under the hull, warm cabin light and blue skylights.
    vec3 surface=sqrt(max(c.rgb,vec3(0.)))*vec3(.69,.78,.85);
    return mix(under,surface,amount*c.a);
  }
`;

export function bayReflection(scene,renderer,water,excluded,ultra=false){
  const camera=new T.PerspectiveCamera();
  let u=water.material.uniforms;
  const color=new T.Color(),dimensions=new T.Vector2();
  const metrics={calls:0,triangles:0,width:0,height:0,shadows:false};
  let target;
  // The bay and the pavement share one target. Disengage the previous
  // sampler before binding that texture as a framebuffer again.
  function paint(source,enabled,street=null){
    u.reflectedAmount.value=0;
    u.reflectedScene.value=null;
    u=street?.uniforms||water.material.uniforms;
    metrics.calls=metrics.triangles=metrics.width=metrics.height=0;
    metrics.shadows=false;
    if(!enabled||!water.visible||!reflectCamera(camera,source,street?.height??water.position.y,u.reflectedProjection.value))return;
    renderer.getDrawingBufferSize(dimensions);
    const scale=Math.min(.65,(ultra?960:616)/Math.max(dimensions.x,dimensions.y));
    const w=Math.max(1,Math.floor(scale*dimensions.x)),h=Math.max(1,Math.floor(scale*dimensions.y));
    if(!target)target=new T.WebGLRenderTarget(w,h,{depthBuffer:true,stencilBuffer:false});
    else if(target.width!==w||target.height!==h)target.setSize(w,h);
    const prior=renderer.getRenderTarget(),alpha=renderer.getClearAlpha(),bg=scene.background;
    renderer.getClearColor(color);
    const visible=excluded.filter(o=>o?.visible);
    if(street?.mesh?.visible)visible.push(street.mesh);
    // Both eyes see the same shadow casters. The water, sky, rain,
    // glove and reflecting pavement never cast a shadow. Update the
    // map here so a camera cut cannot reflect shadows from the last shot.
    const {info,shadowMap}=renderer;
    const reset=info.autoReset,pending=shadowMap.needsUpdate;
    const shadows=shadowMap.enabled&&(shadowMap.autoUpdate||pending);
    try{
      water.visible=false;
      for(const o of visible)o.visible=false;
      scene.background=null;
      info.autoReset=false;
      info.reset();
      renderer.setRenderTarget(target);
      renderer.setClearColor(0,0);
      renderer.render(scene,camera);
      metrics.calls=renderer.info.render.calls;
      metrics.triangles=renderer.info.render.triangles;
      metrics.width=w;
      metrics.height=h;
      metrics.shadows=!!shadows;
      u.reflectedScene.value=target.texture;
      u.reflectedAmount.value=1;
    }finally{
      renderer.setRenderTarget(prior);
      renderer.setClearColor(color,alpha);
      info.autoReset=reset;
      if(!metrics.shadows)shadowMap.needsUpdate=pending;
      scene.background=bg;
      for(const o of visible)o.visible=true;
      water.visible=true;
    }
  }
  return {paint,metrics,dispose(){
    u.reflectedScene.value=null;u.reflectedAmount.value=0;
    target?.dispose();
    target=null;
  }};
}
