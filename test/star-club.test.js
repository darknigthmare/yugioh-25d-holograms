import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { accessible,allVenues,displays,gate,encodeCircuit,readCircuit,freshCircuit,playableDecks,pedestrianRoute } from '../src/content/StarCircuit.js';
import { club,entrance,clubDeck } from '../src/content/StarClub.js';
import { terraces } from '../src/content/StarWalkways.js';
import { districts,summit } from '../src/content/StarTransit.js';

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
