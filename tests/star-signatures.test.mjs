import test from 'node:test';
import assert from 'node:assert/strict';
import { auditStarSignatures } from '../scripts/audit-star-signatures.mjs';

test('Six native district wins unlock the six finishes after a portable restart',async t=>{
  const {venue,stars,history,rows,separateNegationControls}=await auditStarSignatures();
  assert.equal(venue,'Quai des départs');
  assert.equal(stars,2);
  assert.deepEqual(rows.map(row=>row.type),['tribute','ritual','fusion','synchro','xyz','link']);
  assert.deepEqual(rows.map(row=>row.target),[70781052,5405694,23995346,31924889,84013237,77637979]);
  assert.equal(new Set(rows.map(row=>row.finish)).size,6);
  assert.equal(history.length,6);
  for (const [i,row] of rows.entries()) {
    assert.equal(history[i].id,row.id);
    assert.equal(history[i].stake,0);
    assert.equal(history[i].winner,'player');
    assert.equal(history[i].signature,1);
    assert.equal(history[i].finish,row.id.slice('city-8-'.length));
    assert.equal(row.signature,1);
    assert.equal(row.suspendedAt,3);
    assert.ok(row.turns>row.suspendedAt && row.playerLP>0);
    t.diagnostic(row.id+' · '+row.finish+' · turn '+row.turns+' · '+row.steps+' native responses');
  }
  const controls=rows.flatMap(row=>row.controls);
  assert.ok(controls.every(c=>!c.awarded));
  assert.equal(controls.filter(c=>c.mode==='surrender' && c.winner==='opponent'
    && c.reason==='surrender' && c.signature===1).length,6);
  assert.equal(controls.filter(c=>c.mode==='loss' && c.winner==='opponent'
    && c.reason==='lp_zero' && c.signature===1).length,1);
  assert.equal(controls.filter(c=>c.mode==='cancel' && c.winner==='player'
    && c.reason==='lp_zero' && c.signature===0).length,4);
  assert.deepEqual(separateNegationControls.map(r=>r.type),['synchro','xyz','link']);
  assert.ok(separateNegationControls.every(r=>r.counter===50323155 && r.winner==='player' && !r.awarded));
});
