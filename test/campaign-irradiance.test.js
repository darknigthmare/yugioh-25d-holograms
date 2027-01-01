import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { indirectVolume } from '../src/ui/CampaignIrradiance.js';
import { wardrobeMaterial } from '../src/ui/TravellerSkin.js';
import { campaignSurfaces } from '../src/ui/CampaignSurfaces.js';
import { groundLight } from '../src/ui/StarGroundLight.js';
import { architecture } from '../src/ui/StarArchitecture.js';

const sample=(tex,x,y,z=1)=>{
  const {data,width,height}=tex.image;
  const u=Math.floor((160+x)/2),v=Math.floor((4+y)/2),k=Math.floor((96+z)/2);
  const a=4*(u+width*(v+k*height));
  return [...data.subarray(a,a+4)];
};

test('a lamp spreads through air but a solid wall occludes its contribution',()=>{
  const test=solid=>{
    const v=indirectVolume({ultra:true});
    v.add(1,1,1,1,1,1,0,0xff2300,true);
    if(solid)v.add(3,3,1,1.94,9,10,0,0x126ed2);
    v.build();
    return v;
  };
  const clear=test(false),blocked=test(true);
  assert.ok(sample(clear.lamps,1,1)[0]>sample(clear.lamps,3,1)[0]);
  assert.ok(sample(clear.lamps,3,1)[0]>sample(clear.lamps,5,1)[0]);
  assert.ok(sample(clear.lamps,5,1)[0]>0);
  assert.equal(sample(clear.lamps,7,1)[0],0);
  assert.equal(sample(blocked.lamps,5,1)[0],0);
  assert.ok(sample(blocked.sky,1,1)[2]>sample(blocked.sky,1,1)[0]);
  assert.ok(sample(blocked.sky,1,1)[3]>0);
  assert.equal(sample(clear.sky,1,1)[3],0);
  const version=clear.sky.version;
  clear.add(5,1,1,1.5,1.5,1.5,0,0x1248fe,true);
  clear.build();
  assert.equal(clear.sky.version,version);
  assert.equal(sample(clear.lamps,5,1)[2],0);
});

test('two shared 3D samplers follow lighting controls without re-uploading the neighbourhood',()=>{
  assert.equal(indirectVolume(),null);
  for(const coast of [true,false]){
    const field=indirectVolume({coast,ultra:true});
    field.build();
    const metal=campaignSurfaces({ultra:true})(new T.MeshStandardMaterial(),'enamel');
    const paving=new T.MeshStandardMaterial();
    groundLight().apply(paving);
    const actor=wardrobeMaterial(0x84eafc);
    const material=new T.MeshBasicMaterial();
    field.apply(material);
    assert.equal(material.skyVolume,undefined);
    let first;
    for(const m of [metal,paving,actor]){
      const shader={...T.ShaderLib[m===actor?'lambert':'standard'],uniforms:{}};
      field.apply(m);
      field.apply(m);
      m.onBeforeCompile(shader);
      assert.equal(m.lampVolume,field.lamps);
      assert.equal(m.skyVolume,field.sky);
      assert.equal((shader.fragmentShader.match(/incomingLight\(outgoingLight/g)||[]).length,1);
      assert.match(shader.vertexShader,/instanceMatrix\*probePosition/);
      if(m===paving)assert.match(shader.fragmentShader,/quayReflection/);
      if(m===metal)assert.match(shader.fragmentShader,/surfaceDetail/);
      if(m===actor){
        assert.match(shader.fragmentShader,/surfaceFresnel/);
        assert.match(shader.fragmentShader,/k==6\..*travellerReflectance=vec3\(0\.\)/);
        assert.ok(shader.fragmentShader.indexOf('#define PROBE_ALBEDO diffuseColor.rgb')<
          shader.fragmentShader.indexOf('#define PROBE_ALBEDO travellerReflectance'));
      }
      first??=shader.uniforms;
      assert.equal(first.neonGain,shader.uniforms.neonGain);
      assert.equal(first.openSky,shader.uniforms.openSky);
      m.dispose();
    }
    const size=coast?98304:409600;
    for(const texture of [field.sky,field.lamps]){
      assert.equal(texture.image.data.byteLength,size);
      assert.equal(texture.isData3DTexture,true);
      assert.equal(texture.minFilter,T.LinearFilter);
    }
    const version=field.lamps.version;
    field.update(0,0);
    const noon=first.openSky.value.length(),dim=first.neonGain.value;
    field.update(0,.66);
    assert.ok(first.openSky.value.length()<noon);
    field.update(1,0);
    assert.ok(first.openSky.value.length()<noon*.28);
    assert.ok(first.neonGain.value>dim);
    field.update(.51,.27,false);
    assert.equal(first.neonGain.value,0);
    assert.equal(field.lamps.version,version);
  }
});

test('future instanced buildings and lights are registered before any camera culling',()=>{
  const field=indirectVolume({ultra:true});
  const geom={box:new T.BoxGeometry()};
  const m=new T.MeshStandardMaterial();
  const a=architecture(new T.Scene(),geom,new T.MeshBasicMaterial(),m,m,{point(){}},null,null,field);
  a.add('box',1,1,1,1,1,1,0x20ddff,0,true);
  a.add('box',3,2,1,1,3,2,0xffff21);
  a.add('box',31,1,1,1,1,1,0xff2222,0,true,0,'temporary');
  a.finish();
  assert.ok(sample(field.lamps,1,1)[2]>0);
  assert.ok(sample(field.sky,3,1)[1]>0);
  assert.equal(sample(field.lamps,31,1)[0],0);
});
