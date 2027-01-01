import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {FIELD_GEOMETRY_THREE} from '../src/ui/FieldGeometryThree.js';
import {createFieldEnvironmentGeometry,disposeFieldEnvironmentGeometry,FIELD_ENVIRONMENT_GEOMETRY_BUDGET as budget} from '../src/ui/FieldEnvironmentGeometry.js';
import {getFieldEnvironmentForCardId,FIELD_SPELL_GEOMETRY_LANDMARK_COVERAGE} from '../src/ui/FieldEnvironmentRegistry.js';
import {FIELD_SPELL_ENVIRONMENT_CATALOG} from '../src/ui/FieldSpellEnvironmentCatalog.js';
import {SUPPLEMENTARY_FIELD_GEOMETRY_REFERENCES as refs,createSupplementaryReferenceGeometry} from '../src/ui/FieldEnvironmentSupplementaryReferences.js';

const corridor=new T.Box3(new T.Vector3(...budget.playableCorridor.min),new T.Vector3(...budget.playableCorridor.max));
const create=id=>createFieldEnvironmentGeometry(FIELD_GEOMETRY_THREE,getFieldEnvironmentForCardId(id));
function instances(group,name){
 const matches=[];group.traverse(o=>{if(!o.isInstancedMesh)return;
  o.userData.instanceNames.forEach((label,index)=>{if(label===name)matches.push({object:o,index});});});
 return matches;
}

test('five source-informed geometries complete 344 fields without rewriting the 339-card historical snapshot',async()=>{
 assert.equal(Object.keys(refs).length,5);assert.equal(FIELD_SPELL_ENVIRONMENT_CATALOG.length,339);
 assert.equal(FIELD_SPELL_GEOMETRY_LANDMARK_COVERAGE.count,344);
 assert.equal(FIELD_SPELL_GEOMETRY_LANDMARK_COVERAGE.inspectedReferenceArtCount,344);
 assert.equal(createSupplementaryReferenceGeometry({profile:{cardId:'unobserved'}}),false);
 const fingerprints=new Set();
 for(const ref of Object.values(refs)){
  const bytes=await readFile(new URL('../public'+ref.assetPath,import.meta.url));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),ref.sha256);
  assert.ok(ref.motifs.length>=2);assert.ok(Object.isFrozen(ref.palette));
  const environment=getFieldEnvironmentForCardId(ref.cardId),group=create(ref.cardId);
  assert.equal(environment.id,ref.family);assert.equal(environment.displayName,ref.name);
  assert.equal(environment.backdropUrl,ref.assetPath);assert.equal(environment.backdropFilter,'none');
  assert.equal(environment.environmentTint,ref.palette.ground);
  assert.equal(group.userData.fidelity,'reference-informed-geometry');
  assert.equal(group.userData.inspectedArt,ref);assert.equal(group.userData.landmark,ref.landmark);
  assert.ok(group.userData.meshCount>10&&group.userData.meshCount<=budget.maxPrimitiveCount,ref.cardId);
  assert.ok(group.userData.drawCallCount<=budget.maxDrawCallCount,ref.cardId+' draws');
  assert.ok(group.userData.materialCount<=budget.maxMaterialCount,ref.cardId+' materials');
  const names=[];group.updateMatrixWorld(true);
  group.traverse(object=>{
   if(!object.isMesh)return;
   assert.equal(object.isInstancedMesh,true);assert.equal(object.material.map,null);
   for(const attribute of ['position','normal'])assert.ok(object.geometry.attributes[attribute].array.every(Number.isFinite));
   object.geometry.computeBoundingBox();
   for(let index=0;index<object.count;index++){
    const matrix=new T.Matrix4();object.getMatrixAt(index,matrix);matrix.premultiply(object.matrixWorld);
    const bounds=object.geometry.boundingBox.clone().applyMatrix4(matrix),name=object.userData.instanceNames[index];names.push(name);
    assert.equal(bounds.intersectsBox(corridor),false,ref.cardId+'/'+name);
    assert.ok(Math.max(Math.abs(bounds.min.x),Math.abs(bounds.max.x),Math.abs(bounds.min.z),Math.abs(bounds.max.z))<budget.maxHorizontalExtent,ref.cardId+'/'+name);
   }
  });
  assert.equal(names.includes('holographic-pillar'),false);fingerprints.add(JSON.stringify(names));
  disposeFieldEnvironmentGeometry(group);
 }
 assert.equal(fingerprints.size,5);
});

test('source topology has stepped mountains, an open rib vault, curled roots, a flame hall and maple temple',()=>{
 for(const [id,name,count]of[
  ['24056179','capsule-square-stepped-mountain-base',16],['24056179','capsule-angular-mountain-piece',4],
  ['101403056','reindsurm-continuous-fossil-rib',5],['101403056','reindsurm-segmented-overhead-spine',5],
  ['101403056','reindsurm-violet-egg-shell',2],['101403056','reindsurm-third-violet-egg-shell',1],
  ['101403056','reindsurm-overlapping-pointed-shell-plate',24],
  ['101403059','winter-raven-inward-curling-root',10],['101403059','winter-raven-side-root-scroll',6],
  ['101403062','salamangreat-fluted-red-hall-column',6],['101403062','salamangreat-concentric-ritual-ring',3],
  ['101403062','salamangreat-nested-yellow-flame-tongue',32],['101403062','salamangreat-broad-pink-ritual-band',2],
  ['101403071','autumn-upturned-tiered-roof',3],['101403071','autumn-pointed-maple-leaf',45],
  ['101403071','autumn-arching-golden-reed',20]]){
  const g=create(id);assert.equal(instances(g,name).length,count,id+'/'+name);disposeFieldEnvironmentGeometry(g);
 }
 const autumn=create('101403071');assert.equal(instances(autumn,'autumn-pointed-maple-leaf')[0].object.geometry.userData.mapleLeaf,true);disposeFieldEnvironmentGeometry(autumn);
 const canopy=create('101403071');assert.equal(instances(canopy,'autumn-red-maple-canopy')[0].object.geometry.userData.pointedMapleCanopy,true);disposeFieldEnvironmentGeometry(canopy);
 const winter=create('101403059'),roots=instances(winter,'winter-raven-inward-curling-root');
 // The center is a real opening rather than a solid disc with a bright color.
 for(const {object,index}of roots){
  const transform=new T.Matrix4();object.getMatrixAt(index,transform);
  const p=object.geometry.attributes.position;
  for(let i=0;i<p.count;i++){
   const v=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(transform);
   assert.ok(Math.hypot(v.x,v.y-14)>8.5);
  }
 }
 disposeFieldEnvironmentGeometry(winter);
});

test('all five replacements release instance buffers, curved geometry and palette materials once',()=>{
 for(const id of Object.keys(refs)){
  const resources=new Map();
  class Material extends T.MeshStandardMaterial{
   constructor(options){super(options);resources.set(this,0);this.addEventListener('dispose',()=>resources.set(this,resources.get(this)+1));}
  }
  const g=createFieldEnvironmentGeometry({...FIELD_GEOMETRY_THREE,MeshStandardMaterial:Material},getFieldEnvironmentForCardId(id));
  g.traverse(o=>{if(!o.isMesh)return;for(const resource of [o,o.geometry])if(!resources.has(resource)){
   resources.set(resource,0);resource.addEventListener('dispose',()=>resources.set(resource,resources.get(resource)+1));
  }});
  disposeFieldEnvironmentGeometry(g);disposeFieldEnvironmentGeometry(g);
  for(const count of resources.values())assert.equal(count,1,id);
 }
});
