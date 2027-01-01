import * as T from 'three';
import { beam } from './StarCityPromenades.js';
import { quayZ,bridgeHalfWidth,terraces,arcadeZ,schools } from '../content/StarWalkways.js';
import { clockGate } from '../content/StarClockSquare.js';
import { aquariumGate } from '../content/StarAquarium.js';
import { courtFront,trainingCourt } from './StarArcades.js';
import { trees } from './StarPlaceTrees.js';
import { instrumentHeight,observatory } from './StarObservatory.js';

const dark=0x1b2c44;
const white=0xdee8e7,alloy=0x8597a5,slate=0x4f697f,lamp=0xffecc4;
const sides=[-1,1];

const cableHeight=i=>2.4+5.9*Math.pow(2*i/16-1,2);

function cables(add,first,last,s,z,hue,metal,eco,gate) {
  const x=i=>s*(first+(last-first)*i/16);
  for(let i=0;i<16;i++){
    const a=cableHeight(i),b=cableHeight(i+1);
    beam(add,[x(i),a,z],[x(i+1),b,z],.116,alloy);
    if(!eco)beam(add,[x(i),a-.264,z],[x(i+1),b-.264,z],.046,white);
    if(gate&&Math.abs(x(i)-gate.x)<gate.halfWidth+.41)continue;
    if(i>0&&(!eco||i%2===0)){
      add('box',x(i),.5*(a+1),z,.039,a-1,.039,metal);
      add('box',x(i),a-.121,z,.154,.346,.13,slate);
      if(i%2===0)add('rock',x(i),a,z,.111,.113,.111,hue,0,true);
    }
  }
}

function tower(add,x,d,hue,metal,signed,eco) {
  const z=quayZ+d*3.13;
  // The reinforced footing stays outside the deck. Toe plates, handrail
  // and diagonal braces stop at the edge of the six-metre opening.
  add('box',x,-.741,z+d*.198,1.744,1.641,1.082,slate);
  add('box',x,.574,z+d*.188,1.129,1.239,.871,alloy);
  add('box',x,1.184,z+d*.121,1.186,.151,.703,white);
  add('box',x,4.963,z+d*.099,.627,7.873,.665,white);
  add('box',x,4.687,z-.211*d,.257,6.886,.059,metal);
  add('box',x,4.697,z-.24*d,.086,6.184,.058,hue,0,true);
  // A pair of slender horns ties the lower crossbeam into the cable
  // saddle. Top lamps are visible from the seaward side of the school.
  for(const dir of sides){
    add('box',x+dir*.326,5.296,z+d*.126,.157,8.094,.592,metal);
    add('box',x+dir*.409,5.213,z+d*.075,.04,7.823,.265,white);
    add('box',x+dir*.429,7.737,z+.071*d,.044,2.406,.105,hue,0,true);
    if(!eco)for(let k=0;k<4;k++){
      add('box',x+dir*.463,k*.493+1.466,z+d*.11,.054,.072,.428,slate);
    }
    beam(add,[x+dir*.345,3.966,z],[x+dir*1.52,1.123,z],.08,metal);
  }
  add('box',x,8.378,z,.948,.446,.72,slate);
  add('box',x,8.655,z,.986,.127,.832,white);
  add('box',x,8.806,z,.896,.162,.641,hue,0,true);
  add('box',x,9.266,z,.986,.219,.843,slate);
  add('column',x,9.764,z,.056,.96,.056,alloy);
  add('rock',x,10.278,z,.097,.142,.097,0xff484c,0,true);
  beam(add,[x,8.277,z],[x,6.466,quayZ+d*1.226],.237,slate);
  beam(add,[x,8.88,z],[x,6.609,quayZ+d*.832],.119,white);
  if(d<0){
    add('box',x,6.574,quayZ,.428,.431,6.58,slate);
    add('box',x,6.803,quayZ,.569,.105,6.63,white);
    add('box',x,6.332,quayZ,.316,.106,5.359,signed?metal:lamp,0,!signed);
    if(!signed)for(const dir of sides){
      add('star',x+dir*.247,6.557,quayZ,.411,.411,.322,hue,dir*Math.PI/2,true);
      add('box',x+dir*.22,6.581,quayZ+1.478,.051,.098,1.807,hue,0,true);
      add('box',x+dir*.22,6.581,quayZ-1.478,.051,.098,1.807,hue,0,true);
    }
  }
}

