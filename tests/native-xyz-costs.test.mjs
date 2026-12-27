import test from 'node:test';
import assert from 'node:assert/strict';
import { auditXyzCosts } from '../scripts/audit-native-xyz-costs.mjs';
import { createChainCheckpointTracker, validDecisionCheckpoint, sameChainTransition } from '../src/core/native/NativeDecisionCheckpoint.js';
import { OcgMessageType as M } from '../src/core/native/vendor/ocgcore/index.js';

test('Xyz costs survive evacuation of either host, negation, counter-negation and resumption after each checkpoint',async()=>{
  const results=await auditXyzCosts();
  assert.equal(results.length,20);
  assert.deepEqual(results.filter(r=>!r.passed),[]);
  assert.equal(results.reduce((sum,r)=>sum+r.checkpoints,0),442);
  assert.equal(results.reduce((sum,r)=>sum+r.legacy,0),28);
  assert.equal(results.reduce((sum,r)=>sum+r.returns,0),12);
});

test('A redirected detach remains a payment, automatic cleanup and opposing material choices reveal nothing',()=>{
  const move={type:M.MOVE,reason:128,from:{location:4,controller:1,overlay_sequence:0},
    to:{location:32},get card(){ assert.fail('Card identity read'); }};
  for (const player of [0,1]) {
    const mark=createChainCheckpointTracker();
    const send=(message,offset)=>mark(message,M,offset,player);
    send({type:M.CHAINING,triggering_controller:1,chain_size:1},0);
    const point=send(move,1);
    assert.deepEqual(point,{chain:1,stage:'payment',link:1,offset:1,payments:1,...(player?{cost:'detach'}:{})});
    assert.ok(validDecisionCheckpoint({transition:point}));
    assert.ok(!validDecisionCheckpoint({transition:{...point,overlay_sequence:0}}));
    assert.ok(!sameChainTransition({...point,cost:'banish'},point));
    assert.equal(send({type:M.MOVE,reason:1536,from:move.from,to:move.to},2),null);
    send({type:M.CHAINED,chain_size:1},3);
    assert.equal(send(move,4),null);
  }
});
