import test from 'node:test';
import assert from 'node:assert/strict';
import { allLoadouts,locatorSites,gate,canPlay,circuitRevision,encounterId,settle,ceremonyArchive,readCircuit,
  freshCircuit,encodeCircuit,cityEntry,unlocked,allVenues,airSites,beaten,aquariumSite,playableDecks,valleyVenues } from '../src/content/StarCircuit.js';
import { locatorRecord,remainingLocations } from '../src/content/StarLocator.js';
import { planJourney } from '../src/content/StarJourney.js';
import { projection } from '../src/ui/StarLocatorVisit.js';
import { encounterCards } from '../src/ui/CampaignEncounter.js';

const ticket=(state,i,deck='rank-four')=>({
  id:encounterId(locatorSites[i],deck),resultId:'loc-'+state.history.length,stake:0,round:state.history.length,
  revision:circuitRevision(state)
});
const win=(state,i)=>assert.ok(settle(state,ticket(state,i),'player'));
const record=state=>locatorRecord(state);
const restored=state=>readCircuit(encodeCircuit(state));
const available=state=>locatorSites.filter(v=>unlocked(state,v)).map(v=>v.locator.index);
const permutations=items=>items.length?items.flatMap(t=>permutations(items.filter(q=>q!==t)).map(rest=>[t,...rest])):[[]];

test('the 24 orders between the clock and the air terminal all lead to one title',()=>{
  const keys=new Set();
  for(const order of permutations([1,2,3,4])){
    let state=freshCircuit();
    const route=[0,...order,5,6,7];
    for(const [j,i] of route.entries()){
      const v=locatorSites[i];
      const next=j>0&&j<5?route.slice(j,5).sort():[i];
      assert.deepEqual(available(state),next);
      const n=record(state).pieces.length;
      assert.equal(n,Math.min(6,j+1));
      const svg=projection(record(state));
      assert.equal((svg.match(/<clipPath/g)||[]).length,n);
      assert.equal(svg.includes('GARE AÉRIENNE'),n===6);
      for(const [deck] of allLoadouts){
        const permit=ticket(state,i,deck),entry=cityEntry(permit.id);
        keys.add(entry.id);
        assert.equal(entry.venue,v);
        assert.ok(canPlay(state,entry,permit));
        assert.ok(!canPlay(state,entry,{...permit,stake:1}));
        const intro=encounterCards(entry.id);
        assert.ok(intro.player&&intro.opponent);
        assert.equal(intro.first,entry.firstPlayerId);
      }
      state.spot=gate(v);
      win(state,i);
      assert.ok(!settle(state,ticket(state,i),'player'));
      assert.deepEqual(restored(state),state);
      state=restored(state);
      assert.deepEqual(ceremonyArchive(state)[0].locator,record(state));
      assert.equal(state.stars,2);
      assert.equal(state.champion,false);
      assert.equal(state.fragments.length,0);
    }
    assert.deepEqual(available(state),[]);
    assert.equal(record(state).knockout,3);
    assert.ok([...allVenues,...airSites].every(v=>!beaten(state,v)));
    assert.deepEqual(ceremonyArchive(state).map(m=>m.locator.pieces.length),[6,6,6,6,5,4,3,2]);
  }
  assert.equal(keys.size,48);
});

test('one ante, elimination, re-entry and the knockout checkpoint survive transfer',()=>{
  const state=freshCircuit();
  const lose=i=>assert.ok(settle(state,ticket(state,i),'opponent'));
  const tie=i=>assert.ok(settle(state,ticket(state,i),'draw'));
  win(state,0);win(state,2);win(state,4);
  const old=ticket(state,3);
  lose(3);
  assert.deepEqual(record(state).pieces,[0,1,3]);
  assert.deepEqual(available(state),[1,3,4]);
  assert.equal(settle(state,old,'player'),null);
  tie(4);
  assert.deepEqual(record(state).pieces,[0,1,3]);
  lose(4);lose(4);lose(0);
  assert.deepEqual(available(state),[0]);
  assert.deepEqual(record(restored(state)),{pieces:[],eliminations:1,knockout:0});
  assert.equal(settle(state,ticket(state,1),'player'),null);
  tie(0);
  assert.deepEqual(record(restored(state)),{pieces:[0],eliminations:1,knockout:0});
  lose(0);
  for(const i of [0,2,3,1,4])win(state,i);
  for(const i of [5,6,7]){
    const before=record(state);
    tie(i);
    lose(i);
    assert.deepEqual(record(restored(state)),before);
    assert.deepEqual(available(state),[i]);
    win(state,i);
  }
  assert.equal(record(restored(state)).eliminations,2);
  assert.equal(state.restarts,0);
  assert.equal(state.stars,2);
  assert.deepEqual(ceremonyArchive(state).at(-3).locator.pieces,[0,1,3,5]);
});

