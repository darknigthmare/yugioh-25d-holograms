import * as T from 'three';

// Three r180 applies its output transform only to the canvas or a display
// target. Use that same display path for the colour attachment. There is
// no XR session, second traversal, readPixels or replacement of materials.
// This also keeps local JPEGs and signs (already display-referred) in step
// with ACES-lit clothing and skin when the portrait lens is toggled.
export function depthFrame(renderer,width,height){
  const depth=new T.DepthTexture(width,height,T.UnsignedIntType);
  depth.minFilter=depth.magFilter=T.NearestFilter;
  const target=new T.WebGLRenderTarget(width,height,{
    depthTexture:depth,stencilBuffer:false,generateMipmaps:false,
    samples:width*height<=2_160_000?Math.min(4,renderer.capabilities.maxSamples):0,
    colorSpace:renderer.outputColorSpace,internalFormat:'RGBA8'
  });
  target.isXRRenderTarget=true;
  return target;
}

// The focus point is expressed in canvas space, measured from the top left.
// It remains attached to the same part of a photo after a DPR change.
export function focusPoint(x,y,rect){
  const clip=value=>T.MathUtils.clamp(value,0,1);
  return {x:clip((x-rect.left)/rect.width),y:clip((y-rect.top)/rect.height)};
}

export function depthControls(camera,settings,uniforms){
  const {distance=0,aperture=0,point=null,tolerance=.24}=settings;
  const {near,far}=camera;
  uniforms.frustum.value.set(near*far,far,near,.5*camera.projectionMatrix.elements[5]);
  uniforms.focal.value.set(distance,aperture,tolerance,+!!point);
  uniforms.spot.value.set(point?.x??.5,1-(point?.y??.5));
}

export const depthShader=`
  uniform sampler2D zMap;
  uniform vec4 frustum,focal;
  uniform vec2 spot;
  float metres(vec2 uv){
    float z=texture2D(zMap,uv).r;
    return frustum.x/mix(frustum.y,frustum.z,z);
  }
  // Opposite rays: a sloping plane has cancelling contributions.
  // Limit the distance in metres to avoid bleeding from the street
  // onto a face or between a camera and a far wall.
  vec2 slope(vec2 ray,float d,float radius){
    vec2 gap=d-vec2(metres(uv0+ray),metres(uv0-ray));
    vec2 angle=gap*inversesqrt(gap*gap+radius*radius);
    float falloff=1.-smoothstep(radius*1.8,radius*6.,max(abs(gap.x),abs(gap.y)));
    return vec2(max(0.,(angle.x+angle.y)*.5-.054)*falloff,
      smoothstep(.184,.433,-min(gap.x,gap.y)/d));
  }
  float indirect(float d){
    if(d>57.)return 1.;
    float screen=frustum.w/d/step0.y;
    float px=clamp(.142*screen,2.1,34.);
    float radius=px/screen;
    vec2 axis=px*step0;
    vec2 a=slope(vec2(axis.x,0.),d,radius);
    vec2 b=slope(vec2(0.,axis.y),d,radius);
    vec2 c=slope(axis*vec2(.409,.409),d,radius*.5784);
    vec2 e=slope(axis*vec2(-.409,.409),d,radius*.5784);
    vec2 u=slope(step0*vec2(1.37,.0),d,1.37/screen);
    vec2 v=slope(step0*vec2(.0,1.37),d,1.37/screen);
    float occ=(a.x+b.x+c.x+e.x)*.22+(u.x+v.x)*.31;
    float ink=.053*max(u.y,v.y);
    return 1.-(min(.31,occ*.794)+ink)*(1.-smoothstep(24.,57.,d));
  }
  vec3 finishFrame(vec3 raw,float z){
    float d=focal.w>.5?metres(spot):focal.x;
    float focus=max(0.,z-d-focal.z);
    if(focal.w>.5)focus=max(focus,d-z-focal.z);
    float blur=smoothstep(.03,.93,focus/max(d,.6))*focal.y;
    vec3 col=raw;
    if(blur>.00055){
      // A low-discrepancy disk of 16 bilinear taps. Reject samples that
      // belong to the sharp foreground, including the hero's hair.
      vec2 range=blur*vec2(1./aspect,1.);
      vec2 ring=vec2(1.,0.);
      vec3 sum=raw;
      float weight=1.;
      for(int i=0;i<16;i++){
        vec2 uv=uv0+range*ring*sqrt((float(i)+.5)/16.);
        float other=metres(uv);
        float a=smoothstep(.0,.32,abs(other-d)/max(.6,d));
        if((other-d)*(z-d)<0.)a=0.;
        sum+=texture2D(source,uv).rgb*a;
        weight+=a;
        ring=mat2(-.737369,.67549,-.67549,-.737369)*ring;
      }
      col=sum/weight;
    }
    float shade=1.-indirect(z);
    return col*(1.-vec3(1.,.959,.86)*shade*(1.-.81*smoothstep(.001,.009,blur)));
  }`;
