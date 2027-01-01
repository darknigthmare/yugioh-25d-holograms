import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {plans} from './audit-star-signatures.mjs';
import {seeds} from './audit-star-rematches.mjs';
import {duelHarness} from './star-duel-audit-harness.mjs';
import {freshCircuit,soulSites,readCircuit,encodeCircuit,allVenues,beaten} from '../src/content/StarCircuit.js';
import {freshSoulCards,reconcileSoulCards} from '../src/content/SoulCards.js';

const {playRound}=await duelHarness(soulSites);
let state=freshCircuit();const rows=[];
for(const [i,site] of soulSites.entries()){
 const before=structuredClone(state),progress=reconcileSoulCards(freshSoulCards(),state.history);
 assert.equal(progress.rescued.includes(site.soul.id),false);
 const {next,row}=await playRound(state,site,[...plans[i],seeds[[3,5,8][i]][i]]);
 assert.equal(row.winner,'player');assert.equal(row.reason,'lp_zero');assert.equal(row.opponentLP,0);
 for(const key of ['stars','fragments','champion','semi','deck'])assert.deepEqual(next[key],before[key]);
 assert.deepEqual(allVenues.map(v=>beaten(before,v)),allVenues.map(v=>beaten(next,v)));
 const freed=reconcileSoulCards(freshSoulCards(),next.history);assert.equal(freed.rescued.length,i+1);
 assert.equal(freed.rescued.includes(site.soul.id),true);
 assert.deepEqual(readCircuit(encodeCircuit(next)),next);
 state=next;rows.push(row);
}
assert.equal(reconcileSoulCards(freshSoulCards(),state.history).complete,true);
if(process.env.SOUL_CIRCUIT_OUTPUT)await writeFile(process.env.SOUL_CIRCUIT_OUTPUT,encodeCircuit(state));
console.log(JSON.stringify({engine:'ocgcore-wasm',rounds:rows.length,totalTurns:rows.reduce((n,r)=>n+r.turns,0),restoredSteps:rows.reduce((n,r)=>n+r.replayed,0),rescued:reconcileSoulCards(freshSoulCards(),state.history).rescued,rows},null,2));
