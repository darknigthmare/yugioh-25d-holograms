import * as T from 'three';
import { depthFrame,depthControls,depthShader } from './CampaignDepth.js';
import { frameTransport,transportShader,shutterShader } from './CampaignTransport.js';

// Negative z in camera space is in front of the viewer. Include projection
// offsets (telephoto, portrait, carriage) and reject light behind the camera.
const direction=new T.Vector3();
export function projectLight(camera,sun,result=new T.Vector2()){
  direction.copy(sun).transformDirection(camera.matrixWorldInverse);
  if(direction.z>=-.00001)return false;
  direction.applyMatrix4(camera.projectionMatrix);
  const x=.5+.5*direction.x,y=.5+.5*direction.y;
  if(x<=0||x>=1||y<=0||y>=1)return false;
  result.set(x,y);
  return true;
}

const vertexShader=`
  varying vec2 uv0;
  void main(){
    gl_Position=vec4(position.xy,0.,1.);
    uv0=position.xy*.5+.5;
  }`;
const base=`
  varying vec2 uv0;
  uniform sampler2D source;
  uniform vec2 step0;
  uniform vec2 sun;
  uniform float power;
  uniform float aspect;
  float luma(vec3 x){return dot(x,vec3(.2126,.7152,.0722));}
`;
// Radiance above the soft knee. This pass reads the resolved canvas,
// which already contains tone-mapped surfaces and display-referred signs.
const separate=base+`
  void main(){
    vec2 d=step0*.98;
    vec3 a=texture2D(source,uv0+d).rgb;
    vec3 b=texture2D(source,uv0-d).rgb;
    vec3 c=texture2D(source,uv0+vec2(d.x,-d.y)).rgb;
    vec3 e=texture2D(source,uv0+vec2(-d.x,d.y)).rgb;
    vec3 light=(a*a+b*b+c*c+e*e)*.25;
    float peak=max(max(light.r,light.g),light.b);
    float gate=smoothstep(.35,.91,luma(light)*.64+peak*.36);
    // Warm sky or moon near the actual projected light only. Edges of
    // buildings interrupt radial samples and shade the air behind them.
    float mask=smoothstep(.33,.86,luma(light));
    gl_FragColor=vec4(light*gate,mask);
  }`;

// A two-scale, rotationally symmetric kernel. The sun's disk can be
// occulted by the station or bridge. Check four points and its centre.
const diffuse=base+`
  uniform sampler2D bright;
  #ifdef PHOTO_DEPTH
    ${transportShader}
  #endif
  void main(){
    vec2 xy=uv0;
    vec2 dx=vec2(1./aspect,0.),dy=vec2(0.,1.);
    vec3 blur=.113*texture2D(bright,xy).rgb;
    for(int k=0;k<8;k++){
      float angle=.78539816*float(k);
      vec2 unit=cos(angle)*dx+sin(angle)*dy;
      blur+=.069*texture2D(bright,xy+unit*.009).rgb;
      vec2 turn=.9238795*unit+.3826834*(cos(angle)*dy-sin(angle)*dx);
      blur+=.04187*texture2D(bright,xy+turn*.026).rgb;
    }
    float amount=0.;
    vec2 delta=sun-uv0;
    float radius=length(delta*vec2(aspect,1.));
    if(power>.001&&radius<.69){
      vec2 d=dx*.011,e=dy*.011;
      float disk=.4*texture2D(bright,sun).a+
        .15*(texture2D(bright,sun+d).a+texture2D(bright,sun-d).a+
             texture2D(bright,sun+e).a+texture2D(bright,sun-e).a);
      if(disk>.02){
        for(int i=0;i<17;i++){
          float q=(float(i)+.5)/17.;
          amount+=texture2D(bright,uv0+delta*q).a*mix(.5,1.5,q);
        }
        amount*=power*disk*(1.-smoothstep(.0,.69,radius))/17.;
      }
    }
    #ifdef PHOTO_DEPTH
      vec3 p=viewPoint(xy);
      blur+=bounce(p);
      amount+=litAir(p);
    #endif
    gl_FragColor=vec4(blur,amount);
  }`;
const grade=base+`
  uniform sampler2D lightMap;
  uniform float night;
  uniform float intensity;
  uniform vec3 tone;
  #ifdef PHOTO_DEPTH
    ${depthShader}
    ${shutterShader}
  #endif
  void main(){
    vec4 raw=texture2D(source,uv0);
    vec4 fx=texture2D(lightMap,uv0);
    vec3 c=raw.rgb;
    vec3 sunTint=mix(vec3(1.,.84,.53),vec3(.58,.8,1.),night);
    vec3 spill=fx.rgb*mix(.34,.52,night)+fx.a*.263*sunTint;
    vec2 q=uv0-.5;
    float edge=smoothstep(.058,.54,dot(q,q));
    // Preserve fine type on signs. Never sharpen the glow itself.
    vec3 close=.25*(
      texture2D(source,uv0-vec2(step0.x,0.)).rgb+texture2D(source,uv0+vec2(step0.x,0.)).rgb+
      texture2D(source,uv0-vec2(0.,step0.y)).rgb+texture2D(source,uv0+vec2(0.,step0.y)).rgb);
    #ifdef PHOTO_DEPTH
      float distanceToEye=metres(uv0);
      vec3 graded=finishFrame(shutter(raw.rgb,distanceToEye),distanceToEye);
      c=graded+clamp((raw.rgb-close)*.117,vec3(-.015),vec3(.015));
    #else
      c+=clamp((c-close)*.23,vec3(-.037),vec3(.037));
    #endif
    float l=luma(c);
    c=mix(vec3(l),c,1.+tone.x);
    c+=c*(1.-c)*(c-.47)*tone.y;
    vec3 split=mix(vec3(-.045,.009,.071),vec3(.088,.029,-.094),smoothstep(.17,.79,l));
    c+=c*(1.-c)*(split*min(tone.y*3.,1.)+vec3(.23,.037,-.28)*tone.z);
    c+=spill*max(1.-c,vec3(0.));
    c*=1.-edge*.126;
    gl_FragColor=vec4(mix(raw.rgb,clamp(c,0.,1.),intensity),raw.a);
  }`;

