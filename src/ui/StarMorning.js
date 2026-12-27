import * as T from 'three';
import { sceneAt,sceneTime } from '../content/StarTrails.js';
import { summit } from '../content/StarTransit.js';

// The camera and the moving lights share a clock, so a pause, a cut or
// a rewind reproduces the same composition without moving the player.
export function sunrise(t,reduced,portrait,eye,aim){
  const scene=sceneAt(t);
  const u=reduced?.56:T.MathUtils.smoothstep(t-scene*sceneTime,0,sceneTime);
  const x=summit.x;
  let night=1,rail=-99;
  if(scene===0){
    const a=.06+.43*u,r=(portrait?22:21.2)-2.34*u;
    eye.set(x+Math.sin(a)*r,11.38+1.6*u,Math.cos(a)*r-4.1);
    aim.set(x,portrait?4.6:5.68,-4.55);
  }else if(scene===1){
    rail=127-34*u;
    eye.set(rail-(portrait?13:15),13.3+2.57*u,-6.5+5*u);
    aim.set(rail-3,portrait?6.14:6.94,-16);
    night=.94-.08*u;
  }else if(scene===2){
    rail=31-68*u;
    eye.set(7.7-11*u,13.21-2.7*u,portrait?9.6:4.7-3.1*u);
    aim.set(0,portrait?4.92:7.31,-21.65);
    night=.86-.32*u;
  }else{
    rail=-82-42*u;
    eye.set(-105.7+7.82*u,14.6+7.5*u,portrait?22:14.5+3.46*u);
    aim.set(-99.3+3.12*u,portrait?2.36:4.7,-8.6);
    night=.54-.28*u;
  }
  return {scene,u,night,rail};
}

const palette=[0xffca74,0xff884e,0x6fffdc,0xcf99ff];
export function morningSignal(scene,eco){
  // One additive draw covers the streams from the four souvenirs, the
  // train's light trail, and finally the corona over the arena.
  const g=new T.BufferGeometry(),n=eco?280:680;
  const xyz=new T.BufferAttribute(new Float32Array(3*n),3);
  xyz.setUsage(T.DynamicDrawUsage);
  g.setAttribute('position',xyz);
  const rgb=new T.BufferAttribute(new Float32Array(3*n),3);
  const hue=new T.Color(),tip=new T.Color(0xfffdcc);
  for(let i=0;i<n;i++){
    hue.setHex(palette[i%4]).lerp(tip,i%7===1?.79:.13);
    rgb.setXYZ(i,hue.r,hue.g,hue.b);
  }
  g.setAttribute('color',rgb);
  const uniform={value:1};
  const particle=new T.Points(g,new T.ShaderMaterial({
    uniforms:{scale:uniform},toneMapped:false,transparent:true,blending:T.AdditiveBlending,depthWrite:false,vertexColors:true,
    vertexShader:`
      varying vec3 hue;
      uniform float scale;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(scale/max(.2,-mv.z),2.,24.);
        hue=pow(color,vec3(.4545));
      }`,
    fragmentShader:`
      varying vec3 hue;
      void main(){
        vec2 v=abs(gl_PointCoord*2.-1.);
        float core=max(0.,1.-length(v));
        float star=max(0.,1.-min(v.x,v.y)*8.)*(1.-max(v.x,v.y));
        gl_FragColor=vec4(hue,core*core*.64+.25*star);
      }`
  }));
  particle.name='Morning signal';
  particle.frustumCulled=particle.visible=false;
  scene.add(particle);
  return (shot,height)=>{
    particle.visible=!!shot;
    if(!shot)return;
    const {scene:phase,u,rail}=shot;
    uniform.value=height*(phase===1?.16:phase===0?.19:.25);
    const tau=Math.PI*2;
    for(let i=0;i<n;i++){
      const side=i%4,turn=(i*.618034+u*1.4)%1;
      const a=i*2.39996+u*1.2;
      if(phase===0||phase===3){
        const angle=side*tau/4+.48+u*.88+turn*.87;
        const r=(phase===0?4.2:5.72)*(1-turn)+.19+.46*Math.sin(a*1.217);
        xyz.setXYZ(i,summit.x+Math.sin(angle)*r,6+Math.cos(angle)*r+turn*4.86,-2.61-4.23*turn);
      }else if(phase===1){
        const r=.78+turn*1.78;
        xyz.setXYZ(i,rail+8+23*turn,8.7+r*Math.sin(13*turn+side*1.57)+.21*Math.sin(a),-16+r*Math.cos(13*turn+side*1.57));
      }else{
        const r=2.16+u*6.2+1.65*turn+.78*Math.sin(5*a)+.81*Math.sin(a*.417);
        xyz.setXYZ(i,r*Math.sin(a),11.63+r*Math.cos(a)*.74,-20.47+turn*1.29);
      }
    }
    xyz.needsUpdate=true;
  };
}
