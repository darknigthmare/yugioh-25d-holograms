import test from 'node:test';
import assert from 'node:assert/strict';
import { auditCostCountercases } from '../scripts/audit-native-cost-countercases.mjs';
import { createChainCheckpointTracker } from '../src/core/native/NativeDecisionCheckpoint.js';
import { createNativeVisualContext, translateNativeVisualEvents } from '../src/core/native/NativeDuelVisualEvents.js';
import { OcgMessageType as M } from '../src/core/native/vendor/ocgcore/index.js';

test('Unpaid copies, interrupted returns and later Chains never inherit a cost, including after a replay',async()=>{
  const results=await auditCostCountercases();
  assert.equal(results.length,28);
  assert.equal(results.filter(r=>!r.passed).length,0);
  assert.equal(results.filter(r=>r.returnNotes===0).length,14);
  assert.equal(results.filter(r=>r.returnNotes===1).length,14);
  assert.equal(results.reduce((n,r)=>n+r.payments,0),224);
  assert.equal(results.reduce((n,r)=>n+r.checkpoints,0),570);
});

const loc=(location,sequence)=>({controller:0,location,sequence,position:1});
const queen=38999506,trap=27174286;
const move=(from,to,reason)=>({type:M.MOVE,card:queen,from,to,reason});
const chain=(type,chain_size)=>({type,chain_size});
const summon=ref=>({type:M.SPSUMMONING,...ref,code:queen});
const success={type:M.SPSUMMONED};

function harness() {
  const visual=createNativeVisualContext();
  const checkpoint=createChainCheckpointTracker();
  const events=[],logs=[],costReturns=[];
  let offset=0;
  function emit(msg) {
    const point=checkpoint(msg,M,offset++,0);
    if (point?.stage==='costReturn') costReturns.push(point.link);
    const packet=translateNativeVisualEvents(msg,visual);
    events.push(...packet.events);
    logs.push(...packet.logs.map(({message})=>message));
  }
  emit({...chain(M.CHAINING,1),...loc(4,4),code:40133511});
  emit(move(loc(16,0),loc(32,1),128));
  emit(chain(M.CHAINED,1));
  emit({...chain(M.CHAINING,2),...loc(8,0),code:trap});
  emit(chain(M.CHAINED,2));
  return {emit,events,logs,costReturns};
}

// A truncated group lacks its own SPSUMMONED. An unrelated summon of
// the same card must never serve as confirmation for the missing packet.
test('An interrupted announcement cannot borrow confirmation from a later link or Chain',()=>{
  for (const boundary of [M.CHAIN_SOLVED,M.CHAIN_DISABLED,M.CHAIN_END,M.NEW_TURN,M.WIN]) {
    const {emit,events,logs,costReturns}=harness();
    emit(chain(M.CHAIN_SOLVING,2));
    emit(move(loc(32,1),loc(4,0),2048));
    emit(summon(loc(4,0)));
    emit(chain(boundary,2));
    if ([M.CHAIN_SOLVED,M.CHAIN_DISABLED].includes(boundary)) emit(chain(M.CHAIN_SOLVING,1));
    if (boundary===M.CHAIN_END) {
      emit({...chain(M.CHAINING,1),...loc(8,1),code:trap});
      emit(chain(M.CHAINED,1));
      emit(chain(M.CHAIN_SOLVING,1));
    }
    emit(move(loc(32,0),loc(4,1),2048));
    emit(summon(loc(4,1)));
    emit(success);
    const groups=events.filter(e=>e.type==='native-field-return');
    assert.deepEqual(groups.map(e=>e.slots.map(slot=>slot.zoneIndex)),[[1]],'boundary '+boundary);
    assert.deepEqual(groups.map(e=>e.costLinks),[undefined]);
    assert.deepEqual(costReturns,[]);
    assert.deepEqual(logs.filter(line=>line.includes('après paiement')),[]);
    assert.equal(events.filter(e=>e.type==='summon').length,1);
  }
});

test('A negated resolving link cannot issue a cost checkpoint if another summon succeeds',()=>{
  for (const type of [M.CHAIN_NEGATED,M.CHAIN_DISABLED]) {
    const {emit,events,logs,costReturns}=harness();
    emit(chain(type,2));
    emit(chain(M.CHAIN_SOLVING,2));
    emit(move(loc(32,1),loc(4,0),2048));
    emit(summon(loc(4,0)));
    emit(success);
    assert.deepEqual(costReturns,[]);
    assert.deepEqual(events.filter(e=>e.type==='native-field-return'),[]);
    assert.deepEqual(logs.filter(line=>line.includes('après paiement')),[]);
  }
});

test('An unrelated negation does not erase the cost paid by that link or the last valid summon',()=>{
  const {emit,events,logs,costReturns}=harness();
  emit(chain(M.CHAIN_SOLVING,2));
  emit(chain(M.CHAIN_NEGATED,1));
  emit(move(loc(32,1),loc(4,0),2048));
  emit(summon(loc(4,0)));
  emit(success);
  emit(chain(M.CHAIN_SOLVED,2));
  emit(chain(M.CHAIN_END,0));
  emit(success);
  assert.deepEqual(costReturns,[2]);
  assert.deepEqual(events.filter(e=>e.type==='native-field-return').map(e=>e.costLinks),[[1]]);
  assert.equal(logs.filter(line=>line.includes('après paiement')).length,1);
});

test('A pending summon outside resolution stays valid across a negation window',()=>{
  const context=createNativeVisualContext();
  const emit=msg=>translateNativeVisualEvents(msg,context);
  emit(summon(loc(4,1)));
  emit({...chain(M.CHAINING,1),...loc(8,0),code:3819470});
  emit(chain(M.CHAIN_NEGATED,1));
  emit(chain(M.CHAIN_END,0));
  const result=emit(success);
  assert.deepEqual(result.events.map(event=>event.type),['summon']);
});
