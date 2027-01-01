import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { campaignSurfaces } from '../src/ui/CampaignSurfaces.js';
import { pavingMaterial } from '../src/ui/StarCityMetal.js';
import { groundLight } from '../src/ui/StarGroundLight.js';
import { saltPatina } from '../src/ui/BeaconWeather.js';

test('one pair of tiled PBR maps per renderer, with separate sRGB and linear filtering',()=>{
  const base=new T.MeshStandardMaterial();
  assert.equal(campaignSurfaces({eco:true})(base),base);
  assert.equal(base.finishNormals,undefined);
  for(const ultra of [true,false]){
    const coat=campaignSurfaces({ultra});
    const floor=coat(new T.MeshPhysicalMaterial(),'stone');
    const metal=coat(new T.MeshStandardMaterial(),'enamel');
    const unlit=new T.MeshBasicMaterial();
    assert.equal(coat(unlit),unlit);
    assert.equal(unlit.finishNormals,undefined);
    assert.notEqual(floor.customProgramCacheKey(),metal.customProgramCacheKey());
    assert.equal(floor.finishNormals,metal.finishNormals);
    assert.equal(floor.finishPigment,metal.finishPigment);
    assert.equal(floor.finishPigment.colorSpace,T.SRGBColorSpace);
    assert.equal(floor.finishNormals.colorSpace,T.NoColorSpace);
    assert.equal(floor.finishNormals.image.width,ultra?128:64);
    assert.throws(()=>coat(new T.MeshStandardMaterial(),'invalid'));
    const a=metal.finishPigment.image.data,b=metal.finishNormals.image.data;
    const spread=[new Set(),new Set(),new Set(),new Set()];
    for(let i=0;i<a.length;i+=4){
      assert.ok(Math.abs(Math.hypot(b[i]-128,b[i+1]-128,b[i+2]-128)-127)<2);
      spread[0].add(a[i]);spread[1].add(a[i+3]);spread[2].add(b[i]);spread[3].add(b[i+3]);
    }
    for(const channel of spread)assert.ok(channel.size>27);
    const independent=campaignSurfaces({ultra})(new T.MeshStandardMaterial());
    assert.notEqual(independent.finishNormals,floor.finishNormals);
    assert.equal(independent.finishNormals.image.data,b);
  }
});

test('the surface finish composes with the harbour patina and city pavement, preserving authored maps and the existing uniform bindings',()=>{
  const coat=campaignSurfaces();
  const floor=pavingMaterial(false),coast=new T.MeshStandardMaterial();
  const savedMaps=[floor.map,floor.normalMap,floor.roughnessMap];
  const weather={value:new T.Texture()},night={value:0};
  saltPatina(coast,{weather,night},false);
  groundLight().apply(floor);
  for(const [m,id] of [[floor,'asphalt'],[coast,'enamel']]){
    coat(m,id);
    coat(m,id);
    const shader={...T.ShaderLib.standard,uniforms:{}};
    m.onBeforeCompile(shader);
    assert.equal(shader.uniforms.finishNormals.value,m.finishNormals);
    assert.equal((shader.fragmentShader.match(/surfaceDetail\(diffuseColor/g)||[]).length,1);
    assert.match(shader.vertexShader,/instanceMatrix\*finishPos/);
    if(m===floor){
      assert.equal(shader.uniforms.quays.value,floor.bayLight);
      assert.match(shader.fragmentShader,/quayReflection/);
    }else{
      assert.equal(shader.uniforms.weather,weather);
      assert.equal(shader.uniforms.tideNight,night);
    }
  }
  for(const [i,map] of [floor.map,floor.normalMap,floor.roughnessMap].entries())assert.equal(map,savedMaps[i]);
});
