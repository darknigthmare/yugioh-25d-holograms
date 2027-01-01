import test from 'node:test';
import assert from 'node:assert/strict';
import {Euler,Matrix4,Quaternion,Vector3,DoubleSide} from 'three';
import {RIDING_MODEL_PROFILES,buildRidingMonsterAnatomy} from '../src/ui/HologramRidingModels.js';
import {createHologramMonsterModel} from '../src/ui/HologramMonsterModels.js';
import {HOLOGRAM_JOINTS,createHologramPoseAnimation} from '../src/ui/HologramPoseAnimation.js';

function parts(id){
 const result=new Map(),a=new Vector3(),b=new Vector3(),c=new Vector3();
 assert.ok(buildRidingMonsterAnatomy(RIDING_MODEL_PROFILES[id],{rod(){},part(name,g,mat,at,scale=[1,1,1],rotation=[0,0,0]){
  try{
   g.applyMatrix4(new Matrix4().compose(new Vector3(...at),new Quaternion().setFromEuler(new Euler(...rotation)),new Vector3(...scale)));
   g.computeBoundingBox();const {position,normal}=g.attributes,index=g.index;let area=0;
   for(let i=0;i<(index?.count??position.count);i+=3){const v=j=>index?index.getX(i+j):i+j;a.fromBufferAttribute(position,v(0));b.fromBufferAttribute(position,v(1)).sub(a);c.fromBufferAttribute(position,v(2)).sub(a);area+=b.cross(c).length()/2;}
   const mean=new Vector3();for(let i=0;i<normal.count;i++)mean.add(a.fromBufferAttribute(normal,i));
   result.set(name,{box:g.boundingBox.clone(),center:g.boundingBox.getCenter(new Vector3()),size:g.boundingBox.getSize(new Vector3()),area,normal:mean.normalize(),material:mat});
  }finally{g.dispose();}
 }}));
 return result;
}

test('Road Warrior has broad layered shoulders, thick cuffs and a larger foreshortened segmented hand',()=>{
 const p=parts('2322421');
 assert.ok(p.get('road-swept-ivory-pauldrons-1').size.x>.95&&p.get('road-swept-ivory-pauldrons-1').size.z>.4);
 const near=p.get('hand-1-road-five-finger-hand-armored-palm'),far=p.get('road-five-finger-hand--1-armored-palm');
 assert.ok(near.size.x>far.size.x*1.5&&near.center.z>far.center.z+.5);
 assert.ok(p.get('gauntlet-1-road-flared-ivory-cuff').size.z>.5&&p.get('gauntlet-1-road-flared-ivory-cuff').size.x>.5);
 assert.equal([...p.keys()].filter(n=>n.startsWith('hand-1-road-five-finger-hand-segmented-finger-')).length,4);
});

test('Nitro Warrior has a carved long helmet, large horn span, thick thigh shells and an enveloping hip carapace',()=>{
 const p=parts('18013090');assert.ok(p.get('nitro-green-horned-helmet').size.y>.75);
 const left=p.get('nitro-huge-tan-horns--1').box,right=p.get('nitro-huge-tan-horns-1').box;assert.ok(right.max.x-left.min.x>2.7);
 assert.ok(p.get('nitro-long-green-thigh-shields-1').size.z>.65);
 assert.ok(p.get('nitro-near-hip-enveloping-green-carapace').size.x>.9);
 assert.ok(p.has('nitro-wide-articulated-dark-abdominal-plate-1')&&p.has('nitro-small-downward-face-tusk-1'));
});

test('Turbo Warrior has a red solid cuirass and a deep ribbed gauntlet with three separately curved blades',()=>{
 const p=parts('46195773');assert.ok(p.get('turbo-massive-curved-red-cuirass').size.x>1&&p.get('turbo-massive-curved-red-cuirass').size.z>.75);
 assert.ok(p.get('gauntlet-1-turbo-massive-brown-piston-glove').size.z>1);
 const blades=[0,1,2].map(i=>p.get('gauntlet-1-turbo-huge-silver-blade-cuffs-'+i));
 assert.ok(blades.every(b=>b.size.z>.8&&b.size.y>.8));assert.ok(blades[2].center.x-blades[0].center.x>.5);
 assert.equal([...p.keys()].filter(n=>n.startsWith('gauntlet-1-turbo-longitudinal-glove-rib-')).length,9);
});

test('Debris Dragon has broad opaque navy membranes, opposite shell normals and closed outer edges',()=>{
 const p=parts('14943837');let area=0;
 for(const side of [-1,1])for(let i=0;i<5;i++){
  const front=p.get('wing-'+side+'-debris-dark-ribbed-wings-membrane-'+i),back=p.get('wing-'+side+'-debris-navy-membrane-reverse-'+i);
  area+=front.area;assert.ok(front.normal.dot(back.normal)<-.99);assert.ok(Math.abs(front.center.z-back.center.z-.03)<1e-6);assert.equal(front.material,'accent');
 }
 assert.ok(area>2);assert.equal([...p.keys()].filter(n=>n.includes('closed-membrane-end')).length,4);
 const m=createHologramMonsterModel({id:'14943837'},{projection:false});try{const material=m.children.find(o=>o.material.name==='accent'||o.name.endsWith('-accent')).material;assert.equal(material.side,DoubleSide);assert.equal(material.opacity,1);assert.equal(material.transparent,false);}finally{for(const o of m.children){o.geometry.dispose();o.material.dispose();}}
});

test('the three foreground machine arms use the real weapon joint through finite attack poses',()=>{
 for(const id of ['2322421','18013090','46195773'])for(const defense of [false,true]){
  const m=createHologramMonsterModel({id},{defense,projection:false});
  try{
   assert.ok(m.children.some(mesh=>Array.from(mesh.geometry.attributes.hologramJoint.array).includes(HOLOGRAM_JOINTS.WEAPON)),id);
   const motion=createHologramPoseAnimation(m,{kind:'attack'});for(const t of [0,.2,.4,.7,.95]){motion.update(t);assert.ok(m.userData.poseRig.pose.value.toArray().every(Number.isFinite));}motion.dispose();
   assert.ok(m.userData.triangleCount<30000&&m.children.length<=5);
  }finally{for(const o of m.children){o.geometry.dispose();o.material.dispose();}}
 }
});
