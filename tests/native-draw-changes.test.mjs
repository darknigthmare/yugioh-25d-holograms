import test from 'node:test';
import assert from 'node:assert/strict';
import { auditDrawChanges } from '../scripts/audit-native-draw-changes.mjs';
import { createNativeTurnEffects } from '../src/core/native/NativeTurnEffects.js';
import { OcgMessageType as M } from '../src/core/native/vendor/ocgcore/index.js';

test('Native battle draws, skipped turns and competing Graveyard draw replacements avoid deck-out',async()=>{
  const rows=await auditDrawChanges();
  assert.deepEqual(rows.filter(r=>!r.passed || r.deckOut),[]);
  const battle=rows.filter(r=>r.trial.family==='battle');
  assert.equal(battle.length,41);
  assert.equal(battle.filter(r=>r.skipped).length,13);
  assert.equal(battle.filter(r=>r.next===2).length,28);
  const recover=rows.filter(r=>r.trial.family==='replace');
  assert.equal(recover.length,80);
  assert.equal(recover.filter(r=>r.selected.length===1).length,32);
  assert.equal(recover.filter(r=>r.selected.length===2).length,16);
  assert.equal(recover.filter(r=>r.trial.cards.length===2).length,40);
});

const seal=35316708, reckless=37576645, offerings=19230407, swallow=10505300, morganite=19403423;
function tracker(firstTurnDraw=false) {
  const effects=createNativeTurnEffects({firstTurnDraw});
  const observe=(type,fields)=>effects.observe({type,...fields},M);
  function resolve(code,player=0,negation) {
    observe(M.CHAINING,{chain_size:1,code,triggering_controller:player,
      triggering_location:code===swallow?4:8,description:code===morganite?BigInt(code)<<20n:0n});
    if (negation) observe(negation,{chain_size:1});
    observe(M.CHAIN_SOLVED,{chain_size:1});
    observe(M.CHAIN_END);
  }
  const turn=player=>observe(M.NEW_TURN,{player});
  return {effects,observe,resolve,turn,next:player=>effects.nextDraw(player,1)};
}

test('Negation and disable do not change the draw budget of either player',()=>{
  for (const code of [seal,reckless,offerings,swallow,morganite]) for (const negation of [M.CHAIN_NEGATED,M.CHAIN_DISABLED]) {
    const {turn,resolve,next}=tracker();
    turn(0);
    resolve(code,0,negation);
    assert.deepEqual([next(0),next(1)],[1,1]);
  }
});

test('Overlapping skips expire on the affected turns only. Morganite survives, Swallow expires',()=>{
  const {turn,resolve,next,effects}=tracker();
  turn(0);
  resolve(morganite);
  resolve(swallow,1);
  resolve(reckless);
  resolve(reckless);
  resolve(offerings);
  assert.deepEqual([next(0),next(1)],[0,2]);
  turn(1);
  assert.deepEqual([next(0),next(1)],[0,1]);
  turn(0);
  assert.equal(next(0),0);
  turn(1);
  resolve(seal,1);
  turn(0);
  assert.equal(next(0),2);
  turn(1);
  turn(0);
  assert.equal(next(0),2);
  effects.reset();
  assert.equal(next(0),1);
});

test('A replacement only applies before the regular draw and honours first-turn flags',()=>{
  for (const enabled of [false,true]) {
    const {turn,observe,effects,resolve}=tracker(enabled);
    const pending=player=>effects.pendingDraw(player,1);
    turn(0);
    observe(M.NEW_PHASE,{phase:1});
    assert.equal(pending(0),Number(enabled));
    assert.equal(pending(1),null);
    observe(M.NEW_PHASE,{phase:2});
    assert.equal(pending(0),null);
    resolve(swallow,1);
    turn(1);
    observe(M.NEW_PHASE,{phase:1});
    assert.equal(pending(1),2);
    observe(M.DRAW,{player:0});
    assert.equal(pending(1),2);
    observe(M.DRAW,{player:1});
    assert.equal(pending(1),null);
  }
});
