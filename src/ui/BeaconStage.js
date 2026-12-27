import * as T from 'three';
import { buildLandscape } from './BeaconLandscape.js';
import { islands, destinations, posts, beacon, archives, distance } from '../content/BeaconStory.js';
import { AdaptiveQuality, adaptiveBuffer, resolutionMode } from './ArenaBenchmark.js';
import { createTravellerParts, traveller } from './BeaconTraveller.js';

// Begin with the restored lens, then cut to the object in the dialogue.
export function beaconShot(eye, look, focus, elapsed, portrait, reduced, ending, morning=false) {
  const a=T.MathUtils.smoothstep(elapsed,0,3.1);
  const b=reduced ? .55 : T.MathUtils.smoothstep(elapsed,3.1,6.1);
  const island=islands[focus?.region??0];
  if(morning) {
    const dawn=reduced ? 1 : T.MathUtils.smoothstep(elapsed,0,6);
    // Portrait gets a full aerial view of the three islands instead of
    // cropping the outer two at the left and right edges.
    if(portrait) eye.set(-11+15*dawn,146-13*dawn,154-8*dawn);
    else eye.set(-10+18*dawn,53-14*dawn,53-4*dawn);
    look.set(0,2,-17);
  } else if(!focus) {
    const t=reduced ? .55 : T.MathUtils.smoothstep(elapsed,0,6);
    eye.set(-9+8*t,10-5*t,21-8*t);
    look.set(-1+t,3.6-t*1.45,-1+4*t);
  } else if(!reduced && elapsed<3.1) {
    const angle=(a-.45)*(focus.index%2===1?-1:1)*1.25;
    eye.set(island.x+Math.sin(angle)*9.4,4.7+a*2.7,island.z+Math.cos(angle)*9.4);
    look.set(island.x,5,island.z);
  } else if(focus.id===beacon.id) {
    const tide=ending==='tide';
    if(portrait) eye.set(16+b*3,10+b*3,-19+b);
    else eye.set(tide?10+3*b:2+b*4,17+b*3,-18-b);
    look.set(-.6,.65,-23);
  } else switch(focus.index) {
    case 0:
      eye.set(13-b,6+b*2,-20);
      look.set(4,1,-22);
      break;
    case 1:
      eye.set(6-3*b,1.75,-29.5);
      look.set(4,1.9,-22);
      break;
    case 2: case 6: {
      const archive=archives[focus.region];
      eye.set(archive.x+3-2*b,2.6-b,archive.z+4.6-b);
      look.set(archive.x,1.43,archive.z);
      break;
    }
    case 3:
      eye.set(-25-b*5,12-3*b,-16-2*b);
      look.set(-30,4.5,-33);
      break;
    case 4:
      eye.set(1+5*b,13-b,-15.5-b);
      look.set(-.6,.4,-23);
      break;
    case 5:
      eye.set(-15+3*b,4.4+3*b,-20);
      look.set(-4.7,1.45,-24);
      break;
    case 7:
      eye.set(-8+b*9,13,-24-b);
      look.set(15+15*b,4,-33);
      break;
    case 8:
      eye.set(16-b*3,8+3*b,-25.5);
      look.set(2,.8,-22);
      break;
    case 9:
      eye.set(.4,2+1.6*b,-18.3);
      look.set(-.6,-.78,-23);
      break;
    case 10:
      eye.set(-13+2*b,8,-20.4);
      look.set(-6,.4,-24);
      break;
    default:
      eye.set(30+3*b,6-b,-27-b);
      look.set(30,5.55,-33);
  }
}

function questStar() {
  const shape=new T.Shape();
  for(let i=0;i<10;i++) {
    const angle=i*Math.PI/5, r=i%2 ? .115 : .27;
    const x=Math.sin(angle)*r, y=Math.cos(angle)*r;
    if(i===0) shape.moveTo(x,y);
    else shape.lineTo(x,y);
  }
  return new T.ShapeGeometry(shape);
}

