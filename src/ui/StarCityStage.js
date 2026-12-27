import { sceneBytes } from './StarCityProfile.js';
import * as T from 'three';
import { approach } from './StarCityWalk.js';
import { createCeremony } from './StarCityCeremony.js';
import { pavingMaterial } from './StarCityMetal.js';
import { createCityRoutes } from './StarCityRoutes.js';
import { traveller, createTravellerParts } from './BeaconTraveller.js';
import { AdaptiveQuality, adaptiveBuffer, resolutionMode } from './ArenaBenchmark.js';
import { venues, unlocked, distance, accessible } from '../content/StarCircuit.js';

const tau=Math.PI*2;
const amber=0xffc15e,ice=0x65eeff,rose=0xff808e,ink=0x192947;
const accents=[amber,rose,ice,0xffd285,0xaf99ff,0x68f7c0,0x9bd5ff,amber];
function starGeometry() {
  const shape=new T.Shape();
  for(let i=0;i<10;i++){
    const a=tau*i/10,r=i%2?.46:1;
    shape[i?'lineTo':'moveTo'](-Math.sin(a)*r,Math.cos(a)*r);
  }
  shape.closePath();
  const result=new T.ExtrudeGeometry(shape,{depth:.12,steps:1,bevelSegments:1,bevelThickness:.045,bevelSize:.038});
  result.center();
  return result;
}

// One mesh per material and shape for buildings, windows, paving and rails.
function architecture(scene,geometry,lit,matte,paving) {
  const groups=new Map(), dummy=new T.Object3D();
  function add(shape,x,y,z,w,h,d,color,angle=0,light=false,tilt=0) {
    const zone=Math.round(x/120);
    const key=shape+(light?'*':'')+zone;
    if(!groups.has(key)) groups.set(key,{shape,light,zone,list:[]});
    dummy.position.set(x,y,z);
    dummy.rotation.set(tilt,angle,0,'YXZ');
    dummy.scale.set(w,h,d);
    dummy.updateMatrix();
    groups.get(key).list.push([dummy.matrix.clone(),new T.Color(color)]);
  }
  function finish() {
    const batches=[];
    for(const {shape,light,zone,list} of groups.values()){
      const mesh=new T.InstancedMesh(geometry[shape],light?lit:shape==='tile'?paving:matte,list.length);
      list.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color);});
      mesh.receiveShadow=!light;
      mesh.castShadow=!light && shape!=='tile';
      scene.add(mesh);
      batches.push({mesh,zone});
    }
    groups.clear();
    // At 110 metres the fog already masks 97% of the light.
    return (eye)=>{for(const {mesh,zone} of batches)mesh.visible=zone===0||Math.abs(eye.x-120*zone)<110;};
  }
  return {add,finish};
}

