import * as T from 'three';
import { beam } from './StarCityPromenades.js';
import { quayZ,terraces,arcadeZ,schools } from '../content/StarWalkways.js';
import { trainingCourt } from './StarArcades.js';

const dark=0x18283d,brass=0xb77841,bone=0xf5c880;
const sides=[-1,1],tau=2*Math.PI;

function cables(add,first,last,s,z,hue,metal) {
  function height(i) {
    return 2.4+5.9*Math.pow(2*i/16-1,2);
  }
  const x=i=>s*(first+(last-first)*i/16);
  for(let i=0;i<16;i++){
    const a=height(i),b=height(i+1);
    beam(add,[x(i),a,z],[x(i+1),b,z],.085,metal);
    if(i%2===0&&i!==0){
      add('box',x(i),.5*(a+1),z,.045,a-1,.045,brass);
      add('rock',x(i),a,z,.111,.163,.111,hue,0,true);
    }
  }
}

function span(add,s,a,b,hue,metal,tile) {
  const x=s*(a+b)/2,w=b-a;
  add('box',x,-.55,quayZ,w,.84,6.52,dark);
  for(let i=0;i<16;i++){
    const u=s*(a+(i+.5)*w/16);
    for(const z of [-1,0,1])add('tile',u,-.083,quayZ+2.06*z,w/16-.013,.151,2.045,z===0?tile:0x46647a);
    if(i%4===0)for(const d of sides)add('box',u,.016,quayZ+d*.75,.47,.018,.057,hue,d*.31,true);
  }
  for(const d of sides){
    const z=quayZ+d*3.13;
    for(const [h,c,width,lit] of [[-.48,metal,.43],[.38,brass,.045],[.9,hue,.049],[1,dark,.119]]){
      add('box',x,h,z,w,width,.174,c,0,!!lit);
    }
    add('box',x,.006,z-d*1.04,w,.015,.05,brass);
    add('box',x,.012,z-d*1.14,w,.015,.032,hue,0,true);
    for(let i=0;i<=16;i+=2){
      const u=s*(a+w*i/16);
      add('box',u,.46,z,.23,1,.21,dark);
      add('box',u,1.036,z,.27,.11,.26,brass);
    }
    for(const u of [s*(a+3.1),s*(b-3.1)]){
      add('box',u,.21,z,.69,3.8,.52,dark);
      add('box',u,4.52,z,.386,8.48,.398,metal);
      for(const dir of sides)add('box',u+dir*.196,4.55,z,.03,6.82,.146,hue,0,true);
      add('box',u,8.22,z,.675,.25,.704,brass);
      add('cone',u,8.99,z,.467,1.28,.467,bone);
      add('rock',u,9.81,z,.136,.37,.136,hue,0,true);
      beam(add,[u,8.27,z],[u,6.35,quayZ+d*1.27],.255,brass);
      if(d<0){
        add('box',u,6.39,quayZ,.39,.31,6.54,metal);
        add('box',u,6.18,quayZ,.405,.071,4.15,hue,0,true);
        for(const sign of sides)add('star',u+sign*.214,6.37,quayZ,.53,.53,.32,hue,sign*Math.PI*.5,true);
      }
    }
    cables(add,a+3.1,b-3.1,s,z,hue,metal);
  }
}

