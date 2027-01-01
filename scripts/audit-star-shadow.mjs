import assert from 'node:assert/strict';
import {plans} from './audit-star-signatures.mjs';
import {seeds} from './audit-star-rematches.mjs';
import {duelHarness} from './star-duel-audit-harness.mjs';
import {freshCircuit,shadowSite,unlocked,ceremonyArchive,readCircuit,encodeCircuit,allVenues,beaten,gate} from '../src/content/StarCircuit.js';

const {playRound}=await duelHarness([shadowSite]);
const rows=[];
for(const [i,plan] of plans.entries()){
  const state=freshCircuit();state.spot=gate(shadowSite);const before=structuredClone(state);
  assert.equal(unlocked(state,shadowSite),true);
  const {row,next}=await playRound(state,shadowSite,[...plan,seeds[shadowSite.index][i]]);
  assert.equal(row.id,'shadow-'+plan[0]);
  assert.equal(row.winner,'player');assert.equal(row.opponentLP,0);assert.equal(row.reason,'lp_zero');
  assert.ok(row.replayed>0);assert.ok(row.steps>row.replayed);
  assert.equal(next.stars,before.stars);assert.deepEqual(next.fragments,before.fragments);
  assert.equal(next.semi,before.semi);assert.equal(next.champion,before.champion);
  assert.equal(next.deck,before.deck);assert.deepEqual(next.spot,before.spot);
  assert.deepEqual(allVenues.map(v=>beaten(next,v)),allVenues.map(v=>beaten(before,v)));
  assert.equal(ceremonyArchive(next)[0].venue,shadowSite);
  assert.equal(ceremonyArchive(next)[0].gain,0);
  assert.deepEqual(readCircuit(encodeCircuit(next)),next);
  assert.deepEqual(state,before);
  rows.push(row);
}
assert.equal(new Set(rows.map(r=>r.id)).size,6);
console.log(JSON.stringify({engine:'ocgcore-wasm',format:'TCG',rules:'strict',rounds:rows.length,
  totalTurns:rows.reduce((n,r)=>n+r.turns,0),restoredSteps:rows.reduce((n,r)=>n+r.replayed,0),rows},null,2));
