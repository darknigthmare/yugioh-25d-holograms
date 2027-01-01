import test from 'node:test';
import assert from 'node:assert/strict';
import {soulSites,legacySoulSites,nativeRidingSites,encounterId,cityEntry,playableDecks,venueDecks,
  freshCircuit,canPlay,circuitRevision} from '../src/content/StarCircuit.js';
import {freshSoulCards,reconcileSoulCards} from '../src/content/SoulCards.js';
import {getMission} from '../src/content/SoloCampaign.js';
import {replayRevision} from '../src/core/native/NativeDuelReplay.js';

test('new Toon encounters retain the exact V46 opponents for old saves and recognize both rescue ledgers',()=>{
  const rows=[];
  for(let i=0;i<3;i++){
    const old=legacySoulSites[i],next=soulSites[i];
    const oldId=encounterId(old,'tribute-investment'),newId=encounterId(next,'tribute-investment');
    assert.notEqual(newId,oldId);assert.equal(cityEntry(oldId).venue,old);
    assert.equal(cityEntry(newId).venue,next);
    assert.deepEqual(cityEntry(oldId).opponentDeck,getMission(old.id).opponentDeck);
    assert.deepEqual(playableDecks(oldId).opponent.mainDeck.map(c=>Number(c.id)),getMission(old.id).opponentDeck.map(Number));
    assert.notDeepEqual(cityEntry(newId).opponentDeck,cityEntry(oldId).opponentDeck);
    assert.equal(playableDecks(newId).opponent.mainDeck.length,40);
    rows.push({id:i%2?oldId:newId,resultId:'migration-'+i,stake:0,winner:'player'});
  }
  assert.equal(reconcileSoulCards(freshSoulCards(),rows).rescued.length,3);
  assert.equal(reconcileSoulCards(freshSoulCards(),[{...rows[0],id:rows[0].id.replace('toon-v47','invented')}]).rescued.length,0);
});

test('both Riding sites lend verified Speed Spell Decks without unlocking or changing the personal Deck',()=>{
  const state=freshCircuit(),before=JSON.stringify(state);
  for(const site of nativeRidingSites){
    const loans=venueDecks(state,site);assert.deepEqual(loans.map(x=>x[0]),['synchronization','riding-overdrive','riding-recovery','riding-impact']);
    const cards=new Set();
    for(const [choice] of loans){
      const id=encounterId(site,choice),entry=cityEntry(id),decks=playableDecks(id);
      assert.equal(entry.venue.riding.version,site.riding.version);
      assert.ok(decks.player.mainDeck.some(c=>c.simulatorId&&c.printedPasscode===null));
      assert.deepEqual(entry.playerDeck.map(Number),decks.player.mainDeck.map(c=>Number(c.id)));
      assert.deepEqual(entry.opponentDeck.map(Number),decks.opponent.mainDeck.map(c=>Number(c.id)));
      assert.equal(canPlay(state,entry,{id,stake:0,round:0,revision:circuitRevision(state),resultId:'riding-check'}),true);
      assert.equal(entry.choice,choice);
      for(const c of decks.player.mainDeck)if(c.simulatorId)cards.add(c.simulatorId);
    }
    assert.equal(cards.size,21);
    assert.equal(cityEntry(encounterId(site,'rank-four')),undefined);
  }
  assert.equal(JSON.stringify(state),before);
});

test('the replay profile preserves existing TCG revisions and distinguishes anime formats',()=>{
  const sources={scripts:{commit:'scripts'},database:{commit:'database'}};
  assert.equal(replayRevision({manifest:{sources}}),'ocgcore-38d04c9f/tcg-mr5-1/scripts/database');
  assert.notEqual(replayRevision({manifest:{sources},replayProfile:'riding-anime-1'}),replayRevision({manifest:{sources},replayProfile:'riding-anime-2'}));
});