export function createBeaconStage(canvas, wins, found, reduced) {
  const mode=resolutionMode(window),eco=mode==='eco';
  const quality=mode==='adaptive'?new AdaptiveQuality():null;
  const renderer = new T.WebGLRenderer({canvas,antialias:!eco,powerPreference:'high-performance'});
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.12;
  renderer.shadowMap.enabled=!eco;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  const obstacles=[];
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(51,1,.12,390);
  const time={value:0}, scenery=buildLandscape(scene,time,wins,found,obstacles,eco);
  const parts=createTravellerParts();
  const hero=traveller(true,0x293d68,parts);
  scene.add(hero.root);
  const star=questStar();
  const crystal=new T.OctahedronGeometry(.15);
  const people=posts.map((p,i)=>{
    const actor=traveller(false,[0xbb3831,0x078479,0x7d428f][p.region],parts,i%4);
    actor.root.position.set(p.x,.12,p.z);
    const marker=new T.Mesh(crystal,
      new T.MeshBasicMaterial({color:i<wins?0x63ffe5:i===wins?0xffdc79:0x9796ac}));
    marker.scale.y=1.5;
    const quest=new T.Mesh(star,new T.MeshBasicMaterial({color:0x50fff1,side:T.DoubleSide,toneMapped:false}));
    actor.root.add(marker,quest); scene.add(actor.root);
    return { ...actor,p,marker,quest };
  });
  const vectors=Array.from({length:destinations.length},()=>new T.Vector3());
  const walk={weight:0,phase:0}, idle={weight:0,phase:0};
  const cameraGoal=new T.Vector3(), look=new T.Vector3(), aim=new T.Vector3();
  let lastView='',lastSpot=null;
  function size() {
    const w=canvas.clientWidth||1,h=canvas.clientHeight||1;
    camera.aspect=w/h;
    camera.fov=camera.aspect<.82?62:51;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(quality?adaptiveBuffer(w,h,window.devicePixelRatio||1,0,false,quality.level).ratio:Math.min(window.devicePixelRatio || 1,eco?1:1.55,
      Math.sqrt((eco?720000:1940000)/(w*h))));
    renderer.setSize(w,h,false);
  }
  size();
  const resize=new ResizeObserver(size);
  resize.observe(canvas);
  let resizePending=false;
  function draw({spot,yaw,focus,view,elapsed,dt,zoom,ending,questPosts=[],morning=false}) {
    if(resizePending) {size(); resizePending=false;}
    const t=time.value+=reduced?0:dt, aspect=camera.aspect;
    const portrait=aspect<.82, cinematic=view==='film';
    const walking=lastSpot && distance(spot,lastSpot)>.0001;
    const targetAngle=walking? Math.atan2(spot.x-lastSpot.x,spot.z-lastSpot.z)
      :focus?Math.atan2(focus.x-spot.x,focus.z-spot.z):Math.PI+yaw;
    const player=hero.root;
    player.position.set(spot.x,.016,spot.z);
    player.rotation.y+=Math.atan2(Math.sin(targetAngle-player.rotation.y),
      Math.cos(targetAngle-player.rotation.y))*(reduced || !lastSpot ? 1:1-Math.exp(-15*dt));
    walk.phase+=walking&&!reduced?distance(spot,lastSpot)*3.1:0;
    walk.weight=T.MathUtils.damp(walk.weight,walking&&!reduced?1:0,15,dt);
    hero.update(t,walk,false);
    lastSpot=spot;
    for(const {root,update,p,marker,quest} of people) {
      const near=distance(p,spot);
      quest.visible=focus!==p && questPosts.includes(p.index);
      marker.visible=focus!==p && !quest.visible;
      marker.position.y=2.62+.12*Math.sin(t*2+p.index);
      marker.rotation.y=t*1.8;
      quest.position.y=marker.position.y;
      root.visible=near<35 || cinematic;
      if (!root.visible) continue;
      const turn=near<6?Math.atan2(spot.x-p.x,spot.z-p.z):0;
      const diff=turn-root.rotation.y;
      root.rotation.y+=Math.atan2(Math.sin(diff),Math.cos(diff))*(reduced || focus===p ? 1:1-Math.exp(-7*dt));
      update(t+p.index,idle,focus===p&&!reduced);
    }
    const a=focus||spot;
    const beat = reduced ? .5 : T.MathUtils.smoothstep(elapsed,0,5);
    const key=view+(focus?.id||'');
    if(cinematic) {
      beaconShot(cameraGoal,look,focus,elapsed,portrait,reduced,ending,morning);
    } else if(view==='talk' && focus?.id===beacon.id) {
      cameraGoal.set(a.x+2.7,3.8,a.z+9);
      look.set(a.x,4.1,a.z);
    } else if(view==='talk' && focus) {
      const angle=Math.atan2(spot.x-a.x,spot.z-a.z)+.68+.12*beat;
      const d=(portrait?3.7:2.86)-beat*.27;
      cameraGoal.set(a.x+Math.sin(angle)*d,1.74,a.z+Math.cos(angle)*d);
      look.set(a.x,portrait ? .97 : 1.25,a.z);
    } else {
      const range=zoom*(portrait?7.4:5.7);
      const dirX=Math.sin(yaw),dirZ=Math.cos(yaw);
      // Pull forward when the orbit would pass through an arch support.
      let clear=range;
      for(const obstacle of obstacles) {
        const dx=obstacle.x-spot.x,dz=obstacle.z-spot.z;
        if(Math.abs(dx*dirZ-dz*dirX)>obstacle.r) continue;
        const along=dx*dirX+dz*dirZ;
        if(along>0) clear=Math.min(clear,Math.max(1.24,along-obstacle.r));
      }
      cameraGoal.set(spot.x+dirX*clear,1.42+clear*.37,spot.z+dirZ*clear);
      look.set(spot.x-dirX*1.86,1.32,spot.z-dirZ*1.86);
    }
    const lerp=lastView===key&&!reduced&&view!=='film'?1-Math.exp(-dt*12):1;
    camera.position.lerp(cameraGoal,lerp); aim.lerp(look,lerp);

    camera.lookAt(aim);
    for(const {quest} of people) if(quest.visible) quest.lookAt(camera.position);
    lastView=key;
    const dawn=morning ? (reduced||!cinematic ? 1 : T.MathUtils.smoothstep(elapsed,0,5)) : 0;
    scenery(camera,t,ending,dawn,morning && cinematic);
    const now=performance.now();
    renderer.render(scene,camera);
    if(quality) {
      const level=quality.level;
      quality.sample(now,performance.now()-now);
      if(quality.level!==level) resizePending=true;
    }
  }
  function pick(x,y) {
    const r=canvas.getBoundingClientRect();
    let nearest=null,best=Infinity;
    destinations.forEach((d,i)=>{
      const v=vectors[i].set(d.x,d.id===beacon.id?5.5:1.43,d.z).project(camera);
      if(v.z< -1||v.z>1) return;
      const delta=Math.hypot((v.x+1)*r.width*.5+r.left-x,(1-v.y)*r.height*.5+r.top-y);
      if(delta<best && delta<Math.min(96,Math.max(26,r.height*.65/
        Math.hypot(camera.position.x-d.x,camera.position.z-d.z)))) {
        nearest=d; best=delta;
      }
    });
    return nearest;
  }
  return {draw,pick,dispose(){
    resize.disconnect();
    const resources=new Set();
    scene.traverse(o=>{
      if (o.isInstancedMesh||o.isLight) o.dispose?.();
      if(o.geometry) resources.add(o.geometry);
      if(o.material) resources.add(o.material);
      if(o.material?.map) resources.add(o.material.map);
    });
    for(const item of resources) item.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }};
}
