import test from 'node:test';
import assert from 'node:assert/strict';
import { auditStarValleyDuels } from '../scripts/audit-star-valley-duels.mjs';
import { allLoadouts, allVenues, beaten, canPlay, ceremonyArchive, circuitRevision, cityEntry, dawnAvailable,
  duelSites, freshCircuit, gate, readCircuit, unlocked, valleyVenues, venueDecks } from '../src/content/StarCircuit.js';
import { degrees, valleys } from '../src/content/StarValley.js';

test('each invitation needs the three seals from that basin, accepts only free Duels and unlocks rematches locally',()=>{
  assert.deepEqual(duelSites,[...allVenues,...valleyVenues]);
  assert.equal(duelSites.length,18);
  for(const [i,v] of valleyVenues.entries()){
    assert.equal(v.index,12+i);
    assert.equal(v.valley,valleys[i]);
    assert.deepEqual(gate(v),v.valley.stand);
    assert.equal(v.opponent.opponentName,allVenues[v.host].opponent.opponentName);
    const state=freshCircuit();
    const ticket={stake:0,round:0,resultId:'invitation',revision:circuitRevision(state)};
    const entry=cityEntry('city-'+v.index+'-tribute-investment');
    for(let mask=0;mask<8;mask++){
      state.seals=degrees.filter(id=>!v.valley.steps.includes(id)||mask&(1<<v.valley.steps.indexOf(id)));
      assert.equal(unlocked(state,v),mask===7);
      assert.equal(canPlay(state,entry,ticket),mask===7);
    }
    state.seals=[...v.valley.steps];
    assert.deepEqual(valleyVenues.filter(place=>unlocked(state,place)),[v]);
    assert.equal(canPlay(state,entry,ticket),true);
    for(const stake of [-1,1,2])assert.equal(canPlay(state,entry,{...ticket,stake}),false);
    for(const [j,[deck]] of allLoadouts.entries()){
      const match=cityEntry('city-'+v.index+'-'+deck);
      assert.equal(match.venue,v);
      assert.equal(canPlay(state,match,ticket),j<3);
    }
  }
});

test('six strict Valley Duels and all six rematch signatures survive transfers without advancing the championship',async t=>{
  const {engine,rows,decks,circuit,totals}=await auditStarValleyDuels();
  assert.equal(engine,'ocgcore-wasm');
  assert.equal(rows.length,12);
  assert.equal(totals.ceremonies,12);
  assert.equal(totals.duels,12);
  assert.deepEqual(decks.map(d=>d.field),valleys.map(v=>v.id));
  assert.equal(new Set(decks.map(d=>d.opponent)).size,6);
  assert.ok(decks.every(d=>d.checked.length===6&&d.cards.length===40));
  for(const row of rows){
    assert.equal(row.winner,'player');
    assert.equal(row.reason,'lp_zero');
    assert.ok(row.replayed>0&&row.steps>row.replayed);
    assert.ok(row.playerLP>0);
    assert.equal(row.stars,2);
    assert.ok(row.activations>0);
    assert.ok(row.cards.includes(Number(row.field)));
    assert.ok(row.cards.includes(row.target));
  }
  assert.deepEqual(rows.slice(0,6).map(r=>r.field),valleys.map(v=>v.id));
  assert.deepEqual(rows.filter(r=>r.rematch).map(r=>r.type).sort(),['fusion','link','ritual','synchro','tribute','xyz']);
  const state=readCircuit(JSON.stringify(circuit));
  assert.equal(state.history.length,12);
  assert.equal(state.stars,2);
  assert.equal(state.semi,false);
  assert.equal(state.champion,false);
  assert.equal(dawnAvailable(state),false);
  assert.deepEqual(state.fragments,[]);
  assert.deepEqual(state.discoveries,[]);
  assert.deepEqual(state.seals,degrees);
  assert.ok(allVenues.every(v=>!beaten(state,v)));
  assert.ok(valleyVenues.every(v=>beaten(state,v)&&venueDecks(state,v).length===6));
  const films=ceremonyArchive(state);
  assert.equal(films.length,12);
  assert.ok(films.every(f=>f.gain===0&&f.stars===2));
  t.diagnostic(rows.reduce((n,r)=>n+r.steps,0)+' native responses, '+rows.reduce((n,r)=>n+r.replayed,0)+' restored');

  await t.test('a loaded notebook cannot retain a Duel without its seals, or a rematch without its local first win',()=>{
    for(const id of degrees){
      assert.equal(readCircuit(JSON.stringify({...circuit,seals:degrees.filter(s=>s!==id)})),null);
    }
    for(const [i,v] of valleyVenues.entries()){
      const rematch=state.history[6+i];
      if(!['synchronization','link-exchange','rank-four'].includes(cityEntry(rematch.id).deck))continue;
      assert.equal(cityEntry(rematch.id).venue,v);
      // A different local win unlocks the Deck selector, but not this
      // particular rematch. Drop finishes to isolate the venue requirement.
      const legacy=state.history.slice(0,6).map(({id,stake,resultId,winner})=>({id,stake,resultId,winner}));
      const valid={...circuit,history:[...legacy,rematch],finish:rematch.finish};
      assert.ok(readCircuit(JSON.stringify(valid)));
      valid.history.splice(i,1);
      assert.equal(readCircuit(JSON.stringify(valid)),null);
    }
  });
});
