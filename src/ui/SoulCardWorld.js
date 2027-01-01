import * as T from 'three';
import {soulEncounters,soulEncounter} from '../content/SoulCards.js';
import {renderDuelistAvatarPortrait} from './DuelistAvatarPortrait.js';
import {createDuelistAvatarModel} from './DuelistAvatarModels.js';

// Attach to Battle City's root. Positions are local to that world, whose
// altitude is owned by its parent. These seals have no playable card ID.
export function createSoulCardWorld(parent,{eco=false,reduced=false,onReady=()=>{}}={}){
 const root=new T.Group();root.name='Souvenirs du Royaume · Sceaux d’âme';parent.add(root);
 const metal=new T.MeshStandardMaterial({color:0xb68b53,metalness:.7,roughness:.36});
 const plinth=new T.MeshStandardMaterial({color:0x343448,roughness:.65,metalness:.25});
 let closed=false;
 const seals=[];
 const add=(owner,g,m,x=0,y=0,z=0)=>{const mesh=new T.Mesh(g,m);mesh.position.set(x,y,z);owner.add(mesh);mesh.castShadow=mesh.receiveShadow=true;return mesh;};
 for(const entry of soulEncounters){
  const group=new T.Group();group.position.set(entry.x,0,entry.z);group.name='Sceau narratif · '+entry.friendName;root.add(group);
  add(group,new T.BoxGeometry(1.75,.24,1.05),plinth,0,.12,0);
  const frame=new T.Group();frame.position.y=1.38;group.add(frame);
  for(const s of [-1,1]){
   add(frame,new T.BoxGeometry(.055,1.97,.11),metal,s*.69,0,0);
   add(frame,new T.BoxGeometry(1.43,.055,.11),metal,0,s*.982,0);
  }
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=768;
  const ctx=canvas.getContext('2d');
  const gradient=ctx.createLinearGradient(0,0,0,768);gradient.addColorStop(0,'#2c2140');gradient.addColorStop(1,'#11101d');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,512,768);
  ctx.fillStyle='#edcf98';ctx.textAlign='center';ctx.font='600 25px sans-serif';ctx.fillText('SOUVENIR DU ROYAUME',256,47);
  ctx.font='600 33px sans-serif';ctx.fillText(entry.friendName,256,95);
  ctx.font='23px sans-serif';ctx.fillStyle='#c9bfd7';ctx.fillText('Sceau d’âme',256,670);ctx.font='20px sans-serif';ctx.fillText('Objet de récit · Hors Deck',256,713);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  const portrait=add(frame,new T.PlaneGeometry(1.31,1.86),new T.MeshStandardMaterial({map:texture,roughness:.78,metalness:0,side:T.DoubleSide}),0,0,.016);
  const image=new Image();
  image.onload=()=>{if(closed)return;ctx.drawImage(image,78,128,356,476);texture.needsUpdate=true;onReady();};
  image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(renderDuelistAvatarPortrait(entry.friendId,{decorative:true}));
  const veilMaterial=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{time:{value:0},seal:{value:1}},vertexShader:`varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 p;uniform float time,seal;void main(){float bands=pow(.5+.5*cos(p.y*44.+time*.4),8.);float edge=pow(abs(p.x-.5)*2.,3.);gl_FragColor=vec4(.47,.21,.73,seal*(.12+.35*edge+.09*bands));}`});
  add(frame,new T.PlaneGeometry(1.33,1.88),veilMaterial,0,0,.033);
  const bonds=new T.Group();frame.add(bonds);
  for(const s of [-1,1]){const chain=add(bonds,new T.BoxGeometry(.035,1.94,.035),metal,s*.34,0,.074);chain.rotation.z=s*.3;}
  const lock=add(bonds,new T.OctahedronGeometry(.12),new T.MeshStandardMaterial({color:0xbd84ec,emissive:0x692a9b,emissiveIntensity:.55,metalness:.4,roughness:.3}),0,-.04,.105);
  const halo=add(group,new T.TorusGeometry(1.04,.014,5,eco?24:48),new T.MeshBasicMaterial({color:0xaf8ad4,transparent:true,opacity:.65}),0,.015,0);halo.rotation.x=Math.PI/2;
  seals.push({entry,group,frame,canvas,texture,image,portrait,veilMaterial,bonds,lock,halo,friend:null,releasedAt:null,release:0});
 }
 function friendModel(item){
  if(item.friend)return item.friend;
  const model=createDuelistAvatarModel(item.entry.friendId,{owner:'player',reducedMotion:reduced});
  const box=new T.Box3().setFromObject(model.group),height=box.max.y-box.min.y;
  const wanted=item.entry.id==='mokuba'?1.34:item.entry.id==='solomon'?1.58:1.88,ratio=wanted/Math.max(.1,height);
  model.group.scale.multiplyScalar(ratio);model.group.position.set(item.entry.x+1.24,.05-box.min.y*ratio,item.entry.z+1.15);model.group.rotation.y=-.32;
  root.add(model.group);item.friend=model;return model;
 }
 function draw(progress,t=0){
  root.visible=true;
  for(const item of seals){
   const free=progress?.rescued?.includes(item.entry.id)||false;
   if(free&&(item.releasedAt===null||t<item.releasedAt))item.releasedAt=t;
   if(!free)item.releasedAt=null;
   const release=item.release=free?Math.max(item.release,reduced?1:T.MathUtils.smoothstep(t-item.releasedAt,0,1.15)):0;
   item.bonds.visible=release<.95;item.bonds.scale.setScalar(1+release*.45);
   item.veilMaterial.uniforms.time.value=reduced?0:t;item.veilMaterial.uniforms.seal.value=1-release;
   item.halo.material.color.setHex(free?0x9fe5c4:0xaf8ad4);
   item.frame.rotation.y=reduced?0:.027*Math.sin(t*.56+item.entry.host);
   if(free){const model=friendModel(item);model.group.visible=release>.3;model.update(reduced?0:t);}
   else if(item.friend)item.friend.group.visible=false;
  }
 }
 function camera(id,eye,aim,aspect=1,lens=null){
  const entry=soulEncounter(id)||soulEncounters[0];root.updateWorldMatrix(true,false);
  const w=globalThis.innerWidth||1024,h=globalThis.innerHeight||760;
  if(lens){if(w>=850||h<=500)lens.setViewOffset(w,h,w*.21,0,w,h);else lens.setViewOffset(w,h,0,h*.23,w,h);}
  eye.set(entry.x+1.9,2.1,entry.z+(aspect<.85?4.7:4.9));aim.set(entry.x+.1,1.25,entry.z);root.localToWorld(eye);root.localToWorld(aim);
 }
 const raycaster=new T.Raycaster();
 function pick(ray){
  raycaster.ray.copy(ray);root.updateWorldMatrix(true,true);
  const hits=raycaster.intersectObjects(seals.map(s=>s.portrait),false);
  if(!hits.length)return null;
  const item=seals.find(s=>s.portrait===hits[0].object);return item?{soul:true,id:item.entry.id,kind:'soul'}:null;
 }
 function court(site,id=site?.soul?.id){
  const entry=soulEncounter(id)||soulEncounters[0],origin=root.getWorldPosition(new T.Vector3());
  return {site:{...site,x:entry.x,z:entry.z+3.4,altitude:origin.y,deckAngle:0},focus:{id:entry.id}};
 }
 function dispose(){
  if(closed)return;closed=true;
  for(const item of seals){item.image.onload=null;item.friend?.dispose();}
  const geometries=new Set(),materials=new Set(),textures=new Set();
  root.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)materials.add(o.material);});
  for(const m of materials)for(const value of Object.values(m))if(value?.isTexture)textures.add(value);
  for(const set of [geometries,materials,textures])for(const value of set)value.dispose();root.removeFromParent();
  for(const item of seals)item.canvas.width=item.canvas.height=1;
 }
 return {root,draw,camera,pick,court,dispose,seals};
}
