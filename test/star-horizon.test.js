import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { tidalSurface } from '../src/ui/StarHorizon.js';
import { groundLight,lightFacets } from '../src/ui/StarGroundLight.js';
import { pavingMaterial } from '../src/ui/StarCityMetal.js';

const foundations=[
  [0,0,19,19],[-120,0,18,18],[120,1.5,26.5,23],
  [0,34,13.65,13.4],
  ...[-60,60].map(x=>[x,20,10.12,17.2]),
  ...[-33,33].map(x=>[x,30.55,9.21,9.64]),
  ...[-94,-54,-17,17,54,94].map(x=>[x,-61.5,12.6,14.6])
];

test('baie · surface sans triangles inversés ni superposition sous les 14 quais',()=>{
  const geometry=tidalSurface(),p=geometry.attributes.position,index=geometry.index;
  assert.equal(geometry.groups.length,0);
  assert.ok(index.count>0 && index.count<=3*128);
  assert.ok(p.array.every(Number.isFinite));
  const triangle=new T.Triangle(),normal=new T.Vector3();
  let area=0;
  for(let i=0;i<index.count;i+=3){
    triangle.setFromAttributeAndIndices(p,index.getX(i),index.getX(i+1),index.getX(i+2));
    assert.ok(triangle.getNormal(normal).y>1-1e-12);
    area+=triangle.getArea();
  }
  const clipped=foundations.reduce((total,[,,w,d])=>total+(2*w-.16)*(2*d-.16),0);
  assert.ok(Math.abs(area-(336*244-clipped))<.01);
  geometry.dispose();
});

test('baie · continuité des chenaux, du pourtour des bassins et des trois embarcadères',()=>{
  const water=new T.Mesh(tidalSurface(),new T.MeshBasicMaterial());
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
  function wet(x,z,wanted=true){
    ray.ray.origin.set(x,5,z);
    assert.equal(ray.intersectObject(water,false).length>0,wanted,`${x}, ${z}`);
  }
  for(const [x,z,w,d] of foundations){
    wet(x,z,false);
    for(const s of [-1,1]){
      wet(x+s*(w-.2),z,false);
      wet(x,z+s*(d-.2),false);
      wet(x+s*(w-.03),z);
      wet(x,z+s*(d-.03));
    }
  }
  for(const x of [-60,0,60])wet(x,56.44);
  for(const x of [-79,-36,0,36,79])for(let z=-90;z<=-36;z++)wet(x,z);
  for(let x=-166;x<=166;x+=2)for(const z of [-132,-80,-38,55,108])wet(x,z);
  for(let z=-132;z<=108;z++)for(const x of [-166,166])wet(x,z);
  water.geometry.dispose();
  water.material.dispose();
});

test('éclairage des facettes · les lumières de la baie et les pavés partagent le même calcul en éco',()=>{
  function source(eco){
    const lib=eco?T.ShaderLib.lambert:T.ShaderLib.standard;
    return {vertexShader:lib.vertexShader,fragmentShader:lib.fragmentShader,uniforms:{}};
  }
  const plain=source(true);
  lightFacets(plain);
  const eco=source(true),standard=source(false);
  for(const [shader,low] of [[eco,true],[standard,false]]){
    const mat=pavingMaterial(low);
    groundLight(low).apply(mat);
    mat.onBeforeCompile(shader);
    assert.ok(shader.uniforms.quays.value.isDataTexture);
    mat.bayLight.dispose();
    mat.dispose();
  }
  for(const shader of [plain,eco]){
    assert.match(shader.vertexShader,/getHemisphereLightIrradiance/);
    assert.match(shader.vertexShader,/directionalLights\[i\]\.direction/);
    assert.match(shader.fragmentShader,/directDiffuse=facetLight\*diffuseColor/);
    assert.doesNotMatch(shader.fragmentShader,/include <lights_fragment_/);
    assert.match(shader.fragmentShader,/include <tonemapping_fragment>/);
    assert.match(shader.fragmentShader,/include <fog_fragment>/);
  }
  assert.doesNotMatch(standard.vertexShader,/facetLight/);
  assert.match(standard.fragmentShader,/include <lights_fragment_begin>/);
});
