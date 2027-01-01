import test from 'node:test';
import assert from 'node:assert/strict';
import { availableTickets, checkSeason } from '../scripts/audit-star-rematches.mjs';
import { allLoadouts, cityEntry, encodeCircuit, freshCircuit, loadouts, outposts, readCircuit, valleyVenues } from '../src/content/StarCircuit.js';

test('a fresh tournament exposes only six qualifications with the three beginner Decks',()=>{
  const circuit=freshCircuit(),available=availableTickets(circuit);
  assert.equal(available.length,18);
  for(const id of available){
    const {venue,deck}=cityEntry(id);
    assert.ok(venue.index<6);
    assert.ok(loadouts.some(([name])=>name===deck));
  }
  assert.equal(allLoadouts.length,6);
  assert.throws(()=>checkSeason({circuit:JSON.parse(encodeCircuit(circuit))}));
});

test('each discovery and third Valley lesson unlocks only the three local invitations before a win',()=>{
  let state=freshCircuit();
  const expected=new Set(availableTickets(state));
  for(const v of [...outposts,...valleyVenues]){
    if(v.site)state.discoveries.push(v.site.id);
    else{
      state.seals.push(...v.valley.steps.slice(0,2));
      assert.deepEqual(new Set(availableTickets(state)),expected);
      state.seals.push(v.valley.steps[2]);
    }
    state=readCircuit(encodeCircuit(state));
    for(const [deck] of loadouts)expected.add('city-'+v.index+'-'+deck);
    assert.deepEqual(new Set(availableTickets(state)),expected);
  }
  assert.equal(expected.size,48);
  assert.equal(state.history.length,0);
  assert.equal(state.champion,false);
  assert.equal(state.stars,2);
});