function span(add,s,a,b,hue,metal,eco) {
  const x=s*(a+b)/2,w=b-a;
  add('box',x,-.55,quayZ,w,.84,6.52,dark);
  // Expansion gaps and non-slip pavers share the waterfront surface.
  add('tile',x,-.083,quayZ,w,.151,6.172,0xaab5ba);
  for(const d of sides){
    const z=quayZ+d*3.13;
    // Let the new promenade meet the walking deck flush. Keep the
    // suspension cable overhead but leave the centre free of hangers.
    const gate=d===1&&a===70?(s>0?clockGate:aquariumGate):null;
    const center=gate?Math.abs(gate.x):0,gap=gate?gate.halfWidth+.47:0;
    const rails=gate?[[a,center-gap],[center+gap,b]]:[[a,b]];
    for(const [left,right] of rails){
      const mid=s*(left+right)*.5;
      for(const [h,c,height,depth] of [[-.48,metal,.43,.174],[.38,slate,.045,.174],
        [.9,hue,.049,.174],[1,alloy,.119,.174],[-.046,white,.16,.31],[.612,alloy,.057,.063]]){
        add('box',mid,h,z,right-left,height,depth,c);
      }
    }
    for(let i=0;i<=16;i+=2){
      const u=s*(a+w*i/16);
      if(gate&&Math.abs(u-gate.x)<gap)continue;
      add('box',u,.46,z,.137,1,.141,dark);
      add('box',u,1.036,z,.184,.078,.219,white);
      add('box',u,.151,z,.276,.281,.274,slate);
      if(i!==16&&!eco&&(!gate||Math.abs(u+s*w/8-gate.x)>=gap)){
        const v=u+s*w/8;
        beam(add,[u,.07,z],[v,-.844,z],.102,alloy);
        beam(add,[v,.07,z],[u,-.844,z],.087,slate);
      }
    }
    tower(add,s*(a+3.1),d,hue,metal,a===70,eco);
    tower(add,s*(b-3.1),d,hue,metal,b===50,eco);
    cables(add,a+3.1,b-3.1,s,z,hue,metal,eco,gate);
  }
}

function parapet(add,x,z,len,hue,yaw=0) {
  add('box',x,.29,z,len,.62,.22,dark,yaw);
  add('box',x,.641,z,len,.124,.317,slate,yaw);
  add('box',x,.911,z,len,.058,.116,alloy,yaw);
  add('box',x,.956,z,len,.065,.132,hue,yaw,true);
  const c=Math.cos(yaw),s=Math.sin(yaw),count=Math.ceil(len/3.76);
  for(let i=0;i<=count;i++){
    const dx=len*(i/count-.5);
    add('box',x+c*dx,.465,z-s*dx,.144,1.061,.272,alloy,yaw);
  }
}

