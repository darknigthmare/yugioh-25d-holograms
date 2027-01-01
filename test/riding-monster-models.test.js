import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {Box3,Vector3} from 'three';
import {RIDING_MODEL_PROFILES} from '../src/ui/HologramRidingModels.js';
import {createHologramMonsterModel} from '../src/ui/HologramMonsterModels.js';
import {illustratedModel,resolveHologramMonsterProfile} from '../src/ui/CombatVisualProfiles.js';
import {HOLOGRAM_JOINTS,createHologramPoseAnimation} from '../src/ui/HologramPoseAnimation.js';

test('Junk Warrior and Red Dragon Archfiend project individual identities backed by exact local art',()=>{
 for(const [id,p]of Object.entries(RIDING_MODEL_PROFILES)){
  assert.equal(illustratedModel(id),true);assert.equal(resolveHologramMonsterProfile({id}).id,p.id);
  assert.ok(existsSync(new URL('../public'+p.referenceArt,import.meta.url)));assert.match(p.referenceLimit,/hidden surfaces interpreted/);
 }
 assert.equal(resolveHologramMonsterProfile({id:'44508094'}).anatomy,'silver-feathered-stardust-dragon');
 assert.equal(resolveHologramMonsterProfile({id:'63977008'}).id,'junk-synchron');
});

test('Riding armour, scarf, ram horns and claws use bounded smooth geometry and finite real GPU poses',()=>{
 const a=new Vector3(),b=new Vector3(),c=new Vector3();
 for(const id of Object.keys(RIDING_MODEL_PROFILES))for(const defense of [false,true]){
  const model=createHologramMonsterModel({id},{defense});
  try{
   const names=model.userData.partNames;
   if(id==='60800381')for(const name of ['junk-warrior-gold-goggle-faceplate','junk-warrior-pink-goggle-lens-1','junk-warrior-flowing-white-scarf-tail--1','junk-warrior-polished-arm-piston--1-1','junk-warrior-articulated-steel-palm--1','junk-warrior-wide-steel-skate-1'])assert.ok(names.includes(name),name);
   else for(const name of ['rda-huge-curving-ram-horn--1','rda-long-forward-neck','rda-arrowhead-tail-tip','rda-long-ivory-hand-talon-1-3','wing-1-rda-continuous-curved-crimson-membrane'])assert.ok(names.includes(name),name);
   const bounds=new Box3().setFromObject(model);assert.ok(bounds.min.y>=(defense?-.08:0)&&bounds.min.x>=-1.125&&bounds.max.x<=1.125&&bounds.min.z>=-1.125&&bounds.max.z<=1.125,id);
   assert.ok(model.userData.meshCount<=5&&model.userData.triangleCount<30000);assert.equal(model.userData.visualBasis,'card-reference');
   const joints=new Set();
   for(const mesh of model.children){const {position,normal,hologramJoint}=mesh.geometry.attributes;assert.equal(mesh.material.map,null);for(const j of hologramJoint.array)joints.add(j);
    for(let i=0;i<position.count;i+=3){a.fromBufferAttribute(position,i);b.fromBufferAttribute(position,i+1).sub(a);c.fromBufferAttribute(position,i+2).sub(a);assert.ok(b.cross(c).lengthSq()>1e-18,id);for(let n=i;n<i+3;n++){assert.ok(Number.isFinite(position.getX(n))&&Number.isFinite(position.getY(n))&&Number.isFinite(position.getZ(n)));assert.ok(Math.abs(a.fromBufferAttribute(normal,n).lengthSq()-1)<.001);}}
   }
   if(id==='70902743')assert.ok(joints.has(HOLOGRAM_JOINTS.LEFT_WING)&&joints.has(HOLOGRAM_JOINTS.RIGHT_WING)&&joints.has(HOLOGRAM_JOINTS.JAW));
   for(const kind of ['attack','recoil','casting','summon']){const motion=createHologramPoseAnimation(model,{kind});for(const p of [0,.2,.4,.7,.95]){motion.update(p);assert.ok([...model.userData.poseRig.pose.value.toArray(),...model.userData.poseRig.life.value.toArray()].every(Number.isFinite));}motion.dispose();}
  }finally{for(const mesh of model.children){mesh.geometry.dispose();mesh.material.dispose();}assert.equal(model.userData.poseRig.disposed,true);}
 }
});
