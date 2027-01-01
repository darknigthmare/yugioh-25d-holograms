import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { wonCircuit } from '../scripts/audit-star-meetings.mjs';
import { freshCircuit,allVenues,distance,encodeCircuit } from '../src/content/StarCircuit.js';
import { periods,meetings } from '../src/content/StarMeetings.js';
import { streetSegment } from '../src/content/StarWalkways.js';
import { sheltered } from '../src/ui/StarRain.js';
import { cityRivals } from '../src/ui/StarCityRivals.js';
import { approach } from '../src/ui/StarCityWalk.js';

const xy=({x,z})=>({x,z});
function follow(walk,goals,dt=.15){
  for(let tick=0;walk.moving&&tick<70/dt;tick++){
    const prev=walk.active.map(xy);
    const now=walk.step(dt,'walk');
    for(const [i,p] of now.entries()){
      assert.ok(streetSegment(prev[i],p));
      assert.ok(distance(prev[i],p)<=dt*4.08);
      for(let j=0;j<i;j++)assert.ok(distance(now[j],p)>=1.16999);
    }
  }
  assert.equal(walk.moving,false);
  for(const [i,p] of walk.active.entries())assert.equal(p,goals[i]);
}

test('all 144 changes of rendezvous stay on footpaths, separate rivals and preserve the save',()=>{
  for(const start of periods)for(const finish of periods)if(start!==finish){
    const state=wonCircuit(),prior=encodeCircuit(state);
    const walk=cityRivals(state),before=walk.plan(start).map(xy);
    const goals=walk.plan(finish),targets=goals.map(xy);
    assert.deepEqual(walk.active.map(xy),before);
    assert.ok(walk.moving);
    assert.equal(walk.plan(finish),goals);
    for(const p of walk.active){
      let last=p;
      for(const q of p.path||[]){
        assert.ok(streetSegment(last,q));
        last=q;
      }
    }
    follow(walk,goals);
    if(finish==='rain')assert.ok(walk.active.every(sheltered));
    assert.deepEqual(meetings(state,start).map(xy),before);
    assert.deepEqual(meetings(state,finish).map(xy),targets);
    assert.equal(encodeCircuit(state),prior);
  }
});

test('a change of forecast halfway through a crossing never resets the position',()=>{
  for(const [a,b,c,seconds] of [
    ['sunset','night','day',13.4],['rain','sunset','night',9.1],['sunset','night','rain',13.4],
    ['day','night','day',24.3],['day','sunset','night',17.1],['sunset','rain','night',1.1]
  ]){
    const state=wonCircuit(),walk=cityRivals(state);
    walk.plan(a);
    walk.plan(b);
    const before=walk.step(seconds,'walk').map(xy);
    const goals=walk.plan(c);
    assert.deepEqual(walk.active.map(xy),before);
    assert.equal(cityRivals(state),walk);
    assert.deepEqual(walk.step(8,'talk').map(xy),before);
    assert.deepEqual(walk.step(5,'photo').map(xy),before);
    assert.deepEqual(walk.step(0,'walk').map(xy),before);
    follow(walk,goals);
  }
});

test('a first win starts at the arena and an accelerated wait uses exactly the same lanes',()=>{
  const state=freshCircuit(),walk=cityRivals(state);
  assert.deepEqual(walk.plan('sunset'),[]);
  state.history.push(wonCircuit().history[0]);
  const [goal]=walk.plan('sunset');
  assert.equal(distance(walk.active[0],allVenues[0]),0);
  const resumed=cityRivals(structuredClone(state));
  resumed.plan('sunset',allVenues[0]);
  for(let tick=0;tick<200&&walk.moving;tick++){
    walk.step(.125,'await-rival',{rapid:4});
    for(let i=0;i<4;i++)resumed.step(.125,'walk');
    assert.ok(distance(walk.active[0],resumed.active[0])<1e-8);
  }
  assert.equal(walk.active[0],goal);
  assert.equal(resumed.active[0],goal);
});

test('a street actor walks towards the next bend, marker attached, then stops to talk',()=>{
  const walk=cityRivals(wonCircuit());
  walk.plan('day');walk.plan('night');
  const v=walk.active[1];
  assert.ok(v.path.length);
  const actor={root:new T.Group(),update(t,walk,talk){this.talking=talk;}};
  const npc={actor,marker:new T.Group(),walk:{phase:0,weight:0},v:v.venue};
  const player={x:0,z:13};
  for(let i=0;i<16;i++){
    walk.step(.1,'walk');
    approach(npc,player,i*.1,.1,false,false,false,v);
    assert.ok(distance(v,actor.root.position)<1e-5);
    assert.equal(distance(v,npc.marker.position),0);
  }
  assert.ok(npc.walk.phase>0&&npc.walk.weight>.5);
  player.x=v.x;player.z=v.z+2.25;
  approach(npc,player,1.7,.1,true,true,false,v);
  assert.equal(npc.walk.weight,0);
  assert.ok(actor.talking);
  assert.equal(distance(v,actor.root.position),0);
});
