import * as T from 'three';
import { beacons } from '../content/StarSea.js';

// Two fans of three filaments catch the light in the bow waves. The
// fragments at their crests turn into spray before fading in the wake.
// No map, render target or mesh until the six signals have been restored.
function makeLight(eco){
  const pos=[],data=[],tint=[],index=[];
  const segments=eco?13:24,drops=eco?7:15;
  for(const field of beacons){
    const c=new T.Color(field.hue);
    const sign=field.index<3?-1:1,band=field.index%3;
    const vert=(x,y,k,r)=>{
      // Position in strip coordinates, expanded by the vertex shader.
      pos.push(x,y,k);
      data.push(sign,band,r);
      tint.push(Math.round(255*c.r),Math.round(255*c.g),Math.round(255*c.b));
    };
    const connect=n=>index.push(n,n+1,n+2,n+1,n+3,n+2);
    for(let i=0;i<=segments;i++){
      const n=pos.length/3;
      vert(-1,i/segments,0,0);
      vert( 1,i/segments,0,0);
      if(i)connect(n-2);
    }
    for(let i=0;i<drops;i++){
      const seed=(i*.618034+field.index*.177)%1;
      const n=pos.length/3;
      for(const x of [-1,1])for(const y of [-1,1])vert(x,y,1,seed);
      connect(n);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('lane',new T.Float32BufferAttribute(data,3));
  geo.setAttribute('pigment',new T.Uint8BufferAttribute(tint,3,true));
  geo.setIndex(index);
  const material=new T.ShaderMaterial({
    uniforms:{flow:{value:0},speed:{value:0},night:{value:0},rudder:{value:0}},
    side:T.DoubleSide,forceSinglePass:true,transparent:true,blending:T.AdditiveBlending,
    depthWrite:false,toneMapped:false,
    vertexShader:`
      attribute vec3 lane,pigment;
      uniform float flow,speed,rudder;
      varying vec3 colour;
      varying vec4 shape;
      void main(){
        float side=lane.x, i=lane.y, seed=lane.z;
        float age=fract(seed+flow*(.46+.11*sin(seed*33.)));
        bool spark=position.z>.5;
        float f=spark?age*.74:position.y;
        float load=smoothstep(.02,.85,speed);
        float scatter=.27+load*.73;
        float head=4.31-.33*i;
        float behind=f*(9.6+10.5*load);
        float width=.092+f*.23;
        float wave=sin(26.*f-5.8*flow+1.4*i);
        float spread=.72+.085*i+(1.-exp(-behind*.91))*.91+
          behind*(.1+.043*i)+.052*wave;
        float edge=spark?0.:position.x*width;
        float bend=rudder*.014*behind*behind;
        vec3 p=vec3(side*(spread+edge)+bend,.12+.026*wave,head-behind);
        float alpha=(1.-smoothstep(.38,1.,f))*smoothstep(0.,.061,f)*scatter;
        if(spark){
          float arc=sin(age*3.141592);
          p.y+=arc*(.105+load*(.23+.6*seed));
          p.x+=side*(seed*.68-.137)*arc;
          alpha=arc*(.25+.75*load);
        }
        vec4 mv=modelViewMatrix*vec4(p,1.);
        if(spark)mv.xy+=position.xy*(.046+.141*seed)*scatter;
        gl_Position=projectionMatrix*mv;
        colour=pigment;
        shape=vec4(position.xy,position.z,alpha);
      }`,
    fragmentShader:`
      varying vec3 colour;
      varying vec4 shape;
      uniform float night,flow;
      void main(){
        float r=shape.x*shape.x;
        float glint=.5+.5*sin(shape.y*43.-flow*7.);
        float core=.47*smoothstep(.83,1.,glint);
        if(shape.z>.5){
          vec2 d=abs(shape.xy);
          r+=d.y*d.y;
          core=(1.-smoothstep(0.,.036,d.x*d.y))*.92;
        }
        float taper=max(0.,1.-r);
        float glow=pow(taper,2.)*.43+.48*pow(taper,14.);
        float a=shape.w*glow*(.71+.21*night);
        gl_FragColor=vec4(colour+pow(taper,7.)*core*.62,a);
        #include <colorspace_fragment>
      }`
  });
  const mesh=new T.Mesh(geo,material);
  mesh.name='Sillage des six feux';
  mesh.renderOrder=4;
  mesh.frustumCulled=false;
  return mesh;
}
export function pilotLight(scene,eco,reduced){
  let mesh=null;
  return (pose,state,time,night,turn=0)=>{
    if(!pose||state.sounding?.length!==beacons.length){
      if(mesh)mesh.visible=false;
      return;
    }
    if(!mesh){mesh=makeLight(eco);scene.add(mesh);}
    mesh.visible=true;
    mesh.position.set(pose.x,-1.24,pose.z);
    mesh.rotation.y=pose.yaw;
    const u=mesh.material.uniforms;
    u.flow.value=reduced?0:time;
    u.night.value=night;
    u.speed.value=pose.speed;
    u.rudder.value=-Math.max(-1,Math.min(1,turn))*.92*pose.speed;
  };
}
