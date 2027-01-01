import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { cityBreeze,fireflies } from '../src/ui/StarBreeze.js';
import { orchard } from '../src/ui/StarOrchard.js';

function setup(eco,reduced){
  const scene=new T.Scene(),group=new T.Group();
  scene.add(group);
  const sun=new T.Vector3(.11,.67,-.87).normalize();
  const weather=cityBreeze(scene,sun,reduced);
  const o=orchard(group,eco);
  o.crown(1,4,3,1.7,1.5,'rose');
  o.crown(3,5,7,1.9,1.6,'jade');
  o.crown(5,2,8,2,1.4,'rose');
  o.crown(7,1,1,.75,.5,'rose');
  const plants=o.finish(group,'Allée');
  const fire=fireflies(group,.39,eco);
  function paint(t,night,range=10,rain=0,level=0){
    weather(t,rain,night,level);
    plants(t,night,range**2);
    fire(t,night,range**2);
  }
  return {scene,paint,sun,weather,group,petals:group.getObjectByName('Pétales · Allée'),
    branches:group.getObjectByName('Branches · Allée'),swarm:group.getObjectByName('Jardins · lucioles')};
}

test('the first instance of each round starts in an actual flowering crown, including distant LOD',()=>{
  for(const eco of [true,false]){
    const {paint,sun,petals,branches,swarm}=setup(eco,false);
    paint(1.81,.8);
    const g=petals.geometry,anchors=g.getAttribute('bough');
    assert.equal(g.instanceCount,eco?6:14);
    for(let i=0;i<anchors.count;i++){
      const origin=new T.Vector3().fromBufferAttribute(anchors,i);
      assert.deepEqual(origin.toArray(),i%2===0?[1,4,3]:[5,2,8]);
      for(const dx of [-1,1])for(const dz of [-1,1]){
        const v=origin.clone().add(new T.Vector3(dx*anchors.getW(i),-origin.y,dz*anchors.getW(i)));
        assert.ok(g.boundingSphere.containsPoint(v));
      }
    }
    const u=petals.material.uniforms;
    assert.equal(u.gardenSun.value,sun);
    assert.equal(branches.material.uniforms.gust,u.gust);
    assert.ok(petals.visible&&swarm.visible);
    const before=anchors.version;
    paint(7.21,0,29);
    assert.ok(!swarm.visible);
    assert.equal(g.instanceCount,4);
    assert.equal(u.seconds.value,7.21);
    assert.equal(anchors.version,before);
    paint(7.21,.9,53);
    assert.ok(!swarm.visible&&!petals.visible);
    paint(7.21,.9,3,1);
    assert.ok(!swarm.visible&&!petals.visible);
    paint(7.21,.9,3,0,2);
    assert.ok(!swarm.visible&&!petals.visible);
  }
});

test('streamed gardens inherit current weather, without changing other worlds or reduced motion',()=>{
  const a=setup(false,true),b=setup(false,false);
  assert.equal(a.petals,undefined);
  assert.equal(a.swarm,undefined);
  b.paint(33,.81,4,.93);
  const root=new T.Group();
  b.group.add(root);
  const orchard2=orchard(root,false);
  orchard2.crown(3,5,8,1,1,'rose');
  const paint=orchard2.finish(root,'Square');
  paint(33,.81,3);
  const petals=root.getObjectByName('Pétales · Square');
  assert.equal(petals.visible,false);
  assert.equal(petals.material.uniforms.gust,b.petals.material.uniforms.gust);
  b.weather(34,0,.2);
  paint(34,.2,3);
  assert.equal(petals.visible,true);
  assert.notEqual(a.branches.material.uniforms.gust,b.branches.material.uniforms.gust);
});
