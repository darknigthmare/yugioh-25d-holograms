import * as T from 'three';
import { dawnDuration } from '../content/StarTrails.js';
import { summit } from '../content/StarTransit.js';
import { workshop,profile,stone,metal,lamp } from './StarRelief.js';

const sides=[-1,1],tau=Math.PI*2;
const brass=0xd69247,gold=0xffd789,pearl=0xfffacb,copper=0xac5534,ink=0x102039;
const teal=0x258693,jade=0x59edd4,red=0xc3403e,cream=0xeed6aa,blue=0x254967;
const lensZ=-6.84, lensY=10.8;
const wood=3,glass=4,prism=6;

// A vertical drum with a stepped profile. The masonry is anchored in
// the water behind the quay, outside its 12.8 m of walkable depth.
function masonry(work,eco){
  const w=work.plane();
  const levels=[
    [-1.52,-9.41,3.126],[-.306,-9.41,3.126,ink],[-.107,-9.41,3.046,brass,metal],
    [.23,-9.41,2.961,blue],[.367,-9.41,2.977,brass,metal],[.519,-9.41,2.81,copper,metal],
    [2.361,-9.108,2.572,cream],[2.46,-9.108,2.627,brass,metal],[2.62,-9.055,2.57,ink],
    [3.23,-8.554,2.275,red],[3.308,-8.554,2.352,gold,metal],
    [4.091,-7.984,2.159,cream],[4.32,-7.984,2.125,brass,metal],
    [7.71,-7.183,1.695,teal],[8.014,-7.183,1.773,ink],[8.095,-7.139,1.827,gold,metal],
    [8.681,-7.069,1.712,cream],[8.739,-7.049,1.726,brass,metal],[8.95,lensZ,2.079,copper,metal],
    [9.165,lensZ,2.584,blue],[9.316,lensZ,2.628,brass,metal],[9.39,lensZ,2.636,gold,lamp],
    [9.49,lensZ,2.46,ink],[9.496,lensZ,0,blue]
  ];
  profile(w,levels.map(([y,z,r,c,m])=>[y,0,z,r,r*.984,c,m]),eco?12:20);
  // A glazed, recessed bronze door and two narrow lanterns.
  w.plaque(0,1.234,-6.985,2.347,2.434,.405,blue);
  w.rim(0,1.195,-6.579,1.741,2.364,.086,.061,brass);
  w.panel(0,1.184,-6.556,1.585,2.225,ink);
  for(const s of sides){
    const x=s*.375;
    w.panel(x,1.515,-6.535,.625,1.195,teal,glass);
    w.frame(x,1.515,-6.526,.625,1.195,.044,brass);
    w.frame(x,.537,-6.526,.625,.572,.042,brass);
    w.cut(x,1.515,-6.521,.321,.743,.052,jade);
    w.panel(s*.095,.775,-6.496,.047,.223,gold,metal);
    const u=s*1.005;
    w.plaque(u,1.295,-6.557,.139,2.251,.063,brass,metal,.024);
    w.plaque(u,1.756,-6.482,.143,.553,.05,pearl,lamp);
  }
  w.plaque(0,2.495,-6.896,2.495,.134,.401,brass,metal);
  w.cut(0,2.499,-6.461,.369,.202,.036,gold);
  // Gilt ribs run along the face of the tower, interrupted by portholes.
  const count=eco?6:10;
  for(let i=0;i<count;i++){
    const a=tau*(i+.5)/count,c=Math.cos(a),s=Math.sin(a);
    const rib=work.plane((x,y,r)=>[s*r+c*x,y,-7.985+(y-4.32)*.236+c*r-s*x]);
    const edge=(x,y)=>[s*(2.699-.119*y)+c*x,y,-7.985+(y-4.32)*.236+c*(2.699-.119*y)-s*x];
    w.face(edge(-.049,4.32),edge(.049,4.32),edge(.049,7.71),edge(-.049,7.71),brass,metal);
    if(c>.2)continue;
    rib.ring(0,6.419,1.974,.451,.451,ink,stone,0,10);
    rib.ring(0,6.419,1.979,.466,.063,gold,metal,.048,10);
    rib.ring(0,6.419,2.036,.326,.326,jade,glass,.066,10);
  }
}

