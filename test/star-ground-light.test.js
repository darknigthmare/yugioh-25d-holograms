import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { groundLight } from '../src/ui/StarGroundLight.js';
import { pavingMaterial } from '../src/ui/StarCityMetal.js';

for(const eco of [true,false]){
  test(`pavés · reliefs au pied des façades et portée des lanternes (${eco?'éco':'standard'})`,()=>{
    const g=groundLight(eco),m=pavingMaterial(eco);
    const wall=()=>g.base('box',0,1.3,0,6,2.6,.5,Math.PI/2,0);
    wall();
    g.base('box',12,4,0,10,1,7,0,0);
    g.bulb(5,2,1,0xff8844,2.6);
    g.bulb(18,9,1,0xffffee,2.6);
    g.bulb(18,.3,1,0xffcccc,2.6);
    g.bulb(18,2,1,0xffcccc,.3);
    const update=g.apply(m);
    const {width:w,height:h,data}=m.bayLight.image;
    assert.equal(w,eco?512:1024);
    assert.equal(h,w/2);
    function at(x,z){
      const offset=4*(Math.floor((z+96)*w/320)*w+Math.floor((x+160)*w/320));
      return [...data.slice(offset,offset+4)];
    }
    const contact=at(0,2.5);
    assert.ok(contact[3]>200);
    assert.equal(at(-2,0)[3],0,'le grand axe du mur est tourné');
    wall();
    assert.deepEqual(at(0,2.5),contact);
    assert.ok(at(.8,2)[3]<contact[3]);
    assert.deepEqual(at(12,1),[0,0,0,0]);
    assert.deepEqual(at(18,1),[0,0,0,0]);
    const [r,green,b,a]=at(5,1);
    assert.ok(r>green&&green>b&&b>0&&!a);
    assert.ok(at(6.6,1)[0]<r);
    const lib=eco?T.ShaderLib.lambert:T.ShaderLib.standard;
    const shader={uniforms:{},vertexShader:lib.vertexShader,fragmentShader:lib.fragmentShader};
    m.onBeforeCompile(shader);
    assert.equal(shader.uniforms.quays.value,m.bayLight);
    assert.match(shader.vertexShader,/instanceMatrix\*pavement/);
    assert.match(shader.fragmentShader,/texture2D\(quays,district\)/);
    update(0);
    const day=shader.uniforms.quayPower.value;
    update(1);
    assert.ok(shader.uniforms.quayPower.value>day);
    assert.ok(day>0);
    assert.deepEqual(shader.uniforms.wetPaving.value.toArray(),[0,0,0]);
    update(.6,'rain',7.29);
    assert.deepEqual(shader.uniforms.wetPaving.value.toArray(),[1,1,7.29]);
    update(.6,'rain',7.29,false);
    assert.deepEqual(shader.uniforms.wetPaving.value.toArray(),[1,0,7.29]);
    update(.6,'after',0);
    assert.deepEqual(shader.uniforms.wetPaving.value.toArray(),[.86,0,0]);
  });
}
