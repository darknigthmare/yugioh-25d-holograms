import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {Box3,Euler,Matrix4,PerspectiveCamera,Quaternion,ShaderLib,Vector3} from 'three';
import {PEGASUS_MODEL_PROFILES,buildPegasusMonsterAnatomy} from '../src/ui/HologramPegasusModels.js';
import {createHologramMonsterModel} from '../src/ui/HologramMonsterModels.js';
import {illustratedModel,resolveHologramMonsterProfile} from '../src/ui/CombatVisualProfiles.js';
import {HOLOGRAM_JOINTS,createHologramPoseAnimation} from '../src/ui/HologramPoseAnimation.js';
import {createModelScreenLod} from '../src/ui/ModelScreenLod.js';
import {RIDING_MODEL_PROFILES} from '../src/ui/HologramRidingModels.js';

const expected={53183600:'blue-eyes-toon-dragon',65458948:'toon-mermaid',91842653:'toon-summoned-skull',38369349:'manga-ryu-ran',64631466:'relinquished',63519819:'thousand-eyes-restrict',27125110:'thousand-eyes-idol',38247752:'dark-eyes-illusionist',59383041:'toon-alligator',65570596:'red-archery-girl',55763552:'dragon-piper',88979991:'killer-needle',62762898:'parrot-dragon',99261403:'dark-rabbit',28546905:'illusionist-faceless-mage',2964201:'ryu-ran'};

function parts(id){
 const result=new Map();
 const ok=buildPegasusMonsterAnatomy(PEGASUS_MODEL_PROFILES[id],{part(name,geometry,mat,at,scale=[1,1,1],rotation=[0,0,0]){
  try{
   assert.ok(!result.has(name),'Unique part '+name);
   geometry.applyMatrix4(new Matrix4().compose(new Vector3(...at),new Quaternion().setFromEuler(new Euler(...rotation)),new Vector3(...scale)));
   geometry.computeBoundingBox();result.set(name,geometry.boundingBox.clone());
  }finally{geometry.dispose();}
 }});
 assert.equal(ok,true);return result;
}
const center=(parts,name)=>{assert.ok(parts.has(name),name);return parts.get(name).getCenter(new Vector3());};

test('Sixteen Pegasus monsters use their own canonical identity and a real local JPEG',()=>{
 assert.deepEqual(Object.keys(PEGASUS_MODEL_PROFILES).sort(),Object.keys(expected).sort());
 for(const [id,name]of Object.entries(expected)){
  const p=resolveHologramMonsterProfile({id});assert.equal(p.id,name);assert.equal(p.anatomy,'pegasus-'+name);assert.equal(illustratedModel(id),true);
  assert.ok(existsSync(new URL('../public'+p.referenceArt,import.meta.url)));assert.ok(readFileSync(new URL('../public'+p.referenceArt,import.meta.url)).subarray(0,2).equals(Buffer.from([255,216])));
  assert.match(p.referenceLimit,/hidden surfaces interpreted/);assert.ok(p.bodyRoughness>=.3&&p.bodyMetalness<=.35);
 }
 assert.equal(buildPegasusMonsterAnatomy({anatomy:'not-pegasus'},{}),false);
 assert.equal(resolveHologramMonsterProfile({id:'02964201'}).id,'ryu-ran');
});

test('Faceless Mage keeps the three illustrated heads in their relative places',()=>{
 const p=parts('28546905');const main=center(p,'faceless-central-featureless-gold-head'),woman=center(p,'faceless-left-woman-gold-face'),man=center(p,'faceless-right-man-gold-profile');
 assert.ok(woman.x<main.x&&main.x<man.x);assert.ok(main.y>woman.y&&main.y>man.y);
 assert.ok(p.has('faceless-left-woman-red-bow--1')&&p.has('faceless-right-man-profile-nose'));
 assert.ok(![...p.keys()].some(n=>n.startsWith('faceless-central-eye')));assert.equal(PEGASUS_MODEL_PROFILES['28546905'].illustrationFigures,3);
});

test('Mermaids preserve shell, curved bow, arrow, scales and the Toon shell eyes',()=>{
 for(const id of ['65458948','65570596']){
  const p=parts(id);assert.ok(p.has('mermaid-curved-red-bow')&&p.has('mermaid-arrowhead'));
  assert.equal([...p.keys()].filter(n=>n.startsWith('mermaid-tail-scale-')).length,32);
  assert.ok(center(p,'mermaid-face').z>center(p,id==='65458948'?'toon-mermaid-shell-upper-inside':'mermaid-shell-upper-inside').z);
  assert.equal(p.has('toon-shell-looking-eye-1-white'),id==='65458948');
 }
});

