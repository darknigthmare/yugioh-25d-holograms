import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {battleInteriors,battleInteriorAltitude as altitude,battleInteriorWalkable} from '../content/BattleCityInteriors.js';
import {createDuelistAvatarModel} from './DuelistAvatarModels.js';
import {createBattleCitySourceArtwork} from './BattleCitySourceArtwork.js';

// Documented public spaces. Unobserved dimensions are estimated for navigation;
// source artwork is preserved; unobserved surfaces retain plain material.
export function createBattleCityDocumentedRoom(parent,id,{eco=false,reduced=false,baseAltitude=256}={}){
 const room=battleInteriors[id],root=new T.Group();root.name=room.title;root.position.y=altitude-baseAltitude;root.visible=false;parent.add(root);
 const geometries=new Set(),materials=new Set(),textures=new Set(),batches=new Map(),instanceMeshes=[],objects=[];
 const keep=(value,set)=>{set.add(value);return value;};
 const cube=keep(new T.BoxGeometry(1,1,1),geometries),rounded=keep(new RoundedBoxGeometry(1,1,1,eco?1:2,.035),geometries);
 const cylinder=keep(new T.CylinderGeometry(.5,.5,1,eco?12:24),geometries),sphere=keep(new T.SphereGeometry(.5,eco?10:20,eco?7:14),geometries);
 const dummy=new T.Object3D();
 function part(x,y,z,w,h,d,color,shape='box',angle=0,metal=0){
  const geometry=shape==='round'?rounded:shape==='column'?cylinder:shape==='ball'?sphere:cube,key=shape==='glass'?'glass':metal?'metal':'solid';
  if(!batches.has(key))batches.set(key,{material:keep(new T.MeshStandardMaterial({color:0xffffff,roughness:key==='metal'?.32:key==='glass'?.13:.75,metalness:key==='metal'?.45:.03,transparent:key==='glass',opacity:key==='glass'?.35:1,depthWrite:key!=='glass',side:T.DoubleSide,forceSinglePass:true}),materials),groups:new Map()});
  const groups=batches.get(key).groups;if(!groups.has(geometry))groups.set(geometry,[]);groups.get(geometry).push({x,y,z,w,h,d,color,angle});
 }
 function roomShell(color,floor){
  const w=room.width,d=room.depth,h=room.height,cx=room.entry.x;
  part(0,-.08,0,w,.26,d,floor);
  for(let x=-w/2;x<w/2;x+=1.2)for(let z=-d/2;z<d/2;z+=1.2){
   const sx=Math.min(1.18,w/2-x-.01),sz=Math.min(1.18,d/2-z-.01);
   part(x+.01+sx/2,.055,z+.01+sz/2,sx,.012,sz,Math.round((x+z)*10)%3?floor:floor+0x040403);
  }
  for(const s of [-1,1]){
   part(s*(w/2+.1),h/2,0,.2,h,d+.4,color);
   part(s*(w/2-.04),.2,0,.1,.3,d,0x59716a);
  }
  const leftWidth=cx-1.42+w/2,rightWidth=w/2-cx-1.42;
  part(-w/2+leftWidth/2,h/2,d/2+.1,leftWidth,h,.2,color);part(w/2-rightWidth/2,h/2,d/2+.1,rightWidth,h,.2,color);
  part(0,h/2,-d/2-.1,w+.4,h,.2,color);part(0,h-.05,0,w+.4,.2,d+.4,color);
  part(cx,(h+2.7)/2,d/2+.1,2.85,h-2.7,.2,color);
  for(const s of [-1,1])part(cx+s*1.37,1.35,d/2-.02,.13,2.7,.2,0x667879,'round');
  part(cx,2.7,d/2-.02,2.85,.13,.2,0x667879,'round');
  part(cx,1.35,d/2+.1,2.56,2.6,.04,0x274448,'glass');
 }
 if(id==='museum'){
  roomShell(0x415b55,0x8caca0);
  // The unchanged relief image keeps its native aspect on the front face.
  // Thickness and the unobserved back remain estimated plain stone.
  part(0,.27,-6.8,7,.44,2.6,0x58694f,'round');
  const outline=new T.Shape();outline.moveTo(-2.2,0);outline.lineTo(2.2,0);outline.lineTo(2.2,5.6);outline.quadraticCurveTo(1.45,6.35,0,6.45);outline.quadraticCurveTo(-1.45,6.35,-2.2,5.6);outline.closePath();
  const g=keep(new T.ExtrudeGeometry(outline,{depth:.38,bevelEnabled:true,bevelSize:.055,bevelThickness:.045,bevelSegments:eco?1:3,steps:1,curveSegments:eco?10:24}),geometries);
  const stone=keep(new T.MeshStandardMaterial({color:0x9a8d59,roughness:.91,metalness:0}),materials),slab=new T.Mesh(g,stone);slab.name='Musée · volume de la tablette';slab.position.set(0,.5,-7);slab.castShadow=!eco;slab.receiveShadow=true;root.add(slab);objects.push(slab);
  const relief=createBattleCitySourceArtwork('tablet',3.26);relief.position.set(0,3.3,-6.57);
  keep(relief.geometry,geometries);keep(relief.material,materials);keep(relief.material.map,textures);root.add(relief);objects.push(relief);
  for(const x of [-3.1,3.1]){
   part(x,.72,-5.7,.075,1.3,.075,0x839184,'column',0,1);part(x,.1,-5.7,.43,.12,.43,0x62766b,'column',0,1);
   part(x,5.8,-7.7,.3,.28,.7,0x324640,'round');
  }
  part(0,.7,-5.7,6.2,.045,.045,0x334946);
  for(const x of [-6.4,6.4])for(const z of [-5,1,6]){
   part(x,.15,z,.55,.18,.55,0x728a7b,'round');part(x,2.15,z,.14,4,.14,0x536e61,'column');
   part(x,4.2,z,.42,.18,.42,0x829b89,'round');
  }
 }else if(id==='kaibacorp'){
  roomShell(0x3f4358,0x304b42);
  for(const s of [-1,1])for(let row=0;row<8;row++){
   const x=s*(7.3+row*.58),y=.23+row*.31;
   part(x,y,0,.58,.46,31,0x9c6767);part(x+s*.2,y+.3,0,.12,.3,31,0x70495a);
   for(let z=-14;z<=14;z+=1.1)part(x,y+.31,z,.47,.12,.045,0xbd9790);
  }
  for(const z of [-10.2,10.2])part(0,.085,z,13.4,.015,.075,0xd1d8b8);
  for(const x of [-6.7,6.7])part(x,.085,0,.075,.015,20.4,0xd1d8b8);
  part(0,.085,0,13.4,.015,.075,0xd1d8b8);
  for(const x of [-4.6,-2.3,0,2.3,4.6])for(const z of [-5.3,5.3]){
   for(const s of [-1,1]){part(x+s*.91,.085,z,.025,.013,3.2,0x98b4a1);part(x,.085,z+s*1.6,1.84,.013,.025,0x98b4a1);}
  }
  for(const s of [-1,1]){
   part(0,1.23,s*13,2.7,2.35,6,0x335983);
   part(0,2.45,s*12.7,2.6,.12,5.5,0x5d81ac);
   for(let i=0;i<10;i++)part(0,2.52,s*(10.3+i*.55),2.6,.02,.025,0x203c69);
   part(0,2.79,s*10.4,2.5,.55,1.5,0xd5b66c,'round');
   part(0,3.12,s*10.35,1.58,.12,.74,0x466e6e,'round');
   for(const x of [-.65,.65])part(x,3.2,s*10.35,.2,.04,.45,0xacc4a5);
   for(const x of [-5.8,5.8]){
    part(x,2.2,s*10,.9,4.3,.9,0x83525b,'round');part(x,4.45,s*10,1.4,.35,1.4,0xbb8b93,'round');
    part(x,.2,s*10,1.1,.3,1.1,0x425369,'round');
   }
  }
 }else if(id==='aquarium'){
  // Only the concrete island is traversable. No invented bridge connects it
  // to the spectator bowl, and the player cannot step into the water.
  part(0,-.23,0,12,.56,10,0xc0c6be,'round');
  for(let x=-5.4;x<6;x+=1.2)for(let z=-4.4;z<5;z+=1.2)part(x,.057,z,1.18,.012,1.18,0xcdd1c8);
  part(0,-.9,0,31,.4,37,0x476d7b);
  for(const s of [-1,1]){
   part(s*15.3,.5,0,.5,2.5,37,0x92a6ae);part(0,.5,s*18.3,31,2.5,.5,0x92a6ae);
   for(let row=0;row<5;row++){
    const x=s*(11.2+row*.9),y=.3+row*.42;
    part(x,y,0,.9,.42,28,0x9abdc5);part(x+s*.27,y+.28,0,.2,.32,28,0x557c9c);
    for(let z=-13;z<=13;z+=1.4)part(x,y+.27,z,.76,.1,.065,0xc7d7d4);
   }
   for(const z of [-15.6,15.6]){part(s*10.1,.7,z,.14,1.4,.14,0xd5e2dc,'column',0,1);part(s*10.1,1.4,z,6.2,.075,.075,0xb1c3c4,'box',0,1);}
  }
  for(const z of [-16,16]){
   part(0,.4,z,20,.8,4,0x91aab3);part(0,1,z,20,.4,3.2,0xbbcfd1);part(0,1.5,z,20,.5,2.4,0x6a8eab);
  }
 }
 for(const {material,groups} of batches.values())for(const [g,list] of groups){
  const mesh=new T.InstancedMesh(g,material,list.length);mesh.name=room.title+' · '+(material.transparent?'Vitres':'Volumes');mesh.castShadow=!eco&&!material.transparent;mesh.receiveShadow=true;
  list.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(0,p.angle,0);dummy.scale.set(p.w,p.h,p.d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,new T.Color(p.color));});root.add(mesh);instanceMeshes.push(mesh);
 }
 let water=null,waterProgram=null;
 if(id==='aquarium'){
  const waterGeometry=keep(new T.PlaneGeometry(30,36,eco?24:48,eco?28:56).rotateX(-Math.PI/2),geometries);
  const material=keep(new T.MeshStandardMaterial({color:0x448aa4,roughness:.2,metalness:.2,transparent:true,opacity:.85,depthWrite:false}),materials);
  material.onBeforeCompile=shader=>{waterProgram=shader;shader.uniforms.waveTime={value:0};shader.vertexShader='uniform float waveTime;\n'+shader.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal.x=-.028*cos(position.x*1.4+waveTime);objectNormal.z=-.022*cos(position.z*1.1-waveTime*.8);').replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.y+=.02*sin(position.x*1.4+waveTime)+.02*sin(position.z*1.1-waveTime*.8);');};
  material.customProgramCacheKey=()=> 'battle-city-ocean-water-v48';water=new T.Mesh(waterGeometry,material);water.name='Ocean World · eau hors navigation';water.position.y=-.12;water.receiveShadow=true;root.add(water);objects.push(water);
 }
 const ambient=new T.HemisphereLight(id==='museum'?0xd3e0c3:0xdbedf4,0x344656,id==='aquarium'?.85:.55);root.add(ambient);
 const key=new T.DirectionalLight(id==='museum'?0xe5e8bd:0xffe6c6,id==='museum'?1.0:.95);key.position.set(-5,Math.min(7,room.height-.4),5);key.target.position.set(0,1,-5);key.castShadow=!eco;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-17,right:17,top:20,bottom:-20,near:.1,far:48});key.shadow.camera.updateProjectionMatrix();key.shadow.bias=-.0002;key.shadow.normalBias=.018;root.add(key,key.target);
 if(id==='museum')for(const x of [-3,3]){
  const light=new T.SpotLight(0xffefd0,13,16,Math.PI/5,.65,1.2);light.position.set(x,6.6,-3.3);light.target.position.set(0,3.5,-6.6);root.add(light,light.target);
 }
 let host=null;
 if(id==='museum'){
  host=createDuelistAvatarModel('ishizu',{reducedMotion:reduced});
  // Ishizu's museum appearance has no Duel Disk. This instance-only transform
  // leaves the shared character, hands and duel appearances unchanged.
  host.rig.duelDisk.scale.setScalar(.001);host.group.updateWorldMatrix(true,true);
  // Published anime profile: Yugipedia Ishizu_Ishtar, revision 6007679, 167 cm.
  const bounds=new T.Box3().setFromObject(host.group),scale=1.67/(bounds.max.y-bounds.min.y);host.group.scale.multiplyScalar(scale);host.group.position.set(-2.7,.05-bounds.min.y*scale,-4.4);root.add(host.group);
 }
 let closed=false;
 function draw(focus,t,hero){
  if(closed)return;root.visible=focus.interior===id;if(!root.visible)return;
  if(hero.root.parent!==root)root.add(hero.root);
  const p=focus.roomP;hero.root.position.set(p.x,.125,p.z);hero.root.rotation.y=p.bearing??Math.PI;hero.root.visible=!p.first&&!focus.roomExamine;hero.update(reduced?0:t,focus.moving?p.walk:undefined);
  if(waterProgram)waterProgram.uniforms.waveTime.value=reduced?0:t*.65;
  host?.update(reduced?0:t*.18,{reducedMotion:reduced});
 }
 function camera(focus,eye,aim,aspect,lens,hero){
  const p=focus.roomP;lens?.clearViewOffset();if(lens){lens.fov=p.first?72:aspect<.8?77:68;lens.updateProjectionMatrix();}
  const station=room.stations.find(s=>s.id===focus.roomExamine);
  if(station){
   eye.set(station.camera?.x??station.x,altitude+(station.camera?.y??1.7),station.camera?.z??station.z);aim.set(station.look.x,altitude+station.look.y,station.look.z);
   if(lens&&aspect>1.2)lens.setViewOffset(aspect*1000,1000,aspect*120,0,aspect*1000,1000);
   hero.root.visible=false;return;
  }
  if(p.first){eye.set(p.x,altitude+1.75,p.z);aim.set(p.x-Math.sin(p.yaw),altitude+1.75+Math.sin(p.pitch||0),p.z-Math.cos(p.yaw));return;}
  const dx=Math.sin(p.yaw||0),dz=Math.cos(p.yaw||0);let length=id==='aquarium'?4:4.7;
  for(let d=.28;d<length;d+=.08)if(!battleInteriorWalkable(id,{x:p.x+dx*d,z:p.z+dz*d},.12)){length=Math.max(.22,d-.12);break;}
  eye.set(p.x+dx*length,altitude+Math.min(room.height-.35,1.77+length*.29),p.z+dz*length);aim.set(p.x-dx*1.6,altitude+1.3,p.z-dz*1.6);if(length<2.4)hero.root.visible=false;
 }
 const floor=new T.Plane(new T.Vector3(0,1,0),-(altitude+.05)),hit=new T.Vector3(),targetSphere=new T.Sphere();
 function pick(ray){
  if(!root.visible)return null;let nearest=null,gap=Infinity;
  for(const s of room.stations){targetSphere.center.set(s.look.x,altitude+s.look.y,s.look.z);targetSphere.radius=s.id==='exit'?.65:.55;if(ray.intersectSphere(targetSphere,hit)){const length=hit.distanceTo(ray.origin);if(length<gap){nearest=s;gap=length;}}}
  if(nearest)return {battleCity:true,interior:true,station:nearest.id};
  if(!ray.intersectPlane(floor,hit)||!battleInteriorWalkable(id,hit))return null;
  return {battleCity:true,interior:true,point:{x:hit.x,z:hit.z}};
 }
 function dispose(){if(closed)return;closed=true;host?.dispose();for(const mesh of instanceMeshes)mesh.dispose();for(const geometry of geometries)geometry.dispose();for(const material of materials)material.dispose();for(const texture of textures)texture.dispose();key.shadow.map?.dispose();root.removeFromParent();root.clear();}
 return {root,draw,camera,pick,dispose,products:0};
}
