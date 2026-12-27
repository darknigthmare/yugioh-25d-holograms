import test from 'node:test';
import assert from 'node:assert/strict';
import { auditCostCountercases } from '../scripts/audit-native-cost-countercases.mjs';
import { auditCostDelays } from '../scripts/audit-native-cost-delays.mjs';
import { createCostReturnTracker } from '../src/core/native/NativeCostReturns.js';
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

test('Delayed returns survive saved turns and repeated control changes of one paid copy in WASM',async()=>{
  const rows=await auditCostDelays();
  assert.equal(rows.length,16);
  assert.ok(rows.every(r=>r.passed));
  assert.equal(Math.max(...rows.map(r=>r.turns)),8);
  const total=key=>rows.reduce((n,r)=>n+r[key],0);
  assert.equal(total('controls'),32);
  assert.equal(total('payments'),34);
  assert.equal(total('returns'),20);
  assert.equal(total('linked'),8);
  assert.equal(total('checkpoints'),829);
});

const loc=(location,sequence)=>({controller:0,location,sequence,position:1});
const queen=38999506,trap=27174286;
const move=(from,to,reason)=>({type:M.MOVE,card:queen,from,to,reason});
const chain=(type,chain_size)=>({type,chain_size});
const summon=ref=>({type:M.SPSUMMONING,...ref,code:queen});
const success={type:M.SPSUMMONED};
const concealed=ref=>({...ref,position:8});
const unreadable=(from,to)=>({type:M.MOVE,from,to,
  get card(){assert.fail('Unneeded card identity');},
  get reason(){assert.fail('Unproven MOVE reason');}});

test('A cost tracker skips unrelated, hidden and malformed moves before reading reasons',()=>{
  const field=loc(4,0),pile=loc(32,0);
  for (const includeTemporary of [false,true]) {
    const observe=createCostReturnTracker({includeTemporary});
    const skip=(from,to)=>assert.equal(observe(unreadable(from,to),M),undefined);
    skip(loc(16,0),pile);
    skip(concealed(field),pile);
    if (!includeTemporary) skip(field,pile);
    for (const from of [undefined,loc(0,0),loc(4,7),loc(8,8),loc(16,-1),loc(1024,0),
      {...field,controller:2},{...field,overlay_sequence:-1}]) {
      observe(chain(M.CHAINING,1),M);
      skip(from,pile);
    }
    for (const to of [undefined,loc(0,0),loc(16,0),loc(1024,0),concealed(pile),
      {...pile,position:0},{...pile,position:9},{...pile,controller:2},{...pile,overlay_sequence:0},
      loc(32,-1),loc(32,.5),loc(32,65536)]) {
      observe(chain(M.CHAINING,1),M);
      skip(field,to);
    }
    observe(chain(M.CHAIN_SOLVING,1),M);
    skip(pile,field);
  }
});

test('Concealed movements shift both cost indexes without exposing reasons, even on a hidden return',()=>{
  const field=loc(4,0),pile=loc(32,0),second=loc(32,1),hand=concealed(loc(2,0));
  for (const delayed of [false,true]) for (const fault of ['none','source','target','overlay','overflow']) {
    const observe=createCostReturnTracker({includeTemporary:true});
    const emit=msg=>observe(msg,M);
    emit(chain(M.CHAINING,1));
    emit(move(field,fault==='overflow'?loc(32,65535):pile,132));
    emit(unreadable(hand,concealed(pile)));
    emit(chain(M.CHAINED,1));
    if (delayed) {
      emit({type:M.CHAIN_END});
      emit({type:M.NEW_TURN});
    } else emit(chain(M.CHAIN_SOLVING,1));
    // The inserted card is untracked. Removing it compacts the public pile.
    emit(unreadable(concealed(pile),hand));
    if (fault==='overlay') emit(unreadable({...second,overlay_sequence:0},field));
    if (fault==='none') {
      const returned=emit(move(pile,field,delayed?128:2048));
      assert.deepEqual(returned,delayed?{temporary:true}:undefined);
    } else {
      const from=fault==='overflow'?loc(32,65535):fault==='source'?concealed(pile):pile;
      emit(unreadable(from,fault==='target'?concealed(field):field));
    }
    emit(summon(field));
    assert.deepEqual(emit(success),!delayed&&fault==='none'?{link:1,bySide:[[1],[]]}:undefined);
    emit(unreadable(pile,field));
  }
});

test('A temporary cost follows only its public pile slot across turns and cannot be reused',()=>{
  const hidden=ref=>({...ref,position:8});
  const field=loc(4,0),pile=loc(32,1),bottom=loc(32,0);
  for (const fault of ['none','wrongSide','removed','swapped','replaced','hiddenCost','hiddenMove',
    'hiddenReturn','hiddenTarget','notCost','notTemporary','notMonster','badSlot','end']) {
    const visual=createCostReturnTracker({includeTemporary:true});
    const chainOnly=createCostReturnTracker();
    const emit=msg=>{
      Object.defineProperty(msg,'card',{get(){assert.fail('Private identity');}});
      assert.equal(chainOnly(msg,M),undefined);
      return visual(msg,M);
    };
    emit(chain(M.CHAINING,1));
    const from=fault==='hiddenCost'?hidden(field):fault==='notMonster'?loc(16,0):field;
    emit(move(from,fault==='hiddenMove'?hidden(pile):pile,fault==='notCost'?68:fault==='notTemporary'?128:132));
    emit(chain(M.CHAINED,1));
    emit({type:M.CHAIN_END});
    emit({type:M.NEW_TURN});
    if (fault==='removed') emit({type:M.REMOVE_CARDS,cards:[pile]});
    if (fault==='swapped') emit({type:M.SWAP,card1:pile,card2:field});
    if (fault==='badSlot') emit(move(loc(32,-1),loc(16,0),64));
    if (fault==='end') emit({type:M.WIN});
    if (fault==='replaced') {
      emit(move(pile,field,2048));
      emit(move(field,pile,64));
    }
    // A hidden removal of another card compacts the pile.
    emit(move(hidden(bottom),hidden(loc(1,0)),64));
    emit({type:M.NEW_TURN});
    const source=fault==='wrongSide'?{...bottom,controller:1}:fault==='hiddenReturn'?hidden(bottom):bottom;
    const returned=emit(move(source,fault==='hiddenTarget'?hidden(field):field,128));
    assert.deepEqual(returned,fault==='none'?{temporary:true}:undefined,fault);
    if (fault==='none') assert.equal(emit(move(bottom,field,128)),undefined);
  }
});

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