test('replaying invalid orders, double stakes and early access is rejected on import',()=>{
  const state=freshCircuit();
  for(const i of [0,4,2,1,3,5,6,7])win(state,i);
  for(const [row,index] of [[0,1],[1,0],[4,5],[5,7],[6,5],[7,6]]){
    const forged=structuredClone(state);
    forged.history[row].id=ticket(state,index).id;
    assert.equal(restored(forged),null);
  }
  const forgery=structuredClone(state);
  forgery.history[5].stake=2;
  assert.equal(restored(forgery),null);
  const adopted=JSON.parse(encodeCircuit(freshCircuit()));
  adopted.locator={pieces:[0,1,2,3,4,5],knockout:3};
  assert.deepEqual(available(readCircuit(JSON.stringify(adopted))),[0]);
});

test('all eight venues keep a valid city position and a pedestrian route to every other spot',()=>{
  const state=freshCircuit();
  for(const v of locatorSites){
    state.spot=gate(v);
    assert.deepEqual(restored(state),state);
    for(const to of [...allVenues,...locatorSites]){
      for(const mode of ['foot','train','sea']){
        const route=planJourney(state,to,mode);
        assert.ok(route,v.title+' → '+to.title);
        assert.deepEqual(route.end,gate(to));
      }
    }
  }
});
test('only four location cards unlock the aquarium stake, independently of the glove and collection',()=>{
  let orders=0;
  const entry=cityEntry(encounterId(aquariumSite,'three-dragons'));
  assert.equal(entry.aiDifficulty,'hard');
  assert.equal(entry.firstPlayerId,'opponent');
  const deck=playableDecks(entry.id).opponent;
  assert.deepEqual(deck,playableDecks(encounterId(valleyVenues[1],entry.deck)).opponent);
  assert.equal(deck.mainDeck.filter(c=>c.id==='22702055').length,3);
  assert.equal(encounterCards(entry.id).opponent.id,'22702055');
  for(const first of [1,2,3,4])for(const second of [1,2,3,4]){
    if(first===second)continue;
    orders++;
    const s=freshCircuit(),challenge=state=>({...ticket(state,0,entry.deck),id:entry.id});
    for(const i of [0,first,second]){
      assert.equal(unlocked(s,aquariumSite),false);
      assert.equal(settle(s,challenge(s),'player'),null);
      win(s,i);
    }
    const before=record(s);
    assert.deepEqual(remainingLocations(before).map(q=>q.index),available(s));
    assert.deepEqual(before.pieces,[0,1,1+first,1+second]);
    const loan=challenge(s);
    assert.ok(unlocked(s,aquariumSite)&&canPlay(s,entry,loan));
    assert.equal(canPlay(s,entry,{...loan,stake:1}),false);
    assert.equal(canPlay(s,entry,{...loan,stake:2}),false);
    const ordinary=restored(s);
    win(ordinary,available(ordinary)[0]);
    assert.ok(!unlocked(ordinary,aquariumSite));
    assert.equal(settle(ordinary,loan,'player'),null);
    assert.ok(settle(s,loan,'draw'));
    assert.deepEqual(record(restored(s)),before);
    assert.ok(!canPlay(s,entry,loan));
    const winState=restored(s),loss=restored(s);
    assert.match(settle(loss,challenge(loss),'opponent'),/Deux cartes perdues/);
    assert.deepEqual(record(restored(loss)).pieces,[0,1]);
    assert.deepEqual(available(loss),[1,2,3,4]);
    assert.equal(unlocked(loss,aquariumSite),false);
    for(const i of [second,first])win(loss,i);
    assert.ok(unlocked(loss,aquariumSite));
    for(const state of [winState,loss]){
      assert.ok(settle(state,challenge(state),'player'));
      const r=record(restored(state));
      assert.deepEqual(r.pieces.toSorted(),[0,1,2,3,4,5]);
      assert.deepEqual(available(state),[5]);
      assert.equal(unlocked(state,aquariumSite),false);
      assert.equal(remainingLocations(r).length,0);
      assert.equal((projection(r,2).match(/locator-fresh/g)||[]).length,2);
      assert.equal(state.stars,2);
      assert.equal(state.deck,'tribute-investment');
      assert.deepEqual(state.seals,[]);
      assert.deepEqual(state.fragments,[]);
      assert.ok(!beaten(state,valleyVenues[1])&&!beaten(state,allVenues[2]));
      assert.deepEqual(ceremonyArchive(state)[0].locator,r);
      for(const i of [5,6,7])win(state,i);
      assert.equal(record(restored(state)).knockout,3);
    }
    const forged=structuredClone(winState);
    forged.history.splice(2,1);
    assert.equal(restored(forged),null);
  }
  assert.equal(orders,12);
});