function terrace(add,label,site,hue,metal,tile) {
  const x=site.x;
  add('box',x,-.95,20,20.24,1.58,34.4,metal);
  add('box',x,-.24,20,20.12,.29,34.24,dark);
  for(let i=-5;i<5;i++)for(let j=0;j<17;j++){
    const main=i===-1||i===0||j===3||j===4;
    add('tile',x+i*2+1,-.068,4+j*2,1.98,.125,1.98,main?tile:(i+j)%2?0x405975:0x37536b);
  }
  for(const side of sides){
    const u=x+side*9.77;
    const inward=side!==Math.sign(x);
    const rails=inward?[[2.75,7.97],[13.95,arcadeZ-2.55],[arcadeZ+2.55,37.13]]:
      [[2.75,7.97],[13.95,37.13]];
    for(const [start,end] of rails){
      const z=(start+end)/2,len=end-start;
      add('box',u,.28,z,.46,.74,len,dark);
      add('box',u,.67,z,.47,.055,len,hue,0,true);
      add('box',u,.81,z,.49,.18,len,metal);
      for(let j=0;j<len;j+=3.8){
        add('column',u,.62,z-len/2+j,.31,1.25,.31,brass);
        add('rock',u,1.49,z-len/2+j,.15,.41,.15,hue,0,true);
      }
    }
    add('box',x+side*6.51,.29,36.98,6.85,.62,.22,dark);
    add('box',x+side*6.51,.66,36.98,6.88,.096,.26,brass);
    // The opening lines up with the valley crossing at x = ±54.
    const start=side<0?-9.935:9.935,end=-Math.sign(x)*6+side*3.23;
    const centre=x+(start+end)/2,len=Math.abs(start-end);
    add('box',centre,.29,3.04,len,.62,.22,dark);
    add('box',centre,.66,3.04,len,.096,.26,brass);
    for(const off of [1.73,2.05])add('box',x+side*off,.018,22.94,.054,.021,19.22,off<2?hue:brass,0,off<2);
    const c=x+side*10.4;
    for(const z of [4.1,16.3,25.9,35.9]){
      const size=z===16.3?7.84:z===35.9?12.4:5.82;
      add('coin',c,.57,z,.918,4.43,.918,dark);
      add('box',c,size*.5,z,.86,size,.86,metal);
      add('box',c-side*.446,size*.5,z,.042,size-.44,.17,hue,0,true);
      add('box',c,size,z,1.36,.41,1.36,brass);
      add('cone',c,size+.82,z,.899,1.33,.899,bone,Math.PI*.25);
    }
    for(const z of inward?[19,23.1]:[19,28,34]){
      const u=x+side*11.74;
      add('trunk',u,1.44,z,.32,5.67,.32,brass);
      for(let i=0;i<5;i++){
        const a=i*tau/5;
        add('leaf',u+Math.sin(a),4.09+i*.28,z+Math.cos(a),1.79,1.53,1.71,
          x<0?[0x973b57,0xff7964,0xbc4a55][i%3]:[0x257780,0x55be8a,0x529584][i%3]);
      }
    }
  }
  add('tube',x,.012,30,5.42,.022,5.42,brass);
  add('tube',x,.028,30,5.28,.021,5.28,dark);
  for(let i=0;i<40;i++){
    const a=i*tau/40;
    add('box',x+4.71*Math.sin(a),.046,30+4.71*Math.cos(a),.066,.022,i%5?.28:.68,i%5?brass:hue,a,true);
  }
  add('star',x,.045,30,3.56,3.56,.166,hue,0,true,-Math.PI/2);
  add('star',x,.07,30,3.18,3.18,.16,dark,0,false,-Math.PI/2);
  const title=x<0?'CADRAN DU COUCHANT':'OBSERVATOIRE';
  for(const side of sides){
    const u=x+side*3.83;
    add('column',u,2.96,37.42,.442,7.53,.442,metal);
    add('column',u,6.61,37.42,.667,.375,.667,brass);
    add('rock',u,7.5,37.42,.41,1.03,.41,hue,0,true);
  }
  add('box',x,6.42,37.5,7.98,1.32,.36,brass);
  label(x,6.42,37.29,7.37,1.17,title,hue,Math.PI);
  label(x,6.42,37.71,7.37,1.17,title,hue);
}

function dial(scene,site,hue,eco){
  const ring=new T.Group();
  ring.position.set(site.x,3.14,site.z);
  const metal=new T.MeshStandardMaterial({color:0xffba57,roughness:.27,metalness:.61});
  const lit=new T.MeshBasicMaterial({color:hue,toneMapped:false});
  const key=new T.Mesh(new T.OctahedronGeometry(.63),lit);
  key.scale.y=1.56;
  ring.add(key);
  const circles=[];
  for(let i=0;i<3;i++){
    const torus=new T.Mesh(new T.TorusGeometry(1.13+i*.38,i===1?.035:.055,eco?5:7,eco?32:54),i===1?lit:metal);
    torus.rotation.x=i*.79;
    torus.rotation.z=i*.42;
    circles.push(torus);
    ring.add(torus);
  }
  scene.add(ring);
  return (t,eye)=>{
    ring.visible=Math.abs(eye.x-site.x)<77&&Math.hypot(eye.x-site.x,eye.y-3.14,eye.z-site.z)>2.94;
    ring.rotation.y=t*.27;
    ring.position.y=3.14+Math.sin(t*1.24)*.16;
    key.rotation.y=t*.74;
    circles[0].rotation.x=t*.5;
    circles[2].rotation.y=-t*.39;
  };
}

export function harbourBridges({scene,add,addLabel,eco}) {
  const animations=terraces.map(site=>{
    const s=Math.sign(site.x);
    const colors=s<0?[0xffbf66,0x863e3b,0x725046]:[0x69fcf2,0x196267,0x38666b];
    span(add,s,18.64,50,...colors);
    span(add,s,70,102.2,...colors);
    terrace(add,addLabel,site,...colors);
    trainingCourt({scene,add,label:addLabel,school:schools[+(s>0)],eco});
    return dial(scene,site,colors[0],eco);
  });
  const sphere=new T.Sphere(new T.Vector3(),1.42);
  return {
    draw(t,eye){for(const update of animations)update(t,eye);},
    pick(ray,p){
      for(const site of terraces){
        if(Math.abs(p.x-site.x)>28)continue;
        sphere.center.set(site.x,3.14,site.z);
        if(ray.intersectsSphere(sphere))return site;
      }
    }
  };
}
