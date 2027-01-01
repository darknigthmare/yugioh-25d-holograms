import assert from 'node:assert/strict';
import { plans } from './audit-star-signatures.mjs';
import { seeds } from './audit-star-rematches.mjs';
import { duelHarness } from './star-duel-audit-harness.mjs';
import { freshCircuit,ridingSite,unlocked,ceremonyArchive,readCircuit,encodeCircuit,allVenues,beaten,gate } from '../src/content/StarCircuit.js';

// Reuse fixed native shuffles from the semifinal host. Each fixture must
// finish on its first attempt, after export, transfer and native resumption.
const {playRound}=await duelHarness([ridingSite]);
const rows=[];
for(const [i,plan] of plans.entries()){
  const state=freshCircuit();state.spot=gate(ridingSite);const before=structuredClone(state);
  assert.equal(unlocked(state,ridingSite),true);
  const {row,next}=await playRound(state,ridingSite,[...plan,seeds[ridingSite.index][i]]);
  assert.equal(row.id,'riding-'+plan[0]);
  assert.equal(row.winner,'player');assert.equal(row.opponentLP,0);assert.equal(row.reason,'lp_zero');
  assert.ok(row.replayed>0);assert.ok(row.steps>row.replayed);
  assert.equal(next.stars,before.stars);assert.deepEqual(next.fragments,before.fragments);
  assert.equal(next.semi,before.semi);assert.equal(next.champion,before.champion);
  assert.deepEqual(next.spot,before.spot);
  assert.deepEqual(allVenues.map(v=>beaten(next,v)),allVenues.map(v=>beaten(before,v)));
  assert.equal(ceremonyArchive(next)[0].venue,ridingSite);
  assert.equal(ceremonyArchive(next)[0].gain,0);
  assert.deepEqual(readCircuit(encodeCircuit(next)),next);
  assert.deepEqual(state,before);
  rows.push(row);
}
assert.equal(new Set(rows.map(r=>r.id)).size,6);
console.log(JSON.stringify({engine:'ocgcore-wasm',format:'TCG',speedWorld:false,rounds:rows.length,
  totalTurns:rows.reduce((n,r)=>n+r.turns,0),restoredSteps:rows.reduce((n,r)=>n+r.replayed,0),rows},null,2));