function rose(w,x,y,z,r){
  for(let j=0;j<8;j++){
    const a=tau*j/8,c=Math.cos(a),s=Math.sin(a),l=j%2?r*.697:r;
    const point=(u,v,h)=>[x+s*v+c*u,y+c*v-s*u,z+h];
    const tip=point(0,l,.067),hub=point(0,0,.187);
    for(const d of sides){
      const p=point(d*.23*r,.211*r,.057);
      w.face(hub,p,tip,null,j===0?(d>0?red:0xff8167):j%2?(d>0?teal:jade):(d>0?brass:pearl),metal);
    }
  }
}

function compass(w,eco){
  const y=6.21,z=-4.542;
  // The ten gold sockets trace the same clockwise order as the glove.
  // The high bits of the material byte store their one-based ordinal.
  w.ring(0,y,-5.923,2.438,.087,ink,stone,1.349);
  w.ring(0,y,z-.03,2.366,2.366,ink,stone);
  w.ring(0,y,z,2.43,.144,brass,metal,.088);
  w.ring(0,y,z+.024,2.231,.043,pearl,lamp);
  w.ring(0,y,z+.041,1.605,.081,brass,metal,.067);
  w.ring(0,y,z+.039,1.46,1.46,blue,stone);
  for(let i=0;i<10;i++){
    const a=tau*i/10,dx=Math.sin(a),dy=Math.cos(a);
    const x=dx*1.935,h=y+dy*1.935;
    w.ring(x,h,z+.043,.278,.278,0x52293d,stone,.007,8);
    w.ring(x,h,z+.056,.296,.051,brass,metal,.037,8);
    w.star(x,h,z+.081,.25,.082,gold,lamp+8*(i+1));
    if(!eco)for(let k=1;k<5;k++){
      const b=a+tau*k/50;
      w.strip(Math.sin(b)*1.71,y+Math.cos(b)*1.71,Math.sin(b)*1.82,y+Math.cos(b)*1.82,z+.06,.039,brass);
    }
  }
  rose(w,0,y,z+.089,1.364);
  w.ring(0,y,z+.265,.32,.32,gold,metal,.108,10);
  w.cut(0,y,z+.352,.368,.437,.073,jade);
}

function lantern(work,eco){
  const w=work.plane(),n=eco?12:20;
  // Open chamber and a stepped Fresnel lens, with a skirt of dark copper.
  const levels=[
    [9.41,0],[9.534,1.448,ink],[9.648,1.352,brass,metal],[9.813,1.074,copper,metal],
    [9.947,1.119,gold,metal],[10.106,.84,ink],[10.211,1.055,brass,metal],
    [10.426,1.116,pearl,prism],[10.531,1.088,gold,metal],[10.683,1.151,pearl,prism],
    [10.909,1.181,pearl,prism],[11.047,1.135,pearl,prism],[11.118,1.092,gold,metal],
    [11.373,1.063,pearl,prism],[11.447,1.151,brass,metal],[11.711,.894,ink],
    [11.865,1.271,copper,metal],[11.96,2.143,blue],[12.039,2.193,pearl,lamp],
    [12.217,2.171,brass,metal],[12.332,2.026,ink],[12.463,1.983,copper,metal],
    [12.739,1.574,teal,metal],[13.097,1.161,teal,metal],[13.336,.749,teal,metal],
    [13.395,.744,brass,metal],[13.691,.345,ink],[13.784,.373,brass,metal],
    [13.886,.142,gold,metal],[14.318,.116,brass,metal],[14.448,0,gold,metal]
  ];
  profile(w,levels.map(([y,r,c,m])=>[y,0,lensZ,r,r,c,m]),n);
  for(let i=0;i<n;i++){
    const a=(i+.5)*tau/n,s=Math.sin(a),c=Math.cos(a);
    const plate=work.plane((x,y,r)=>[c*x+s*r,y,lensZ+c*r-s*x]);
    plate.panel(0,9.923,2.373,.081,.922,brass,metal);
    plate.panel(0,10.392,2.376,4.75*Math.tan(Math.PI/n),.087,gold,metal);
    if(!eco)plate.panel(0,9.816,2.372,4.75*Math.tan(Math.PI/n),.064,copper,metal);
    if(i%2!==0)continue;
    plate.plaque(0,10.77,1.617,.136,2.553,.079,ink,stone,.022);
    plate.panel(0,10.79,1.708,.042,2.235,brass,metal);
    for(const y of [9.707,11.91])plate.plaque(0,y,1.651,.233,.238,.115,brass,metal);
    const at=(d,h,r)=>[c*d+s*r,h,lensZ+c*r-s*d];
    w.face(at(.041,12.407,2.066),at(-.041,12.407,2.066),
      at(-.041,13.314,.845),at(.041,13.314,.845),brass,metal);
  }
}

