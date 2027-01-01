import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { itinerary } from '../src/content/StarTrails.js';
import { plans } from './audit-star-signatures.mjs';
import { auditStarValleyDuels } from './audit-star-valley-duels.mjs';
import { ceremonies, duelHarness } from './star-duel-audit-harness.mjs';
import { allLoadouts, allVenues, beaten, canPlay, circuitRevision, cityEntry, dawnAvailable, duelSites,
  encodeCircuit, freshCircuit, hasFinish, readCircuit, unlocked, valleyVenues, venueDecks } from '../src/content/StarCircuit.js';

// These are regression fixtures, not a win-rate estimate. The player starts
// with the standard signature opening. Every remaining card on both sides
// follows the normal client shuffle using the seed for that venue and Deck.
// During fixture development, 379 exploratory runs found 72 wins, 81 losses
// and 226 interrupted openings. Two Link runs needed extra candidate seeds
// after 26 failed openings or losses. Those seeds were chosen for weak
// opposing starts. The audit never retries a failed Duel.
export const seeds=[
  [131071,131071,131071,131071,131071,131071],
  [141083,131071,131096,131107,141083,141085],
  [131071,131071,131071,131071,131071,131071],
  [131071,131071,131071,131071,131071,131101],
  [131101,131071,131071,131096,131101,131101],
  [131393,131071,131071,131393,131393,174164],
  [131096,131096,131096,131096,131096,134283],
  [141082,131096,131096,141082,141082,141082],
  [131071,131071,131071,131071,131071,131071],
  [131131,131131,131131,141084,131131,141084],
  [131071,131096,131096,131071,131071,131071],
  [131071,134607,134607,131071,131071,368383]
];

const ids=venues=>venues.flatMap(v=>allLoadouts.map(([deck])=>'city-'+v.index+'-'+deck));

// Probe the production gate independently of the available menu choices.
// This also disallows an ineligible Deck on a previously unlocked site.
export function availableTickets(state){
  const revision=circuitRevision(state),round=state.history.length;
  const active=[];
  for(const id of ids(duelSites)){
    const entry=cityEntry(id);
    const allowed=unlocked(state,entry.venue)&&venueDecks(state,entry.venue).some(([deck])=>deck===entry.deck);
    const stakes=[0,1,2].filter(stake=>canPlay(state,entry,{round,revision,stake,resultId:'check-'+round}));
    const paid=entry.venue.index<6&&!state.semi;
    assert.deepEqual(stakes,!allowed?[]:paid?[1,2].filter(n=>n<=state.stars):[0],id);
    if(stakes.length)active.push(id);
  }
  return active;
}

// Replay the historical prefixes without adding results. In this fixed
// season, each district souvenir is collected just before its first Duel
// and the whole Valley course is completed before the first invitation.
export function checkUnlocks(state){
  const timeline=[],prefix=freshCircuit();
  for(let n=0;n<=state.history.length;n++){
    const row=state.history[n];
    const site=cityEntry(row?.id)?.venue.site;
    if(site&&!prefix.discoveries.includes(site.id)){
      assert.ok(state.discoveries.includes(site.id));
      prefix.discoveries.push(site.id);
    }
    if(n===15)prefix.seals=state.seals;
    const saved=readCircuit(encodeCircuit(prefix));
    assert.ok(saved);
    const open=availableTickets(saved);
    if(row){
      assert.ok(open.includes(row.id),row.id);
      assert.ok(canPlay(saved,cityEntry(row.id),{...row,round:n,revision:circuitRevision(saved)}));
      prefix.history.push(row);
      prefix.finish=row.finish;
    }
    timeline.push(open.length);
  }
  return timeline;
}

// Check the suspended-Duel path at all sites with the actual ledger.
// Refuse a partial Valley run or a notebook without the preceding season.
export function checkSeason(prior){
  const state=readCircuit(JSON.stringify(prior?.circuit));
  assert.ok(state?.champion&&state.dawn&&state.sluice&&dawnAvailable(state));
  assert.equal(prior.engine,'ocgcore-wasm');
  assert.equal(state.history.length,51);
  assert.equal(prior.totals.duels,51);
  assert.equal(prior.totals.ceremonies,51);
  assert.ok(state.history.every(r=>r.winner==='player'&&r.signature===1));
  assert.ok(allLoadouts.every(([id])=>hasFinish(state,id)));
  assert.deepEqual(prior.rows.map(r=>r.id).sort(),ids(valleyVenues).sort());
  assert.deepEqual(prior.rows.map(r=>r.id),state.history.slice(15).map(r=>r.id));
  for(const row of prior.rows){
    assert.equal(row.winner,'player');
    assert.equal(row.reason,'lp_zero');
    assert.ok(row.replayed>0&&row.steps>row.replayed);
    assert.ok(row.activations>0);
    assert.equal(row.field,cityEntry(row.id).venue.valley.id);
  }
  for(const v of duelSites){
    assert.ok(beaten(state,v)&&unlocked(state,v));
    assert.deepEqual(venueDecks(state,v),allLoadouts);
  }
  assert.deepEqual(availableTickets(state),ids(duelSites));
  return state;
}

export async function auditStarRematches(prior){
  if(!prior){
    const {auditStarSeason}=await import('./audit-star-season.mjs');
    prior=await auditStarValleyDuels(await auditStarSeason(),true);
  }
  let state=checkSeason(prior);
  const {playRound}=await duelHarness(allVenues);
  const rows=[];
  for(const [i,venue] of allVenues.entries()){
    for(const [j,plan] of plans.entries()){
      const {next,row}=await playRound(state,venue,[...plan,seeds[i][j]]);
      assert.equal(row.winner,'player');
      assert.equal(row.reason,'lp_zero');
      assert.equal(row.opponentLP,0);
      assert.ok(row.playerLP>0&&row.replayed>0&&row.steps>row.replayed);
      assert.ok(row.cards.includes(row.target));
      assert.ok(row.rematch);
      rows.push(row);
      state=next;
    }
  }
  const tickets=[...prior.rows,...rows];
  assert.deepEqual(tickets.map(r=>r.id).sort(),ids(duelSites).sort());
  assert.equal(state.history.length,123);
  assert.deepEqual(state.history.slice(0,51),prior.circuit.history);
  assert.equal(state.history.filter(r=>r.signature===1).length,state.history.length);
  const count=(list,key)=>list.reduce((n,r)=>n+r[key],0);
  const coverage={tickets:tickets.length};
  const totals={duels:state.history.length,ceremonies:ceremonies(state)};
  for(const key of ['turns','steps','replayed']){
    coverage[key]=count(tickets,key);
    totals[key]=prior.totals[key]+count(rows,key);
  }
  const trails=itinerary(state).map(({id,count,total})=>({id,count,total}));
  assert.equal(trails.length,8);
  assert.ok(trails.every(t=>t.count===t.total));
  const unlockedByRound=checkUnlocks(state);
  assert.equal(unlockedByRound.at(-1),108);
  return {engine:'ocgcore-wasm',rows,valleyRows:prior.rows,coverage,totals,trails,
    unlockedByRound,circuit:JSON.parse(encodeCircuit(state))};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const prior=process.argv[2]&&JSON.parse(await readFile(process.argv[2],'utf8'));
  console.log(JSON.stringify(await auditStarRematches(prior),null,2));
}
