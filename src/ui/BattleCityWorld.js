import * as T from 'three';
import {FontLoader} from 'three/examples/jsm/loaders/FontLoader.js';
import {TextGeometry} from 'three/examples/jsm/geometries/TextGeometry.js';
import fontData from 'three/examples/fonts/helvetiker_bold.typeface.json' with {type:'json'};
import {createHologramMonsterModel} from './HologramMonsterModels.js';
import {createBattleCityInteriorWorld} from './BattleCityInteriorWorld.js';
import {createBattleCitySourceArtwork} from './BattleCitySourceArtwork.js';
import {battleInteriors} from '../content/BattleCityInteriors.js';
import { traveller,createTravellerParts } from './BeaconTraveller.js';
import { battleCityAltitude as altitude,battleCityPlaces as places,battleCityBuildings as buildings,
 battleCityWalkable,battleCityNearest,battleCityBounds as bounds,battleCityTrees,battleCityKCStatues,battleCityDoorways } from '../content/BattleCityPlaces.js';

const BATTLE_CITY_FONT_LICENSE="Copyright @ 2004 by MAGENTA Ltd. All Rights Reserved.\n\nPermission is hereby granted, free of charge, to any person obtaining a copy of the fonts accompanying this license (\"Fonts\") and associated documentation files (the \"Font Software\"), to reproduce and distribute the Font Software, including without limitation the rights to use, copy, merge, publish, distribute, and/or sell copies of the Font Software, and to permit persons to whom the Font Software is furnished to do so, subject to the following conditions:\n\nThe above copyright and this permission notice shall be included in all copies of one or more of the Font Software typefaces.\n\nThe Font Software may be modified, altered, or added to, and in particular the designs of glyphs or characters in the Fonts may be modified and additional glyphs or characters may be added to the Fonts, only if the fonts are renamed to names not containing the word \"MgOpen\", or if the modifications are accepted for inclusion in the Font Software itself by the each appointed Administrator.\n\nThis License becomes null and void to the extent applicable to Fonts or Font Software that has been modified and is distributed under the \"MgOpen\" name.\n\nThe Font Software may be sold as part of a larger software package but no copy of one or more of the Font Software typefaces may be sold by itself.\n\nTHE FONT SOFTWARE IS PROVIDED \"AS IS\", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL MAGENTA OR PERSONS OR BODIES IN CHARGE OF ADMINISTRATION AND MAINTENANCE OF THE FONT SOFTWARE BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM OTHER DEALINGS IN THE FONT SOFTWARE.\n";