function quay(work,eco){
  const floor=work.plane((x,z,y)=>[x,y,z]);
  // The long boards sit flush with the existing harbour's wooden floor.
  floor.panel(0,0,.005,11.98,13.98,0x966049,wood);
  floor.panel(-6.75,0,.005,1.56,6.91,0x966049,wood);
  floor.frame(0,0,.012,11.51,13.304,.087,ink,stone);
  floor.frame(0,0,.018,11.16,12.95,.054,brass);
  floor.ring(0,0,.025,3.535,.084,brass);
  floor.ring(0,0,.021,3.309,1.759,blue,stone);
  floor.ring(0,0,.024,3.375,.036,jade,lamp);
  for(let i=0;i<32;i++){
    const a=tau*i/32,dx=Math.sin(a),dz=Math.cos(a);
    const at=(u,v,h)=>[dx*v+dz*u,h,dz*v-dx*u];
    if(i%4===0){
      const tip=at(0,i%8?2.612:3.177,.036);
      for(const s of sides)floor.face(at(0,1.515,.056),at(s*.399,1.641,.029),tip,null,s>0?gold:brass,metal);
    }
    if(i%4===2)floor.cut(dx*2.445,dz*2.445,.029,.252,.252,.019,jade);
    if(!eco)floor.strip(dx*3.47,dz*3.47,dx*3.711,dz*3.711,.031,.061,brass);
  }
  for(const s of sides){
    floor.panel(.12,s*4.85,.022,10.38,.043,brass,metal);
    floor.panel(.12,s*5.96,.022,10.38,.043,brass,metal);
    for(let i=-4;i<=4;i+=2)floor.star(i,s*5.41,.03,.325,.025,gold);
    for(const d of sides){
      floor.panel(s*4.241,d*2.83,.022,.042,3.147,brass,metal);
      floor.cut(s*4.24,d*.87,.022,.383,.442,.029,gold);
    }
  }
}

function terrace(add,label,x){
  add('box',x,-.705,0,12,1.361,14,ink);
  add('box',x-6.75,-.412,0,1.57,.79,6.99,copper);
  for(const s of sides){
    add('box',x-6.7,.51,s*3.47,1.36,.19,.16,gold,0,true);
    add('box',x-6.7,.25,s*3.47,1.36,.5,.16,copper);
    for(const h of [.375,.837])for(const end of sides){
      const size=s>0?6:4.71;
      add('box',x+end*(6-size/2),h,s*6.92,size,.079,.081,h<.5?brass:gold,0,h>.5);
    }
    for(let i=-5;i<=5;i+=2){
      if(s<0&&Math.abs(i)<3)continue;
      add('column',x+i,.34,s*6.92,.1,1.16,.1,copper);
      add('column',x+i,.917,s*6.92,.124,.088,.124,brass);
      if(Math.abs(i)===5)add('leaf',x+i,1.134,s*6.92,.127,.21,.128,pearl,0,true);
    }
  }
  add('box',x,3.014,-5.853,4.714,.739,.331,ink);
  for(const s of sides){
    add('box',x,3.014+s*.328,-5.665,4.727,.058,.081,brass);
    add('star',x+2.104*s,3.014,-5.608,.173,.173,.271,gold,0,true);
  }
  label(x,3.014,-5.648,3.77,.56,'TOUR DU DERNIER TRAIN',gold);
  add('star',x,14.465,lensZ,.706,.706,.79,gold,0,true);
}

