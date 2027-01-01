import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { advanceGait } from '../src/content/StarPace.js';
import { wetFootsteps,wetTerrace } from '../src/ui/CampaignRainFilm.js';
import { campaignSurfaces } from '../src/ui/CampaignSurfaces.js';
import { traveller,createTravellerParts } from '../src/ui/BeaconTraveller.js';
import { groundLight } from '../src/ui/StarGroundLight.js';

test('wet steps originate on alternating shoes of a posed traveller and leave the ripples fixed as they walk away',()=>{
  const scene=new T.Scene(),hero=traveller(true,0x3371b3,createTravellerParts(),0);
  scene.add(hero.root);
  const spray=wetFootsteps(scene),{stepStamps,wetContacts}=spray.contacts;
  let left=0,right=0,stamp,last,t=0;
  hero.root.rotation.y=Math.PI/2;
  for(const speed of [2.4,4.2,8.2]){
    const walk={phase:0,weight:0},dt=1/60;
    hero.root.position.set(-4,.075,9);
    for(let i=0;i<60;i++){
      t+=dt;
      hero.root.position.x+=speed*dt;
      const landed=advanceGait(walk,speed*dt,dt);
      hero.update(t,walk);
      spray.draw(t,.29,1,landed,hero,walk);
      assert.ok(wetContacts.value<=4);
      if(landed){
        const p=stepStamps.value[0];
        assert.equal(p.z,t);
        assert.ok(p.w>0&&p.w<=1);
        assert.ok(spray.drops.visible);
        assert.ok(spray.drops.geometry.instanceCount<=30);
        const side=p.y>9?0:1;
        if(side===0)left++;else right++;
        const shoe=hero.ankles[side].localToWorld(new T.Vector3(0,-.091,-.042));
        assert.ok(Math.hypot(p.x-shoe.x,p.y-shoe.z)<.001);
        assert.ok(Math.abs(shoe.y-.075)<.06);
        last=i;
        stamp=p.clone();
      }else if(last!==undefined&&i>last&&i-last<16){
        assert.ok(stepStamps.value[0].equals(stamp));
      }
    }
    t+=.81;
    spray.draw(t,1,1,false,hero,walk);
    assert.equal(wetContacts.value,0);
    assert.equal(spray.drops.visible,false);
    last=undefined;
  }
  assert.ok(left>=4&&right>=4);
});

test('roofs, changed scenes, dry weather, adaptive pressure and reduced animation all suppress the spray',()=>{
  const scene=new T.Scene();
  assert.equal(wetFootsteps(scene,{eco:true}),null);
  assert.equal(wetFootsteps(scene,{reduced:true}),null);
  assert.equal(scene.children.length,0);
  const brush=new T.Object3D();
  const hero={ankles:[brush,brush]},walk={phase:.1,step:1.9};
  const city=wetFootsteps(scene),coast=wetFootsteps(scene,{coast:true});
  brush.position.set(0,.1,34);
  city.draw(1,1,1,true,hero,walk);
  coast.draw(1,1,1,true,hero,walk);
  assert.equal(city.drops.visible,false);
  assert.equal(coast.drops.visible,true);
  coast.draw(1.05,1,1,false,null,walk);
  assert.equal(coast.contacts.wetContacts.value,0);
  brush.position.set(0,.1,8);
  city.draw(1.1,1,.54,true,hero,walk);
  assert.equal(city.drops.visible,true);
  city.draw(1.2,1,0,true,hero,walk);
  assert.equal(city.drops.visible,false);
  city.draw(1.4,1,1,true,hero,walk,2);
  assert.equal(city.drops.visible,false);
  assert.equal(city.contacts.wetContacts.value,0);
});

test('city paving and new terraces combine PBR, rain and shoe rings with the same mirror and no extra noise texture',()=>{
  const scene=new T.Scene(),spray=wetFootsteps(scene),noise=new T.Texture();
  const finish=campaignSurfaces({ultra:true});
  const shore=wetTerrace(scene,false,spray);
  const street=new T.MeshStandardMaterial();
  groundLight().apply(street,noise,shore.uniforms,spray);
  finish(street,'asphalt');
  const planes=[street];
  for(let i=0;i<4;i++){
    const m=finish(new T.MeshStandardMaterial());
    shore.add(new T.Mesh(new T.PlaneGeometry(),m),{value:noise});
    planes.push(m);
  }
  assert.equal(shore.mesh.children.length,4);
  shore.update(14.86,.97,.368);
  for(const m of planes){
    const sh={...T.ShaderLib.standard,uniforms:{}};
    m.onBeforeCompile(sh);
    assert.equal(sh.uniforms.stepStamps,spray.contacts.stepStamps);
    assert.equal(sh.uniforms.streetNoise.value,noise);
    assert.equal(sh.uniforms.reflectedProjection,shore.uniforms.reflectedProjection);
    assert.match(sh.fragmentShader,/pavementFilm\(/);
    assert.match(sh.fragmentShader,/surfaceDetail/);
    if(m!==street)assert.deepEqual(sh.uniforms.wetPaving.value.toArray(),[.97,.368,14.86]);
  }
});
