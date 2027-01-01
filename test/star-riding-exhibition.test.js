import test from 'node:test';
import assert from 'node:assert/strict';
import { ridingSite,allLoadouts,cityEntry,encounterId,freshCircuit,circuitRevision,
  canPlay,settle,encodeCircuit,readCircuit,beaten,venues } from '../src/content/StarCircuit.js';
import { locatorRecord } from '../src/content/StarLocator.js';

test('all six Riding loans preserve both tournaments across results and imports',()=>{
  let state=freshCircuit();
  for(const [deck] of allLoadouts)for(const winner of ['player','opponent','draw']){
    const before={stars:state.stars,fragments:[...state.fragments],semi:state.semi,champion:state.champion,
      location:locatorRecord(state).pieces,deck:state.deck};
    const permit={id:encounterId(ridingSite,deck),resultId:'ride-'+state.history.length,stake:0,
      round:state.history.length,revision:circuitRevision(state)};
    const entry=cityEntry(permit.id);
    assert.equal(entry.venue,ridingSite);
    assert.equal(canPlay(state,entry,permit),true);
    assert.equal(canPlay(state,entry,{...permit,stake:1}),false);
    assert.ok(settle(state,permit,winner));
    assert.equal(settle(state,permit,winner),null);
    assert.deepEqual({stars:state.stars,fragments:state.fragments,semi:state.semi,champion:state.champion,
      location:locatorRecord(state).pieces,deck:state.deck},before);
    assert.equal(beaten(state,venues[6]),false);
    state=readCircuit(encodeCircuit(state));
    assert.ok(state);
  }
  assert.equal(state.history.length,18);
});