test('Related Pegasus monsters have distinct defining anatomy and illustrated props',()=>{
 const landmarks={
  53183600:['toon-dragon-curled-neck','toon-dragon-oversized-head','jaw-toon-dragon-lower-rim'],
  91842653:['toon-skull-rib-1-4','toon-skull-curving-horn--1','toon-skull-enormous-hand-blade-1-2'],
  38369349:['manga-ryu-ran-cap','manga-ryu-ran-jagged-shell-edge','manga-ryu-ran-big-snout'],
  2964201:['ryu-ran-black-zigzag-face','ryu-ran-jagged-crack','ryu-ran-blue-egg-spot-4'],
  64631466:['relinquished-large-circular-maw','relinquished-eye-emblem-upper','relinquished-raised-horn-fan-1'],
  63519819:['restrict-recessed-idol-face','restrict-inset-eye-1-8-white','restrict-horn-eye--1-3-white'],
  27125110:['idol-green-many-eyed-oval','idol-purple-boot-1','idol-embedded-eye-4-2-white'],
  38247752:['dark-illusionist-purple-open-hand-1-finger-3','dark-illusionist-single-emblem-eye-white','dark-illusionist-tall-horn'],
  59383041:['alligator-axe-steel-blade','alligator-curled-tail','alligator-grinning-tooth-11'],
  55763552:['piper-yellow-flute','piper-white-flute-hand-1-palm','piper-double-turban'],
  88979991:['needle-long-steel-stinger','wing-1-needle-long-veined-wing','needle-articulated-leg--1-2'],
  62762898:['parrot-dragon-hooked-gold-beak','parrot-dragon-orange-crest-feather-6','parrot-dragon-large-blue-talon--1-2'],
  99261403:['rabbit-long-floppy-ear--1','rabbit-long-orange-tongue','rabbit-enormous-pale-glove-1-finger-3']
 };
 for(const [id,names]of Object.entries(landmarks)){const p=parts(id);for(const n of names)assert.ok(p.has(n),id+' '+n);}
 assert.equal([...parts('88979991').keys()].filter(n=>n.startsWith('needle-articulated-leg-')).length,6);
});

test('Printed Toon poses retain crouched feet, turned heads, the nearer raised Skull hand and a physical bow grip',()=>{
 const dragon=parts('53183600'),skull=parts('91842653'),manga=parts('38369349'),mermaid=parts('65458948');
 assert.ok(center(dragon,'toon-dragon-foot-1').y>.85&&center(dragon,'toon-dragon-foot--1').y>.85,'both legs fold up in flight');
 assert.ok(center(dragon,'toon-dragon-broad-upper-snout').x<center(dragon,'toon-dragon-oversized-head').x-.1,'muzzle turns to illustration left');
 assert.ok(center(skull,'toon-skull-near-open-palm').y>center(skull,'toon-skull-enormous-hand-blade--1-1').y+1);
 assert.ok(center(skull,'toon-skull-near-open-palm').z>center(skull,'toon-skull-enormous-hand-blade--1-1').z+.2);
 assert.ok(center(manga,'manga-ryu-ran-big-snout').x<center(manga,'manga-ryu-ran-head').x-.12);
 assert.equal([...mermaid.keys()].filter(n=>n.startsWith('mermaid-bow-gripping-finger-')).length,4);
});