function promenade(add,tree,x,side,inward,hue,metal,eco){
  const u=x+side*10.4;
  for(const z of [4.1,16.3,25.9,35.9]){
    const h=z>30?6.14:4.85;
    add('box',u,.04,z,.643,3.145,.726,slate);
    add('box',u,1.151,z,.81,.114,.846,white);
    add('column',u,h*.5,z,.115,h,.115,metal);
    add('box',u-.316*side,h-.042,z,1.17,.083,.614,slate);
    add('box',u-.602*side,h-.133,z,.598,.103,.524,lamp,0,true);
    add('rock',u-.681*side,h-.178,z,.174,.134,.227,hue,0,true);
    beam(add,[u,h-.96,z],[u-.781*side,h,z],.09,alloy);
  }
  const v=x+side*11.74,west=x<0;
  const rows=inward?[18.1,22.764,34.792]:[18.4,west?23.483:23.989,29.178,34.336];
  for(const [i,z] of rows.entries()){
    // At the west terrace the high trees give way to a narrow strip
    // of low groundcover against the aquarium's spectator gallery.
    if(west&&!inward&&z>27){
      const ledge=x+side*10.433;
      add('box',ledge,-.412,z,.914,2.447,4.646,slate);
      add('box',ledge,.799,z,.942,.114,4.681,white);
      add('box',ledge,.856,z,.836,.064,4.571,0x42362f);
      for(let j=0;j<(eco?4:6);j++){
        const dz=z+(j-(eco?1.5:2.5))*(eco?1.102:.745);
        tree.crown(ledge,1.126,dz,.364,.396,(i+j)%3?'jade':'lime');
        tree.border(ledge+.156,1.285,dz,.345,.366,4,0xa1ad5f,0);
      }
      continue;
    }
    add('box',v,-.455,z,3.486,2.422,4.649,slate);
    add('box',v,.834,z,3.528,.21,4.688,white);
    add('box',v,.958,z,3.34,.067,4.519,0x42362f);
    const height=west&&!inward&&i===1?5.83:7.28+Math.sin(z)*.974;
    tree.plant(add,v,z,height,west?i%2===0:i%3===1,'oak');
    for(let j=0;j<(eco?2:4);j++){
      const dz=z+(j%2?1:-1)*1.61;
      const b=v-side*(j>=2?1.23:.566);
      tree.crown(b,1.283,dz,.623,.581,j>=2?'lime':'jade');
      tree.border(b,1.55,dz,.958,.6,5,0xa1ad5f,0);
    }
  }
}
function terrace({scene,add,addLabel,eco,state},site,hue,metal) {
  const x=site.x;
  const tree=trees(scene,eco);
  add('box',x,-.95,20,20.24,1.58,34.4,metal);
  add('box',x,-.24,20,20.12,.29,34.24,dark);
  for(const s of sides)for(const d of sides)
    add('tile',x+s*5,-.083,20+d*8.5,10,.151,17,0x939fa1);
  for(const side of sides){
    const u=x+side*9.77;
    const inward=side!==Math.sign(x);
    const rails=inward?[[2.75,7.97],[13.95,arcadeZ-2.55],[arcadeZ+2.55,37.13]]:
      [[2.75,7.97],[13.95,37.13]];
    for(const [start,end] of rails)parapet(add,u,(start+end)/2,end-start,hue,Math.PI/2);
    parapet(add,x+side*6.51,36.98,6.85,hue);
    // The opening lines up with the valley crossing at x = ±54.
    const start=side<0?-9.935:9.935,end=-Math.sign(x)*6+side*3.23;
    parapet(add,x+(start+end)/2,3.04,Math.abs(start-end),hue);
    promenade(add,tree,x,side,inward,hue,metal,eco);
  }
  // Move the gate to the shoulders. The ferry camera now looks past
  // both signboards to the full extent of the instrument.
  const title=x<0?'CADRAN DU COUCHANT':'OBSERVATOIRE';
  for(const side of sides){
    const u=x+side*7.121;
    for(const d of sides){
      const post=u+d*1.904;
      add('box',post,.768,37.42,.189,4.079,.183,metal);
      add('box',post,1.387,37.304,.05,1.85,.042,hue,0,true);
      add('box',post,1.163,37.42,.237,.19,.207,alloy);
      if(!eco)for(const y of [1.328,1.965])
        add('box',post,y,37.42,.257,.088,.228,slate);
    }
    add('box',u,2.672,37.46,4.183,.843,.336,dark);
    add('box',u,3.126,37.46,4.458,.113,.564,slate);
    add('box',u,3.201,37.46,4.317,.054,.471,metal);
    add('box',u,2.224,37.46,4.206,.062,.328,alloy);
    for(const d of sides){
      add('box',u,3.074,37.46+d*.237,3.977,.041,.067,lamp,0,true);
      addLabel(u,2.671,37.46+d*.178,3.929,.693,title,hue,d>0?0:Math.PI);
    }
  }
  const shade=tree.finish(scene,site.title);
  const rotate=observatory(scene,site,eco,state);
  return (t,eye,night,weather)=>{
    shade(t,night,(eye.x-x)**2+(eye.z-27)**2);
    rotate(t,eye,night,weather);
  };
}

// The cables are a pair of shallow parabolas. Follow the lower one
// through the rail opening, pulling the lens in near a vertical hanger.
// An oblique camera can cross more than one hanger within the rail depth.
function suspension(p,eye,eco){
  if(Math.abs(p.z-quayZ)>bridgeHalfWidth+.0001||Math.abs(eye.z-quayZ)<2.921)return;
  const side=Math.sign(eye.z-quayZ),dz=eye.z-p.z,dx=eye.x-p.x;
  const enter=(quayZ+side*2.921-p.z)/dz;
  const leave=Math.min(1,(quayZ+side*3.339-p.z)/dz);
  const a=Math.abs(p.x+dx*enter),b=Math.abs(p.x+dx*leave);
  const lo=Math.min(a,b),hi=Math.max(a,b);
  const outer=lo>60,start=outer?73.1:21.74,end=outer?99.1:46.9;
  if(hi<start-1.6||lo>end+1.6)return;
  const stride=(end-start)/16,mid=(start+end)*.5;
  const nearest=T.MathUtils.clamp(mid,lo,hi);
  const ceiling=cableHeight((nearest-start)/stride)-.473;
  const gate=outer&&side>0?(p.x>0?clockGate:aquariumGate):null;
  let clearance=Infinity;
  for(let i=0;i<=16;i+=eco?2:1){
    const x=start+i*stride;
    if(gate&&Math.abs(x-Math.abs(gate.x))<gate.halfWidth+.41)continue;
    const margin=i===0||i===16?1.55:.041;
    clearance=Math.min(clearance,Math.max(lo-x,x-hi)-margin);
  }
  const tower=lo<start+1.6||hi>end-1.6;
  const amount=(1-(tower?Math.max(0,enter-.168/Math.abs(dz)):enter))*
    (1-T.MathUtils.smoothstep(clearance,.161,.672));
  eye.y=Math.min(eye.y,1.59+(ceiling-1.59)/leave);
  eye.lerp({x:p.x,y:1.59,z:p.z},amount);
}

