import * as T from 'three';
import { ridingCircuit,ridingPoint,boardRiding,ridingLaneLimit,runnerProfile } from '../content/StarRiding.js';
import { duelRunner } from './StarDuelRunner.js';
import { fitRunnerRider } from './RunnerRiderFit.js';
import { createTravellerParts,traveller } from './BeaconTraveller.js';
import { releaseDistrict } from './CampaignResources.js';

const up=new T.Vector3(0,1,0);
const still={phase:0,weight:0};
const clamp=T.MathUtils.clamp;
const ridingAltitude=128,inspectionAltitude=384;
export function ridingScene(scene,{eco=false,reduced=false}={}){
  const root=new T.Group();root.name='Circuit de Riding Duel';root.position.y=ridingAltitude;root.visible=false;scene.add(root);
  const geometry=new Set(),materials=new Set();
  const material=(color,roughness=.65,metalness=0,glow=false)=>{
    const m=glow?new T.MeshBasicMaterial({color,toneMapped:false}):new T.MeshStandardMaterial({color,roughness,metalness});materials.add(m);return m;
  };
  const road=material(0x30374a,.91),concrete=material(0x596378,.87),rail=material(0xc8d7e5,.38,.7),dark=material(0x0b1626,.62),gold=material(0xfbc56b,.4,.4),blue=material(0x78e0ff,.4,0,true),white=material(0xf0f0d7,.6);
  const skyline=material(0xa6c2ca,.48,.3),nightUniform={value:0};
  skyline.onBeforeCompile=shader=>{
    shader.uniforms.ridingNight=nightUniform;
    shader.vertexShader='varying vec3 ridingBuilding;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      vec4 facade=vec4(position,1.);
      #ifdef USE_INSTANCING
        facade=instanceMatrix*facade;
      #endif
      ridingBuilding=(modelMatrix*facade).xyz;`);
    shader.fragmentShader='varying vec3 ridingBuilding; uniform float ridingNight;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 facadeUv=fract(vec2(ridingBuilding.x+ridingBuilding.z,ridingBuilding.y)/vec2(1.65,3.1));
      float pane=step(.12,facadeUv.x)*step(facadeUv.x,.88)*step(.17,facadeUv.y)*step(facadeUv.y,.81);
      vec3 glazing=mix(vec3(.17,.3,.38),vec3(.35,.52,.62),smoothstep(.11,.81,facadeUv.y));
      diffuseColor.rgb=mix(vec3(.59,.68,.71),glazing,pane);`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      float floorLight=step(.48,fract(sin(dot(floor(ridingBuilding.xz/1.65),vec2(12.13,71.9))+floor(ridingBuilding.y/3.1)*9.4)*4381.81));
      totalEmissiveRadiance+=vec3(.8,.57,.29)*pane*floorLight*ridingNight*.65;`);
  };
  skyline.customProgramCacheKey=()=> 'riding-facades-1';
  const n=eco?192:384;
  function ribbon(a,b,y,mat){
    const vertices=[],indices=[];
    for(let i=0;i<=n;i++)for(const d of [a,b]){
      const p=ridingPoint(i/n*ridingCircuit.length,clamp(d,-4.1,4.1));
      const extra=d-clamp(d,-4.1,4.1);vertices.push(p.x-p.dz*extra,p.y+y,p.z+p.dx*extra);
    }
    for(let i=0;i<n;i++){const j=i*2;indices.push(j,j+1,j+2,j+1,j+3,j+2);}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();geometry.add(g);
    const m=new T.Mesh(g,mat);m.receiveShadow=true;root.add(m);return m;
  }
  ribbon(-5.5,5.5,0,road);ribbon(-6.3,-5.5,-.05,concrete);ribbon(5.5,6.3,-.05,concrete);
  for(const d of [-5.2,5.2]){ribbon(d-.075,d+.075,.012,white);ribbon(d-.05,d+.05,.94,blue);}
  for(const d of [-5.8,5.8]){ribbon(d-.12,d+.12,.5,rail);ribbon(d-.13,d+.13,.98,rail);}
  const frame=new T.Object3D();
  function batch(g,mat,count,pose){
    geometry.add(g);const mesh=new T.InstancedMesh(g,mat,count);mesh.castShadow=false;mesh.receiveShadow=true;
    for(let i=0;i<count;i++){pose(frame,i);frame.updateMatrix();mesh.setMatrixAt(i,frame.matrix);}root.add(mesh);return mesh;
  }
  batch(new T.BoxGeometry(.11,1.05,.11),rail,160,(o,i)=>{
    const d=i%2?-5.8:5.8,p=ridingPoint(Math.floor(i/2)/80*ridingCircuit.length,d);
    o.position.set(p.x-p.dz*(d-clamp(d,-4.1,4.1)),p.y+.44,p.z+p.dx*(d-clamp(d,-4.1,4.1)));o.rotation.set(0,p.yaw,0);
  });
  batch(new T.BoxGeometry(.08,.009,3),white,100,(o,i)=>{
    const p=ridingPoint(Math.floor(i/2)/50*ridingCircuit.length,i%2?-1.8:1.8);o.position.set(p.x,p.y+.014,p.z);o.rotation.set(0,p.yaw,0);
  });
  batch(new T.BoxGeometry(1.3,1,.08),gold,22,(o,i)=>{
    const p=ridingPoint(i/22*ridingCircuit.length,4.1);o.position.set(p.x-p.dz*1.72,p.y+.5,p.z+p.dx*1.72);o.rotation.set(0,p.yaw,0);
  });
  // The pit lane is a separate inner platform. There are no intersections
  // with the continuous two-lane road.
  const floor=new T.Mesh(new T.PlaneGeometry(178,58).rotateX(-Math.PI/2),dark);geometry.add(floor.geometry);floor.position.y=-1.05;root.add(floor);
  const ground=new T.Mesh(new T.PlaneGeometry(310,240).rotateX(-Math.PI/2),material(0x44615d,.98));geometry.add(ground.geometry);ground.position.y=-1.08;ground.receiveShadow=true;root.add(ground);
  const strut=new T.BoxGeometry(1.2,6,1.1);geometry.add(strut);
  for(const z of [21,35]){const m=new T.Mesh(strut,rail);m.name='Track gantry support';m.position.set(0,2,z);root.add(m);}
  const sign=new T.Mesh(new T.BoxGeometry(.7,1.2,15),dark);geometry.add(sign.geometry);sign.position.set(0,5.2,28);root.add(sign);
  const shape=new T.BoxGeometry(.08,.14,.6);geometry.add(shape);
  for(const [i,mat] of [blue,gold].entries())batch(shape,mat,9,(o,j)=>{o.position.set(.39,5.22,21.8+(j*2+i)*.73);o.rotation.set(0,0,0);});
  const finish=new T.BoxGeometry(.52,.01,.52);geometry.add(finish);
  batch(finish,white,20,(o,i)=>{o.position.set(i%2*.52-.26,.052,23+(Math.floor(i/2)+.5)*.52);o.rotation.set(0,0,0);});
  const runners=['yusei-go','wheel-of-fortune'].map(id=>duelRunner(id,{eco}));
  const shadowGeometry=new T.PlaneGeometry(1.3,3.1).rotateX(-Math.PI/2);geometry.add(shadowGeometry);
  const shadowMaterial=new T.ShaderMaterial({transparent:true,depthWrite:false,
    vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 vUv;void main(){vec2 q=(vUv-.5)*2.;float a=(1.-smoothstep(.15,1.,dot(q,q)))*.46;gl_FragColor=vec4(.015,.018,.025,a);}`});materials.add(shadowMaterial);
  const contacts=new T.InstancedMesh(shadowGeometry,shadowMaterial,2);contacts.frustumCulled=false;root.add(contacts);
  const parts=createTravellerParts({stars:false,reduced:true,eco});
  const riders=runners.map((machine,i)=>{
    const actor=traveller(i===0,i===0?0x193e79:0xf0e9ce,parts,i===0?0:7);
    actor.solo(eco?0:1);actor.root.rotation.y=Math.PI;machine.cockpit.add(actor.root);root.add(machine.root);
    const bones=actor.body.children.find(o=>o.isSkinnedMesh)?.skeleton?.bones||[];
    const byName=name=>bones.filter(b=>b.name===name);
    return {actor,bones,byName};
  });
  const helmets=runners.map((machine,i)=>{
    const {byName}=riders[i],head=byName('head')[0];
    const shell=new T.Mesh(new T.SphereGeometry(.181,eco?12:24,eco?8:16,0,Math.PI*2,0,Math.PI*.74),machine.materials.shell);geometry.add(shell.geometry);
    shell.name='Riding helmet';shell.position.set(0,.143,.003);head?.add(shell);
    const visor=new T.Mesh(new T.SphereGeometry(.185,eco?12:24,eco?6:10,Math.PI*.28,Math.PI*.44,Math.PI*.31,Math.PI*.3),dark);geometry.add(visor.geometry);visor.position.copy(shell.position);head?.add(visor);
    return shell;
  });
  // The vista has its own distant trackside skyline. Geometry, sky and
  // lighting are inherited from the active campaign renderer.
  batch(new T.BoxGeometry(1,1,1),skyline,38,(o,i)=>{
    const a=i/38*Math.PI*2,r=112+(i%3)*6;o.position.set(Math.cos(a)*r,5+i%9*1.2,Math.sin(a)*r*.62);
    o.scale.set(6+i%3*3,12+i%9*2.4,6);o.rotation.set(0,a,0);
  });
  const fill=new T.HemisphereLight(0xbcd8ff,0x293449,.8);root.add(fill);
  for(const child of root.children)if(!child.isLight&&child!==contacts&&!runners.some(m=>m.root===child))child.userData.ridingDecor=true;
  const inspectionFloor=new T.Mesh(new T.CircleGeometry(1,eco?48:96).rotateX(-Math.PI/2),concrete);
  geometry.add(inspectionFloor.geometry);inspectionFloor.visible=false;inspectionFloor.receiveShadow=true;root.add(inspectionFloor);
  const inspectionTarget=new T.Object3D(),inspectionLight=new T.DirectionalLight(0xffefd7,3);
  inspectionLight.target=inspectionTarget;inspectionLight.visible=false;root.add(inspectionLight,inspectionTarget);
  const riderEye=new T.Vector3();
  const selected=()=>0;
  function choose(machine){
    const id=runnerProfile(machine).id;
    const desired=[id,id==='yusei-go'?'wheel-of-fortune':'yusei-go'];
    for(let i=0;i<2;i++)if(runners[i].profile.id!==desired[i]){
      const previous=runners[i],next=duelRunner(desired[i],{eco});
      next.cockpit.add(riders[i].actor.root);helmets[i].material=next.materials.shell;
      root.add(next.root);runners[i]=next;previous.dispose();
    }
  }
  function cockpitVisibility(p){
    for(let i=0;i<riders.length;i++){
      const own=i===selected(p);
      riders[i].actor.root.visible=!own||!p.first;
      // The pilot sits ahead of the rear hoop, keeping the complete
      // vehicle visible from its actual eye position.
      for(const wheel of runners[i].wheels)wheel.visible=true;
    }
  }
  let disposed=false;
  let inspectionKey,inspectionBounds;
  let fogKey;
  const inspectionFog=new Map();
  function setInspectionFog(p){
    const key=p.inspection?p.machine:null;
    if(key===fogKey)return;
    for(const [m,fog] of inspectionFog){m.fog=fog;m.needsUpdate=true;}
    inspectionFog.clear();fogKey=key;
    if(key)for(const model of runners)model.root.traverse(o=>{
      for(const m of o.material?(Array.isArray(o.material)?o.material:[o.material]):[]){
        if(!m.fog||inspectionFog.has(m))continue;
        inspectionFog.set(m,m.fog);m.fog=false;m.needsUpdate=true;
      }
    });
  }
  function measureAssembly(){
    // updateWorldMatrix alone does not refresh SkinnedMesh.bindMatrixInverse.
    // Measuring before updateMatrixWorld would count the world altitude twice.
    runners[0].root.updateWorldMatrix(true,false);
    runners[0].root.updateMatrixWorld(true);
    const box=new T.Box3(),inverse=runners[0].root.matrixWorld.clone().invert();
    runners[0].root.traverse(o=>{
      if(!o.isMesh)return;
      for(let node=o;node;node=node.parent)if(!node.visible)return;
      if(o.isSkinnedMesh)o.computeBoundingBox();
      box.expandByObject(o);
    });
    box.applyMatrix4(inverse);return {size:box.getSize(new T.Vector3()),centre:box.getCenter(new T.Vector3())};
  }
  function ridePose(rider,t,machine){
    const {actor,byName}=rider;actor.update(reduced?0:t,still,false,0,0);
    const hips=byName('Hips')[0];if(hips){hips.position.y=.94;hips.rotation.set(0,0,0);}
    const torso=byName('Torso')[0];if(torso)torso.rotation.set(.22,0,0);
    byName('Thigh').forEach((b,i)=>b.rotation.set(-1.11,0,(i?1:-1)*.11));
    byName('Knee').forEach(b=>b.rotation.set(1.65,0,0));
    byName('Kneecap').forEach(b=>b.rotation.set(.825,0,0));
    byName('ankle').forEach(b=>b.rotation.set(-.35,0,0));
    byName('Shoulder').forEach((b,i)=>b.rotation.set(-.94,0,(i?1:-1)*.21));
    byName('Elbow').forEach(b=>b.rotation.set(-.62,0,0));
    byName('Elbow fold').forEach(b=>b.rotation.set(-.31,0,0));
    byName('wrist').forEach(b=>b.rotation.set(.12,0,0));
    if(actor.console)actor.console.scale.setScalar(.001);
    actor.root.updateWorldMatrix(true,true);
    fitRunnerRider(rider,machine);
  }
  function update(p,t=0,dt=0,night=0){
    if(disposed)return;
    root.visible=true;
    root.position.y=p.inspection?inspectionAltitude:ridingAltitude;
    choose(p.machine);
    setInspectionFog(p);
    p.measurement=runners[0].dimensions;
    for(const child of root.children)if(child.userData.ridingDecor)child.visible=!p.inspection;
    inspectionFloor.visible=inspectionLight.visible=!!p.inspection;
    runners[1].root.visible=!p.inspection;contacts.count=p.inspection?1:2;
    const edge=ridingLaneLimit(p.machine);p.lane=clamp(p.lane,-edge,edge);
    const wide=runners[0].profile.width>2.2;
    for(let i=0;i<runners.length;i++){
      const active=i===0;
      const distance=p.distance+(active||p.duel?0:17),lane=active?p.lane:p.rivalLane??(p.lane>0?-(wide?3.9:2.25):wide?3.9:2.25);
      const pose=ridingPoint(distance,lane);
      runners[i].root.position.set(pose.x,pose.y,pose.z);runners[i].root.rotation.y=pose.yaw;
      runners[i].animate(p.travel,pose.bank-(reduced?0:p.steer*.075*clamp(p.speed/10,0,1)));
      frame.position.set(pose.x,pose.y+.013,pose.z);frame.scale.set(Math.max(1,runners[i].profile.width/1.3),1,Math.max(1,runners[i].profile.length/3.1));frame.rotation.set(0,pose.yaw,pose.bank,'YXZ');frame.updateMatrix();contacts.setMatrixAt(i,frame.matrix);
      ridePose(riders[i],t,runners[i]);
    }
    contacts.instanceMatrix.needsUpdate=true;
    if(p.inspection){
      const m=runners[0],radius=Math.max(2,m.dimensions.length*.7,m.dimensions.width*.7);
      inspectionFloor.position.copy(m.root.position);inspectionFloor.position.y-=.015;
      inspectionFloor.scale.set(radius,1,radius);
      inspectionTarget.position.copy(m.root.position);inspectionTarget.position.y+=1;
      inspectionLight.position.copy(m.root.position).add(new T.Vector3(3,5,-4));
    }
    cockpitVisibility(p);
    if(p.inspection&&inspectionKey!==p.machine){inspectionBounds=measureAssembly();inspectionKey=p.machine;}
    if(!p.inspection){inspectionKey=null;inspectionBounds=null;}
    fill.intensity=p.inspection?1.8:.55+.35*night;
    nightUniform.value=night;
  }
  function camera(eye,aim,p,aspect=1){
    const pose=ridingPoint(p.distance,p.lane),direction=new T.Vector3(pose.dx,0,pose.dz);
    const origin=new T.Vector3(pose.x,pose.y+root.position.y,pose.z);
    const first=p.first;
    const profile=runnerProfile(p.machine),distance=Math.max(aspect<.8?5.8:5.1,profile.length*.8+3);
    cockpitVisibility(p);
    if(p.inspection){
      const m=runners[0],frame=inspectionBounds||measureAssembly(),d=frame.size,a=[0,Math.PI/2,Math.PI,-Math.PI/4][p.inspectionView||0];
      const width=Math.abs(Math.cos(a))*d.x+Math.abs(Math.sin(a))*d.z;
      const depth=Math.abs(Math.sin(a))*d.x+Math.abs(Math.cos(a))*d.z;
      const framedRadius=Math.max(depth*8,Math.max(width/Math.max(.29,aspect),d.y)*.5/Math.tan(T.MathUtils.degToRad(4))*1.12)*clamp(p.inspectionZoom??1,.65,1.4);
      const radius=Math.min(90,framedRadius),fov=framedRadius>90?T.MathUtils.radToDeg(2*Math.atan(Math.tan(T.MathUtils.degToRad(4))*framedRadius/90)):8;
      aim.copy(frame.centre);m.root.localToWorld(aim);
      eye.set(Math.sin(a)*radius,0,-Math.cos(a)*radius).applyAxisAngle(up,pose.yaw).add(aim);
      return {fov,up};
    }
    if(first){
      const rider=riders[selected(p)],head=rider.byName('head')[0];
      riderEye.set(0,.081,.149);head.localToWorld(riderEye);
      eye.copy(riderEye);
      aim.copy(eye).addScaledVector(direction,14);aim.y-=.24;
    }else{
      eye.copy(origin).addScaledVector(direction,-distance);eye.y+=2.38+Math.max(0,profile.seat-.86);
      eye.addScaledVector(new T.Vector3(-pose.dz,0,pose.dx),.44);
      aim.copy(origin).addScaledVector(direction,3.4);aim.y+=1.02;
    }
    return {fov:first?68:aspect<.8?77:62,up};
  }
  function court(site,t=0,machine='yusei-go',projectionLead=0){
    const state=boardRiding(machine),time=Number.isFinite(t)?Math.max(0,t):0;
    state.distance=(18+(reduced?0:time*6))%ridingCircuit.length;state.travel=reduced?0:time*6;
    state.lane=-Math.min(2.25,ridingLaneLimit(machine));state.speed=reduced?0:6;state.duel=true;
    state.rivalLane=runnerProfile(machine).width>2.2?3.9:2.25;
    const p=ridingPoint(state.distance+projectionLead,(state.lane+state.rivalLane)*.5);
    return {state,site:{...site,x:p.x,z:p.z,altitude:ridingAltitude+p.y,deckAngle:p.yaw+Math.PI/2}};
  }
  return {root,runners,riders,helmets,update,camera,court,
    hide(){root.visible=false;},
    dispose(){
      if(disposed)return;disposed=true;
      inspectionFog.clear();
      const used=new Set();root.traverse(o=>{if(o.geometry)used.add(o.geometry);});
      releaseDistrict(scene,root);
      for(const value of Object.values(parts))if(value?.isBufferGeometry&&!used.has(value))value.dispose();
    }
  };
}
