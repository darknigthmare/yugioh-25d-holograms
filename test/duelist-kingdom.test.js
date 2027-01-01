import test from 'node:test';
import assert from 'node:assert/strict';
import {kingdomRecord,kingdomStakes} from '../src/content/DuelistKingdom.js';
import {freshCircuit,unlocked,kingdomSites,cityEntry,canPlay,circuitRevision,encounterId,settle,
  readCircuit,encodeCircuit,validStake,ceremonyArchive,playableDecks,venues,beaten} from '../src/content/StarCircuit.js';
import {freshSoulCards,reconcileSoulCards} from '../src/content/SoulCards.js';
import {locatorRecord} from '../src/content/StarLocator.js';
import {kingdomProfiles} from '../src/content/KingdomProfiles.js';
import {kingdomCards} from '../src/content/KingdomCards.js';

const ticket=(state,i,stake)=>({id:encounterId(kingdomSites[i],'three-dragons'),stake,
  resultId:'kingdom-test-'+state.history.length,round:state.history.length,revision:circuitRevision(state)});
const rescue=state=>reconcileSoulCards(freshSoulCards(),state.history).rescued;
function play(state,i,stake,winner='player'){
  const t=ticket(state,i,stake),entry=cityEntry(t.id);
  assert.ok(canPlay(state,entry,t));
  assert.ok(settle(state,t,winner));
  assert.equal(settle(state,t,winner),null);
  assert.deepEqual(readCircuit(encodeCircuit(state)),state);
  return kingdomRecord(state);
}
const qualify=state=>{
  assert.equal(play(state,0,2).stars,4);
  assert.equal(play(state,1,2).stars,6);
  assert.equal(play(state,2,4).stars,10);
};

test('a fresh Kingdom glove is independent of the city and the six Locators',()=>{
  const state=freshCircuit(),before=structuredClone(state);
  assert.deepEqual(kingdomStakes(kingdomRecord(state),kingdomSites[0].kingdom),[1,2]);
  assert.equal(play(state,0,2,'draw').stars,2);
  assert.equal(play(state,0,2,'opponent').stars,0);
  assert.equal(kingdomRecord(state).eliminations,1);
  assert.equal(play(state,1,1,'opponent').stars,1);
  assert.deepEqual(kingdomStakes(kingdomRecord(state),kingdomSites[1].kingdom),[1]);
  assert.equal(play(state,0,1).stars,2);
  qualify(state);
  for(const key of ['stars','fragments','champion','semi','spot','deck','restarts'])assert.deepEqual(state[key],before[key]);
  assert.deepEqual(locatorRecord(state),locatorRecord(before));
  assert.ok(venues.every(v=>!beaten(state,v)));
  const record=ceremonyArchive(state)[0];
  assert.equal(record.kingdom.stars,10);assert.equal(record.stars,2);
});

test('both castle losses disqualify, a draw retains the round and the Pegasus challenge can be retried',()=>{
  for(const defeated of [3,4]){
    const state=freshCircuit();qualify(state);
    assert.deepEqual(kingdomSites.filter(v=>unlocked(state,v)),[kingdomSites[3]]);
    assert.equal(play(state,3,0,'draw').round,0);
    if(defeated===4)assert.equal(play(state,3,0).round,1);
    const eliminated=play(state,defeated,0,'opponent');
    assert.equal(eliminated.stars,0);assert.equal(eliminated.round,0);
    assert.equal(unlocked(state,kingdomSites[3]),false);
    assert.deepEqual(rescue(state),[]);
  }
  const state=freshCircuit();qualify(state);play(state,3,0);play(state,4,0);
  assert.equal(play(state,5,0,'opponent').round,2);
  assert.deepEqual(rescue(state),[]);
  const final=play(state,5,0);
  assert.equal(final.victory,state.history.at(-1).resultId);
  assert.deepEqual(rescue(state),['solomon','mokuba','kaiba']);
  assert.ok(kingdomSites.every(v=>!unlocked(state,v)));
  assert.deepEqual(rescue({history:state.history.slice(-1)}),[]);
  assert.deepEqual(rescue({history:state.history.map(row=>({...row,resultId:'duplicate'}))}),[]);
});

test('stakes, order and the actual number of stars are checked again on import',()=>{
  const state=freshCircuit();
  for(const [index,stake] of [[0,0],[0,3],[0,-1],[0,1.2],[0,6],[3,0],[5,0]]){
    const t=ticket(state,index,stake);
    assert.equal(canPlay(state,cityEntry(t.id),t),false);
  }
  assert.equal(validStake(cityEntry(ticket(state,0,5).id),5),true);
  assert.equal(validStake(cityEntry(ticket(state,0,6).id),6),false);
  play(state,0,2);play(state,1,1);
  assert.equal(kingdomRecord(state).stars,5);
  assert.equal(play(state,2,5).stars,10);
  play(state,3,0);play(state,4,0);play(state,5,0);
  const copies=Array.from({length:5},()=>JSON.parse(encodeCircuit(state)));
  copies[0].history[2].stake=6;
  copies[1].history.splice(3,1);
  copies[2].history[0].resultId=copies[2].history[1].resultId;
  copies[3].history[4].stake=1;
  copies[4].history[5].id='kingdom-v1-pegasus-unknown';
  for(const copy of copies)assert.equal(readCircuit(JSON.stringify(copy)),null);
});

test('the two adapted character Decks report later support separately and share no mutable card objects',()=>{
  for(const [id,index] of [['mai',3],['joey',4]]){
    const profile=kingdomProfiles[id],key=ticket(freshCircuit(),index,0).id;
    const one=playableDecks(key).opponent,other=playableDecks(key).opponent;
    assert.equal(one.mainDeck.length,40);
    assert.equal(one.mainDeck[0]===other.mainDeck[0],false);
    assert.equal(profile.battleCity.length,id==='mai'?7:1);
    assert.deepEqual(new Set([...one.mainDeck,...one.extraDeck].map(c=>c.id)),new Set([...profile.kingdom,...profile.battleCity]));
  }
  assert.equal(Object.keys(kingdomCards).length,25);
  for(const card of Object.values(kingdomCards)){
    assert.equal(card.image_url,'/cards/reference/'+card.id+'.jpg');
    assert.equal(card.image_url_cropped,'/cards/cropped/'+card.id+'.jpg');
  }
});