// Shared by the two south entrances. The eye may look over the water
// between the hangers, but it can only pass onto a quay through its gate.
export function bridgeEntrance(p,eye,gate){
  const rail=quayZ+3.13;
  if(Math.min(p.z,eye.z)>=rail+.161||Math.max(p.z,eye.z)<=rail-.161)return;
  const gap=eye.z-p.z,clamp=T.MathUtils.clamp;
  const fraction=gap?clamp((rail-p.z)/gap,0,1):1;
  const crossing=p.x+(eye.x-p.x)*fraction;
  if(gap>0&&p.z<=gate.z){
    // Both the point on the rail and the destination must fit the
    // narrow gangway. Otherwise the boom can cut through a gatepost.
    const offset=Math.max(Math.abs(crossing-gate.x),Math.abs(eye.x-gate.x));
    const amount=T.MathUtils.smoothstep(offset,gate.halfWidth-.069,gate.halfWidth+.131);
    eye.lerp({x:p.x,y:1.595,z:p.z},amount*clamp((eye.z-rail+.208)/gap,0,1));
    eye.y=Math.min(2.657,eye.y);
  }else if(Math.abs(crossing-gate.x)>gate.halfWidth+.294&&gap){
    const side=p.z<rail?-1:1;
    const limit=clamp((rail+side*.208-p.z)/gap,0,1);
    eye.lerp({x:p.x,y:1.595,z:p.z},1-limit);
  }else eye.y=Math.min(2.657,eye.y);
}

// A strut only shortens the boom while it lies between the player and
// the lens. Open water can still be used to frame an oblique crossing.
function bridgeCamera(eco){
  const beams=[],hit=new T.Vector3(),ray=new T.Ray();
  const bound=(x,z,w,d,y=0,h=7)=>{
    const a=new T.Vector3(x-w/2-.121,y-.147,z-d/2-.121);
    const b=new T.Vector3(x+w/2+.121,y+h+.147,z+d/2+.121);
    beams.push(new T.Box3(a,b));
  };
  for(const s of sides){
    bound(33*s,courtFront,19.83,1.958,0,10.52);
    for(const x of [21.74,46.9,73.1,99.1]){
      for(const d of sides)bound(s*x,quayZ+d*3.175,1.015,.944,0,10.52);
      bound(s*x,quayZ,.599,6.47,5.226,1.715);
      for(const d of sides)bound(s*x,quayZ+d*2.186,.322,1.972,6.51,2.184);
    }
    for(const d of sides){
      const x=60*s+11.79*d;
      for(const z of [4.1,16.3])bound(60*s+10.11*d,z,1.27,.91,0,5.08);
      bound(x,20.9,4.17,11.704);
      if(s<0&&d===s){
        bound(-71.382,38.304,.55,24.544,0,9.15);
        bound(-70.496,35.9,.813,.867,0,6.22);
      }else{
        bound(x,35.6,4.17,5.731);
        if(d===s)bound(x,29.03,4.17,6.87);
      }
      bound(60*s+d*7.121,37.462,4.483,.582,.5,2.81);
    }
  }
  return (p,eye)=>{
    suspension(p,eye,eco);
    ray.origin.set(p.x,1.59,p.z);
    const end=ray.direction.subVectors(eye,ray.origin).length();
    if(end<.04)return;
    ray.direction.divideScalar(end);
    let distance=end;
    for(const beam of beams)if(ray.intersectBox(beam,hit))
      distance=Math.min(distance,Math.max(.15,ray.origin.distanceTo(hit)-.19));
    ray.at(distance,eye);
  };
}

export function harbourBridges(options) {
  const {scene,add,addLabel,eco,stream}=options;
  const schoolLights=[];
  const animations=terraces.map(site=>{
    const s=Math.sign(site.x);
    const colors=s<0?[0xffbf66,0x973b42]:[0x8beadc,0x206065];
    span(add,s,18.64,50,...colors,eco);
    span(add,s,70,102.2,...colors,eco);
    schoolLights.push(trainingCourt({scene,add,label:addLabel,school:schools[+(s>0)],eco,stream}));
    return terrace(options,site,...colors);
  });
  const sphere=new T.Sphere(new T.Vector3(),1.91);
  return {
    camera:bridgeCamera(eco),
    schools(eye,bench){
      for(let i=0;i<schools.length;i++)schoolLights[i]?.(bench?.id!==schools[i].id,eye);
    },
    draw(t,eye,night=0,weather='clear'){for(const update of animations)update(t,eye,night,weather);},
    pick(ray,p){
      for(const site of terraces){
        if(Math.abs(p.x-site.x)>28)continue;
        sphere.center.set(site.x,instrumentHeight,site.z);
        if(ray.intersectsSphere(sphere))return site;
      }
    }
  };
}