function skyline(scene,add) {
  const sky=new T.Mesh(new T.SphereGeometry(195,40,25),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,vertexShader:`
    varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
    varying vec3 v; void main(){
      vec3 d=normalize(v);
      float y=max(.0,d.y), r=length(d-normalize(vec3(.32,.33,-1.)));
      vec3 c=mix(vec3(.55,.225,.32),vec3(.11,.16,.34),smoothstep(0.,.31,y));
      c=mix(c,vec3(.017,.041,.14),smoothstep(.15,.82,y));
      c+=vec3(1.,.84,.56)*(.36*exp(-r*9.)+1.-smoothstep(.062,.063,r));
      gl_FragColor=vec4(c,1.);
    }`}));
  scene.add(sky);
  let seed=119;
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<88;i++){
    const a=i/88*tau, r=41+rand()*25, w=3+rand()*7, h=4+rand()**2*37;
    const c=Math.cos(a),s=Math.sin(a), x=s*r,z=c*r;
    if(z>-23&&z< -4)continue;
    const accent=[0xffbf89,0x9acfff,0xc389ec][i%3];
    add('box',x,h/2-3,z,w,h+6,5,[0x192645,0x263953,0x343451][i%3],a);
    add('box',x,h,z,w+.14,.12,5.14,accent,a,true);
    if(i%4===0){
      add('box',x,h+1,z,w*.65,2,3,ink,a);
      add('box',x,h+3,z,.075,4,.075,rose,0,true);
    }
    for(let b=1;b<h-1;b+=1.35) {
      for(let j=-1;j<=1;j++){
        if(rand()<.38) continue;
        add('box',x-2.53*s+c*j*w*.29,b,z-2.53*c-s*j*w*.29,w*.22,.31,.05,rand()>.26?accent:0x426997,a,true);
      }
    }
  }
  const points=new T.BufferGeometry(), stars=[];
  for(let i=0;i<550;i++) stars.push(140*rand()-70,9+rand()*52,140*rand()-70);
  points.setAttribute('position',new T.Float32BufferAttribute(stars,3));
  scene.add(new T.Points(points,new T.PointsMaterial({color:0xfff8d4,size:.09,transparent:true,opacity:.85})));
  // A luminous monorail passes overhead and frames the stadium.
  for(const z of [-16.7,-15.4]){
    add('box',0,7.6,z,90,.46,.32,ink);
    add('box',0,7.62,z+.17,90,.07,.07,ice,0,true);
  }
  for(const x of [-32,-18,18,32]) add('box',x,3.8,-16,.62,8,2,0x31436a);
  const train=new T.Group();
  scene.add(train);
  const shell=new T.BoxGeometry(5,1.08,1.48), glass=new T.BoxGeometry(4.66,.47,1.5);
  const shellMat=new T.MeshStandardMaterial({color:0xffe6af,metalness:.35,roughness:.24});
  const light=new T.MeshBasicMaterial({color:0x72e0ff,toneMapped:false});
  for(let j=0;j<4;j++){
    const car=new T.Mesh(shell,shellMat),window=new T.Mesh(glass,light);
    car.position.x=window.position.x=j*5.13;
    window.position.y=.1;
    train.add(car,window);
  }
  return {sky,train};
}

