import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Color,Line3,Vector3} from 'three';
import {createDuelistAvatarModel} from '../src/ui/DuelistAvatarModels.js';
import {createDuelistIllustrationActor} from '../src/ui/DuelistIllustrationActor.js';
import {createTokenIllustrationComposition,getTokenIllustrationCompositionDefinition} from '../src/ui/TokenIllustrationComposition.js';
import {getTokenPresentationProfile} from '../src/ui/TokenMonsterProfiles.js';

function tinted(mesh,tint){
 const color=new Color(tint),points=[];const {position,color:colors}=mesh.geometry.attributes;
 for(let i=0;i<position.count;i++)if(Math.abs(colors.getX(i)-color.r)<1e-6&&Math.abs(colors.getY(i)-color.g)<1e-6&&Math.abs(colors.getZ(i)-color.b)<1e-6)points.push(new Vector3().fromBufferAttribute(position,i));
 return points;
}
const editions=[['atem','YGLD-ENTKN'],['atem','LDK2-ENT01'],['kaiba','LDK2-ENT02'],['joey','LDK2-ENT03']];

test('Printed hands have joined phalanges and rounded knuckles while keeping the real wrist positions',()=>{
 for(const [id,edition]of editions){const actor=createDuelistIllustrationActor(id,{edition});
  try{
   const names=actor.group.userData.partNames,mesh=actor.group.getObjectByName('illustration-body-matte'),skin=tinted(mesh,'#f4c5a9');
   for(const side of ['left','right']){
    for(let i=0;i<4;i++)for(const suffix of [`finger-${i}`,`finger-middle-${i}`,`finger-tip-${i}`,`finger-${i}-base-knuckle`,`finger-${i}-middle-knuckle`,`finger-${i}-end-knuckle`,`finger-${i}-nail`])assert.ok(names.includes(side+'-'+suffix),edition+' '+suffix);
    const wrist=actor.group.getObjectByName('illustration-'+side+'-wrist').position;assert.ok(skin.some(p=>p.distanceTo(wrist)<.1));
   }
  }finally{actor.dispose();}
 }
});

test('Kaiba printed forearms are black and their three straps lie on each actual elbow-to-wrist segment',()=>{
 const actor=createDuelistIllustrationActor('kaiba',{edition:'LDK2-ENT02'});
 try{
  const matte=actor.group.getObjectByName('illustration-body-matte'),black=tinted(matte,'#171b2a'),straps=tinted(matte,'#30323c'),nearest=new Vector3();
  for(const side of ['left','right']){
   const elbow=actor.group.getObjectByName('illustration-'+side+'-elbow').position,wrist=actor.group.getObjectByName('illustration-'+side+'-wrist').position;
   const line=new Line3(elbow,wrist);
   assert.ok(black.filter(p=>{line.closestPointToPoint(p,true,nearest);return p.distanceTo(nearest)<.2;}).length>20,'black sleeve is actual geometry '+side);
   assert.ok(straps.filter(p=>{line.closestPointToPoint(p,true,nearest);return p.distanceTo(nearest)<.3&&Math.sign(p.x)===Math.sign(wrist.x);}).length>60,'three fitted straps '+side);
  }
  assert.ok(actor.group.userData.partNames.includes('kaiba-card-locket'));
  assert.ok(actor.group.userData.partNames.includes('kaiba-card-locket-chain--1'));
 }finally{actor.dispose();}
});

test('Selectable Kaiba sleeve hardware follows the forearm bones and Joey keeps an angular swept crown',()=>{
 const kaiba=createDuelistAvatarModel('kaiba'),joey=createDuelistAvatarModel('joey');
 try{
  assert.ok(joey.group.userData.partNames.includes('joey-swept-angular-crown'));
  const mesh=kaiba.group.getObjectByName('duelist-body-matte'),{position,color,skinIndex}=mesh.geometry.attributes,pigment=new Color('#30323c');
  for(const [side,joint]of[[-1,2],[1,6]]){
   const rows=[];for(let i=0;i<position.count;i++)if(skinIndex.getX(i)===joint&&Math.abs(color.getX(i)-pigment.r)<1e-6&&Math.abs(color.getY(i)-pigment.g)<1e-6&&Math.abs(color.getZ(i)-pigment.b)<1e-6)rows.push(new Vector3().fromBufferAttribute(position,i));
   assert.equal(rows.length,108,'three box straps on one forearm');
   const max=Math.max(...rows.map(p=>p.y));assert.ok(max<3.52,'straps stay below the elbow instead of floating above it');
   assert.ok(rows.every(p=>Math.sign(p.x)===side));
  }
 }finally{kaiba.dispose();joey.dispose();}
});

test('All three multi-subject Tokens retain both original characters, scene clipping and finite independent resources',()=>{
 for(const [id,edition]of editions.slice(1)){
  const scene=createTokenIllustrationComposition(getTokenPresentationProfile('commemorative:'+edition),{createDuelistIllustrationActor});
  try{
   assert.equal(scene.subjects.length,2);assert.equal(scene.subjects[0].role,'duelist');assert.equal(scene.subjects[1].role,'monster');assert.equal(scene.avatarId,id);
   const monster=scene.subjects[1].group;
   if(edition!=='LDK2-ENT01'){
    const definition=getTokenIllustrationCompositionDefinition(getTokenPresentationProfile('commemorative:'+edition));
    const head=monster.localToWorld(new Vector3(...monster.userData.illustrationLandmarks.head));
    assert.ok(Math.abs(head.x-definition.monster.head[0])<1e-6&&Math.abs(head.y-definition.monster.head[1])<1e-6,'real cranial frame keeps independently inspected source XY');
    assert.ok(new Box3().setFromObject(monster,true).max.z<=monster.userData.illustrationRearPlane+1e-6,'dragon claws remain behind the foreground duelist');
   }
   scene.group.traverse(o=>{if(!o.geometry)return;assert.ok(Array.from(o.geometry.attributes.position.array).every(Number.isFinite));for(const material of Array.isArray(o.material)?o.material:[o.material])assert.equal(material.clippingPlanes.length,4);});
  }finally{assert.equal(scene.dispose(),true);assert.equal(scene.dispose(),false);}
 }
});
