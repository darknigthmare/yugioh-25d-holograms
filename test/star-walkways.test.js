import test from 'node:test';
import assert from 'node:assert/strict';
import {accessible,gate,venues,pedestrianRoute,freshCircuit,encodeCircuit,readCircuit} from '../src/content/StarCircuit.js';
import {districts,summit} from '../src/content/StarTransit.js';
import {onBridge,terraces,schools,onArcade} from '../src/content/StarWalkways.js';

test('both promenades and terraces can be saved, water and rails stay off limits',()=>{
  const state=freshCircuit();
  for(const s of [-1,1]){
    for(const z of [8.2,11,13.8])for(let x=17.7;x<=102.3;x+=.4)assert.ok(accessible({x:s*x,z}));
    for(const z of [2.4,8,14,18,41,-16])for(const x of [36,49,70,71,73,81]){
      // The aquarium and Clock Square face each other across the bay.
      // Only the eastern café extends past the promenade to x=73.
      assert.equal(accessible({x:x*s,z},true),(x===81||s===1&&x===73)&&z===41);
    }
    assert.equal(accessible({x:73*s,z:40},true),false);
    for(const [x,z] of [[36,37],[24.3,21.5],[41.7,39.6],[19,28],[48,31]]){
      state.spot={x:s*x,z};
      assert.ok(onArcade(state.spot));
      assert.deepEqual(readCircuit(encodeCircuit(state)),state);
    }
    for(const [x,z] of [[37,12],[51,5],[68,36],[101,9]]){
      state.spot={x:s*x,z};
      assert.ok(onBridge(state.spot));
      assert.deepEqual(readCircuit(encodeCircuit(state)),state);
    }
  }
});

test('each guided walk across the bay stays above ground, even from a terrace corner or the locked tower',()=>{
  const stops=[...venues,...terraces,...schools,summit,...districts.flatMap(d=>[d.station,...d.sites])].map(gate);
  for(const s of [-1,1])for(const [x,z] of [[24.3,21.5],[41.7,39.6],[19,28],[48,31],[17.59,16],[17.7,13.8],[34,8.2],[51,36],[69,4],[101,12],[104,-14],[125,21]])stops.push({x:s*x,z});
  for(const start of stops)for(const end of stops){
    const path=pedestrianRoute(start,end,true);
    assert.deepEqual(path.at(-1),end);
    let p=start;
    for(const q of path){
      for(let j=0;j<=80;j++){
        const f=j/80;
        assert.ok(accessible({x:p.x+(q.x-p.x)*f,z:p.z+(q.z-p.z)*f},true),JSON.stringify({p,q,j}));
      }
      p=q;
    }
  }
  assert.deepEqual(pedestrianRoute(terraces[0],gate(summit)),[]);
  // The new seaward gangway is 5.14 m wide. The water either side is off limits.
  assert.ok(pedestrianRoute({x:60,z:38},terraces[0]).length);
  for(const x of [57.4,62.6])assert.deepEqual(pedestrianRoute({x,z:38},terraces[0]),[]);
});

import {routeMarks} from '../src/ui/StarWayfinding.js';
test('every projected marker stays on the walking surface on either side of the water',()=>{
  let count=0;
  for(const from of [...venues,...terraces,...schools,summit])for(const to of [...venues,...terraces,...schools,summit]){
    const p=gate(from);
    routeMarks(p,pedestrianRoute(p,gate(to),true),1.52,(x,z,angle)=>{
      assert.ok(Number.isFinite(angle)&&accessible({x,z},true));
      count++;
      return true;
    });
  }
  assert.ok(count>4000);
});

test('two southern shortcuts meet at the club and never cut through the three display cases',()=>{
  for(const s of [-1,1]){
    const school=schools[+(s>0)], terrace=terraces[+(s>0)];
    const from={x:s*11.74,z:41.85};
    const path=pedestrianRoute(from,gate(terrace));
    assert.deepEqual(path[0],{x:s*12.15,z:29.85});
    assert.ok(path.every(v=>v.z>=29.85));
    assert.ok(pedestrianRoute(gate(school),gate(terrace)).every(v=>v.z>=27));
    for(const z of [27.95,31.75])assert.ok(!accessible({x:s*12.18,z}));
    assert.ok(!accessible({x:s*42,z:36}));
    assert.ok(!accessible({x:s*24,z:37}));
  }
});