function enamel(eco){
  return new T.ShaderMaterial({
    side:T.DoubleSide,toneMapped:false,
    uniforms:{stars:{value:10},angle:{value:0},night:{value:1}},
    vertexShader:`
    attribute vec4 finish;
    uniform float stars,angle,night;
    varying float layer;
    varying vec3 pigment;
    varying vec3 local;
    void main(){
      local=position;
      layer=mod(finish.w,8.);
      vec4 mv=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*mv;
      vec3 N=normalMatrix*normal;
      vec3 eye=normalize(-mv.xyz);
      if(dot(N,eye)<0.)N=-N;
      float sun=max(dot(N,vec3(-.44,.698,.561)),0.);
      float gloom=.94-.16*night;
      pigment=finish.rgb/255.;
      if(layer<.5||layer==3.)pigment*=.47+gloom*(.39+sun*.51);
      else if(layer<2.5){
        vec3 R=reflect(-eye,N);
        float sky=clamp(dot(R,vec3(-.524,.677,.509)),0.,1.);
        float gleam=.5+.5*cos(dot(R,vec3(-.15,.59,.78))*14.);
        pigment*=.46+.33*sun+.41*gleam;
        pigment+=vec3(.32,.33,.32)*pow(sky,5.);
        pigment+=vec3(.14,.28,.36)*pow(1.-clamp(dot(N,eye),0.,1.),2.);
      }else if(layer>5.5){
        float turn=max(dot(-normal.xz,vec2(sin(angle),cos(angle))),0.);
        pigment=mix(vec3(.48,.247,.118),vec3(1.,.951,.736),.34+.87*turn);
      }else if(finish.w>=8.){
        float lit=step(floor(finish.w/8.),stars);
        pigment=mix(vec3(.279,.301,.361),vec3(1.,.857,.374),lit);
        pigment+=.158*sun;
      }
    }`,
    fragmentShader:`
    varying vec3 pigment;
    varying float layer;
    varying vec3 local;
    void main(){
      vec3 c=pigment;
      if(layer>2.5&&layer<3.5){
        float plank=floor(local.z*1.93);
        float grain=fract(local.z*1.93);
        float seam=fract(local.x*.231+plank*.396);
        c*=.81+.05*cos(1.379*plank)+.091*smoothstep(0.,.21,grain);
        ${eco?'':`c*=.97+.026*sin(78.*grain+cos(3.*local.x)+plank);`}
        float edge=min(min(grain,1.-grain),min(seam,1.-seam)*8.);
        c*=.57+.43*smoothstep(.011,.041,edge);
      }else if(layer>5.5){
        c*=.861+.148*cos(67.*local.y);
      }else if(layer<.5){
        c*=.978+.032*cos(local.x*3.6+local.y*7.2);
      }
      gl_FragColor=vec4(c,1.);
    }`
  });
}