export const optics={natural:'Naturel',soft:'Diffusion',cinema:'Cinéma',portrait:'Portrait'};
const looks={story:[.067,.33,0],neutral:[0,0,0],warm:[.039,.26,1],cool:[.081,.392,-.81]};

// No second scene traversal or depth readback. Two small intermediary
// targets are shared by all shots of a campaign and reclaimed on loss.
export function campaignLens(renderer){
  let pass=null;
  function release(){
    if(!pass)return;
    for(const obj of pass.disposables)obj.dispose();
    pass=null;
  }
  function allocate(width,height,depth){
    const target=depth?depthFrame(renderer,width,height):null;
    const transport=depth?frameTransport():null;
    const uniforms={
      ...transport?.uniforms,tone:{value:new T.Vector3()},
      source:{value:target?.texture||new T.FramebufferTexture(width,height)},step0:{value:new T.Vector2(1/width,1/height)},
      zMap:{value:target?.depthTexture},frustum:{value:new T.Vector4()},focal:{value:new T.Vector4()},spot:{value:new T.Vector2()},
      sun:{value:new T.Vector2()},power:{value:0},night:{value:0},aspect:{value:width/height},intensity:{value:0},
      bright:{value:null},lightMap:{value:null}
    };
    const screen=uniforms.source.value;
    screen.minFilter=screen.magFilter=T.LinearFilter;
    const w=Math.ceil(width*.25),h=Math.ceil(height*.25);
    const small=()=>new T.WebGLRenderTarget(w,h,{depthBuffer:false,stencilBuffer:false});
    const a=small(),b=small();
    uniforms.bright.value=a.texture;
    uniforms.lightMap.value=b.texture;
    const triangle=new T.BufferGeometry();
    triangle.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
    const programs=[separate,diffuse,grade].map(fragmentShader=>new T.ShaderMaterial({
      defines:depth&&fragmentShader!==separate?{PHOTO_DEPTH:1}:{},
      uniforms,vertexShader,fragmentShader,depthTest:false,depthWrite:false,toneMapped:false,blending:T.NoBlending
    }));
    const plane=new T.Mesh(triangle,programs[0]);
    plane.frustumCulled=false;
    const scene=new T.Scene(),camera=new T.Camera();
    scene.add(plane);
    return {scene,plane,camera,programs,uniforms,width,height,target,transport,targets:[a,b,null],
      disposables:[...programs,target||screen,a,b,triangle]};
  }
  function paint(camera,sun,night,mode,cover=0,draw=null,depth=null,look='story'){
    if(mode!=='soft'&&mode!=='cinema'&&mode!=='portrait'){
      if(pass)release();
      return draw?.();
    }
    const {width:w,height:h}=renderer.domElement;
    if(w<4||h<4||w*h>4_100_000||renderer.getRenderTarget()||renderer.getContext().isContextLost()){
      pass?.transport?.reset();
      return draw?.();
    }
    const capture=!!(draw&&depth);
    if(pass&&(pass.width!==w||pass.height!==h||!!pass.target!==capture))release();
    pass??=allocate(w,h,capture);
    const {uniforms,plane}=pass;
    const auto=renderer.info.autoReset;
    try{
      if(capture){
        renderer.setRenderTarget(pass.target);
        draw();
        depthControls(camera,depth,uniforms);
        pass.transport.update(camera,sun,night,cover,depth);
      }else{
        draw?.();
        renderer.copyFramebufferToTexture(uniforms.source.value);
      }
      uniforms.power.value=cover<1&&projectLight(camera,sun,uniforms.sun.value)?
        (1-cover)*(1-.44*night):0;
      uniforms.night.value=night;
      uniforms.tone.value.fromArray(Object.hasOwn(looks,look)?looks[look]:looks.story);
      uniforms.intensity.value=mode==='soft'?.56:1;
      renderer.info.autoReset=false;
      for(let i=0;i<3;i++){
        plane.material=pass.programs[i];
        renderer.setRenderTarget(pass.targets[i]);
        renderer.render(pass.scene,pass.camera);
      }
    }catch(error){
      pass?.transport?.reset();
      throw error;
    }finally{
      renderer.setRenderTarget(null);
      renderer.info.autoReset=auto;
    }
  }
  renderer.domElement.addEventListener('webglcontextlost',release);
  return {paint,dispose(){
    renderer.domElement.removeEventListener('webglcontextlost',release);
    release();
  }};
}
