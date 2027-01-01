import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { createTravellerParts,traveller } from '../src/ui/BeaconTraveller.js';
import { wardrobeMaterial,skin,hair,eye,cloth,facing,tailoring,yoke } from '../src/ui/TravellerSkin.js';
import { crowdBatches } from '../src/ui/StarCityCrowd.js';
import { marine } from '../src/ui/StarMarine.js';
import { fresnel,relief,transmission,fibre } from '../src/ui/StarSurfaceResponse.js';

// Compile hooks run on the actual installed Three templates. Fail if a
// change of include order leaves the effect out of the physical path.
function source(material){
  const shader={...T.ShaderLib[material.isMeshStandardMaterial?'standard':'lambert'],uniforms:{}};
  material.onBeforeCompile(shader);
  for(const key of ['vertexShader','fragmentShader']){
    assert.doesNotMatch(shader[key],/\bundefined\b|\$\{/);
    assert.equal(shader[key].split('void main()').length,2);
  }
  return shader;
}

test('the three resolutions of every costume use at most two joint fetches per vertex',t=>{
  const parts=createTravellerParts();
  let total=0,single=0;
  for(let id=0;id<13;id++){
    const actor=traveller(id===12,0x357bbb,parts,id%4,id);
    for(const level of [0,1,2]){
      const {geometry,material}=actor.surface(level);
      const {skinWeight:w,skinIndex:j,pigment}=geometry.attributes;
      const surfaces=new Set();
      assert.equal(material,actor.material);
      assert.equal(geometry.attributes.tangent,undefined);
      assert.equal(geometry.groups.length,0);
      // The final vertex supplies a flat identifier for each triangle.
      for(let i=2;i<geometry.index.count;i+=3)surfaces.add(pigment.getW(geometry.index.getX(i)));
      for(const finish of [skin,hair,eye,cloth,facing,id===12?yoke:tailoring]){
        assert.ok(surfaces.has(finish),`${id} at ${level} needs finish ${finish}`);
      }
      for(let i=0;i<w.count;i++){
        assert.equal(w.getX(i)+w.getY(i),1);
        assert.equal(w.getZ(i)+w.getW(i),0);
        assert.equal(j.getZ(i)+j.getW(i),0);
        if(!w.getY(i))single++;
        total++;
      }
    }
  }
  const reads=2*total-single;
  assert.ok(single>.65*total);
  t.diagnostic(`${total} vertices · ${single} rigid · ${reads} matrix lookups instead of ${4*total}`);
});

test('the small shader is selected for Eco and compact tables without losing the live console controls',()=>{
  const keys=[];
  for(const options of [{},{eco:true},{compact:true},{compact:true,eco:true}]){
    const actor=traveller(true,0x285eff,createTravellerParts(options));
    const {material}=actor;
    keys.push(material.customProgramCacheKey());
    const {vertexShader:v,fragmentShader:f,uniforms}=source(material);
    const full=!options.eco&&!options.compact;
    assert.equal(v.match(/getBoneMatrix\(/g)?.length,2);
    assert.doesNotMatch(v,/<skinbase_vertex>/);
    assert.ok(v.includes('<skinnormal_vertex>'));
    assert.equal(v.includes('vec3 nap'),full);
    assert.ok(f.includes(fresnel));
    for(const effect of [fibre,relief,transmission,'surfaceScatter(base','surfaceWeave(phase','surfaceSheen(normal']){
      assert.equal(f.includes(effect),full);
    }
    if(full){
      assert.ok(f.indexOf('normal=surfaceNormal(')<f.indexOf('#include <lights_fragment_begin>'));
      assert.ok(f.includes('#if NUM_DIR_LIGHTS > 0'));
    }
    assert.equal(material.map,null);
    assert.equal(material.normalMap,null);
    assert.doesNotMatch(f,/uniform sampler/);
    actor.update(.47,{phase:0,weight:0});
    actor.duelPose(1,{lp:4567,occupied:[1,3],active:1});
    for(const key of ['pads','life','lids','voice','look'])assert.equal(uniforms[key],material.userData[key]);
    assert.equal(uniforms.life.value,4567);
    assert.equal(material.customProgramCacheKey(),keys.at(-1));
  }
  assert.notEqual(keys[0],keys[1]);
  assert.equal(new Set(keys.slice(1)).size,1);
  assert.equal(wardrobeMaterial(0xffcc00).customProgramCacheKey(),keys[0]);
});

test('a coat and a cloak expose the animated normal and roughness to PBR in close standard shots',()=>{
  for(const eco of [true,false]){
    const scene=new T.Scene(),parts=createTravellerParts({eco});
    const people=[7,12].map(id=>{
      const actor=traveller(id===12,0x3366aa,parts,id%4,id);
      scene.add(actor.root);
      return {actor};
    });
    crowdBatches(scene,parts,people,null,eco);
    const keys=new Set();
    for(const {actor} of people){
      const m=actor.cloth.material;
      assert.ok(m.isMeshStandardMaterial);
      keys.add(m.customProgramCacheKey());
      const {fragmentShader:f}=source(m);
      assert.equal(f.includes(relief),!eco);
      assert.equal(f.includes(fibre),!eco);
      assert.equal(m.envMap,null);
      if(!eco){
        const index=f.indexOf('#include <lights_physical_fragment>');
        assert.ok(index>0);
        for(const term of ['roughnessFactor=clamp(','normal=surfaceNormal(']){
          assert.ok(f.indexOf(term)>0&&f.indexOf(term)<index);
        }
      }
    }
    assert.equal(keys.size,eco?1:2);
  }
});

test('marine finishes share their light functions without samplers, extra draws or updates out of view',()=>{
  for(const eco of [true,false]){
    const scene=new T.Scene(),update=marine(scene,eco);
    update(0,{near:false});
    assert.equal(scene.children[0].children.length,0);
    update(0,{show:3.3,night:.42});
    const family=['Orque','Chirurgiens jaunes','Banc du grand bassin','Raies léopards'].map(name=>scene.getObjectByName(name));
    for(const mesh of family){
      const {fragmentShader:f,defines,uniforms}=mesh.material;
      assert.ok(f.includes(fresnel));
      assert.ok(f.includes(relief));
      assert.ok(f.includes('surfaceNormal(N,'));
      assert.equal(defines.ECO,eco);
      assert.equal(f.includes(transmission),mesh.isInstancedMesh===true);
      assert.doesNotMatch(f,/uniform sampler/);
      assert.equal(mesh.geometry.attributes.tangent,undefined);
      assert.equal(uniforms.night.value,.42);
      assert.equal(mesh.geometry.groups.length,0);
    }
    assert.equal(new Set(family.map(m=>m.material.fragmentShader)).size,2);
    update(10,{near:false,night:1});
    assert.ok(family.every(m=>m.material.uniforms.night.value===.42));
  }
});
