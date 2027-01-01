import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {millenniumItems,shadowTrials,shadowHeight,shadowFloor,shadowWalkable,shadowRoom,readShadowProgress} from '../content/MillenniumTrials.js';
import {createMillenniumRelic,attachMillenniumRelic} from './MillenniumRelics.js';
import {traveller,createTravellerParts} from './BeaconTraveller.js';
const yAxis=new T.Vector3(0,1,0);
const hues=[0x71dca6,0x71a4ff,0xfb8d95];

export function createShadowWorld(scene,{eco=false,reduced=false}={}){
 const root=new T.Group();root.name='Labyrinthe de l’esprit · Jeux des Ombres';root.position.y=shadowHeight;root.visible=false;scene.add(root);
 const stone=new T.MeshStandardMaterial({color:0x333040,roughness:.84});
 const floor=new T.MeshStandardMaterial({color:0x443c50,roughness:.64,metalness:.18});
 const trim=new T.MeshStandardMaterial({color:0xb69256,roughness:.41,metalness:.55});
 const ink=new T.MeshBasicMaterial({color:0x0d0918});
 const gold=new T.MeshStandardMaterial({color:0xffe6a1,emissive:0xbd843f,emissiveIntensity:.3,metalness:.62,roughness:.29});
 const tiles=[],walls=[];
 for(let x=-27;x<27;x++)for(let z=-62;z<17;z++){
  if(!shadowFloor(x+.5,z+.5))continue;
  tiles.push([x+.5,-.1,z+.5]);
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])if(!shadowFloor(x+.5+dx,z+.5+dz))walls.push([x+.5+dx*.5,2.1,z+.5+dz*.5,dx?0:Math.PI/2]);
 }
 const dummy=new T.Object3D();
 function batch(geometry,material,list,name,scale=[1,1,1]){
  const mesh=new T.InstancedMesh(geometry,material,list.length);mesh.name=name;mesh.receiveShadow=material!==ink;mesh.castShadow=material!==ink;
  for(let i=0;i<list.length;i++){const [x,y,z,angle=0]=list[i];dummy.position.set(x,y,z);dummy.rotation.set(0,angle,0);dummy.scale.set(...scale);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);}
  root.add(mesh);return mesh;
 }
 batch(new T.BoxGeometry(.993,.18,.993),floor,tiles,'Dalles du labyrinthe');
 batch(new T.BoxGeometry(.22,4.2,1.04),stone,walls,'Parois continues');
 batch(new T.BoxGeometry(.24,.09,1.025),trim,walls.map(([x,y,z,a])=>[x,3.54,z,a]),'Frise des chambres');
 const backdrop=new T.Mesh(new T.SphereGeometry(110,eco?12:24,eco?8:16),new T.MeshBasicMaterial({color:0x080511,side:T.BackSide}));
 backdrop.position.set(0,12,-20);root.add(backdrop);
 const ceiling=new T.Mesh(new T.PlaneGeometry(90,110),new T.MeshBasicMaterial({color:0x110b22,side:T.DoubleSide}));ceiling.rotation.x=Math.PI/2;ceiling.position.set(0,10,-20);root.add(ceiling);
 const ambient=new T.HemisphereLight(0xc8c2f6,0x2e1538,1.55);root.add(ambient);
 const main=new T.PointLight(0xfac978,48,38,2);main.position.set(0,5,8);root.add(main);
 const local=new T.PointLight(0xa6a6ff,55,24,2);local.position.set(0,4,-35);root.add(local);
 const wallPoint=new T.PointLight(0xffd69f,62,18,2);root.add(wallPoint);
 const reading=new T.DirectionalLight(0xb7b0e1,1.55);reading.position.set(-6,8,12);root.add(reading);reading.target.position.set(0,0,-12);root.add(reading.target);
 const corners=[];for(const trial of shadowTrials)for(const x of [-5.7,5.7])for(const z of [-5.7,5.7])corners.push([trial.x+x,2.025,trial.z+z]);
 batch(new T.CylinderGeometry(.27,.34,4.05,eco?6:12),stone,corners,'Colonnes des sept chambres');
 batch(new T.BoxGeometry(.78,.18,.78),trim,corners.map(([x,y,z])=>[x,3.91,z]),'Chapiteaux dorés');
 batch(new T.BoxGeometry(.8,.2,.8),trim,corners.map(([x,y,z])=>[x,.1,z]),'Socles des colonnes');
 const monumentalGold=new T.MeshStandardMaterial({color:0xba8840,emissive:0xa87a30,emissiveIntensity:.3,roughness:.36,metalness:.58});
 const models=[],markers=[],inscriptions=[];
 function block(x,y,z,w,h,d,material=stone){const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),material);mesh.position.set(x,y,z);mesh.receiveShadow=mesh.castShadow=true;if(z< -46)mesh.userData.shadowTableHide=true;root.add(mesh);return mesh;}
 const labelGeometry=[];
 const atlas=document.createElement('canvas');atlas.width=1024;atlas.height=1024;
 const ctx=atlas.getContext('2d');
 ctx.fillStyle='#100c1e';ctx.fillRect(0,0,1024,1024);
 const texture=new T.CanvasTexture(atlas);texture.colorSpace=T.SRGBColorSpace;
 for(const trial of shadowTrials){
  const slot=trial.index*128;
  ctx.fillStyle='#171021';ctx.fillRect(0,slot,1024,128);
  ctx.fillStyle='#e7c37d';ctx.font='600 27px sans-serif';ctx.textAlign='center';ctx.fillText(String(trial.index+1).padStart(2,'0')+' · '+trial.title,512,slot+43);
  ctx.fillStyle='#e4e0f6';ctx.font='23px sans-serif';ctx.fillText(millenniumItems.find(v=>v.id===trial.id).label,512,slot+86);
  const g=new T.PlaneGeometry(5.5,.69);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setY(i,1-(slot+128*(1-uv.getY(i)))/1024);
  g.translate(trial.x,3.25,trial.z-6.84);labelGeometry.push(g);
  block(trial.altar.x,.48,trial.altar.z,1.1,.96,1.1);
  block(trial.altar.x,.99,trial.altar.z,1.23,.09,1.23,trim);
  const model=createMillenniumRelic(trial.id,{eco});
  const monument=model.root.clone(true);monument.name='Emblème de '+model.root.name;monument.position.set(trial.x,2.24,trial.z-6.5);monument.scale.setScalar(trial.id==='eye'?1.9:1.55);
  monument.traverse(o=>{if(o.isMesh&&o.material.metalness>.4&&o.material.color.getHex()!==0x372514)o.material=monumentalGold;});root.add(monument);
  model.root.position.set(trial.altar.x,1.65,trial.altar.z);model.root.scale.setScalar(trial.id==='scale'?.9:.75);model.root.rotation.x=trial.id==='puzzle'?-.3:0;root.add(model.root);models.push({trial,model});
  const altarRing=new T.Mesh(new T.TorusGeometry(.78,.018,5,eco?18:32),gold);altarRing.rotation.x=Math.PI/2;altarRing.position.set(trial.altar.x,.015,trial.altar.z);root.add(altarRing);
  const glyphs=[];
  for(const node of trial.nodes){
   block(node.x,.2,node.z,.68,.4,.68);
   const material=new T.MeshStandardMaterial({color:hues[node.choice],emissive:hues[node.choice],emissiveIntensity:.1,metalness:.32,roughness:.38});
   const glyph=new T.Mesh(new T.OctahedronGeometry(.2),material);glyph.position.set(node.x,.83,node.z);root.add(glyph);glyphs.push(glyph);
  }
  markers.push({trial,glyphs});
  const seal=new T.Mesh(new T.RingGeometry(1.25,1.32,eco?18:40),new T.MeshBasicMaterial({color:0x61516f,side:T.DoubleSide}));seal.rotation.x=-Math.PI/2;seal.position.set(trial.x,.012,trial.z);root.add(seal);inscriptions.push(seal);
 }
 texture.needsUpdate=true;
 const text=new T.Mesh(mergeGeometries(labelGeometry),new T.MeshBasicMaterial({map:texture}));root.add(text);for(const g of labelGeometry)g.dispose();
 const keyGate=block(16.5,2.05,10,.23,4.1,13.8,new T.MeshStandardMaterial({color:0x6a4c46,roughness:.42,metalness:.45}));
 const rodGate=block(22.5,1.7,-30,.16,3.4,13.8,trim);
 // The wardens are ordinary people/statues from the existing rig. They
 // carry no fabricated monster card or hidden native-game information.
 const parts=createTravellerParts({stars:false,equipment:null,eco,reduced});
 const hero=traveller(true,0x345689,parts);hero.setEquipment('kingdom');hero.solo(eco?0:1,{shadow:true});root.add(hero.root);
 const guardian=traveller(false,0x8c7855,parts,3,7);guardian.setEquipment('kingdom');guardian.solo(eco?0:1,{shadow:true});root.add(guardian.root);
 guardian.root.position.set(19,0,-29);guardian.root.rotation.y=Math.PI;
 const memory=traveller(false,0x816ba3,parts,2,2);memory.setEquipment('kingdom');memory.solo(eco?0:1,{shadow:true});memory.root.position.set(-19,0,-32);memory.root.rotation.y=Math.PI;root.add(memory.root);
 let equipped=null,lastEquipped=null,phase=0,keyLift=0,rodLift=0;
 const pointer=new T.Mesh(new T.ConeGeometry(.095,.38,eco?6:12),new T.MeshBasicMaterial({color:0xffe3a4}));root.add(pointer);pointer.visible=false;
 const fogGeometry=new T.BufferGeometry(),fogData=new Float32Array(3*(eco?45:130));
 for(let i=0;i<fogData.length;i+=3){fogData[i]=(i*31.137%52)-26;fogData[i+1]=.9+(i*7.31%3);fogData[i+2]=15-(i*13.173%74);}
 fogGeometry.setAttribute('position',new T.BufferAttribute(fogData,3));
 const motes=new T.Points(fogGeometry,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:{value:0}},vertexShader:`uniform float time;void main(){vec3 p=position;p.y+=.16*sin(time*.45+p.x);p.x+=.12*sin(time*.37+p.z);vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;gl_PointSize=min(5.,40./max(1.,-q.z));}`,fragmentShader:`void main(){float a=1.-smoothstep(.08,.5,length(gl_PointCoord-.5));gl_FragColor=vec4(.74,.58,1.,.34*a);}`}));root.add(motes);
 const portalMaterial=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,uniforms:{time:{value:0}},vertexShader:`varying vec2 coord;void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 coord;uniform float time;void main(){vec2 p=(coord-.5)*vec2(1.,1.35);float r=length(p),a=atan(p.y,p.x);float veins=pow(.5+.5*cos(17.*r-3.*a-time*.45),5.);float edge=1.-smoothstep(.42,.64,r);vec3 c=mix(vec3(.12,.04,.32),vec3(.69,.39,.93),veins);c+=vec3(.8,.49,.16)*(1.-smoothstep(.008,.025,abs(r-.4)));gl_FragColor=vec4(c,edge*.88);\n#include <tonemapping_fragment>
#include <colorspace_fragment>}`});
 const portal=new T.Mesh(new T.PlaneGeometry(3.1,3.8),portalMaterial);portal.name='Passage des sept sceaux';portal.position.set(0,1.91,-60.83);root.add(portal);portal.visible=false;
 const visionGeometry=new T.BufferGeometry();visionGeometry.setAttribute('position',new T.BufferAttribute(new Float32Array(12),3));
 const vision=new T.Line(visionGeometry,new T.LineBasicMaterial({color:0xa8e9ff,transparent:true,opacity:.8,depthWrite:false}));root.add(vision);vision.visible=false;
 const target=new T.Vector3();
 function draw(focus,t,dt=0){
  root.visible=true;
  const progress=focus.progress,p=focus.p;
  if(lastEquipped!==progress.equipped){equipped?.dispose();equipped=attachMillenniumRelic(hero,progress.equipped,{eco});lastEquipped=progress.equipped;}
  const movement=focus.moving?{phase:phase+=Math.min(.1,dt)*8.8,weight:1}:undefined;
  hero.update(reduced?0:t,movement);hero.root.position.set(p.x,0,p.z);hero.root.rotation.y=p.bearing??p.yaw;
  hero.root.visible=!p.first&&!focus.table;guardian.root.visible=memory.root.visible=!focus.table;
  root.traverse(o=>{if(o.userData.shadowTableHide)o.visible=!focus.table;});
  const room=shadowRoom(p);
  wallPoint.position.set(room?.x||0,3.5,room?.z||9);
  const active=room&&progress.equipped===room.id&&progress.hints[room.id]?1:0;
  equipped?.update(reduced?0:t,active);
  for(const {trial,model} of models){
   const solved=progress.solved.includes(trial.id),discovered=progress.acquired.includes(trial.id);
   model.root.visible=!(focus.table&&trial.id==='puzzle');
   model.update(reduced?0:t,solved?1:trial===room&&active?.7:0);
   model.root.position.y=1.65+(reduced?0:.045*Math.sin(t*.8+trial.index));
   model.root.rotation.y=reduced?0:Math.sin(t*.27+trial.index)*.2;
   // The item remains as a golden memory after it is claimed.
   model.root.scale.setScalar((trial.id==='scale'?.9:.75)*(discovered?.88:1));
  }
  for(const {trial,glyphs} of markers)for(const [i,glyph] of glyphs.entries()){
   glyph.visible=!(focus.table&&trial.id==='puzzle');
   const hint=progress.hints[trial.id],step=progress.steps[trial.id]||0;
   const resonating=hint&&trial.order[step]===i;
   glyph.material.emissiveIntensity=resonating?1.9:progress.solved.includes(trial.id)?.45:.08;
   glyph.rotation.y=reduced?0:t*.42;
  }
  inscriptions.forEach((s,i)=>s.material.color.setHex(progress.solved.includes(shadowTrials[i].id)?0xffc15e:0x61516f));
  const approach=(value,goal)=>reduced||!dt?goal:T.MathUtils.lerp(value,goal,1-Math.exp(-dt*7));
  keyLift=approach(keyLift,progress.unlocks?.key||progress.hints.key||progress.solved.includes('key')?4.6:0);keyGate.position.y=2.05+keyLift;
  rodLift=approach(rodLift,progress.unlocks?.rod||(progress.steps.rod||0)>=2?4:0);rodGate.position.y=1.7+rodLift;
  const state=progress.steps.rod||0;
  guardian.root.position.x=approach(guardian.root.position.x,state===1?20.5:state===2?24:19);
  guardian.root.position.z=-30;
  guardian.update(reduced?0:t,undefined,false,state===1?1:0);
  memory.update(reduced?0:t,undefined,room?.id==='eye'&&!!progress.hints.eye);
  pointer.visible=room?.id==='ring'&&!!progress.hints.ring&&progress.equipped==='ring'&&!progress.solved.includes('ring');
  if(pointer.visible){const node=room.nodes[room.order[progress.steps.ring||0]];pointer.position.set(p.x,2.24,p.z);target.set(node.x-p.x,0,node.z-p.z).normalize();pointer.quaternion.setFromUnitVectors(yAxis,target);}
  const visionRoom=room&&['eye','necklace'].includes(room.id)&&progress.hints[room.id]&&progress.equipped===room.id&&!progress.solved.includes(room.id)?room:null;
  vision.visible=!!visionRoom&&!focus.table;
  if(visionRoom){const positions=visionGeometry.attributes.position;const order=visionRoom.id==='necklace'?visionRoom.order:[0,visionRoom.order[progress.steps.eye||0],2];for(let j=0;j<4;j++){const point=j===0?{x:p.x,z:p.z}:visionRoom.nodes[order[Math.min(j-1,order.length-1)]];positions.setXYZ(j,point.x,.55+.09*j,point.z);}positions.needsUpdate=true;}
  portal.visible=progress.won||!!progress.hints.puzzle;portalMaterial.uniforms.time.value=reduced?0:t;
  motes.material.uniforms.time.value=reduced?0:t;
 }
 function camera(focus,eye,aim,aspect=1,lens=null){
  const p=focus.p,progress=focus.progress;
  if(lens){const w=globalThis.innerWidth||1024,h=globalThis.innerHeight||760;if(!focus.table&&h<=500&&w>=510)lens.setViewOffset(w,h,w*.21,0,w,h);else lens.clearViewOffset();}
  if(p.first){
   eye.set(p.x,shadowHeight+1.68,p.z);aim.set(p.x-Math.sin(p.yaw),shadowHeight+1.68+Math.sin(p.pitch||0),p.z-Math.cos(p.yaw));return;
  }
  let length=aspect<.8?5.7:5.1;
  for(let d=.4;d<=length;d+=.15)if(!shadowWalkable(p.x,p.z+d,progress,.12)){length=Math.max(.65,d-.23);break;}
  eye.set(p.x,shadowHeight+1.5+Math.min(2.4,length*.42),p.z+length);
  aim.set(p.x,shadowHeight+1.03,p.z-.6);
 }
 const plane=new T.Plane(new T.Vector3(0,1,0),-shadowHeight),hit=new T.Vector3();
 function pick(ray){
  if(portal.visible){const face=new T.Plane(new T.Vector3(0,0,1),60.83);const point=ray.intersectPlane(face,hit);if(point&&Math.abs(hit.x)<1.55&&hit.y>shadowHeight&&hit.y<shadowHeight+3.8)return {shadow:true,exit:true};}
  if(!ray.intersectPlane(plane,hit)||!shadowFloor(hit.x,hit.z))return null;
  for(const trial of shadowTrials){
   if(Math.hypot(hit.x-trial.altar.x,hit.z-trial.altar.z)<1.25)return {shadow:true,trial:trial.id};
   for(const node of trial.nodes)if(Math.hypot(hit.x-node.x,hit.z-node.z)<1)return {shadow:true,trial:trial.id,choice:node.choice};
  }
  return {shadow:true,point:{x:hit.x,z:hit.z}};
 }
 function dispose(){
  const geometry=new Set(),materials=new Set(),textures=new Set(),skeletons=new Set();
  root.traverse(o=>{if(o.geometry)geometry.add(o.geometry);if(o.material)materials.add(o.material);if(o.skeleton)skeletons.add(o.skeleton);});
  for(const m of materials)for(const value of Object.values(m))if(value?.isTexture)textures.add(value);
  for(const set of [geometry,materials,textures,skeletons])for(const resource of set)resource.dispose();root.removeFromParent();atlas.width=atlas.height=1;
 }
 function court(site,progress=readShadowProgress()){
  const location={...site,x:0,z:-54,altitude:shadowHeight,deckAngle:0,shadow:true};
  return {site:location,focus:{p:{x:0,z:-54,yaw:0,pitch:0,first:false},progress,table:true,moving:false,elapsed:0}};
 }
 return {root,draw,camera,pick,dispose,court,hero,models,tiles:tiles.length,walls:walls.length};
}
