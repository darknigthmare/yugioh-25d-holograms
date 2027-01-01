import test from 'node:test';
import assert from 'node:assert/strict';
import { auditXyzSwitches } from '../scripts/audit-native-xyz-switches.mjs';
import { createChainCheckpointTracker, validDecisionCheckpoint, sameChainTransition } from '../src/core/native/NativeDecisionCheckpoint.js';
import { createNativeVisualContext, translateNativeVisualEvents } from '../src/core/native/NativeDuelVisualEvents.js';
import { publicBoardEffect } from '../src/ui/PublicBoardEffect.js';
import { OcgMessageType as M } from '../src/core/native/vendor/ocgcore/index.js';

test('Number 22 pays in two steps, switches control and replays every checkpoint',async()=>{
  const results=await auditXyzSwitches();
  assert.equal(results.length,8);
  assert.deepEqual(results.filter(r=>!r.passed),[]);
  assert.equal(results.reduce((sum,r)=>sum+r.checkpoints,0),360);
  assert.equal(results.reduce((sum,r)=>sum+r.legacy,0),8);
});

test('Plain hand costs remain distinct from discards and private opposing actions',()=>{
  const move={type:M.MOVE,reason:128,from:{location:2,controller:1,get sequence(){assert.fail('Private hand slot');}},
    to:{location:16},get card(){assert.fail('Private identity');}};
  for (const player of [0,1]) {
    const mark=createChainCheckpointTracker();
    const send=(message,offset)=>mark(message,M,offset,player);
    send({type:M.CHAINING,triggering_controller:1,chain_size:1},0);
    const point=send(move,1);
    assert.deepEqual(point,{chain:1,stage:'payment',link:1,offset:1,payments:1,...(player?{cost:'send'}:{})});
    assert.ok(validDecisionCheckpoint({transition:point}));
    assert.ok(!validDecisionCheckpoint({transition:{...point,sequence:1}}));
    assert.ok(!sameChainTransition({...point,cost:'discard'},point));
    const reason=128|0x4000;
    assert.equal(send({type:M.MOVE,reason,from:move.from,to:move.to},2).cost,player?'discard':undefined);
    assert.equal(send({type:M.MOVE,reason:64,from:move.from,to:move.to},3),null);
    send({type:M.CHAINED,chain_size:1},4);
    assert.equal(send(move,5),null);
  }
});

test('A moving monster keeps its animation on the right slot until it leaves the field',()=>{
  const context=createNativeVisualContext();
  const emit=message=>translateNativeVisualEvents(message,context).events;
  const code=73445448;
  const first={controller:0,location:4,sequence:6,position:1};
  const next={controller:1,location:4,sequence:3,position:1};
  const end={controller:0,location:4,sequence:2,position:1};
  const grave={controller:0,location:16,sequence:0,position:5};
  emit({type:M.CHAINING,code,...first,chain_size:1});
  emit({type:M.MOVE,card:code,from:first,to:next});
  const solving=emit({type:M.CHAIN_SOLVING,chain_size:1})[0];
  assert.deepEqual([solving.target,solving.zoneType,solving.zoneIndex],['opponent','main',3]);
  emit({type:M.SWAP,card1:{...end,code:12014404},card2:{...next,code}});
  const negated=emit({type:M.CHAIN_DISABLED,chain_size:1})[0];
  assert.deepEqual(publicBoardEffect(negated).anchor,{owner:'player',zoneType:'main',zoneIndex:2});
  emit({type:M.MOVE,card:code,from:end,to:grave});
  emit({type:M.MOVE,card:code,from:grave,to:end});
  const solved=emit({type:M.CHAIN_SOLVED,chain_size:1})[0];
  assert.equal(solved.target,undefined);
  assert.equal(solved.zoneIndex,undefined);
});
