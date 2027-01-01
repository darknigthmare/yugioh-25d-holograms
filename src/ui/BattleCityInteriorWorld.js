import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {battleInteriors,battleInteriorAltitude as altitude,battleInteriorWalkable} from '../content/BattleCityInteriors.js';
import {createDuelistAvatarModel} from './DuelistAvatarModels.js';
import {createBattleCityDocumentedRoom} from './BattleCityDocumentedRoom.js';

// Kame's public room follows the observed DM interior. Hidden bedrooms,
// box-cover illustrations and the inaccessible rear rooms are not fabricated.
function createKameInteriorWorld(parent,{eco=false,reduced=false,baseAltitude=256}={}){
 const root=new T.Group();root.name='Kame · Salle publique';root.position.y=altitude-baseAltitude;root.visible=false;parent.add(root);
 const resources={geometry:new Set(),materials:new Set()},batches=new Map(),dummy=new T.Object3D();
 const keep=(v,key)=>{resources[key].add(v);return v;};
 const boxGeometry=keep(new T.BoxGeometry(1,1,1),'geometry');
 const rounded=keep(new RoundedBoxGeometry(1,1,1,eco?1:2,.035),'geometry');
 function add(x,y,z,w,h,d,color,angle=0,kind='box'){
  const g=kind==='round'?rounded:boxGeometry,key=kind==='glass'?'glass':kind==='metal'?'metal':'solid';
  if(!batches.has(key))batches.set(key,{material:keep(new T.MeshStandardMaterial({color:0xffffff,roughness:key==='metal'?.32:key==='glass'?.13:.7,metalness:key==='metal'?.5:key==='glass'?.12:0,transparent:key==='glass',opacity:key==='glass'?.35:1,depthWrite:key!=='glass',side:T.DoubleSide,forceSinglePass:true}),'materials'),groups:new Map()});
  const groups=batches.get(key).groups;if(!groups.has(g))groups.set(g,[]);groups.get(g).push({x,y,z,w,h,d,color,angle});
 }
 const purple=0x594b69,wood=0xb08e67,edge=0x786052,green=0x566e65,steel=0x8e9ba2;
 add(0,-.055,0,6.8,.21,9,green);
 for(let x=-3.4;x<3.4;x+=.85)for(let z=-4.5;z<4.5;z+=.85){
  const w=Math.min(.825,3.4-x-.012),d=Math.min(.825,4.5-z-.012);
  add(x+.012+w/2,.052,z+.012+d/2,w,.012,d,((Math.round(x*10)+Math.round(z*10))%3)?0x6a8076:0x627b72);
 }
 add(-3.48,1.7,0,.16,3.4,9.2,purple);add(3.48,1.7,0,.16,3.4,9.2,purple);add(0,1.7,-4.58,7.12,3.4,.16,purple);
 add(0,3.43,0,7.12,.16,9.2,0x645b6d);
 for(const s of [-1,1]){
  add(s*2.35,1.7,4.58,2.4,3.4,.16,purple);
  add(s*3.35,.17,0,.08,.23,9,edge);
  add(s*.83,1.25,4.5,.1,2.5,.17,0x6e3c47);
 }
 add(0,2.96,4.58,2.3,.88,.16,purple);add(0,2.53,4.5,1.76,.12,.17,0x6e3c47);
 for(let row=0;row<4;row++)for(const s of [-1,1])add(s*.38,.36+row*.58,4.5,.65,.49,.06,0x9caeb0,0,'glass');
 add(0,1.27,4.5,.1,2.5,.17,0x6e3c47);
 const products=[];
 const hues=[0x3e5b68,0x8c4b50,0x829283,0xc0ad8e,0x6e7280,0x4f786f];
 function product(x,y,z,w,h,d,i,angle=0,side=0){
  add(x,y,z,w,h,d,hues[i%hues.length],angle,'round');
  // Paper bands and plain box panels identify board-game packaging,
  // without inventing playable cards or unseen cover characters.
  if(side)add(x+side*w*.505,y,z,.008,h*.55,d*.68,0xb6b8af);
  else add(x,y,z+d*.505,w*.68,h*.55,.008,0xb6b8af,angle);
  products.push({x,y,z});
 }
 function cabinet(x,z,w,d,front=0){
  add(x,.1,z,w,.18,d,0x696b72,0,'round');
  if(front===0){add(x,.55,z-d*.48,w,.9,.035,0x696b72);for(const s of [-1,1])add(x+s*w*.49,.55,z,.035,.9,d,0x696b72);}
  else{add(x-front*w*.48,.55,z,.035,.9,d,0x696b72);for(const s of [-1,1])add(x,.55,z+s*d*.49,w,.9,.035,0x696b72);}
  for(const yy of [.17,.56,.97])add(x,yy,z,w,.045,d,0xa6a59c);
  add(x,1.065,z,w+.1,.12,d+.12,wood,0,'round');
  for(const yy of [.12,.55,.98])add(x,yy,z,w+.015,.055,d+.015,steel,0,'metal');
  const face=front===0?z+d*.505:z;
  if(front===0){add(x,.56,face,w-.08,.8,.018,0xaec4c7,0,'glass');for(const xx of [-1,0,1])add(x+xx*w*.32,.56,face,.026,.87,.027,steel,0,'metal');}
  else{add(x+front*w*.505,.56,z,.018,.8,d-.08,0xaec4c7,0,'glass');for(let i=-2;i<=2;i++)add(x+front*w*.51,.56,z+i*d/5,.027,.87,.026,steel,0,'metal');}
 }
 cabinet(0-.475,-3.2,3.65,.9);
 for(const s of [-1,1])cabinet(s*2.86,-.3,1.08,6.8,-s);
 for(const s of [-1,1]){
  for(let i=0;i<9;i++){
   const z=-3.15+i*.74;
   product(s*2.75,1.3,z,.43,.34,.4,i+(s<0?2:0),s*.1);
   product(s*2.79,.31,z,.5,.26,.45,i+3,0,-s);
   product(s*2.8,.74,z,.5,.28,.45,i+1,0,-s);
  }
  add(s*2.86,1.2,-.25,.84,.13,6.25,wood);
 }
 for(let i=0;i<8;i++)for(const row of [0,1])product(-2.01+i*.43,.29+row*.43,-3.03,.29,.26,.23,i+row);
 // Left rear sloped display and a small rear shelf observed in the still.
 add(-2.68,1.86,-3.81,.85,1.55,.65,wood,0,'round');
 for(let i=0;i<3;i++){add(-2.68,1.34+i*.43,-3.45,.82,.055,.65,wood);product(-2.68,1.55+i*.43,-3.46,.35,.32,.25,i);}
 add(-.42,1.41,-4.3,2.5,.12,.35,wood,0,'round');
 for(let i=0;i<4;i++)product(-1.3+i*.59,1.72,-4.27,.4,.47,.23,i+2);
 // Family door, calendar, wall switch and the unillustrated poster frame.
 for(const s of [-1,1])add(2.31+s*.71,1.35,-4.45,.1,2.7,.12,edge);
 add(2.31,2.7,-4.45,1.5,.1,.12,edge);add(2.31,1.35,-4.49,1.33,2.62,.06,0x293740);
 add(2.83,1.22,-4.4,.06,.12,.04,0xc5c3a9,0,'metal');
 add(.92,2.45,-4.47,.62,.94,.045,0xd4c4a4);
 for(let r=0;r<4;r++)for(let c=0;c<5;c++)add(.69+c*.11,2.27+r*.08,-4.44,.05,.024,.009,0x81766e);
 add(.92,2.72,-4.44,.43,.18,.009,0xaba0a1);
 add(-1.58,2.1,-4.45,.3,.44,.055,0xd1c2a8);
 for(let i=0;i<4;i++)add(-1.58,1.98+i*.07,-4.412,.2,.018,.01,0x797374);
 add(3.34,2.25,-3.52,.045,1.3,.69,0xb5b0aa);add(3.31,2.25,-3.52,.02,1.2,.6,0x272330);
 const meshes=[];
 for(const {material,groups} of batches.values())for(const [g,list] of groups){
  const mesh=new T.InstancedMesh(g,material,list.length);mesh.name='Kame · '+(material.transparent?'Vitres':'Mobilier');
  mesh.castShadow=!eco&&!material.transparent;mesh.receiveShadow=true;
  for(let i=0;i<list.length;i++){const p=list[i];dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(0,p.angle,0);dummy.scale.set(p.w,p.h,p.d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,new T.Color(p.color));}root.add(mesh);meshes.push(mesh);
 }
 const ambient=new T.HemisphereLight(0xddcfbe,0x504964,.55);root.add(ambient);
 const key=new T.DirectionalLight(0xffe6c6,.85);key.position.set(-1.7,3.15,3.5);key.target.position.set(0,1.0,-2);key.castShadow=!eco;
 key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:.1,far:16});key.shadow.camera.updateProjectionMatrix();key.shadow.bias=-.0002;key.shadow.normalBias=.018;root.add(key,key.target);
 const grandpa=createDuelistAvatarModel('solomon',{reducedMotion:reduced});
 const box=new T.Box3().setFromObject(grandpa.group),ratio=1.58/(box.max.y-box.min.y);grandpa.group.scale.multiplyScalar(ratio);grandpa.group.position.set(-.6,.05-box.min.y*ratio,-3.86);root.add(grandpa.group);
 let closed=false;
 function draw(focus,t,hero){
  if(closed)return;root.visible=focus.interior==='kame';
  if(!root.visible)return;
  if(hero.root.parent!==root)root.add(hero.root);
  const p=focus.roomP;hero.root.position.set(p.x,.125,p.z);hero.root.rotation.y=p.bearing??Math.PI;hero.root.visible=!p.first&&!focus.roomExamine;
  hero.update(reduced?0:t,focus.moving?p.walk:undefined);grandpa.update(t*.18,{reducedMotion:reduced});
 }
 function camera(focus,eye,aim,aspect,lens,hero){
  const p=focus.roomP;
  lens?.clearViewOffset();if(lens){lens.fov=p.first?72:aspect<.8?77:68;lens.updateProjectionMatrix();}
  const station=battleInteriors.kame.stations.find(s=>s.id===focus.roomExamine);
  if(station){eye.set(station.x,altitude+1.7,station.z);aim.set(station.look.x,altitude+station.look.y,station.look.z);hero.root.visible=false;return;}
  if(p.first){eye.set(p.x,altitude+1.75,p.z);aim.set(p.x-Math.sin(p.yaw),altitude+1.75+Math.sin(p.pitch||0),p.z-Math.cos(p.yaw));return;}
  const dx=Math.sin(p.yaw||0),dz=Math.cos(p.yaw||0);let length=3.4;
  for(let d=.28;d<length;d+=.08)if(!battleInteriorWalkable('kame',{x:p.x+dx*d,z:p.z+dz*d},.12)){length=Math.max(.22,d-.12);break;}
  eye.set(p.x+dx*length,altitude+Math.min(3.02,1.77+length*.29),p.z+dz*length);aim.set(p.x-dx*1.6,altitude+1.3,p.z-dz*1.6);
  if(length<1.35)hero.root.visible=false;
 }
 const floor=new T.Plane(new T.Vector3(0,1,0),-(altitude+.05)),hit=new T.Vector3(),sphere=new T.Sphere();
 function pick(ray){
  if(!root.visible)return null;
  let nearest=null,gap=Infinity;
  for(const s of battleInteriors.kame.stations){sphere.center.set(s.look.x,altitude+s.look.y,s.look.z);sphere.radius=s.id==='exit'?.65:.55;
   if(ray.intersectSphere(sphere,hit)){const length=hit.distanceTo(ray.origin);if(length<gap){nearest=s;gap=length;}}}
  if(nearest)return {battleCity:true,interior:true,station:nearest.id};
  if(!ray.intersectPlane(floor,hit)||!battleInteriorWalkable('kame',hit))return null;
  return {battleCity:true,interior:true,point:{x:hit.x,z:hit.z}};
 }
 function dispose(){
  if(closed)return;closed=true;grandpa.dispose();
  for(const mesh of meshes)mesh.dispose();for(const set of Object.values(resources))for(const r of set)r.dispose();
  key.shadow.map?.dispose();root.removeFromParent();root.clear();
 }
 return {root,draw,camera,pick,dispose,products:products.length};
}

export function createBattleCityInteriorWorld(parent,options={}){
 const rooms=new Map();let active=null,closed=false;
 return {
  draw(focus,t,hero){
   if(closed||!battleInteriors[focus.interior])return;
   if(!rooms.has(focus.interior))rooms.set(focus.interior,focus.interior==='kame'?createKameInteriorWorld(parent,options):createBattleCityDocumentedRoom(parent,focus.interior,options));
   const next=rooms.get(focus.interior);if(active&&active!==next)active.root.visible=false;active=next;active.draw(focus,t,hero);
  },
  camera(...args){active?.camera(...args);},pick(ray){return active?.pick(ray)||null;},
  get root(){return active?.root;},get products(){return active?.products||0;},
  dispose(){if(closed)return;closed=true;for(const room of rooms.values())room.dispose();rooms.clear();active=null;}
 };
}
