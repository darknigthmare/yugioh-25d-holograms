import assert from 'node:assert/strict';
import { plans } from './audit-star-signatures.mjs';
import { duelHarness } from './star-duel-audit-harness.mjs';
import { freshCircuit, cityEntry, outposts, changePassage, gate, unlocked } from '../src/content/StarCircuit.js';
import { finals, seriesProgress } from '../src/content/StraitFinals.js';

// The lists use the same fixed shuffles and opening as audit-star-rematches.
// These are reproducible routes through the story, not sampled win rates.
// Each Deck gets a separate notebook with one first leg and one return.
const draws={
  'ritual-balance':[131393,131071,131071,131393,131393,174164],
  'adaptive-finale':[141082,131096,131096,141082,141082,141082],
  'link-exchange':[131071,131096,131096,131071,131071,131071],
  'pendulum-window':[131071,134607,134607,131071,131071,368383]
};
const pilot=outposts[0];
const sites=finals.map(h=>cityEntry(h.key+plans[0][0]).venue);
const {playRound}=await duelHarness([pilot,...sites]);
const prologue=freshCircuit();
prologue.spot=gate(pilot);
prologue.discoveries.push(pilot.site.id);
const opening=await playRound(prologue,pilot,[...plans[0],131071]);
const rows=[];
for(const [branch,signal] of [['amber','lamp'],['tide','lanterns']]){
  const base=structuredClone(opening.next);
  for(const step of ['accept',branch,'finish'])assert.ok(changePassage(base,step,{first:true,manifest:true}));
  for(const [j,plan] of plans.entries()){
    let state=structuredClone(base);
    for(const venue of sites.filter(v=>v.heat.signal===signal)){
      const {heat}=venue;
      assert.equal(seriesProgress(state).next,heat);
      assert.deepEqual(sites.filter(v=>unlocked(state,v)),sites.filter(v=>v.heat.signal===signal&&v.heat.leg<=heat.leg));
      const {next,row}=await playRound(state,venue,[...plan,draws[heat.list][j]]);
      assert.equal(seriesProgress(next).tally,heat.leg);
      assert.equal(seriesProgress(next).souvenir,heat.leg===1?null:heat.souvenir);
      assert.equal(next.history.length,1+heat.leg);
      assert.equal(row.first,heat.firstPlayerId);
      assert.equal(row.id,heat.key+plan[0]);
      assert.equal(row.winner,'player');
      assert.equal(row.opponentLP,0);
      assert.ok(row.replayed>0);
      rows.push(row);
      state=next;
    }
  }
}
assert.equal(new Set(rows.map(r=>r.id)).size,24);
console.log(JSON.stringify({engine:'ocgcore-wasm',opening:opening.row,rounds:rows.length,
  totalTurns:rows.reduce((n,r)=>n+r.turns,0),restoredSteps:rows.reduce((n,r)=>n+r.replayed,0),rows},null,2));
