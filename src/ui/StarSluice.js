import * as T from 'three';
import { workshop,crystal,lamp,metal } from './StarRelief.js';
import { valleys } from '../content/StarValley.js';

const tau=Math.PI*2;
const brass=0xbc844e, gold=0xffd77e, ink=0x0a2737, steel=0x426576;
const circle=(a,r)=>[Math.sin(a)*r,Math.cos(a)*r];
const vertex=`
  uniform float seconds,phase,power,night,passed[6];
  attribute vec4 finish;
  varying vec3 pigment;
  varying float shine;
  void main(){
    float channel=floor(finish.w/8.);
    float layer=mod(finish.w,8.);
    vec3 p=position;
    vec3 axis=normal;
    float lit=power;
    if(channel>0.){
      // A valve is dark until the complete group of three is in the ledger.
      lit=channel>6.?power:passed[int(channel)-1];
      float a=phase;
      mat2 spin=mat2(cos(a),sin(a),-sin(a),cos(a));
      p.xy=spin*p.xy;
      axis.xy=spin*axis.xy;
    }
    vec4 world=modelMatrix*vec4(p,1.);
    vec3 view=normalize(cameraPosition-world.xyz);
    vec3 n=normalize(mat3(modelMatrix)*axis);
    n=faceforward(n,-view,n);
    vec3 light=normalize(vec3(.48,.84,1.));
    float spec=pow(max(0.,dot(normalize(light+view),n)),30.);
    float diff=.52+.43*max(dot(light,n),0.);
    float rim=1.-abs(dot(n,view));
    vec3 color=finish.rgb/255.;
    shine=0.;
    if(layer==1.){
      color*=diff+.2*rim;
      color+=spec*vec3(.76,.54,.24);
    }else if(layer==2.){
      color=mix(vec3(.24,.35,.45),color,lit);
      float hot=.69+.31*sin(seconds*2.7+channel*3.1);
      color*=.45+.32*diff+(.12+.26*hot)*lit;
      color+=.31*spec+.27*rim*rim+.19*lit*diff;
      shine=lit*.38;
    }else if(layer==5.){
      color*=.31+.69*lit;
      shine=lit*.66;
    }else color*=diff;
    pigment=color*(1.-night*(.45-.5*shine));
    gl_Position=projectionMatrix*viewMatrix*world;
  }
`;
const fragment=`
  varying vec3 pigment;
  varying float shine;
  void main(){
    gl_FragColor=vec4(pigment+.09*shine,1.);
  }
`;

function dial(eco){
  const piece=workshop(eco),f=piece.plane(),n=eco?30:60;
  f.ring(0,0,-.093,3.223,3.223,ink,0,0,n);
  f.ring(0,0,-.089,3.24,.103,steel,metal,.26,n);
  f.ring(0,0,.172,3.137,.098,gold,metal,.02,n);
  f.ring(0,0,.192,3.039,.146,brass,metal,-.136,n);
  f.ring(0,0,.047,2.9,.127,steel,metal,.012,n);
  f.ring(0,0,.058,2.813,.034,gold,metal,.051,n);
  for(let i=0;i<60;i++){
    const a=i/60*tau,major=i%5===0;
    f.strip(...circle(a,major?2.54:2.676),...circle(a,2.75),.101,major?.055:.025,major?gold:brass);
    if(major)f.cut(...circle(a,3.088),.187,.134,.138,.08,gold,metal);
  }
  for(const s of [-1,1]){
    f.plaque(s*3.524,0,-.112,1.156,.681,.138,steel,metal);
    f.plaque(s*4.178,0,-.137,.38,.38,.178,gold,metal);
    f.cut(s*3.846,0,.076,.541,.477,.123,0x68f9fc,lamp);
  }

  for(const [i,v] of valleys.entries()){
    const k=8*(i+1),a=i*tau/6,c=Math.sin(a),s=Math.cos(a);
    const w=piece.plane((x,y,z)=>[x*s+y*c,-x*c+y*s,z]);
    // The pair of bevels carry the six colours even when the diamond is unlit.
    for(const d of [-1,1]){
      w.strip(0,2.54,d*.765,1.419,.101,.108,brass,k+metal);
      w.strip(d*.765,1.419,0,2.54,.168,.026,gold,k+metal);
      w.strip(d*.765,1.419,0,.5,.122,.147,steel,k+metal);
    }
    w.ring(0,2.046,.164,.639,.106,brass,k+metal,.091,eco?12:24);
    w.ring(0,2.046,.25,.535,.531,ink,k,0,12);
    w.ring(0,2.046,.254,.49,.032,v.hue,k+lamp,.034,12);
    w.cut(0,2.046,.289,.811,1.076,.194,gold,k+metal);
    w.cut(0,2.046,.325,.69,.961,.34,v.hue,k+crystal);
    w.cut(0,2.046,.66,.117,.234,.062,0xf2ffff,k+lamp);
    w.cut(0,1.268,.154,.244,.443,.123,v.hue,k+lamp);
    w.strip(0,1.62,0,1.373,.154,.031,gold,k+metal);
  }
  f.ring(0,0,.197,1.196,.178,brass,metal,.128,n);
  f.ring(0,0,.328,1.04,1.04,ink,0,.04,n);
  f.ring(0,0,.338,1.018,.056,gold,metal,.026,n);
  f.ring(0,0,.376,.856,.142,steel,metal,-.02,n);
  f.ring(0,0,.411,.755,.046,0x86fff9,lamp,.031,n);
  f.star(0,0,.466,.812,.276,gold,metal);
  f.star(0,0,.543,.643,.313,0xffd261,crystal);
  f.cut(0,0,.848,.224,.251,.049,0xfffae9,lamp);
  return piece.geometry();
}

export function sluice(scene,eco){
  const passed=new Float32Array(6);
  const u={passed:{value:passed},power:{value:0},phase:{value:0},night:{value:0},seconds:{value:0}};
  const mesh=new T.Mesh(dial(eco),new T.ShaderMaterial({
    vertexShader:vertex,fragmentShader:fragment,uniforms:u,side:T.DoubleSide,toneMapped:false
  }));
  mesh.name='Vanne de distribution · six Terrains';
  mesh.position.set(0,4.29,-93.96);
  scene.add(mesh);
  return (t,eye,night,lit,flow)=>{
    mesh.visible=Math.abs(eye.x)<83&&eye.z<4;
    if(!mesh.visible)return;
    const complete=lit.size===valleys.length;
    const reveal=flow?.scene===0;
    const seconds=reveal?flow.time:t;
    u.seconds.value=seconds;
    u.night.value=night;
    u.phase.value=reveal?Math.PI*2*T.MathUtils.smoothstep(seconds,0,3.25):seconds*(complete?.244:.068);
    u.power.value=complete?1:0;
    for(const [i,v] of valleys.entries())passed[i]=lit.has(v.id)&&(!reveal||seconds>.17*i)?1:0;
  };
}
