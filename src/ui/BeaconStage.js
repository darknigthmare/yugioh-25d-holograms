import * as T from 'three';
import { buildLandscape } from './BeaconLandscape.js';
import { islands, destinations, posts, beacon, distance } from '../content/BeaconStory.js';
import { AdaptiveQuality, adaptiveBuffer, resolutionMode } from './ArenaBenchmark.js';



// Joint pivots at the hips, knees, shoulders and elbows. Clothing is shared
// by anonymous projections of the existing duelists, with no card artwork.
function traveller(player, tint, parts, rank) {
  const root = new T.Group(), body = new T.Group();
  root.add(body);
  const gold = parts.gold, navy = parts.dark;
  const fabric = new T.MeshStandardMaterial({ color:tint, roughness:.74, flatShading:true });
  function add(owner, geometry, material, x,y,z, w,h,d, tilt=0,roll=0) {
    const m = new T.Mesh(geometry,material);
    m.position.set(x,y,z); m.scale.set(w,h,d); m.rotation.set(tilt,0,roll);
    m.castShadow=true;
    owner.add(m);
    return m;
  }
  function joint(parent,x,y,z) {
    const group = new T.Group();
    group.position.set(x,y,z); parent.add(group);
    return group;
  }
  const {tube,orb,cone,block,shine}=parts;
  const head = joint(body,0,1.58,0);
  add(head,orb,navy,0,.115,.014,.19,.211,.19);
  add(head,orb,fabric,0,.155,-.045,.223,.275,.21);
  add(head,cone,fabric,0,.318,-.055,.186,.235,.164,-.46);
  add(head,orb,gold,0,.16,.146,.169,.087,.07);
  add(head,orb,shine,0,.17,.19,.112,.017,.041);
  add(head,block,gold,0,.236,.153,.085,.085,.042,0,.78);
  add(body,tube,fabric,0,1.16,0,.315,.62,.207,Math.PI);
  add(body,tube,navy,0,.90,0,.3,.28,.234);
  add(body,tube,gold,0,1.02,0,.263,.077,.21);
  add(body,block,gold,0,1.22,.195,.13,.13,.03,0,.78);
  add(body,tube,fabric,0,1.475,0,.343,.174,.26);
  add(body,tube,gold,0,1.4,0,.342,.038,.257);
  if(rank===1) {
    for(const dir of [-1,1]) add(head,cone,gold,dir*.15,.35,-.054,.075,.32,.076,-.8,-dir*.28);
    add(head,block,navy,0,.011,.183,.21,.062,.1,.33);
  }
  if(rank===2) {
    add(head,tube,gold,0,.236,-.03,.38,.045,.36);
    add(head,cone,fabric,0,.38,-.04,.4,.32,.36);
  }
  if(rank===3) {
    for(let i=-2;i<=2;i++) add(head,cone,gold,i*.074,.31,.093,.052,.34-.036*Math.abs(i),.05,-.38,-i*.18);
    add(body,block,shine,0,1.22,.21,.067,.067,.03,0,.78);
  }
  const cloak = joint(body,0,1.46,-.135);
  add(cloak,tube,fabric,0,-.565,-.114,.43,1.12,.235,.16);
  add(cloak,tube,gold,0,-1.11,-.2,.43,.042,.237,.16);
  for (const [dy,size] of [[-.35,.25],[-.65,.115]]) {
    add(cloak,block,gold,0,dy,-.411-.16*dy,size,size,.05,.16,.785);
    add(cloak,block,navy,0,dy,-.433-.16*dy,size*.68,size*.68,.05,.16,.785);
  }
  const limbs=[-1,1].map(s=>{
    const leg=joint(body,s*.132,.893,0), shin=joint(leg,0,-.415,0);
    add(leg,tube,navy,0,-.207,0,.105,.425,.116,Math.PI);
    add(shin,tube,navy,0,-.19,0,.098,.39,.11,Math.PI);
    add(shin,tube,gold,0,-.155,0,.105,.034,.112);
    add(shin,orb,navy,0,-.407,.045,.112,.079,.17);
    const arm=joint(body,s*.302,1.389,0), forearm=joint(arm,0,-.312,0);
    add(arm,orb,fabric,s*.023,-.043,0,.159,.18,.176);
    add(arm,tube,navy,0,-.17,0,.111,.31,.117,Math.PI);
    add(forearm,tube,fabric,0,-.114,0,.109,.266,.117);
    add(forearm,tube,gold,0,-.226,0,.112,.054,.116);
    add(forearm,orb,navy,0,-.306,0,.077,.104,.09);
    if (s===-1) add(forearm,block,shine,-.103,-.126,0,.045,.131,.341,-.34);
    return {leg,shin,arm,forearm,s};
  });
  return {root,update(t,walk,gesture) {
    const breath=Math.sin(t*2.6);
    body.position.y=.008*breath+.055*Math.abs(Math.sin(walk.phase))*walk.weight;
    body.rotation.y=.096*Math.sin(walk.phase)*walk.weight;
    cloak.rotation.x=.1+.29*walk.weight+.045*Math.sin(t*3);
    head.rotation.x=(gesture ? .08*Math.sin(t*5):0)+.033*breath;
    head.rotation.y=(player ? .04 : .15)*Math.sin(t*1.6);
    for(const {leg,shin,arm,forearm,s} of limbs) {
      const swing=Math.sin(walk.phase)*s*walk.weight;
      leg.rotation.x=.53*swing-.08*walk.weight;
      shin.rotation.x=.62*Math.max(0,Math.cos(walk.phase)*s)*walk.weight;
      arm.rotation.z=s*(.22+.04*breath);
      arm.rotation.x=-.44*swing-(s===1&&gesture ? .86+.26*breath:0);
      forearm.rotation.x=-(s===-1&&!player ? .91:.23)-(s===1&&gesture ? .91:0);
    }
  }};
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
  const time={value:0}, scenery=buildLandscape(scene,time,wins,found,obstacles);
  const parts={
    orb:new T.SphereGeometry(1,14,10),tube:new T.CylinderGeometry(.76,1,1,10),
    cone:new T.ConeGeometry(1,1,10),block:new T.BoxGeometry(),
    dark:new T.MeshStandardMaterial({color:0x151d3b,roughness:.7}),
    gold:new T.MeshStandardMaterial({color:0xf7b655,roughness:.31,metalness:.4}),
    shine:new T.MeshBasicMaterial({color:0x9affff,toneMapped:false})
  };
  const hero=traveller(true,0x293d68,parts);
  scene.add(hero.root);
  const people=posts.map((p,i)=>{
    const actor=traveller(false,[0xbb3831,0x078479,0x7d428f][p.region],parts,i%4);
    actor.root.position.set(p.x,.12,p.z);
    const marker=new T.Mesh(new T.OctahedronGeometry(.15),
      new T.MeshBasicMaterial({color:i<wins?0x63ffe5:i===wins?0xffdc79:0x9796ac}));
    marker.scale.y=1.5;
    actor.root.add(marker); scene.add(actor.root);
    return { ...actor,p,marker };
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
  function draw({spot,yaw,focus,view,elapsed,dt,zoom,ending}) {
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
    for(const {root,update,p,marker} of people) {
      const near=distance(p,spot);
      marker.visible=focus!==p;
      marker.position.y=2.62+.12*Math.sin(t*2+p.index);
      marker.rotation.y=t*1.8;
      root.visible=near<35 || cinematic;
      root.rotation.y=near<6?Math.atan2(spot.x-p.x,spot.z-p.z):0;
      update(t+p.index,idle,focus===p&&!reduced);
    }
    const a=focus||spot, island=islands[focus?.region??0];
    const smooth = x=>x*x*(3-2*x);
    const beat = reduced ? .5 : smooth(Math.min(1,elapsed/5));
    const key=view+(focus?.id||'');
    if(cinematic) {
      const atSea=focus && (focus===beacon || [0,4,5,8,10].includes(focus.index));
      if(atSea && (reduced || elapsed>3.1)) {
        const pan=reduced ? .55 : smooth(Math.min(1,(elapsed-3.1)/3.7));
        const tide=ending==='tide';
        // Look down the channel in portrait to keep both ships in frame.
        if (portrait) cameraGoal.set(16+pan*3,9+pan*3,-19+pan);
        else cameraGoal.set(tide?-6+8*pan:10-9*pan,6.7+pan*3,-10-2*pan);
        look.set(-.6,.18,-23);
      } else if(focus===beacon) {
        const angle=(beat-.45)*1.62;
        cameraGoal.set(a.x+Math.sin(angle)*10,4.7+beat*3.1,a.z+Math.cos(angle)*10);
        look.set(a.x,4.65,a.z);
      } else if (focus) {
        const reverse=focus.index%2===1?-1:1;
        cameraGoal.set(island.x+reverse*(-8+beat*12),3.2+beat*4.4,island.z+12);
        look.set(island.x,4.35,island.z);
      } else {
        cameraGoal.set(-10+8*beat,8-3*beat,22-9*beat);
        look.set(-1+beat,3.6-beat*1.45,-1+4*beat);
      }
    } else if(view==='talk' && focus===beacon) {
      cameraGoal.set(a.x+2.7,3.8,a.z+9);
      look.set(a.x,4.1,a.z);
    } else if(view==='talk' && focus) {
      const angle=Math.atan2(spot.x-a.x,spot.z-a.z)+.68+.12*beat;
      const d=(portrait?3.9:3.26)-beat*.27;
      cameraGoal.set(a.x+Math.sin(angle)*d,1.72,a.z+Math.cos(angle)*d);
      look.set(a.x,portrait ? .82 : 1.12,a.z);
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
    lastView=key;
    scenery(camera,t,ending);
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
      const v=vectors[i].set(d.x,d===beacon?5.5:1.43,d.z).project(camera);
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
