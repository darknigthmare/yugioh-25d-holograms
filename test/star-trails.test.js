import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { allLoadouts, circuitRevision, dawnAvailable, drills, encodeCircuit, freshCircuit, gate, outposts,
  readCircuit, settle, techniques, venues, valleyVenues } from '../src/content/StarCircuit.js';
import { itinerary, setTrail, tracked, dawnDuration, dawnScenes, sceneAt, sceneTime } from '../src/content/StarTrails.js';
import { schools } from '../src/content/StarWalkways.js';
import { summit } from '../src/content/StarTransit.js';
import { aqueduct,degrees,nextLand } from '../src/content/StarValley.js';
import { sunrise, morningSignal } from '../src/ui/StarMorning.js';
import { timeOfDay } from '../src/ui/StarCamera.js';

const restore=s=>readCircuit(encodeCircuit(s));
function win(s,v,slot=0,stake=1){
  const [deck]=allLoadouts[slot],round=s.history.length,resultId='test-'+round;
  const ticket={id:'city-'+v.index+'-'+deck,resultId,round,revision:circuitRevision(s),stake:v.index>=6||s.semi?0:stake};
  assert.ok(settle(s,ticket,'player',{resultId,[techniques[deck].stat]:1}));
}
function champion(s){
  for(const v of venues)win(s,v,0,v.index<2?2:1);
  assert.ok(s.champion);
}
test('pins use live destinations across saves, even when the player starts on the other shore',()=>{
  let s=freshCircuit();
  const revision=circuitRevision(s);
  assert.equal(itinerary(s).length,8);
  assert.equal(setTrail(s,'lanterns'),outposts[0].site);
  assert.equal(circuitRevision(s),revision);
  for(const v of outposts){
    if(v===outposts[2])assert.equal(setTrail(s,'glass'),v.site);
    assert.equal(tracked(s).place,v.site);
    s.discoveries.push(v.site.id);
    s=restore(s);
    assert.equal(tracked(s).place,v);
    s.spot=gate(v);
    win(s,v);
    s=restore(s);
  }
  assert.equal(tracked(s).done,true);
  assert.equal(dawnAvailable(s),false);
  assert.equal(setTrail(s,'dawn'),venues[0]);
  assert.equal(restore({...s,dawn:true}),null);
  champion(s);
  assert.ok(dawnAvailable(s));
  assert.equal(tracked(restore(s)).place,summit);
  assert.equal(timeOfDay(s),1);
  s.dawn=true;
  assert.equal(tracked(restore(s)).done,true);
  assert.equal(timeOfDay(s),.26);
  assert.equal(timeOfDay(s,'night'),1);
  assert.equal(timeOfDay(s,'day'),0);
  assert.equal(setTrail(s,'dawn'),undefined);
  assert.equal(restore({...s,trail:'<img>'}),null);
  assert.equal(restore({...s,dawn:1}),null);
  assert.equal(restore({...s,trail:['glass']}),null);
});

test('the epilogue remains locked until the title and four different exhibitions, independent of order',()=>{
  const s=freshCircuit();
  setTrail(s,'dawn');
  champion(s);
  for(const q of [...outposts].reverse()){
    assert.equal(dawnAvailable(s),false);
    assert.equal(restore({...s,dawn:true}),null);
    s.discoveries.push(q.site.id);
    win(s,q);win(s,q);
  }
  assert.ok(dawnAvailable(s));
  assert.equal(tracked(s).count,5);
  assert.equal(tracked(s).place,summit);
  assert.equal(itinerary(s)[0].count,8);
  assert.equal(itinerary(s)[0].done,true);
  assert.equal(setTrail(s,'school'),schools[0]);
  s.practice=drills.slice(0,6);
  assert.equal(tracked(restore(s)).place,schools[1]);
  s.practice=[...drills];
  assert.ok(tracked(restore(s)).done);
  assert.equal(setTrail(s,'finishes').deck,allLoadouts[1][0]);
  for(let i=1;i<6;i++)win(s,venues[1],i);
  assert.ok(tracked(restore(s)).done);
  assert.ok(itinerary(restore({...s,dawn:true})).slice(0,6).every(t=>t.done&&t.place===null&&t.total===t.count));
  assert.equal(setTrail(s,'valley'),nextLand(s));
  s.seals=[...degrees];
  assert.equal(tracked(restore(s)).place,aqueduct);
  assert.equal(tracked(restore(s)).done,false);
  assert.ok(setTrail(s,'stones').valley);
  for(let i=0;i<6;i++)win(s,tracked(restore(s)).place);
  assert.ok(itinerary(restore({...s,dawn:true,sluice:true})).every(t=>t.done&&t.place===null&&t.total===t.count));
});

test('stone trail prefers available invitations, keeps the seal after a loss and ignores repeat wins',()=>{
  const state=freshCircuit(), v=valleyVenues[5];
  assert.equal(setTrail(state,'stones'),nextLand(state));
  state.seals=v.valley.steps.slice();
  assert.equal(tracked(restore(state)).place,v);
  const ticket={id:'city-'+v.index+'-'+state.deck,resultId:'lost',round:0,revision:circuitRevision(state),stake:0};
  assert.ok(settle(state,ticket,'opponent',{resultId:ticket.resultId}));
  assert.equal(tracked(restore(state)).count,0);
  win(state,v);win(state,v);
  assert.equal(tracked(restore(state)).count,1);
  assert.equal(tracked(restore(state)).place,nextLand(state));
  assert.equal(state.stars,2);
});

test('missing stars after six fragments send the player to a rematch, never a locked arena',()=>{
  const s=freshCircuit();
  setTrail(s,'tournament');
  for(const v of venues.slice(0,6))win(s,v);
  assert.equal(tracked(s).place,venues[0]);
  assert.match(tracked(s).caption,/2 ★/);
  win(s,venues[1],2,2);
  assert.equal(tracked(s).place,venues[6]);
  assert.equal(tracked(s).count,6);
  win(s,venues[6]);
  assert.equal(tracked(s).place,venues[7]);
});

test('all four in-engine shots work in both orientations, with one deterministic light stream',()=>{
  const eye=new T.Vector3(),aim=eye.clone();
  assert.equal(dawnDuration,sceneTime*dawnScenes.length);
  for(const eco of [true,false]){
    const scene=new T.Scene(),render=morningSignal(scene,eco);
    const signal=scene.getObjectByName('Morning signal');
    assert.equal(signal.visible,false);
    for(const reduced of [true,false])for(const phone of [true,false]){
      let night=1;
      for(let t=0;t<=dawnDuration;t+=.25){
        const shot=sunrise(t,reduced,phone,eye,aim);
        assert.equal(shot.scene,sceneAt(t));
        assert.ok(shot.night<=night&&shot.night>0);
        night=shot.night;
        assert.ok(eye.distanceTo(aim)>10&&eye.y>6);
        render(shot,810);
        assert.ok(signal.visible&&signal.geometry.attributes.position.array.every(Number.isFinite));
      }
    }
    const draw=t=>{
      render(sunrise(t,true,true,eye,aim),810);
      return [...signal.geometry.attributes.position.array];
    };
    assert.deepEqual(draw(2),draw(4));
    assert.deepEqual(draw(15),draw(19));
    render(null,810);
    assert.equal(signal.visible,false);
  }
});