function cityBlocks(add){
  const box=(...args)=>add('box',...args);
  const tube=(...args)=>add('tube',...args);
  add('tile',0,-.43,0,38,.78,38,0x142642);
  for(let x=-18;x<=18;x+=2)for(let z=-18;z<=18;z+=2) {
    const line=Math.abs(x)<=2||Math.abs(z)<=2;
    add('tile',x,-.054,z,1.975,.1,1.975,line?0x364766:(x+z)%4===0?0x213652:0x293f5e);
  }
  for(const sign of [-1,1]){
    for (const w of [3.3,3.55]) {
      box(sign*w,.003,0,.052,.012,37,w===3.3?amber:0x557caf,0,true);
      box(0,.003,sign*w,37,.012,.052,w===3.3?amber:0x557caf,0,true);
    }
    for(let k=-15;k<=15;k+=2) {
      box(k,.009,sign*1.1,.86,.018,.05,0x91aecf,0,true);
      box(sign*1.1,.009,k,.05,.018,.86,0x91aecf,0,true);
    }
  }
  for(const [x,z]of [[-12,11],[12,11],[-12,-11],[12,-11],[0,4]]) {
    const color=accents[venues.findIndex(v=>v.x===x&&v.z===z)];
    tube(x,.006,z,3.71,.033,3.71,0x172843);
    tube(x,.026,z,3.46,.025,3.46,color,0,true);
    tube(x,.042,z,3.40,.02,3.40,0x273b56);
    for(let j=0;j<24;j++){
      const a=j*tau/24;
      box(x+Math.sin(a)*3.12,.055,z+Math.cos(a)*3.12,.06,.02,j%3===0?.45:.14,color,a,true);
    }
  }
  // Facades along the pedestrian boundary and a lit colonnade.
  for(let k=0;k<4;k++){
    const a=k*tau/4,c=Math.cos(a),s=Math.sin(a);
    for(const j of [-15,-10,-5.5,5.5,10,15]){
      const x=18.6*s+c*j,z=18.6*c-s*j;
      tube(x,1.9,z,.23,3.8,.23,ink);
      tube(x,3.91,z,.38,.47,.38,amber,0,true);
      tube(x,4.2,z,.49,.15,.49,0x78532d);
      for(const h of [.3,3.52])tube(x,h,z,.33,.15,.33,0xb69052);
      const bx=25*s+c*j*1.9,bz=25*c-s*j*1.9;
      const h=Math.abs(bz+16)<6?5.8:4+Math.abs(j)*.42;
      box(bx,h/2,bz,8.9,h,11,0x263960,a);
      for(let b=1;b<h;b+=1.35){
        box(bx-5.51*s,b,bz-5.51*c,8.65,.42,.05,b<2?amber:0x6292be,a,true);
      }
      box(bx,h,bz,9,.21,11.1,0x50739a,a);
    }
    for(const j of [-1,1]){
      box(18.5*s+11.5*c*j,4.51,18.5*c-11.5*s*j,14,.32,.71,ink,a);
      box(18.5*s+11.5*c*j,4.48,18.5*c-11.5*s*j,14,.084,.74,amber,a,true);
    }
  }
  // Lantern stalls and planters are outside the navigable square.
  for(const x of [-15.6,-11.8,-8]){
    box(x,.62,18.65,3.5,1.23,1.16,0x643a42);
    for(const s of [-1,1]){
      box(x+s*1.5,1.62,18.65,.12,3.25,.12,0x70342b);
      add('orb',x+s*.91,2.52,18.15,.28,.46,.28,rose,0,true);
    }
    box(x,3.14,18.65,3.76,.24,1.66,0x913344);
    box(x,3,18.65,3.72,.05,1.69,amber,0,true);
  }
  for(const x of [-16,-12,-8,8,12,16]){
    tube(x,.51,-18.48,.78,1.25,.78,0x72594c);
    tube(x,1.91,-18.48,.14,2,.14,0x443336);
    for(const s of [-1,0,1]) add('orb',x+s*.56,2.6+(1-Math.abs(s))*.74,-18.48,1.07,1.21,.97,x<0?0x197e78:0x468f74);
  }
  for(let j=0;j<5;j++) tube(8.7+j*1.6,.19,18.7,.74,.36,.74,0x307aa4);
}