test('A turned Toon jaw shares its real pivot and normalised axis between colour and shadow shaders',()=>{
 for(const id of ['53183600','91842653','89631139']){
  const model=createHologramMonsterModel({id});
  try{
   const rig=model.userData.poseRig;assert.ok(Math.abs(rig.jawAxis.value.length()-1)<1e-12);
   if(id==='89631139')assert.deepEqual(rig.jawAxis.value.toArray(),[1,0,0]);else assert.ok(rig.jawAxis.value.z>.25,'jaw follows authored head yaw');
   for(const mesh of model.children){
    const shader={uniforms:{},vertexShader:ShaderLib[mesh.material.isMeshStandardMaterial?'standard':'basic'].vertexShader};mesh.material.onBeforeCompile(shader);
    assert.equal(shader.uniforms.uHologramJawPivot,rig.jawPivot);assert.equal(shader.uniforms.uHologramJawAxis,rig.jawAxis);assert.match(shader.vertexShader,/jointRotation = hologramAxisAngle\(uHologramJawAxis/);
    if(mesh.castShadow){const shadow={uniforms:{},vertexShader:ShaderLib.depth.vertexShader};mesh.customDepthMaterial.onBeforeCompile(shadow);assert.equal(shadow.uniforms.uHologramJawPivot,rig.jawPivot);assert.equal(shadow.uniforms.uHologramJawAxis,rig.jawAxis);}
   }
   const motion=createHologramPoseAnimation(model,{kind:'attack'});motion.update(.4);
   const hinge=rig.jawPivot.value.clone(),rot=new Quaternion().setFromAxisAngle(rig.jawAxis.value,rig.pose.value.w);
   assert.ok(hinge.clone().sub(rig.jawPivot.value).applyQuaternion(rot).add(rig.jawPivot.value).distanceTo(hinge)<1e-12);
   motion.dispose();
  }finally{for(const mesh of model.children){mesh.geometry.dispose();mesh.material.dispose();}}
 }
});

test('Every Pegasus model has finite, nondegenerate smooth geometry, fits both board positions and preserves batched rig joints',()=>{
 const a=new Vector3(),b=new Vector3(),c=new Vector3();
 for(const id of Object.keys(expected))for(const defense of [false,true]){
  const model=createHologramMonsterModel({id},{defense});
  try{
   assert.equal(model.userData.visualBasis,'card-reference');assert.equal(model.userData.fidelity,'procedural-interpretation');
   assert.ok(model.userData.meshCount<=5);assert.ok(model.userData.triangleCount<80000);
   const bounds=new Box3().setFromObject(model);assert.ok(bounds.min.x>=-1.125&&bounds.max.x<=1.125&&bounds.min.z>=-1.125&&bounds.max.z<=1.125&&bounds.min.y>-.08,id);
   const joints=new Set();
   for(const mesh of model.children){
    const {position,normal,hologramJoint}=mesh.geometry.attributes;
    assert.equal(mesh.material.map,null);for(const joint of hologramJoint.array)joints.add(joint);
    for(let i=0;i<position.count;i+=3){
     a.fromBufferAttribute(position,i);b.fromBufferAttribute(position,i+1).sub(a);c.fromBufferAttribute(position,i+2).sub(a);assert.ok(b.cross(c).lengthSq()>1e-18,id+' nondegenerate triangle');
     for(let j=i;j<i+3;j++){assert.ok(Number.isFinite(position.getX(j))&&Number.isFinite(position.getY(j))&&Number.isFinite(position.getZ(j)),id);assert.ok(Math.abs(a.fromBufferAttribute(normal,j).lengthSq()-1)<.001,id+' unit normal');}
    }
   }
   if(PEGASUS_MODEL_PROFILES[id].flight){assert.ok(joints.has(HOLOGRAM_JOINTS.LEFT_WING)&&joints.has(HOLOGRAM_JOINTS.RIGHT_WING),id);}
   assert.ok(joints.has(HOLOGRAM_JOINTS.BASE));assert.ok(joints.has(HOLOGRAM_JOINTS.BODY));
   for(const kind of ['attack','recoil','casting','summon']){const motion=createHologramPoseAnimation(model,{kind});for(const p of [0,.2,.4,.7,.95]){motion.update(p);assert.ok([...model.userData.poseRig.pose.value.toArray(),...model.userData.poseRig.life.value.toArray()].every(Number.isFinite),id+' '+kind);}motion.dispose();}
  }finally{for(const mesh of model.children){mesh.geometry.dispose();mesh.material.dispose();}assert.equal(model.userData.poseRig.disposed,true);}
 }
});

test('All eighteen additions reduce distant geometry without replacing vertex buffers, pose joints or shadows',()=>{
 const camera=new PerspectiveCamera(37,1,.1,80);camera.position.set(0,1.4,8);camera.lookAt(0,1.4,0);camera.updateMatrixWorld();
 const a=new Vector3(),b=new Vector3(),c=new Vector3();
 for(const id of Object.keys({...PEGASUS_MODEL_PROFILES,...RIDING_MODEL_PROFILES})){
  const model=createHologramMonsterModel({id},{projection:false});const lod=createModelScreenLod(model,new Vector3(0,1.4,0),1.5);
  const saved=model.children.map(m=>({geometry:m.geometry,position:m.geometry.attributes.position,depth:m.customDepthMaterial,distance:m.customDistanceMaterial}));
  try{
   lod.update(camera,160);let low=0;
   for(const [i,mesh]of model.children.entries()){
    const {index,attributes:{position,hologramJoint}}=mesh.geometry;
    assert.equal(position,saved[i].position);assert.equal(mesh.customDepthMaterial,saved[i].depth);assert.equal(mesh.customDistanceMaterial,saved[i].distance);
    low+=(index??position).count/3;
    if(index)for(let k=0;k<index.count;k+=3){
     const corners=[0,1,2].map(j=>index.getX(k+j));
     assert.ok(corners.every(v=>v<position.count&&hologramJoint.getX(v)===hologramJoint.getX(corners[0])));
     a.fromBufferAttribute(position,corners[0]);b.fromBufferAttribute(position,corners[1]).sub(a);c.fromBufferAttribute(position,corners[2]).sub(a);assert.ok(b.cross(c).lengthSq()>1e-18,id);
    }
   }
   assert.ok(low>0&&low<model.userData.triangleCount,id);
   lod.update(camera,1200);for(const [i,m]of model.children.entries())assert.equal(m.geometry,saved[i].geometry);
  }finally{lod.dispose();for(const mesh of model.children){mesh.geometry.dispose();mesh.material.dispose();}}
 }
});