// The beam falls off before the opposite quay. Its nearer rim and halo
// share one additive pass and do not write into the depth buffer.
function lightShaft(eco){
  const g=new T.CylinderGeometry(3.606,.541,26,eco?12:20,1,true);
  const surface=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false,toneMapped:false,
    uniforms:{brightness:{value:1}},
    vertexShader:`
      varying float range;
      varying float rim;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        range=uv.y;
        rim=dot(normalMatrix*normal,normalize(-mv.xyz));
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      uniform float brightness;
      varying float range;
      varying float rim;
      void main(){
        float fade=(1.-range)*(1.-range)*(.29+.78*abs(rim));
        gl_FragColor=vec4(1.,.824,.438,brightness*fade*.314);
      }`
  });
  surface.forceSinglePass=true;
  g.translate(0,13,0).rotateX(Math.PI/2);
  return new T.Mesh(g,surface);
}

export function lighthouse(scene,add,label,eco,reduced){
  const group=new T.Group();
  scene.add(group);
  group.position.x=summit.x;
  group.name='Last train beacon';
  terrace(add,label,summit.x);
  const work=workshop(eco);
  masonry(work,eco);
  lantern(work,eco);
  compass(work.plane(),eco);
  const distant=work.length();
  quay(work,eco);
  const wall=new T.Mesh(work.geometry(),enamel(eco)),ray=lightShaft(eco);
  wall.name='Harbour compass';
  ray.name='Beacon beam';
  ray.position.set(0,lensY,lensZ);
  group.add(wall,ray);
  const uniforms=wall.material.uniforms;
  function draw(t,elapsed,view,atTower,frame,eye,night){
    const dist=Math.hypot(eye.x-summit.x,eye.z);
    group.visible=dist<100;
    if(!group.visible)return;
    const time=reduced?0:view==='morning'?dawnDuration:(frame||atTower)?elapsed:t;
    const lighting=!reduced&&(atTower||view==='dawn'&&frame?.scene===0);
    const angle=1.453+time*.447;
    const count=lighting?Math.min(10,1+Math.floor(time*3)):10;
    uniforms.stars.value=count;
    uniforms.angle.value=ray.rotation.y=angle;
    uniforms.night.value=night;
    wall.geometry.setDrawRange(0,dist>42?distant:wall.geometry.index.count);
    ray.visible=dist<64&&view!=='rail';
    ray.material.uniforms.brightness.value=(.39+.61*night)*(.57+.043*count);
  }
  // Eye position is clipped against the overhanging compass and the
  // sign as well as the doorway. A low shot can still fit under the dial.
  const box=(r,y,z,top)=>new T.Box3(
    new T.Vector3(summit.x-r,y,-12.57),new T.Vector3(summit.x+r,top,z));
  const door=box(2.95,0,-6.41,2.66),sign=box(2.42,2.598,-5.537,3.51);
  const lens=box(2.657,8.85,-4.139,14.01),dial=box(2.463,3.474,-4.008,8.87);
  const envelope=[door,sign,dial,lens];
  const sight=new T.Ray(),hit=new T.Vector3();
  function limit(spot,eye){
    if(Math.abs(spot.x-summit.x)>17||Math.abs(spot.z)>17)return;
    sight.origin.set(spot.x,1.61,spot.z);
    sight.direction.subVectors(eye,sight.origin);
    let distance=sight.direction.length();
    sight.direction.normalize();
    for(const solid of envelope){
      if(!sight.intersectBox(solid,hit))continue;
      distance=Math.min(distance,Math.max(0,sight.origin.distanceTo(hit)-.184));
    }
    sight.at(distance,eye);
    return Math.hypot(eye.x-spot.x,eye.z-spot.z)<1.3;
  }
  // Narrow pick volumes leave the gaps around the facade transparent to taps.
  const doorTarget=box(1.253,.134,-6.413,2.61);
  doorTarget.min.z=-6.93;
  const dialTarget=box(2.399,2.627,-4.129,8.62);
  dialTarget.min.z=-6.186;
  const lensTarget=box(1.837,9.441,-5.039,12.176);
  lensTarget.min.z=-8.54;
  const pick=ray=>ray.intersectsBox(doorTarget)||ray.intersectsBox(dialTarget)||ray.intersectsBox(lensTarget);
  return {draw,pick,limit};
}
