import * as T from 'three';
import { eyeCamera } from './CampaignView.js';
import { islandQualityKey,preference } from './StarCityProfile.js';
import { awaitExhibits,photograph,islandShot } from './CampaignTable.js';
import { buildLandscape, lightAt } from './BeaconLandscape.js';
import { islands, bridges, stops, posts, beacon, archives, distance, pier } from '../content/BeaconStory.js';
import { harbourFleet } from './StarFleet.js';
import { baySignal } from './BaySignal.js';
import { bayDistant } from './BayDistant.js';
import { campaignLens } from './CampaignLens.js';
import { linkCamera, sailingPose } from './BayLink.js';
import { AdaptiveQuality, adaptiveBuffer, resolutionMode } from './ArenaBenchmark.js';
import { createTravellerParts, traveller } from './BeaconTraveller.js';
import { crowdBatches } from './StarCityCrowd.js';
import { campaignResources,sizeBuffer,renderWorld } from './CampaignResources.js';
import { staticStreet } from './CampaignIdle.js';
import { bayReflection } from './BayReflection.js';
import { encounterStage,encounterLens } from './CampaignEncounter.js';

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

// Clip the actual smoothed orbit, including a fast change of side. The
// previous camera arm's minimum length could put its eye inside a pillar.
export function limitBeaconOrbit(eye,look,spot,portrait,obstacles){
  const range=distance(spot,eye);
  const sx=(eye.x-spot.x)/(range||1),sz=(eye.z-spot.z)/(range||1);
  let clear=range;
  for(const {x,z,r} of obstacles){
    const dx=x-spot.x,dz=z-spot.z;
    const along=dx*sx+dz*sz,across=dx*sz-dz*sx;
    if(along<=0||Math.abs(across)>r)continue;
    const entry=along-Math.sqrt(Math.max(0,r*r-across*across));
    clear=Math.min(clear,Math.max(.06,entry-.09));
  }
  const lift=.84*(1-T.MathUtils.smoothstep(clear,1.24,4.35));
  eye.set(spot.x+sx*clear,1.53+clear*.33+lift,spot.z+sz*clear);
  // Keep the eye below the swept gimbals and the high bridge signs.
  for(const island of islands){
    const d=distance(eye,island);
    if(d<5)eye.y=Math.min(eye.y,2.52+1.83*T.MathUtils.smoothstep(d,2.93,5));
  }
  for(const b of bridges){
    const d=distance(eye,b);
    if(d<6)eye.y=Math.min(eye.y,5.08+.68*T.MathUtils.smoothstep(d,3.8,6));
  }
  look.y=1.36+(portrait?.47:.9)*T.MathUtils.smoothstep(clear,1.24,6.12);
  return clear>1.24;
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

export function createBeaconStage(canvas, wins, found, reduced, mode=preference(window,islandQualityKey)||resolutionMode(window)) {
  const eco=mode==='eco',ultra=mode==='ultra';
  const quality=mode==='adaptive'?new AdaptiveQuality():null;
  const options={antialias:!eco,powerPreference:'high-performance'};
  if(!canvas.getContext('webgl2',{...options,alpha:true}))return null;
  const renderer = new T.WebGLRenderer({canvas,...options});
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.12;
  renderer.shadowMap.enabled=!eco;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  const obstacles=[];
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(51,1,.12,390);
  const strait=baySignal(scene,{island:true,eco,reduced});
  const distant=bayDistant(scene,{island:true,eco,reduced});
  const lens=ultra?campaignLens(renderer):null;
  const time={value:0}, exhibits=[],scenery=buildLandscape(scene,time,wins,found,obstacles,eco,exhibits);
  const sky=scene.getObjectByName('Le ciel du détroit');
  const mirror=eco?null:bayReflection(scene,renderer,scene.getObjectByName('Le chenal'),[sky],ultra);
  const encounter=encounterStage(scene,true);
  const launch=harbourFleet(scene,true),light=lightAt(wins);
  const parts=createTravellerParts();
  const hero=traveller(true,0x293d68,parts);
  scene.add(hero.root);
  const star=questStar();
  const crystal=new T.OctahedronGeometry(.15);
  const people=posts.map((p,i)=>{
    const tint=new T.Color([0xbb3831,0x078479,0x7d428f][p.region]);
    const actor=traveller(false,tint,parts,i%4,i);
    actor.root.position.set(p.x,.12,p.z);
    const marker=new T.Mesh(crystal,
      new T.MeshBasicMaterial({color:i<wins?0x63ffe5:i===wins?0xffdc79:0x9796ac}));
    marker.scale.y=1.5;
    const quest=new T.Mesh(star,new T.MeshBasicMaterial({color:0x50fff1,side:T.DoubleSide,toneMapped:false}));
    scene.add(actor.root);
    return { actor,tint,p,marker,quest };
  });
  const crowd=crowdBatches(scene,parts,[{actor:hero,tint:new T.Color(0x293d68)},...people],null,eco);
  // Keep the changing quest indicators independent from the shared rig parts.
  for(const {actor,marker,quest} of people)actor.root.add(marker,quest);
  const vectors=Array.from({length:stops.length},()=>new T.Vector3());
  const walk={weight:0,phase:0}, idle={weight:0,phase:0};
  const cameraGoal=new T.Vector3(), look=new T.Vector3(), aim=new T.Vector3();
  let lastView='',lastSpot=null;
  function size() {
    const w=canvas.clientWidth||1,h=canvas.clientHeight||1;
    camera.aspect=w/h;
    camera.fov=camera.aspect<.82?66:61;
    camera.updateProjectionMatrix();
    sizeBuffer(renderer,w,h,quality?adaptiveBuffer(w,h,window.devicePixelRatio||1,0,false,quality.level).ratio:Math.min(window.devicePixelRatio || 1,eco?1:ultra?2:1.55,
      Math.sqrt((eco?720000:ultra?3760000:1940000)/(w*h))));
  }
  size();
  const stillStreet=reduced?staticStreet(canvas,exhibits):null;
  let resizePending=false;
  const resize=new ResizeObserver(()=>{resizePending=true;});
  resize.observe(canvas);
  const disposeResources=campaignResources(renderer,scene,mirror);
  function draw({spot,yaw,focus,view,elapsed,dt,zoom,ending,questPosts=[],morning=false,passagePhase=0,deckView=null,
    first=false,pitch=0}) {
    const atEye=first&&view==='walk';
    if(resizePending&&view!=='table') {size(); resizePending=false;stillStreet?.invalidate();}
    if(stillStreet?.skip(view,spot,yaw,atEye?-1:zoom,atEye?pitch:0,questPosts))return;
    const t=time.value+=reduced?0:dt, aspect=camera.aspect;
    const portrait=aspect<.82, cinematic=view==='film',versus=view==='versus';
    const stride=lastSpot?distance(spot,lastSpot):0;
    const jump=stride>5;
    const walking=!jump&&stride>.0001;
    const targetAngle=walking? Math.atan2(spot.x-lastSpot.x,spot.z-lastSpot.z)
      :focus?Math.atan2(focus.x-spot.x,focus.z-spot.z):Math.PI+yaw;
    const player=hero.root;
    const crossing=view==='strait',berth=focus===pier&&['talk','landing'].includes(view);
    player.visible=view!=='table'&&!crossing&&!berth;
    player.position.set(spot.x,.016,spot.z);
    player.rotation.y+=Math.atan2(Math.sin(targetAngle-player.rotation.y),
      Math.cos(targetAngle-player.rotation.y))*(reduced||!lastSpot||jump?1:1-Math.exp(-15*dt));
    walk.phase+=walking&&!reduced?stride*3.1:0;
    walk.weight=T.MathUtils.damp(walk.weight,walking&&!reduced?1:0,15,dt);
    hero.update(t,walk,false);
    lastSpot=spot;
    for(const {actor:{root,update},p,marker,quest} of people) {
      const near=distance(p,spot);
      quest.visible=focus!==p && questPosts.includes(p.index);
      marker.visible=focus!==p && !quest.visible;
      marker.position.y=2.62+.12*Math.sin(t*2+p.index);
      marker.rotation.y=t*1.8;
      quest.position.y=marker.position.y;
      root.visible=view!=='table'&&(!versus||p===focus)&&(near<35||cinematic);
      if (!root.visible) continue;
      const turn=near<6?Math.atan2(spot.x-p.x,spot.z-p.z):0;
      const diff=turn-root.rotation.y;
      root.rotation.y+=Math.atan2(Math.sin(diff),Math.cos(diff))*(reduced || focus===p ? 1:1-Math.exp(-7*dt));
      update(t+p.index,idle,focus===p&&!reduced);
    }
    const a=focus||spot;
    const beat = reduced ? .5 : T.MathUtils.smoothstep(elapsed,0,5);
    const key=atEye?'eyes':view+(focus?.id||'');
    encounter.draw(versus&&focus,focus?.id,elapsed,camera.aspect,hero,versus&&people[focus.index].actor,cameraGoal,look);
    let passage;
    if(crossing||berth){
      passage=linkCamera(cameraGoal,look,aspect,true,crossing?elapsed:null,reduced,deckView);
    } else if(view==='table'){
      islandShot(islands[focus.region],focus,cameraGoal,look);
    }else if(cinematic) {
      beaconShot(cameraGoal,look,focus,elapsed,portrait,reduced,ending,morning);
    } else if(view==='talk' && focus?.id===beacon.id) {
      cameraGoal.set(a.x+2.7,3.8,a.z+9);
      look.set(a.x,4.1,a.z);
    } else if(view==='talk' && focus) {
      const angle=Math.atan2(spot.x-a.x,spot.z-a.z)+.68+.12*beat;
      const d=(portrait?3.7:2.86)-beat*.27;
      cameraGoal.set(a.x+Math.sin(angle)*d,1.74,a.z+Math.cos(angle)*d);
      look.set(a.x,portrait ? .97 : 1.25,a.z);
    } else if(atEye) {
      eyeCamera(cameraGoal,look,spot,yaw,pitch);
      player.visible=false;
    } else if(!versus) {
      const range=zoom*(portrait?7.4:6.78);
      const dirX=Math.sin(yaw),dirZ=Math.cos(yaw);
      cameraGoal.set(spot.x+dirX*range,1.53+range*.33,spot.z+dirZ*range);
      look.set(spot.x-dirX*1.86,1.36,spot.z-dirZ*1.86);
    }
    const lerp=lastView===key&&!jump&&!reduced&&!cinematic&&!crossing&&!versus&&!atEye&&view!=='table'?1-Math.exp(-dt*12):1;
    if(lerp===1){camera.position.copy(cameraGoal);aim.copy(look);}
    else {camera.position.lerp(cameraGoal,lerp);aim.lerp(look,lerp);}
    if(view==='walk'&&!atEye)player.visible=limitBeaconOrbit(camera.position,aim,spot,portrait,obstacles);

    const fov=versus?encounterLens(aspect):atEye?portrait?75:69:portrait?66:61;
    if(view!=='table'&&camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix();}
    camera.lookAt(aim);
    for(const {quest} of people) if(quest.visible) quest.lookAt(camera.position);
    lastView=key;
    const dawn=morning ? (reduced||!cinematic ? 1 : T.MathUtils.smoothstep(elapsed,0,5)) : 0;
    const level=quality?.level||0;
    renderer.shadowMap.enabled=!eco&&level<3;
    scenery(camera,t,ending,dawn,morning && cinematic,canvas.height,level);
    launch(camera,t,light.night*(1-dawn),passage||{pose:sailingPose(true,0)});
    strait.draw(passagePhase,t,crossing||berth||Math.hypot(camera.position.x,camera.position.z-15)<50);
    crowd(camera,level);
    const now=performance.now();
    distant.draw(camera,t,light.night*(1-dawn),true);
    mirror?.paint(camera,view!=='table'&&(ultra||level===0&&(berth||crossing||cinematic)));
    renderWorld(renderer,scene,camera,mirror);
    if(lens&&view!=='table'){
      const {sun,night}=sky.material.uniforms;
      lens.paint(camera,sun.value,night.value,'cinema');
    }
    if(quality&&view!=='table') {
      quality.sample(now,performance.now()-now);
      if(quality.level!==level) resizePending=true;
    }
  }
  function pick(x,y) {
    const r=canvas.getBoundingClientRect();
    let nearest=null,best=Infinity;
    stops.forEach((d,i)=>{
      const height=d===beacon?5.5:d.kind==='archive'?1.61:1.43;
      const v=vectors[i].set(d.x,height,d.z).project(camera);
      if(v.z< -1||v.z>1) return;
      const delta=Math.hypot((v.x+1)*r.width*.5+r.left-x,(1-v.y)*r.height*.5+r.top-y);
      if(delta<best && delta<Math.min(96,Math.max(26,r.height*.65/
        Math.hypot(camera.position.x-d.x,camera.position.z-d.z)))) {
        nearest=d; best=delta;
      }
    });
    return nearest;
  }
  const venuePhoto=(focus,state)=>photograph(canvas,renderer,camera,()=>draw({
    view:'table',spot:state.spot,focus,dt:0,elapsed:0,yaw:0,zoom:1,ending:state.ending,morning:state.morning
  }));
  return {draw,pick,venuePhoto,mode,context:()=>renderer.getContext(),ready:()=>awaitExhibits(exhibits),dispose(){
    stillStreet?.dispose();
    strait.dispose();
    distant.dispose();
    lens?.dispose();
    encounter.dispose();
    resize.disconnect();
    disposeResources();
  }};
}
