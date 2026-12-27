import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { accessible,allVenues,displays,gate,encodeCircuit,readCircuit,freshCircuit,playableDecks,pedestrianRoute } from '../src/content/StarCircuit.js';
import { club,entrance,clubDeck } from '../src/content/StarClub.js';
import { terraces } from '../src/content/StarWalkways.js';
import { districts,summit } from '../src/content/StarTransit.js';
import { clubHall } from '../src/ui/StarClubHall.js';
import { sceneBytes } from '../src/ui/StarCityProfile.js';

function decoratedRoom(eco){
  const scene=new T.Scene(),hall=clubHall({scene,eco,add(){},addLabel(){},exhibits:[]});
  hall.update(new T.Vector3(0,4,11));
  assert.equal(scene.getObjectByName('Club · interior'),undefined);
  hall.update(new T.Vector3(0,4,29));
  return {scene,hall,room:scene.getObjectByName('Club · interior')};
}

test('one local batch carries the six club exhibits, stone inlays, woven runner and trophy cases',()=>{
  for(const eco of [true,false]){
    const {scene,hall,room}=decoratedRoom(eco);
    assert.ok(room.visible);
    assert.equal(room.receiveShadow,!eco);
    assert.ok(sceneBytes(scene)<(eco?128:160)*1024);
    assert.ok(room.geometry.index.count/3<(eco?2450:3400));
    const {grain}=room.material;
    assert.ok(grain.isDataTexture&&grain.generateMipmaps);
    assert.equal(grain.image.data.length,(eco?64:128)**2*4);
    for(let i=0;i<4;i++){
      const channel=new Set();
      for(let j=i;j<grain.image.data.length;j+=4)channel.add(grain.image.data[j]);
      assert.ok(channel.size>68);
    }
    for(const eye of [[-60,4,29.85],[60,4,29.85],[0,6,6],[0,9,92],[0,15,34]]){
      hall.update(new T.Vector3(...eye));
      assert.equal(room.visible,false);
    }
    hall.update(new T.Vector3(-8,3,33));
    assert.ok(room.visible);
    assert.equal(scene.getObjectsByProperty('name',room.name).length,1);
    hall.dispose();
  }
});

test('club finishes stay clear of all five doorways, the logo and every playable wall scan',()=>{
  const {hall,room}=decoratedRoom(false);
  const {attributes,index}=room.geometry;
  const box=(x,z,w,d,h)=>new T.Box3(
    new T.Vector3(x-w/2,.12,z-d/2),new T.Vector3(x+w/2,h,z+d/2));
  const openings=[box(0,21,3.05,5,2.7),box(0,29.85,27.54,3.78,4.91),box(0,34.2,24.3,24,2.24),
    box(-8.29,47,1.72,3,4.28),box(8.29,47,1.72,3,4.28)];
  const triangle=new T.Triangle();
  for(let i=0;i<index.count;i+=3){
    triangle.setFromAttributeAndIndices(attributes.position,index.getX(i),index.getX(i+1),index.getX(i+2));
    for(const opening of openings)assert.ok(!opening.intersectsTriangle(triangle));
  }
  const ray=new T.Raycaster();
  for(const display of displays){
    const s=Math.sign(display.x);
    for(const dy of [-1.97,0,1.97])for(const dz of [-1.35,0,1.35]){
      ray.set(new T.Vector3(9.54*s,2.638+dy,display.z+dz),new T.Vector3(s,0,0));
      ray.far=12.69-9.54;
      assert.equal(ray.intersectObject(room).length,0);
      assert.equal(hall.pick(ray.ray,display.stand),display);
    }
  }
  for(const x of [-5.23,0,5.23])for(const y of [3.29,5.04,6.79]){
    ray.set(new T.Vector3(x,y,40),new T.Vector3(0,0,1));
    ray.far=6.84;
    assert.equal(ray.intersectObject(room).length,0);
  }
});

test('club labels, copies and local scans come from exactly the six playable tournament lists',()=>{
  const found=new Set();
  assert.equal(displays.length,6);
  const codes=pile=>pile.map(c=>c.id).sort();
  for(const display of displays){
    const deck=clubDeck(display.deck);
    const original=playableDecks('city-0-'+display.deck).player;
    assert.equal(deck.mainCount,40);
    assert.equal(deck.extraCount,original.extraDeck.length);
    for(const [pile,source] of [[deck.main,original.mainDeck],[deck.extra,original.extraDeck]]){
      const ids=codes(pile);
      assert.equal(ids.length,new Set(ids).size);
      assert.deepEqual(codes(pile.flatMap(c=>Array(c.copies).fill(c))),codes(source));
      for(const card of pile){
        assert.match(card.id,/^[0-9]{8}$/);
        assert.equal(card.src,'/cards/small/'+Number(card.id)+'.jpg');
        const jpg=readFileSync(new URL('../public'+card.src,import.meta.url));
        assert.equal(jpg.readUInt16BE(),0xffd8);
        assert.ok(jpg.length>2000);
        found.add(card.id);
      }
    }
    deck.main[0].copies=55;
    assert.ok(clubDeck(display.deck).main[0].copies<=3);
  }
  assert.equal(found.size,34);
});

test('both directions through the gallery doors from every landmark are walkable and saved',()=>{
  const doors=[...displays,entrance,club].map(gate);
  doors.push({x:-1.45,z:19.2},{x:1.45,z:21.9},{x:-12.1,z:22.07},{x:12.1,z:46.1});
  const stops=[...allVenues,...terraces,summit,...districts.flatMap(d=>[d.station,...d.sites])].map(gate);
  const state=freshCircuit();
  for(const stop of doors){
    state.spot=stop;
    assert.deepEqual(readCircuit(encodeCircuit(state)),state);
    for(const other of [...stops,...doors]){
      for(const [start,end] of [[stop,other],[other,stop]]){
        const route=pedestrianRoute(start,end,true);
        assert.deepEqual(route.at(-1),end);
        let p=start;
        for(const q of route){
          for(let k=0;k<100;k++){
            assert.ok(accessible({x:p.x+(q.x-p.x)*k/100,z:p.z+(q.z-p.z)*k/100},true),
              JSON.stringify({p,q,k}));
          }
          p=q;
        }
      }
    }
  }
  for(const [x,z] of [[2,19],[15,26],[0,48],[-2,21.5],[13,40]]){
    assert.equal(accessible({x,z}),false);
  }
});