// Geometry follows observed silhouettes. The authorized Ocean World sign is
// loaded from preserved local source bytes on a physical facade support.
export function createBattleCityWorld(scene,{eco=false,reduced=false}={}){
 const root=new T.Group();root.name='Domino · Parcours Battle City';root.userData.fontLicense=BATTLE_CITY_FONT_LICENSE;root.position.y=altitude;root.visible=false;scene.add(root);
 const resources={geometries:new Set(),materials:new Set(),textures:new Set()};
 const keep=(value,type)=>{resources[type].add(value);return value;};
 const geometry=keep(new T.BoxGeometry(1,1,1),'geometries'),cylinder=keep(new T.CylinderGeometry(1,1,1,eco?12:24),'geometries');
 const sphere=keep(new T.SphereGeometry(1,eco?8:16,eco?6:10),'geometries');
 const batches=new Map(),dummy=new T.Object3D();
 function material(color,metalness=.1,roughness=.72){
  const key=metalness+':'+roughness;
  if(!batches.has(key))batches.set(key,{material:keep(new T.MeshStandardMaterial({color:0xffffff,metalness,roughness}),'materials'),groups:new Map()});
  return batches.get(key);
 }
 function add(shape,x,y,z,w,h,d,color,angle=0,metal=.1,rough=.72,tilt=0){
  const batch=material(color,metal,rough),g=shape==='round'?cylinder:shape==='ball'?sphere:geometry;
  if(!batch.groups.has(g))batch.groups.set(g,[]);
  batch.groups.get(g).push({x,y,z,w,h,d,angle,tilt,color});
 }
 const box=(...args)=>add('box',...args),round=(...args)=>add('round',...args),ball=(...args)=>add('ball',...args);
 const stone=0xe6ddc9,trim=0xc4bba9,glass=0x456f84,ink=0x253642,red=0xa9433e,green=0x477468;
 // A quiet pedestrian district with a continuous road grid and a distinct
 // waterfront. All façades have the same metres as the existing human rig.
 box(0,-.55,-62,142,1,164,0x839781);
 box(0,.025,-62,138,.05,160,0xb6b8b2);
 for(const x of [-10,10])box(x,.06,-62,4,.012,160,0xd8d3c7);
 box(0,.052,-62,16,.006,160,0x515e65);
 for(const z of [8,-34,-76,-118]){
  box(0,.054,z,138,.006,12,0x515e65);
  for(const s of [-1,1])box(0,.06,z+s*7.7,138,.012,3.35,0xd8d3c7);
  for(let x=-62;x<=62;x+=7)box(x,.062,z,2.4,.004,.12,0xe5dfb9);
  for(const x of [-8,8])for(let i=-4;i<=4;i++)box(x+i*.64,.064,z-5.3,.32,.004,2.2,0xece9d8);
 }
 for(let z=12;z>=-136;z-=7)box(0,.062,z,.12,.004,2.5,0xe5dfb9);
 // The square is an open tiled forecourt, not an invented Gothic tower.
 box(0,.056,-32,30,.012,28,0xd4d3c6);
 for(let x=-14;x<=14;x+=2)box(x,.066,-32,.025,.008,28,0xb9b8ae);
 for(let z=-45;z<=-19;z+=2)box(0,.066,z,30,.008,.025,0xb9b8ae);
 round(0,.35,-38,3.8,.7,3.8,trim);
 round(0,.71,-38,3.42,.065,3.42,0x5987a1,.0,.35,.2);
 round(0,2.4,-38,.17,3.4,.17,ink,0,.7,.3);
 function clock(x,y,z,r){
  ball(x,y,z,r,r,.12,0xd7cfaf,0,.45,.37);ball(x,y,z+.09,r*.85,r*.85,.045,0xe3e5d7);
  for(let i=0;i<12;i++){const a=i*Math.PI/6;box(x+Math.sin(a)*r*.69,y+Math.cos(a)*r*.69,z+.14,r*.045,r*.13,.025,ink,0,.1,.7,-a);}
  box(x,y+r*.24,z+.16,r*.05,r*.5,.025,ink);box(x+r*.16,y+r*.1,z+.18,r*.42,r*.05,.025,ink,0,.1,.7,.5);
 }
 clock(0,4.24,-38,1);
 // Three ornamental planters stay within the fountain's collidable volume.
 for(const x of [-2.7,2.7])ball(x,.93,-38,.45,.44,.45,green);
 const labels=[],font=new FontLoader().parse(fontData);
 function raisedText(text,x,y,z,w,h,color,angle=0){
  const g=keep(new TextGeometry(text,{font,size:.5,depth:.065,curveSegments:eco?3:6,bevelEnabled:true,bevelThickness:.006,bevelSize:.005,bevelSegments:1}),'geometries');g.computeBoundingBox();const size=g.boundingBox.getSize(new T.Vector3());g.center();
  const m=keep(new T.MeshStandardMaterial({color,roughness:.43,metalness:.43}),'materials');const mesh=new T.Mesh(g,m);mesh.position.set(x,y,z);mesh.scale.set(w/size.x,h/size.y,1);mesh.rotation.y=angle;mesh.castShadow=!eco;root.add(mesh);return mesh;
 }
 const sign=(text,x,y,z,w=6,h=.8,angle=0)=>labels.push({text,x,y,z,w,h,angle});
 // Kame: rounded yellow entrance, green overhang, stepped pitched roofs.
 box(-42,2.8,-9,9,5.6,7.8,0xd8bc76);
 round(-42,2.55,-5.22,2.2,5.1,2.2,0xd8bc76);
 round(-42,5.35,-5.22,2.38,1.3,2.38,green);
 box(-42,6.1,-9,7.7,1.4,6.4,0xd8bc76);
 for(const [x,z,w,d,y] of [[-42,-9,9,7.8,7.13],[-38.8,-7.2,3.4,4.9,5.55]]){
  for(const s of [-1,1])box(x+s*w*.25,y,z,w*.59,.16,d,green,0,.12,.65,-s*.55);
 }
 box(-42,1.55,-2.99,1.65,3,.12,0x653842);
 for(const s of [-1,1])for(let j=0;j<4;j++)box(-42+s*.38,.48+j*.68,-2.916,.59,.51,.025,0xd0e0df,0,.1,.25);
 for(const a of [-.74,-.25,.25,.74]){
  const x=-42+Math.sin(a)*2.21,z=-5.22+Math.cos(a)*2.21;
  ball(x,4.8,z,.18,.2,.13,0x293d35,a);ball(x,4.77,z+.1,.105,.12,.08,0xe7d999,a);
 }
 for(const [i,a] of [-.58,-.2,.2,.58].entries())raisedText('GAME'[i],-42+Math.sin(a)*2.42,6.0,-5.22+Math.cos(a)*2.42,.66,.55,0xaa8262,a);
 for(const s of [-1,1]){
  box(-42+s*2.7,6.13,-5.12,1.22,1.3,.1,0x5b797e);
  box(-42+s*2.7,6.13,-5.04,.04,1.3,.03,stone);
 }
 // School: repeated blue classroom windows and the yellow clock bay.
 box(-42,5.65,-55.5,36,11.3,19,0xd3dadb);
 for(let floor=0;floor<3;floor++)for(let col=-8;col<=8;col++){
  box(-42+col*1.95,1.75+floor*3.4,-45.94,1.6,1.86,.075,glass,0,.28,.3);
  box(-42+col*1.95,1.75+floor*3.4,-45.88,.07,1.86,.035,stone);
 }
 for(let y=3.25;y<12;y+=3.4)box(-42,y,-45.81,36,.28,.22,0x707b85);
 box(-42,6.35,-45.5,4.1,12.7,1.2,0xc3a344);
 for(const y of [2.4,6.2])box(-42,y,-44.85,2.25,2.65,.08,0x78999f);
 box(-42,10.43,-44.83,4.36,.55,1.5,0x627b8a);
 const schoolRoof=keep(new T.ConeGeometry(3.2,1.6,4),'geometries');
 const schoolRoofMaterial=keep(material(red).material.clone(),'materials');schoolRoofMaterial.color.setHex(red);
 const sr=new T.Mesh(schoolRoof,schoolRoofMaterial);sr.position.set(-42,13.28,-45.5);sr.rotation.y=Math.PI/4;root.add(sr);
 sign('LYCÉE DE DOMINO',-42,1.3,-44.72,3.2,.46);
 clock(-42,11.2,-44.75,.6);
 // Museum: central pediment and six columns, long flanking galleries.
 box(-42,5.2,-105,36,10.4,20,stone);
 // The observed museum approach has warm paving and planted margins.
 box(-42,.068,-83.9,17,.018,8.1,0xb7a078);
 for(let x=-49.6;x<=-34.4;x+=1.25)box(x,.081,-83.9,.027,.009,8.1,0x817359);
 for(let z=-87.8;z<=-80;z+=1.25)box(-42,.081,z,17,.009,.027,0x817359);
 box(-42,2.6,-94.89,5,4.4,.08,0x354c4e);
 for(let i=0;i<5;i++)box(-42,.12+i*.1,-88.5-i*.92,16,.24+i*.2,1.2,trim);
 box(-42,7.9,-94,18,1,3.2,stone);
 for(const x of [-49.4,-46.4,-43.5,-40.5,-37.6,-34.6]){
  round(x,4.15,-93.75,.31,7,.31,stone);
  box(x,.65,-93.75,.85,.34,.85,trim);box(x,7.48,-93.75,.88,.3,.88,trim);
 }
 const pediment=new T.Shape();pediment.moveTo(-9,0);pediment.lineTo(9,0);pediment.lineTo(0,3.15);pediment.closePath();
 const pg=keep(new T.ExtrudeGeometry(pediment,{depth:2.6,bevelEnabled:false}),'geometries');
 const pedMaterial=keep(material(stone).material.clone(),'materials');pedMaterial.color.setHex(stone);
 const ped=new T.Mesh(pg,pedMaterial);ped.position.set(-42,8.48,-95.6);root.add(ped);
 for(const x of [-57,-53,-31,-27])for(const y of [2.35,6.65])box(x,y,-94.94,1.15,2.6,.08,0x3c4650);
 sign('MUSÉE DE DOMINO',-42,7.95,-92.32,12,.58);
 // Aquarium: glazed vaulted central hall and separate outdoor show tank.
 box(42,3.4,-79,31,6.8,18,0xc8d7dc);
 for(let i=-7;i<=7;i++){
  box(42+i*1.95,3.55,-69.94,1.77,4.6,.06,0x5e99ad,0,.32,.28);
  box(42+i*1.95,3.55,-69.88,.075,4.8,.035,0xe7e6da);
 }
 for(const s of [-1,1])box(42+s*5.2,7.45,-79,11.6,.16,18.1,0x658eaa,0,.3,.35,-s*.37);
 for(let z=-87;z<=-71;z+=2)box(42,7.4,z,23,.09,.08,0xd5e1e2);
 box(45.5,.65,-96,23,1.3,12,0xd4d9d3);
 box(45.5,1.32,-96,21.5,.04,10.5,0x3d99b6,0,.3,.2);
 box(45.5,1.38,-96,5.4,.12,4.6,0xc6ceca);
 for(let i=0;i<4;i++)box(45.5,1.4+i*.45,-102-i*.85,23,.34,.8,0x8192a3);
 sign('DOMINO AQUARIUM',42,6.35,-69.75,16,.95);
 // The reference establishes the illustration, not a measured facade plan.
 // This side support keeps the full original image clear of the glass entry.
 box(51.5,3.6,-69.83,4.14,3.14,.16,0xd5e1e2);
 const oceanSign=createBattleCitySourceArtwork('oceanWorld',4);oceanSign.position.set(51.5,3.6,-69.735);
 keep(oceanSign.geometry,'geometries');keep(oceanSign.material,'materials');keep(oceanSign.material.map,'textures');root.add(oceanSign);
 // The DM reference shows a curved blue tower, yellow entrance frame,
 // a red KC cube and monumental Blue-Eyes statues. The unseen crown is plain.
 const towerMaterial=keep(new T.MeshStandardMaterial({color:0x507e9d,metalness:.4,roughness:.3}),'materials');
 const towerGeometry=keep(new T.CylinderGeometry(8.7,10.5,43,eco?24:40,1,false),'geometries');
 const tower=new T.Mesh(towerGeometry,towerMaterial);tower.position.set(42.5,21.5,-131);tower.scale.z=.76;tower.receiveShadow=true;root.add(tower);
 for(let y=1.75;y<43;y+=3.3){
  const radius=10.5-1.8*y/43;
  for(let j=0;j<12;j++){
   const a=-1.38+j*.25,x=42.5+Math.sin(a)*radius,z=-131+Math.cos(a)*radius*.76;
   const angle=Math.atan2(Math.sin(a),Math.cos(a)/.76),chord=.25*radius*Math.hypot(Math.cos(a),.76*Math.sin(a));
   box(x,y,z,chord*.92,2.77,.075,0x346d94,angle,.4,.24);
   box(x,y+1.53,z+.02,chord+ .07,.14,.12,0xa7babd,angle,.35,.4);
   box(x+Math.cos(angle)*chord*.5,y,z-Math.sin(angle)*chord*.5,.085,3.3,.12,0xb0bec0,angle,.35,.4);
  }
 }
 for(const x of [37.8,47.2])box(x,3.25,-122.1,1.05,6.5,2.1,0xd4c477);
 box(42.5,6.7,-122.1,10.45,.8,2.1,0xd4c477);
 box(42.5,3.05,-122.9,8.35,6.1,.09,0x426681,0,.4,.25);
 for(const x of [39.75,42.5,45.25])box(x,3.05,-122.8,.12,6.1,.1,0xaabdc1,0,.4,.4);
 box(42.5,7.2,-120.88,12.5,2.1,.65,0xa34543);
 raisedText('KAIBA-CO',42.5,7.2,-120.51,11.3,1.28,0xd5c478);
 box(42.5,11,-121.35,4,4,2.7,0x9f4b47);
 raisedText('KC',42.5,11,-119.96,3.4,2.6,0xd5bd69);
 const statueLocations=battleCityKCStatues;
 for(const [x,z] of statueLocations){box(x,1.15,z,3.25,2.3,3.25,0x8e9ba8);raisedText('KC',x,1.35,z+1.66,1.8,1,0xa9b8c2);}
 const dragon=createHologramMonsterModel({id:89631139},{projection:false});dragon.updateMatrixWorld(true);
 const dragonBox=new T.Box3().setFromObject(dragon),dragonScale=6.6/(dragonBox.max.y-dragonBox.min.y);
 const statueStone=keep(new T.MeshStandardMaterial({color:0xa9bcc8,roughness:.68,metalness:.08,side:T.DoubleSide}),'materials'),replaced=new Set();
 for(const source of dragon.children){
  if(!source.isMesh)continue;keep(source.geometry,'geometries');replaced.add(source.material);
  const mesh=new T.InstancedMesh(source.geometry,statueStone,3);mesh.name='KaibaCorp · Dragon Blanc aux Yeux Bleus';mesh.userData.cardId=89631139;mesh.castShadow=!eco;mesh.receiveShadow=true;
  for(let i=0;i<3;i++){const [x,z,angle]=statueLocations[i];dummy.position.set(x,2.3-dragonBox.min.y*dragonScale,z);dummy.rotation.set(0,angle,0);dummy.scale.copy(dragon.scale).multiplyScalar(dragonScale);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);}root.add(mesh);
 }
 for(const old of replaced)old.dispose();
 // Glass frontages bound the square without closing either side street.
 for(const r of buildings.filter(r=>r.id.startsWith('square-'))){
  const x=(r.left+r.right)/2,z=(r.top+r.bottom)/2;
  box(x,r.height/2,z,r.right-r.left,r.height,r.bottom-r.top,0x5d758c,0,.3,.38);
  for(let y=2;y<r.height;y+=2.6)for(let zz=r.top+1.5;zz<r.bottom;zz+=2.5)box(x+Math.sign(-x)*4.04,y,zz,.07,2,2,0xadc2c4,0,.25,.3);
 }
 // The reference pier has a metal gantry and hanging chains above water.
 box(0,-.13,-153,24,.36,26,0x7d7770);
 for(let x=-11;x<=11;x+=.6)box(x,.054,-153,.018,.012,26,0x514f4a);
 for(const x of [-9,9]){
  box(x,3.7,-155,.38,7.4,.38,0x343b3c,0,.65,.42);
  box(x,7.35,-155,.65,.4,.65,0x485453,0,.65,.42);
  for(let y=2.2;y<7;y+=1.3)box(x,y,-154.75,.4,.08,.04,0xa18b58);
 }
 box(0,7.4,-155,18.6,.36,.48,0x343b3c,0,.65,.42);
 const chainGeometry=keep(new T.TorusGeometry(.09,.022,4,eco?6:10),'geometries');
 const chainBatch=[];
 for(const x of [-6.6,6.6])for(let y=1;y<=7.2;y+=.17)chainBatch.push({x,y,z:-155,w:1,h:1,d:1,angle:Math.round(y/.17)%2*Math.PI/2,tilt:0,color:0x474d4d});
 material(0x474d4d,.7,.4).groups.set(chainGeometry,chainBatch);
 // Low barriers stop at the two public approaches and the Duel space.
 for(const s of [-1,1])for(const z of [-143,-148,-153,-158,-163])round(s*11.4,.57,z,.065,1.15,.065,ink,0,.6,.4);
 const oceanMaterial=keep(new T.ShaderMaterial({uniforms:{time:{value:0}},vertexShader:'varying vec3 q;void main(){q=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 q;uniform float time;void main(){float v=sin(q.x*.38+q.z*.6-time*.7)*sin(q.z*.31-time*.38);gl_FragColor=vec4(mix(vec3(.12,.34,.44),vec3(.27,.53,.60),.5+.11*v),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>}` }),'materials');
 const ocean=new T.Mesh(keep(new T.PlaneGeometry(1100,1100),'geometries'),oceanMaterial);ocean.rotation.x=-Math.PI/2;ocean.position.set(0,-.7,-190);root.add(ocean);
 sign('JETÉE DE DOMINO',0,2.3,-165.65,12,.8,Math.PI);
 // Trees are confined to building setbacks, never the clear visitor routes.
 for(const [x,z] of battleCityTrees){
  round(x,1.65,z,.16,3.3,.16,0x73583f);ball(x,3.8,z,1.6,1.8,1.6,0x547b59);
 }
 const main=new T.HemisphereLight(0xdbedf5,0x78918c,2);root.add(main);
 const sunlight=new T.DirectionalLight(0xffeed9,2.4);sunlight.position.set(-32,80,40);root.add(sunlight);root.add(sunlight.target);
 const batchMeshes=[];
 for(const {material:m,groups} of batches.values())for(const [g,items] of groups){
  const mesh=new T.InstancedMesh(g,m,items.length);mesh.name='Domino · '+m.color.getHexString();
  for(let i=0;i<items.length;i++){const p=items[i];dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(0,p.angle,p.tilt);dummy.scale.set(p.w,p.h,p.d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,new T.Color(p.color));}
  mesh.castShadow=false;mesh.receiveShadow=true;root.add(mesh);batchMeshes.push(mesh);
 }
 let atlas=null;
 if(globalThis.document){
  atlas=document.createElement('canvas');atlas.width=1024;atlas.height=1024;const ctx=atlas.getContext('2d');
  if(ctx){
   ctx.fillStyle='#192e43';ctx.fillRect(0,0,1024,1024);ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#e7e5d5';
   const texture=keep(new T.CanvasTexture(atlas),'textures');texture.colorSpace=T.SRGBColorSpace;
   const textMaterial=keep(new T.MeshBasicMaterial({map:texture}),'materials');
   const texts=labels;
   texts.forEach((s,i)=>{
    const row=i*96;ctx.font=`600 ${s.text.length>17?41:54}px sans-serif`;ctx.fillText(s.text,512,row+48);
    const textWidth=Math.min(1000,ctx.measureText(s.text).width+32);
    const g=keep(new T.PlaneGeometry(s.w,s.h),'geometries'),uv=g.attributes.uv;
    for(let n=0;n<uv.count;n++){uv.setX(n,.5+(uv.getX(n)-.5)*textWidth/1024);uv.setY(n,1-(row+(1-uv.getY(n))*96)/1024);}
    const plane=new T.Mesh(g,textMaterial);plane.position.set(s.x,s.y,s.z);plane.rotation.y=s.angle||0;root.add(plane);
   });texture.needsUpdate=true;
  }
 }
 const parts=createTravellerParts({stars:false,equipment:'battle-city',eco,reduced});
 const hero=traveller(true,0x365a87,parts);hero.setEquipment('battle-city');hero.solo(eco?0:1,{shadow:true});root.add(hero.root);
 const marker=new T.Mesh(keep(new T.RingGeometry(.58,.65,eco?20:36),'geometries'),keep(new T.MeshBasicMaterial({color:0xe9c87d,side:T.DoubleSide}),'materials'));
 marker.rotation.x=-Math.PI/2;marker.position.y=.075;root.add(marker);marker.visible=false;
 const owned=new Set(root.children);
 for(const value of Object.values(parts))if(value?.isBufferGeometry)resources.geometries.add(value);else if(value?.isMaterial)resources.materials.add(value);
 let disposed=false,interiorWorld=null,activeInterior=null;
 const exteriorVisibility=new Map();
 function draw(focus,t,dt=0){
  if(disposed||!focus?.p){root.visible=false;return;}
  root.visible=true;
  if(battleInteriors[focus.interior]&&focus.roomP&&!focus.table){
   interiorWorld??=createBattleCityInteriorWorld(root,{eco,reduced,baseAltitude:altitude});
   if(!activeInterior){for(const node of owned){exteriorVisibility.set(node,node.visible);node.visible=false;}}
   activeInterior=focus.interior;interiorWorld.draw(focus,t,hero);return;
  }
  if(activeInterior){for(const [node,visible] of exteriorVisibility)node.visible=visible;exteriorVisibility.clear();interiorWorld.root.visible=false;root.add(hero.root);activeInterior=null;}
  const p=focus.p;
  hero.root.position.set(p.x,.125,p.z);hero.root.rotation.y=p.bearing??Math.PI;hero.root.visible=!p.first&&!focus.table;
  hero.update(reduced?0:t,focus.moving?p.walk:undefined);
  const near=places.find(v=>v.id===focus.place)||battleCityNearest(p);
  marker.visible=!!near&&!focus.table;
  if(near)marker.position.set(near.x,.075,near.z);
  oceanMaterial.uniforms.time.value=reduced?0:t;
 }
 const sightRay=new T.Ray(),sightBox=new T.Box3(),sightHit=new T.Vector3(),sightDirection=new T.Vector3();
 function obstructed(place,eye,aim){
  const distance=eye.distanceTo(aim);sightRay.set(eye,sightDirection.subVectors(aim,eye).normalize());
  for(const r of buildings){
   if(r.id===place.id||place.id==='clock'&&r.id==='fountain')continue;
   sightBox.min.set(r.left,altitude,r.top);sightBox.max.set(r.right,altitude+r.height,r.bottom);
   if(sightRay.intersectBox(sightBox,sightHit)&&eye.distanceTo(sightHit)<distance-.01)return true;
  }
  return false;
 }
 function camera(focus,eye,aim,aspect=1,lens=null){
  if(activeInterior&&focus.roomP){interiorWorld.camera(focus,eye,aim,aspect,lens,hero);return;}
  const p=focus.p;
  lens?.clearViewOffset();
  if(p.first){eye.set(p.x,altitude+1.75,p.z);aim.set(p.x-Math.sin(p.yaw),altitude+1.75+Math.sin(p.pitch||0),p.z-Math.cos(p.yaw));return;}
  const target=focus.examine&&places.find(v=>v.id===focus.place);
  if(target){
   const top=target.id==='kaibacorp'?7.8:target.id==='museum'?6.5:target.id==='school'?7:target.id==='pier'?3.5:4.4;
   const widths={kame:10,school:36,museum:36,aquarium:31,kaibacorp:21,pier:24,clock:20};
   const vertical=Math.tan((lens?.fov||62)*Math.PI/360);
   const length=Math.max(16,widths[target.id]*.57/(vertical*Math.max(.35,aspect)),top*1.35/vertical);
   const straight=target.id==='pier'||target.id==='clock';
   // An east-side oblique view clears the school in front of the museum.
   // The pier stays on its central axis to avoid the KC tower.
   aim.set(target.x,altitude+top,target.z-(target.id==='pier'?4:9));
   for(const [x,z] of straight?[[0,1]]:[[.78,.63],[-.78,.63],[0,1],[1,.2],[-1,.2]]){
    eye.set(target.x+length*x,altitude+3.1,target.z+length*z);
    if(!obstructed(target,eye,aim))break;
   }
   return;
  }
  let length=aspect<.8?6.6:5.7;
  const dx=Math.sin(p.yaw||0),dz=Math.cos(p.yaw||0);
  for(let d=.4;d<=length;d+=.14)if(!battleCityWalkable({x:p.x+dx*d,z:p.z+dz*d},.12)){length=Math.max(.35,d-.2);break;}
  eye.set(p.x+dx*length,altitude+1.6+Math.min(2.5,length*.42),p.z+dz*length);
  aim.set(p.x,altitude+1.2,p.z-.6);
 }
 const plane=new T.Plane(new T.Vector3(0,1,0),-(altitude+.05)),hit=new T.Vector3();
 function pick(ray){
  if(activeInterior)return interiorWorld.pick(ray);
  let doorway=null,nearest=Infinity;
  if(root.visible&&ray.direction.z<0)for(const door of battleCityDoorways){
   if(ray.origin.z<=door.z)continue;
   const face=new T.Plane(new T.Vector3(0,0,1),-door.z);
   if(ray.intersectPlane(face,hit)&&Math.abs(hit.x-door.x)<door.width/2&&hit.y>altitude+door.low&&hit.y<altitude+door.high){
    const gap=hit.distanceTo(ray.origin);if(gap<nearest&&!obstructed(door,ray.origin,hit)){doorway=door;nearest=gap;}
   }
  }
  if(doorway)return {battleCity:true,enter:doorway.id};
  if(!root.visible||!ray.intersectPlane(plane,hit)||!battleCityWalkable(hit,0))return null;
  const place=battleCityNearest(hit,3.2);
  return place?{battleCity:true,place:place.id,point:{x:place.x,z:place.z}}:{battleCity:true,point:{x:hit.x,z:hit.z}};
 }
 function court(site,placeId='clock'){
  const place=places.find(p=>p.id===placeId)||places[2];
  // The actual Duel uses the same canonical native zones; this location
  // changes only its background pose and never turns a memory into canon.
  const p={x:place.x,z:place.z+4,yaw:0,pitch:0,first:false,bearing:Math.PI,walk:{weight:0,phase:0}};
  return {site:{...site,x:p.x,z:p.z,altitude,deckAngle:0,battleCity:site.battleCity||{place:place.id}},focus:{p,place:place.id,table:true,moving:false}};
 }
 function dispose(){
  if(disposed)return;disposed=true;interiorWorld?.dispose();
  const skeletons=new Set();for(const child of owned)child.traverse(o=>{if(o.geometry)resources.geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[])resources.materials.add(m);if(o.skeleton)skeletons.add(o.skeleton);if(o.isInstancedMesh)o.dispose();});
  for(const m of resources.materials)for(const v of Object.values(m))if(v?.isTexture)resources.textures.add(v);
  for(const set of Object.values(resources))for(const r of set)r.dispose();for(const s of skeletons)s.dispose();
  root.removeFromParent();root.clear();if(atlas)atlas.width=atlas.height=1;
 }
 return {root,hero,draw,camera,pick,court,dispose,get interior(){return activeInterior;},batches:batchMeshes.length,buildings:buildings.length,bounds};
}
