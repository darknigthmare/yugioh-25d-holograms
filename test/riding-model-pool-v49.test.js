import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {Euler,Matrix4,PerspectiveCamera,Quaternion,Vector3} from 'three';
import {nativeRidingPrintedCards} from '../src/content/NativeRidingDecks.js';
import {RIDING_POOL_MODEL_PROFILES} from '../src/ui/HologramRidingPoolModels.js';
import {createHologramMonsterModel} from '../src/ui/HologramMonsterModels.js';
import {illustratedModel,resolveHologramMonsterProfile} from '../src/ui/CombatVisualProfiles.js';
import {createModelScreenLod} from '../src/ui/ModelScreenLod.js';
import {canCompareMonster,monsterComparisonEvidence} from '../src/ui/MonsterModelComparison.js';
import {referenceView} from '../src/ui/MonsterGalleryReferences.js';
import {RIDING_MODEL_PROFILES,buildRidingMonsterAnatomy} from '../src/ui/HologramRidingModels.js';

const required={
 '2322421':['swept-ivory-pauldrons','gold-ribbed-cuirass','five-finger-hand'],
 '4906301':['white-hair','horned-red-pauldrons','crescent-tail'],
 '9365703':['long-swept-helmet','raised-fist','shin-blade'],
 '13708425':['bent-hat-prong','flame-tabard','red-mallet'],
 '14943837':['long-spear-snout','orange-shoulder-orbs','dark-ribbed-wings'],
 '18013090':['huge-tan-horns','paired-exhausts','long-green-thigh-shields'],
 '19665973':['pendulum','bell-arm','small-bat-wings'],
 '19974580':['chained-torso','coiled-tail','pale-sail-wings'],
 '20932152':['cowboy-hat','handgun','red-poncho'],
 '22754505':['stacked-rock-body','black-face-opening','raised-block-fist'],
 '23571046':['steel-bolt-quills','buck-teeth','whiskers'],
 '28859794':['enormous-pale-wings','long-pointed-beak','four-taloned-upper-limbs'],
 '36472900':['pink-feather-head','red-shoe','green-collar'],
 '40225398':['two-broad-swords','tall-olive-helmet','pink-belt-tassels'],
 '40529384':['orange-neck-spines','cloud-shaped-back','red-bat-wings'],
 '46195773':['red-turbine-shoulders','huge-silver-blade-cuffs','narrow-black-waist'],
 '51925772':['purple-fan-cap','cream-belly','curled-tail'],
 '54343893':['open-toothed-mouth','green-bat-wings','ivory-claws'],
 '58843503':['angular-boulder-shoulders','red-eye-face','segmented-stone-fingers'],
 '92676637':['frying-pan-hat','hat-handle','yellow-scarf','tiny-rope-arms'],
 '94664694':['magenta-spiked-hair','skull-torso','striped-baggy-trousers'],
 '97021916':['red-ruff','scalloped-gold-hat','gold-tuning-fork']
};

test('all 26 printed Riding monsters use local illustrated profiles, with 22 newly individual anatomies',()=>{
 const cards=Object.values(nativeRidingPrintedCards).filter(c=>c.card_type==='monster');assert.equal(cards.length,26);
 assert.equal(Object.keys(RIDING_POOL_MODEL_PROFILES).length,22);
 for(const card of cards){const p=resolveHologramMonsterProfile(card);assert.equal(illustratedModel(card.id),true,card.name);assert.equal(p.referenceArt,'/cards/cropped/'+card.id+'.jpg');assert.ok(!p.id.startsWith('generic-'));assert.equal(canCompareMonster(card),true,card.name);assert.ok(referenceView(card.id));const evidence=monsterComparisonEvidence(card,{model:{traverse(){}},angle:0});assert.match(evidence.reference.sha256,/^[a-f0-9]{64}$/);assert.equal(evidence.certifiedFidelity1to1,false);}
 const hashes=new Set();
 for(const id of Object.keys(RIDING_POOL_MODEL_PROFILES)){
  const m=createHologramMonsterModel({id},{projection:false});
  try{
   for(const feature of required[id])assert.ok(m.userData.partNames.some(n=>n.includes(feature)),id+' '+feature);
   const hash=createHash('sha256');for(const mesh of m.children)hash.update(mesh.geometry.attributes.position.array);
   const value=hash.digest('hex');assert.ok(!hashes.has(value),id);hashes.add(value);
   const positions=m.children.map(mesh=>mesh.geometry.attributes.position);
   const high=m.userData.triangleCount,lod=createModelScreenLod(m,new Vector3(0,1.4,0),1.5),camera=new PerspectiveCamera(38,1,.1,100);camera.position.set(0,2,12);camera.lookAt(0,1.4,0);camera.updateMatrixWorld();lod.update(camera,160);const low=m.children.reduce((sum,mesh)=>sum+(mesh.geometry.index?.count??mesh.geometry.attributes.position.count)/3,0);
   assert.ok(low<high,id+' LOD must reduce drawn triangles');
   assert.ok(m.children.every((mesh,i)=>mesh.geometry.attributes.position===positions[i]),id+' LOD must reuse buffers');
   lod.dispose();
  }finally{for(const mesh of m.children){mesh.geometry.dispose();mesh.material.dispose();}}
 }
 assert.equal(hashes.size,22);
});

test('the two V48 Riding stars retain their accessories while correcting visible pose contradictions',()=>{
 function bounds(id){
  const parts=new Map();
  assert.ok(buildRidingMonsterAnatomy(RIDING_MODEL_PROFILES[id],{rod(){},part(name,g,mat,at,scale=[1,1,1],rotation=[0,0,0]){
   try{
    const matrix=new Matrix4().compose(new Vector3(...at),new Quaternion().setFromEuler(new Euler(...rotation)),new Vector3(...scale));
    g.applyMatrix4(matrix);g.computeBoundingBox();parts.set(name,g.boundingBox.clone());
   }finally{g.dispose();}
  }}));
  return parts;
 }
 const junk=bounds('60800381'),red=bounds('70902743'),center=(parts,name)=>parts.get(name).getCenter(new Vector3());
 assert.ok(center(junk,'junk-warrior-gold-gauntlet-rim--1').y>center(junk,'junk-warrior-gold-gauntlet-rim-1').y+.4);
 assert.ok(junk.get('junk-warrior-long-gold-wing-blade').max.y>3.7);
 assert.ok(center(red,'rda-ivory-foot-talon-1-1').y>center(red,'rda-ivory-foot-talon--1-1').y+.45);
 assert.ok(!red.has('rda-tall-central-horn'));assert.ok(red.has('rda-short-crimson-central-crest'));
 assert.ok(![...red.keys()].some(n=>n.includes('thin-ivory-edge')));
});
