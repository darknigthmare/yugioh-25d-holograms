import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { airSites,allLoadouts,cityEntry,gate,canPlay,circuitRevision,encounterId,settle,ceremonyArchive,
  freshCircuit,venues,readCircuit,encodeCircuit,beaten,unlocked } from '../src/content/StarCircuit.js';
import { flights,boardFlight,deckStep,terminal,deckPoint,pit,platform } from '../src/content/StarFlight.js';
import { flightScene,flightPath } from '../src/ui/StarAirship.js';
import { encounterCards } from '../src/ui/CampaignEncounter.js';

const ticket=(state,v,deck=allLoadouts[0][0])=>({
  id:encounterId(v,deck),resultId:'air-'+state.history.length,stake:0,round:state.history.length,
  revision:circuitRevision(state)
});

test('exhibition loans, retries and rewards cannot enter the ten-star bracket',()=>{
  let state=freshCircuit();
  const ids=new Set();
  for(const [i,v] of airSites.entries()){
    for(const [deck] of allLoadouts){
      const permit=ticket(state,v,deck),entry=cityEntry(permit.id);
      ids.add(entry.id);
      assert.equal(entry.venue,v);
      assert.notEqual(entry.venue,venues[v.index]);
      assert.equal(canPlay(state,entry,permit),true);
      assert.equal(canPlay(state,entry,{...permit,stake:1}),false);
      const intro=encounterCards(entry.id);
      assert.ok(intro.player&&intro.opponent,entry.id);
      assert.equal(intro.first,entry.firstPlayerId);
    }
    const permit=ticket(state,v,'link-exchange');
    assert.ok(airSites.slice(i+1).every(other=>!unlocked(state,other)));
    assert.ok(settle(state,permit,'opponent'));
    assert.equal(flights(state).size,i);
    assert.ok(!settle(state,permit,'player'));
    assert.ok(settle(state,ticket(state,v,'rank-four'),'draw'));
    assert.equal(flights(state).size,i);
    assert.ok(settle(state,ticket(state,v,'synchronization'),'player'));
    assert.ok(settle(state,ticket(state,v),'player'));
    assert.equal(flights(state).size,i+1);
    assert.ok(beaten(state,v));
    assert.ok(!beaten(state,venues[v.index]));
    assert.equal(state.stars,2);
    assert.deepEqual(state.fragments,[]);
    assert.equal(state.semi,false);
    assert.equal(state.champion,false);
    assert.equal(state.deck,allLoadouts[0][0]);
    assert.deepEqual(ceremonyArchive(state).slice(0,2).map(row=>row.gain),[0,0]);
    state=readCircuit(encodeCircuit(state));
    assert.ok(state);
  }
  assert.equal(ids.size,18);
  const forged=structuredClone(state);
  forged.history=forged.history.slice(4);
  assert.equal(readCircuit(encodeCircuit(forged)),null);
  forged.history=state.history;
  forged.sparring=[0];
  assert.equal(readCircuit(encodeCircuit(forged)),null);
  forged.sparring=[];
  forged.history[2].stake=1;
  assert.equal(readCircuit(encodeCircuit(forged)),null);
});

test('the deck uses independent local coordinates and remains inside the railings',()=>{
  const keys=new Set(),p=boardFlight();
  const home=gate(terminal);
  const s=freshCircuit();
  s.spot=home;
  p.aim={...pit};
  for(let i=0;i<180;i++)deckStep(p,1/60,1/60,keys,null,false);
  assert.equal(p.aim,null);
  assert.equal(p.x,pit.x);
  assert.equal(p.z,pit.z);
  const phase=p.walk.phase;
  keys.add('j');keys.add('i');keys.add('shift');keys.add('z');
  p.aim={x:0,z:0};
  for(let i=0;i<500;i++){
    deckStep(p,.05,.1,keys,{x:1,z:0},true);
    assert.equal(p.aim,null);
    assert.deepEqual(deckPoint(p.x,p.z),{x:p.x,z:p.z});
    assert.ok(p.pitch>=-.45&&p.pitch<=.9);
  }
  assert.equal(p.walk.phase,phase);
  deckStep(p,.03,.03,new Set(['home']),null,true);
  assert.equal(p.pitch,0);
  assert.deepEqual(readCircuit(encodeCircuit(s)).spot,home);
});

test('the gondola, actors and touch ray share one transform throughout a turn',()=>{
  const eye=new T.Vector3(),aim=eye.clone(),up=new T.Vector3(0,1,0),scene=new T.Scene();
  const actor=()=>({root:new T.Group(),update(){},duelPose(){}});
  const hero=actor(),rival=actor(),camera=new T.PerspectiveCamera();
  const world=flightScene(scene,freshCircuit(),false,false,[]);
  const air=boardFlight();
  const gateRay=new T.Ray(new T.Vector3(15,1,-12),new T.Vector3(1,0,0));
  assert.equal(world.pick(gateRay,terminal),terminal);
  for(let t=0;t<=164;t+=.25){
    world.position(t,'skydeck',air);
    world.draw('skydeck',air,camera,eye,aim,hero,rival,t,t,false);
    const position=new T.Vector3();
    const yaw=flightPath(t,position);
    const future=new T.Vector3();
    flightPath(t+.001,future);
    const tangent=future.sub(position).setY(0).normalize();
    assert.ok(tangent.dot(new T.Vector3(0,0,-1).applyAxisAngle(up,yaw))>.99999);
    assert.ok(eye.y>position.y);
    assert.ok(eye.distanceTo(aim)>1);
    const touch=new T.Vector3(3.12,4,-3.45).applyAxisAngle(up,yaw).add(position);
    const hit=world.pick(new T.Ray(touch,up.clone().negate()),terminal);
    assert.ok(Math.hypot(hit.x-3.12,hit.z+3.45)<1e-8);
    assert.deepEqual(world.pick(new T.Ray(eye,rival.root.position.clone().sub(eye).normalize()),terminal),pit);
    const other=rival.root.position.clone().sub(position).applyAxisAngle(up,-yaw);
    assert.ok(Math.abs(other.z-platform.z)<1e-8);
  }
  world.light(1,.41,up,eye);
  const count=world.root.children.length;
  for(let i=0;i<7;i++)world.light(i,1,up,eye);
  assert.equal(world.root.children.length,count);
  assert.ok(world.root.getObjectByName('Dirigeable · piste'));
  const anchor=flightScene(new T.Scene(),freshCircuit(),true,true,[]);
  anchor.position(1,'flight');const p=anchor.root.position.clone();
  anchor.position(122,'flight');
  assert.deepEqual(anchor.root.position,p);
});
