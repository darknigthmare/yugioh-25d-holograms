import assert from 'node:assert/strict';
import { plans } from './audit-star-signatures.mjs';
import { seeds } from './audit-star-rematches.mjs';
import { seeds as valleySeeds } from './audit-star-valley-duels.mjs';
import { duelHarness } from './star-duel-audit-harness.mjs';
import { freshCircuit,locatorSites,tournamentVenues,aquariumSite,unlocked,ceremonyArchive } from '../src/content/StarCircuit.js';
import { locatorRecord } from '../src/content/StarLocator.js';

// Each opponent keeps the fixed regression shuffle of the corresponding
// city fixture. These paths test qualification and transfers, not win rates.
const {playRound}=await duelHarness(tournamentVenues);
const routes=[[1,1,1,1],[1,1,2,1],[1,2,1,3,1],[1,2,3,1],[2,1,2,1,2],[2,1,2,2]];
const rows=[];
for(const [j,plan] of plans.entries()){
  let state=freshCircuit();
  const route=locatorSites.slice(1,5);
  if(j%2)route.reverse();
  route.push(...route.splice(0,Math.floor(j/2)));
  async function round(i,v){
    assert.equal(unlocked(state,v),true);
    assert.equal(locatorRecord(state).pieces.length,Math.min(i+1,6));
    const {row,next}=await playRound(state,v,[...plan,seeds[v.index][j]]);
    assert.equal(row.id,v.locator.key+plan[0]);
    assert.equal(row.winner,'player');
    assert.equal(row.opponentLP,0);
    assert.equal(locatorRecord(next).knockout,Math.max(0,i-4));
    assert.equal(next.stars,2);
    assert.equal(next.fragments.length,0);
    assert.equal(next.history.length,i+1);
    assert.equal(row.first,v.index%2?'opponent':'player');
    assert.deepEqual(ceremonyArchive(next)[0].locator,locatorRecord(next));
    assert.ok(row.replayed>0);
    rows.push({...row,draw:state.ascent?locatorRecord(state).draw:undefined});
    state=next;
  }
  for(const [i,v] of [locatorSites[0],...route,locatorSites[5]].entries()){
    if(i===3){
      assert.equal(unlocked(state,aquariumSite),true);
      const {row,next}=await playRound(structuredClone(state),aquariumSite,[...plan,valleySeeds[1][j]]);
      assert.equal(row.first,'opponent');
      assert.equal(row.winner,'player');
      assert.equal(row.opponentLP,0);
      assert.equal(row.field,'22702055');
      assert.ok(row.activations>0);
      assert.deepEqual([...locatorRecord(next).pieces].sort(),[0,1,2,3,4,5]);
      assert.equal(next.stars,2);
      assert.equal(next.fragments.length,0);
      assert.equal(next.history.length,4);
      assert.deepEqual(ceremonyArchive(next)[0].locator,locatorRecord(next));
      assert.ok(unlocked(next,locatorSites[5]));
      assert.ok(!unlocked(next,aquariumSite));
      rows.push(row);
    }
    await round(i,v);
  }
  const afterQuarter=state;
  const pairs=new Set();
  for(const ascent of [null,...routes]){
    state=structuredClone(afterQuarter);
    if(ascent){
      state.ascent=ascent;
      pairs.add(locatorRecord(state).draw.join());
    }
    for(let i=6;i<8;i++){
      const venues=tournamentVenues.filter(v=>unlocked(state,v));
      assert.equal(venues.length,1);
      assert.equal(venues[0].locator.index,i);
      await round(i,venues[0]);
    }
    assert.ok(!tournamentVenues.some(v=>unlocked(state,v)));
  }
  assert.equal(pairs.size,6);
}
const unique=new Set(rows.map(r=>r.id)).size;
assert.equal(unique,tournamentVenues.length*plans.length);
console.log(JSON.stringify({engine:'ocgcore-wasm',rounds:rows.length,unique,
  totalTurns:rows.reduce((n,r)=>n+r.turns,0),restoredSteps:rows.reduce((n,r)=>n+r.replayed,0),rows},null,2));
