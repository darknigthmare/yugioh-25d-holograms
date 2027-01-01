import assert from 'node:assert/strict';
import { plans } from './audit-star-signatures.mjs';
import { seeds } from './audit-star-rematches.mjs';
import { duelHarness } from './star-duel-audit-harness.mjs';
import { freshCircuit,airSites,unlocked,ceremonyArchive } from '../src/content/StarCircuit.js';
import { flights } from '../src/content/StarFlight.js';

// The three opponents keep the Decks and shuffles used in the city
// rematch fixtures. Play six full paths with the saved orders of play.
const {playRound}=await duelHarness(airSites);
const rows=[];
for(const [j,plan] of plans.entries()){
  let state=freshCircuit();
  for(const [i,v] of airSites.entries()){
    assert.equal(flights(state).size,i);
    assert.deepEqual(airSites.filter(q=>unlocked(state,q)),airSites.slice(0,i+1));
    const {row,next}=await playRound(state,v,[...plan,seeds[v.index][j]]);
    assert.equal(row.id,v.flight.key+plan[0]);
    assert.equal(row.winner,'player');
    assert.equal(row.opponentLP,0);
    assert.equal(flights(next).size,i+1);
    assert.equal(next.stars,2);
    assert.equal(next.fragments.length,0);
    assert.equal(next.history.length,i+1);
    assert.equal(row.first,i===0?'player':'opponent');
    assert.equal(ceremonyArchive(next)[0].venue,v);
    assert.ok(row.replayed>0);
    rows.push(row);
    state=next;
  }
}
assert.equal(new Set(rows.map(r=>r.id)).size,18);
console.log(JSON.stringify({engine:'ocgcore-wasm',rounds:rows.length,
  totalTurns:rows.reduce((n,r)=>n+r.turns,0),restoredSteps:rows.reduce((n,r)=>n+r.replayed,0),rows},null,2));