function halls(add) {
  for(const [index,angle] of [[3,-Math.PI/2],[4,Math.PI/2],[7,Math.PI]]){
    const c=Math.cos(angle),s=Math.sin(angle), color=accents[index];
    const place=(shape,x,y,z,w,h,d,tint,lit=false,spin=0)=>
      add(shape,x*c+z*s,y,z*c-x*s,w,h,d,tint,angle+spin,lit);
    place('tile',0,-.19,24,14,.36,12,0x293554);
    place('box',0,3.6,29.8,14,7.2,.7,ink);
    for(const side of [-1,1]){
      place('box',side*6.94,3.65,24,.62,7.3,12,ink);
      place('box',side*5.2,3.4,18.5,3.25,6.8,.7,ink);
      place('box',side*3.54,3.4,18.5,.11,6.8,.86,color,true);
      place('box',side*3.39,.014,24,.05,.017,11,color,true);
      for(const z of [20.4,24,27.6]){
        place('tube',side*5.66,3.64,z,.32,7.3,.32,0xad8a5e);
        place('tube',side*5.66,3.36,z,.33,5.7,.33,color,true);
        place('tube',side*5.66,.32,z,.51,.7,.51,0xab8254);
      }
    }
    place('box',0,7.32,18.5,14.4,1.38,1.04,0x293556);
    place('box',0,6.63,18.5,14.4,.087,1.1,color,true);
    place('star',0,7.35,17.92,.56,.56,.54,color,true);
    for(const y of [6.9,7.8]) place('box',0,y,24,14.44,.095,11.32,0x674f60);
    place('box',0,7.97,24,14,.16,12,0x232e45);
    place('tube',0,.015,25,3.31,.04,3.31,color,true);
    place('tube',0,.039,25,3.18,.03,3.18,ink);
    if(index===3){
      for(const x of [-3.6,0,3.6]){
        place('box',x,3.8,29.39,2.86,4.17,.23,0xcd9d5a);
        place('box',x,3.8,29.24,2.64,3.96,.14,0x2d4062);
        place('star',x,3.8,29.1,.97,.97,.86,color,true);
      }
    } else if(index===4) {
      for(let i=0;i<12;i++){
        const a=tau*i/12;
        place('box',2.22*Math.sin(a),3.7+2.22*Math.cos(a),29.3,.2,.39,.17,color,true);
      }
      place('box',0,4.63,29.13,.14,1.9,.18,color,true);
      place('box',.54,3.7,29.12,1.2,.16,.18,amber,true);
    } else {
      for(let i=-4;i<=4;i++)place('box',i*1.21,3.32,29.15,.68,5.9-Math.abs(i)*.83,.41,i%2?amber:0x524458,i%2!==0);
      place('star',0,4.45,28.6,1.65,1.65,1,amber,true);
      for(let i=-3;i<=3;i++)place('box',i*1.7,9.52,20,.61,6.7-Math.abs(i)*1.57,.82,amber,true);
    }
  }
}

