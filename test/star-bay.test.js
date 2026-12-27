import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {allVenues,venues,loadouts,allLoadouts,outposts,rematchDecks,techniques,beaten,unlocked,souvenirReply,
  ceremonyArchive,cityEntry,venueDecks,hasFinish,settle,canPlay,circuitRevision,freshCircuit,gate,readCircuit,encodeCircuit}
  from '../src/content/StarCircuit.js';
import {createCampaignDuelTracker} from '../src/content/CampaignDuelTracker.js';
import {createCeremony} from '../src/ui/StarCityCeremony.js';
import {localGoal,radarZone,radar,atlas} from '../src/ui/StarAtlas.js';
import {terraces} from '../src/content/StarWalkways.js';

const ticket=(s,v,deck=loadouts[0][0],stake=v.index>=6||s.semi?0:1)=>({
  id:'city-'+v.index+'-'+deck,resultId:'r'+s.history.length,stake,round:s.history.length,revision:circuitRevision(s)
});
const read=s=>readCircuit(encodeCircuit(s));

for(const v of outposts)test('exhibition · '+v.title,()=>{
  const s=freshCircuit(), friend=venues[v.friend];
  s.spot=gate(v);
  assert.equal(unlocked(s,v),false);
  assert.equal(souvenirReply(s,friend),'');
  const duel=ticket(s,v);
  assert.equal(canPlay(s,cityEntry(duel.id),duel),false);
  assert.equal(settle(s,duel,'player'),null);
  s.discoveries.push(v.site.id);
  assert.ok(unlocked(s,v));
  const reply=souvenirReply(s,friend);
  assert.ok(reply.includes(v.reply));
  for(const other of outposts.filter(w=>w!==v)){
    assert.equal(souvenirReply(s,venues[other.friend]),'');
    assert.equal(unlocked(s,other),false);
  }
  assert.equal(settle(s,{...duel,stake:1},'player'),null);
  for(const result of ['opponent','draw','player']){
    assert.ok(settle(s,ticket(s,v),result));
    assert.equal(beaten(s,v),result==='player');
    assert.equal(s.lastGain,0);
    assert.deepEqual(read(s),s);
    assert.equal(s.stars,2);
    assert.deepEqual(s.fragments,[]);
    assert.ok(!s.semi&&!s.champion);
  }
  assert.notEqual(souvenirReply(s,friend),reply);
  const films=ceremonyArchive(s);
  assert.equal(films.length,1);
  assert.equal(films[0].gain,0);
  assert.equal(read({...s,discoveries:[]}),null);
  assert.equal(read({...s,history:[{...s.history[0],stake:1}]}),null);
});

for (const [deck,type] of rematchDecks)test('revanche · '+type,()=>{
  const s=freshCircuit(),v=venues[1];
  assert.equal(venueDecks(s,v),loadouts);
  assert.equal(settle(s,ticket(s,v,deck),'player'),null);
  assert.ok(settle(s,ticket(s,v),'draw'));
  assert.ok(settle(s,ticket(s,v),'opponent'));
  assert.equal(venueDecks(s,v),loadouts);
  assert.ok(settle(s,ticket(s,v),'player'));
  assert.equal(venueDecks(s,v),allLoadouts);
  const t=ticket(s,v,deck),tracker=createCampaignDuelTracker(t.resultId);
  assert.equal(settle(s,ticket(s,venues[0],deck),'player'),null);
  const event={type:'summon',summonType:type==='Lien'?'link':type.toLowerCase(),target:'player',card:{uid:'player-1',turnSummoned:1}};
  tracker.recordAnimation({...event,target:'opponent'});
  assert.equal(tracker.snapshot({})[techniques[deck].stat],0);
  tracker.recordAnimation(event);
  tracker.recordAnimation(structuredClone(event));
  const facts=tracker.snapshot({});
  assert.equal(facts[techniques[deck].stat],1);
  for(const result of ['draw','opponent']){
    const copy=read(s);
    assert.ok(settle(copy,t,result,facts));
    assert.ok(!hasFinish(copy,deck));
  }
  const stale=read(s);
  assert.ok(settle(stale,t,'player',{...facts,resultId:'stale'}));
  assert.ok(!hasFinish(stale,deck));
  assert.ok(settle(s,t,'player',facts).includes(techniques[deck].finish));
  assert.equal(s.finish,deck);
  s.deck=deck;
  assert.deepEqual(read(s),s);
  const tampered=structuredClone(s);
  tampered.history[2].winner='draw';
  assert.equal(read(tampered),null);
  tampered.history=s.history.map(row=>({...row}));
  tampered.history.at(-1).finish='classic';
  assert.equal(read(tampered),null);
});

