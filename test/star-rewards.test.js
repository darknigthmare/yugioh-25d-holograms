import test from 'node:test';
import assert from 'node:assert/strict';
import {freshCircuit,settle,readCircuit,encodeCircuit,circuitRevision,hasFinish,techniques} from '../src/content/StarCircuit.js';
import {createCampaignDuelTracker} from '../src/content/CampaignDuelTracker.js';

const ticket=(s,deck)=>({id:'city-0-'+deck,resultId:'win'+s.history.length,stake:1,round:s.history.length,revision:circuitRevision(s)});
const acts=[['three-dragons','fusion'],['ritual-balance','ritual'],['tribute-investment','tribute']];
for(const [deck,type] of acts)test('optional technique, once and only after a win · '+deck,()=>{
  const s=freshCircuit(),t=ticket(s,deck),tracker=createCampaignDuelTracker(t.resultId);
  const event={type:'summon',summonType:type,card:{uid:'player-1',turnSummoned:1},target:'player'};
  tracker.recordAnimation({...event,target:'opponent'});
  assert.equal(tracker.snapshot({})[techniques[deck].stat],0);
  tracker.recordAnimation(event);
  tracker.recordAnimation(structuredClone(event));
  const stats=tracker.snapshot({});
  assert.equal(stats[techniques[deck].stat],1);
  for(const winner of ['draw','opponent']){
    const copy=freshCircuit();
    settle(copy,t,winner,stats);
    assert.ok(!hasFinish(copy,deck));
    assert.equal(copy.lastGain,0);
  }
  for(const missing of [undefined,{}, {...stats,resultId:'stale'}, {...stats,[techniques[deck].stat]:0}]){
    const copy=freshCircuit();
    settle(copy,{...t,signature:42},'player',missing);
    assert.ok(!hasFinish(copy,deck));
  }
  assert.ok(settle(s,t,'player',stats).includes(techniques[deck].finish));
  assert.equal(s.finish,deck);
  assert.equal(s.history[0].signature,1);
  assert.equal(s.lastGain,1);
  assert.equal(settle(s,t,'player',stats),null);
  s.finish='classic';
  const next=ticket(s,deck);
  assert.ok(!settle(s,next,'player',{...stats,resultId:next.resultId}).includes(techniques[deck].finish));
  assert.equal(s.finish,'classic');
  while(!s.restarts)settle(s,ticket(s,deck),'opponent');
  assert.equal(s.lastGain,0);
  assert.ok(hasFinish(s,deck));
  assert.deepEqual(readCircuit(encodeCircuit(s)),s);
  const data=JSON.parse(encodeCircuit(s));
  data.history.at(-1).signature=1;
  assert.equal(readCircuit(JSON.stringify(data)),null);
});
test('V40 retains the original history checksum, capped gains and locked finishes',()=>{
  const s=freshCircuit();
  for(let i=0;i<8;i++)settle(s,ticket(s,'three-dragons'),'player');
  settle(s,ticket(s,'three-dragons'),'player');
  assert.equal(s.lastGain,0);
  const data=JSON.parse(encodeCircuit(s));
  delete data.finish;
  delete data.discoveries;
  assert.equal(circuitRevision(readCircuit(JSON.stringify(data))),circuitRevision(s));
  for(const finish of ['__proto__','invalid',...Object.keys(techniques)])assert.equal(readCircuit(JSON.stringify({...data,finish})),null);
  for(const signature of [true,'5',null,-1,0,1.1]){
    data.history[0].signature=signature;
    assert.equal(readCircuit(JSON.stringify(data)),null);
  }
});

import {summit,districts,localStops,railArrival} from '../src/content/StarTransit.js';
import {accessible,gate,cityRoute,streetMove} from '../src/content/StarCircuit.js';
import {cityProfile,sceneBytes} from '../src/ui/StarCityProfile.js';
test('the champion can reach the tower from the station or the workshop, both directions',()=>{
  const spot=gate(summit),s=freshCircuit(),d=districts[1];
  assert.ok(!accessible(spot));
  assert.deepEqual(cityRoute(railArrival(1),spot),[]);
  assert.equal(streetMove({x:-102.5,z:0},.8,0).x,-102.5);
  assert.equal(readCircuit(encodeCircuit({...s,spot,champion:true})),null);
  for(let i=0;i<8;i++){
    const t=ticket(s,'three-dragons');
    t.id='city-'+i+'-three-dragons';
    t.stake=i<6?2:0;
    settle(s,t,'player');
  }
  assert.ok(s.champion);
  assert.ok(localStops(spot,s.champion).includes(summit));
  s.spot=spot;
  assert.deepEqual(readCircuit(encodeCircuit(s)),s);
  for(const a of [railArrival(1),...d.sites.map(gate)])for(const [p,q] of [[spot,a],[a,spot]]){
    let prev=p;
    for(const waypoint of cityRoute(p,q,true)){
      for(let i=0;i<100;i++)assert.ok(accessible({x:prev.x+(waypoint.x-prev.x)*i/100,z:prev.z+(waypoint.z-prev.z)*i/100},true));
      prev=waypoint;
    }
    assert.deepEqual(prev,q);
  }
});

test('city profiler measures actual frame intervals, counts shared buffers once and never fabricates GPU results',()=>{
  const position={array:new Float32Array(30)},mesh={geometry:{attributes:{position}},instanceMatrix:{array:new Float32Array(16)}};
  assert.equal(sceneBytes({traverse:fn=>[mesh,mesh,{}].forEach(fn)}),184);
  const profiler=cityProfile({context:()=>null,geometryBytes:()=>184,metrics:()=>({width:830,height:412,mode:'eco',
    calls:22,triangles:124,geometries:20,textures:7})});
  for(let i=0;i<600;i++){
    profiler.begin();
    assert.equal(profiler.end(10*i),null);
  }
  const report=profiler.end(6000);
  assert.equal(report.gpu,null);
  assert.equal(report.frame.p95Ms,10);
  assert.equal(report.frame.fps,100);
  assert.equal(report.geometryBufferBytes,184);
  profiler.dispose();
});