export function createCityStage(canvas,state,reduced){
  const mode=resolutionMode(window),eco=mode==='eco',quality=mode==='adaptive'?new AdaptiveQuality():null;
  const renderer=new T.WebGLRenderer({canvas,antialias:!eco,powerPreference:'high-performance'});
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.27;
  renderer.shadowMap.enabled=!eco;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.08,230);
  scene.fog=new T.FogExp2(0x57466b,.017);
  const g={box:new T.BoxGeometry(),tile:new T.BoxGeometry(),tube:new T.CylinderGeometry(1,1,1,48),
    star:starGeometry(),orb:new T.SphereGeometry(1,12,8)};
  const lit=new T.MeshBasicMaterial({toneMapped:false});
  const matte=new T.MeshStandardMaterial({roughness:.48,metalness:.18});
  const paving=pavingMaterial(eco);
  const city=new T.Group();
  scene.add(city);
  const {add,finish}=architecture(city,g,lit,matte,paving);
  const {sky,train}=skyline(scene,add);
  cityBlocks(add); halls(add);
  const routes=createCityRoutes({scene:city,add,state,reduced,train});
  const cull=finish();
  scene.add(new T.HemisphereLight(0xffebeb,0x7d8fcc,1.82));
  const key=new T.DirectionalLight(0xffceac,2.4);
  key.position.set(13,28,12);
  key.castShadow=!eco;
  Object.assign(key.shadow.camera,{left:-31,right:31,top:31,bottom:-31,near:.5,far:90});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.set(1024,1024); key.shadow.normalBias=.018;
  scene.add(key,key.target);
  const rim=new T.DirectionalLight(0x72dcff,2.1);
  rim.position.set(-7,6,-9);scene.add(rim);
  const fill=new T.PointLight(ice,15,7);
  if(!eco)scene.add(fill);
  const parts=createTravellerParts();
  const hero=traveller(true,0x33518c,parts,0);
  scene.add(hero.root);
  const ceremony=createCeremony(g,state,scene);
  const {wearable}=ceremony;
  wearable.scale.setScalar(.141);
  wearable.rotation.set(0,-Math.PI/2,0);
  wearable.position.set(-.095,-.038,0);
  hero.leftWrist.add(wearable);

  const people=venues.map((v,i)=>{
    const actor=traveller(false,accents[i],parts,i%4);
    actor.root.position.set(v.x,.066,v.z);
    const color=!unlocked(state,v)?0x897d96:
      (i===6?state.semi:i===7?state.champion:state.fragments.includes(i))?ice:amber;
    const marker=new T.Mesh(g.star,new T.MeshBasicMaterial({color,toneMapped:false}));
    marker.scale.setScalar(.243); marker.position.set(v.x,2.84,v.z);
    scene.add(actor.root,marker);
    return {actor,v,marker,walk:{weight:0,phase:0},welcome:0};
  });
  const eye=new T.Vector3(),aim=new T.Vector3(),prior=new T.Vector3();
  const walk={phase:0,weight:0};
  let t=0,last=null,lastMode='',resizePending=false;
  function size(){
    const w=canvas.clientWidth||1,h=canvas.clientHeight||1,dpr=window.devicePixelRatio||1;
    camera.aspect=w/h;
    camera.fov=camera.aspect<.84?64:51;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(quality?adaptiveBuffer(w,h,dpr,0,false,quality.level).ratio:
      Math.min(dpr,eco?1:1.55,Math.sqrt((eco?600000:1800000)/(w*h))));
    renderer.setSize(w,h,false);
  }
  size();
  const resize=new ResizeObserver(()=>{resizePending=true;});
  resize.observe(canvas);
  function draw(view,focus,yaw,zoom,elapsed,dt){
    if(resizePending){size();resizePending=false;}
    if(!reduced)t+=dt;
    const p=state.spot, actor=hero.root, walking=last&&distance(p,last)>.0001;
    const target=walking?Math.atan2(p.x-last.x,p.z-last.z):focus?.x!=null?Math.atan2(focus.x-p.x,focus.z-p.z):Math.PI+yaw;
    actor.rotation.y+=Math.atan2(Math.sin(target-actor.rotation.y),Math.cos(target-actor.rotation.y))*
      (reduced||!last?1:1-Math.exp(-dt*17));
    if(walking&&!reduced)walk.phase+=distance(p,last)*3.1;
    walk.weight=T.MathUtils.damp(walk.weight,walking&&!reduced?1:0,13,dt);
    actor.position.set(p.x,.075,p.z);
    last=p;
    hero.update(t,walk,false);
    const film=view==='film',talk=view==='talk',mobile=camera.aspect<.85;
    const inspect=ceremony.update(view,focus,t,elapsed,reduced,eye,aim,camera.aspect);
    actor.visible=!inspect&&!talk;
    let nearest=Infinity;
    for(const npc of people){
      const {actor:other,v,marker}=npc;
      const selected=v===focus;
      const dist=distance(v,p);
      other.root.visible=(!talk||selected)&&!inspect&&dist<60;
      marker.visible=other.root.visible&&!talk&&!film&&view!=='rail';
      if(!other.root.visible)continue;
      approach(npc,p,t,dt,selected,selected&&talk,reduced);
      if(dist<nearest){
        nearest=dist;
        fill.color.setHex(accents[v.index]);
        fill.position.set(marker.position.x,2.96,marker.position.z+.64);
      }
    }
    const turn=reduced?.52:Math.min(1,elapsed/5.6);
    if(inspect){
      fill.position.set(1.37,65.8,1.9);
      fill.color.setHex(amber);
      fill.intensity=8;
    }else if(film){
      if(focus){
        const a=focus.index===3?Math.PI/2:focus.index===4?-Math.PI/2:0;
        const span=focus.index===7?4.1:5.5;
        eye.set(focus.x+Math.sin(a-.69+turn*1.17)*span,2.1+turn*3,focus.z+Math.cos(a-.69+turn*1.17)*span);
        aim.set(focus.x,1.37,focus.z);
      }else{
        eye.set(-9+turn*11,14-10.4*turn,22-turn*8);
        aim.set(0,3.8-turn*2.15,-7+turn*10);
      }
    }else if(talk){
      const side=focus.index===3?Math.PI/2:focus.index===4?-Math.PI/2:0;
      const a=focus.index===3||focus.index===4||focus.index===7?side+.26:Math.atan2(p.x-focus.x,p.z-focus.z)+.32+turn*.12;
      const selected=people[focus.index].actor.root;
      selected.rotation.y=a-.24;
      const r=mobile?3.46:3.17;
      eye.set(focus.x+Math.sin(a)*r,1.84,focus.z+Math.cos(a)*r);
      aim.set(focus.x, mobile?.89:1.05,focus.z);
    }else{
      const sx=Math.sin(yaw),sz=Math.cos(yaw);
      let range=zoom*(mobile?7.2:5.85);
      for(let d=.8;d<range;d+=.19) {
        const x=p.x+d*sx,z=p.z+d*sz;
        if(!accessible({x,z},state.champion)){range=Math.max(.56,d-.25);break;}
      }
      eye.set(p.x+sx*range,1.6+range*.37,p.z+sz*range);
      aim.set(p.x-sx*1.94,1.26,p.z-sz*1.94);
      actor.visible=range>1.3;
    }
    if(!inspect){
      if(nearest===Infinity) {
        fill.position.set(p.x+1.4,2.8,p.z+.4);
        fill.color.setHex(ice);
        fill.intensity=6;
      }else fill.intensity=(14+1.3*Math.sin(t))*(1-T.MathUtils.smoothstep(nearest,5,8));
    }
    routes.draw({camera,eye,aim,hero,t,elapsed,view,focus});
    city.visible=train.visible=!inspect;
    cull(eye);
    key.target.position.set(p.x,0,p.z);
    key.position.set(p.x+13,28,p.z+12);
    const shot=inspect?'award':view;
    const lerp=lastMode===shot&&!reduced?1-Math.exp(-dt*17):1;
    camera.position.lerp(eye,lerp);prior.lerp(aim,lerp);camera.lookAt(prior);
    lastMode=shot;
    sky.position.copy(camera.position);
    const now=performance.now();
    renderer.render(scene,camera);
    if(quality){
      const prev=quality.level;
      quality.sample(now,performance.now()-now);
      if(quality.level!==prev)resizePending=true;
    }
  }
  const pickRay=new T.Raycaster(),ground=new T.Plane(new T.Vector3(0,1,0),0);
  function pick(x,y) {
    const rect=canvas.getBoundingClientRect();
    pickRay.setFromCamera(new T.Vector2((x-rect.left)*2/rect.width-1,1-(y-rect.top)*2/rect.height),camera);
    const site=routes.pick(pickRay.ray);
    if(site)return site;
    const hit=pickRay.ray.intersectPlane(ground,new T.Vector3());
    for(const {v,actor} of people){
      if(distance(v,state.spot)>60) continue;
      const d=actor.root.position.clone().setY(1.23).project(camera);
      if(d.z>=-1&&d.z<=1 && Math.hypot((d.x+1)*rect.width/2+rect.left-x,(1-d.y)*rect.height/2+rect.top-y)<40) return v;
    }
    return hit&&accessible(hit,state.champion)?{x:hit.x,z:hit.z}:null;
  }
  function metrics(){
    const {render,memory}=renderer.info;
    return {width:canvas.width,height:canvas.height,calls:render.calls,triangles:render.triangles,
      geometries:memory.geometries,textures:memory.textures,mode};
  }
  return {draw,pick,context:()=>renderer.getContext(),geometryBytes:()=>sceneBytes(scene),metrics,dispose(){
    resize.disconnect();
    const resources=new Set();
    scene.traverse(o=>{
      if(o.isInstancedMesh||o.isLight)o.dispose?.();
      if(o.geometry)resources.add(o.geometry);
      if(o.material)resources.add(o.material);
    });
    for(const tex of [paving.map,paving.normalMap,paving.roughnessMap])tex?.dispose();
    resources.forEach(o=>o.dispose());
    renderer.dispose();
    renderer.forceContextLoss();
  }};
}