test('historic ceremonies recover capped awards, changed finishes and re-entry without changing the ledger',()=>{
  const s=freshCircuit(),v=venues[0];
  const a=ticket(s,v,'three-dragons');
  settle(s,a,'player',{resultId:a.resultId,fusionSummons:1});
  s.finish='classic';
  for(let i=0;i<5;i++)settle(s,ticket(s,v),'player');
  assert.equal(s.stars,8);
  s.finish='three-dragons';
  settle(s,ticket(s,v),'player');
  settle(s,ticket(s,v,undefined,2),'player');
  settle(s,ticket(s,v,undefined,2),'player');
  assert.equal(s.stars,10);
  while(!s.restarts)settle(s,ticket(s,v,undefined,2),'opponent');
  assert.equal(s.stars,2);
  const before=encodeCircuit(s);
  const films=ceremonyArchive(s);
  assert.equal(encodeCircuit(s),before);
  assert.equal(films.length,9);
  assert.deepEqual(films.map(m=>m.gain),[0,1,1,1,1,1,1,1,1]);
  assert.deepEqual(films.map(m=>m.stars),[10,10,9,8,7,6,5,4,3]);
  assert.deepEqual(films.map(m=>m.finish==='classic'),[false,false,false,true,true,true,true,true,false]);
  assert.deepEqual(ceremonyArchive(read(s)),films);
  const old=structuredClone(s);
  old.history.forEach(row=>delete row.finish);
  assert.equal(circuitRevision(read(old)),circuitRevision(old));
  assert.ok(ceremonyArchive(read(old)).every(m=>m.legacy));
  const broken=structuredClone(s);
  broken.history.at(-1).finish='classic';
  assert.equal(read(broken),null);
});

test('glove, wrist and all seven emblems switch for an archive projection, then restore live state',()=>{
  const s=freshCircuit(),scene=new T.Scene(),eye=new T.Vector3(),aim=eye.clone();
  const g={box:new T.BoxGeometry(),star:new T.SphereGeometry(1),orb:new T.SphereGeometry(1)};
  const {update,slots,glove,wearable}=createCeremony(g,s,scene);
  const lit=()=>slots.filter(({slot})=>slot.material.isMeshBasicMaterial).length;
  const colors=new Set();
  for(const [finish] of [['classic'],...allLoadouts]){
    const memory={finish,stars:9,gain:2};
    update('film',{...venues[0],memory},2.4,2.4,false,eye,aim,1.5);
    assert.equal(lit(),9);
    assert.equal(slots.filter(({slot})=>slot.position.z>.34).length,2);
    for(const obj of [glove,wearable]){
      colors.add(obj.children[0].material.color.getHex());
      const shown=obj.children.filter(m=>m.visible&&m.name);
      assert.ok(shown.length&&shown.every(m=>m.name===finish));
    }
    update('walk',null,7,7,false,eye,aim,1.5);
    assert.equal(lit(),2);
    assert.equal(s.finish,'classic');
  }
  assert.equal(colors.size,7);
});

test('twelve venues and two piers are visible on the atlas, the walking goal follows the local quest',()=>{
  const s=freshCircuit();
  assert.equal(allVenues.length,12);
  assert.equal(new Set(allVenues.map(v=>v.opponent.opponentName)).size,12);
  assert.ok(!atlas(s).includes('undefined'));
  for(const v of terraces){
    s.spot=gate(v);
    assert.equal(radarZone(s.spot),v.x);
    assert.equal(localGoal(s),v);
    assert.ok(!radar(s).includes('NaN'));
    for(const q of outposts.filter(x=>x.district===v.district)){
      s.spot=gate(q);
      assert.equal(localGoal(s),q.site);
      s.discoveries.push(q.site.id);
      assert.equal(localGoal(s),q);
      settle(s,ticket(s,q),'player');
    }
    assert.equal(localGoal(s).kind,'station');
  }
});
