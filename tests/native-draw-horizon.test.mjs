import test from 'node:test';
import assert from 'node:assert/strict';
import { auditDrawHorizon } from '../scripts/audit-native-draw-horizon.mjs';
import { createNativeTurnEffects } from '../src/core/native/NativeTurnEffects.js';
import { OcgMessageType as M } from '../src/core/native/vendor/ocgcore/index.js';

test('Hard AI budgets three actual turns, including skips, interrupted restrictions and replacement limits',async()=>{
  const rows=await auditDrawHorizon();
  assert.deepEqual(rows.filter(r=>!r.passed || r.deckOut),[]);
  assert.equal(rows.filter(r=>r.future?.length===3).length,300);
  assert.equal(rows.filter(r=>r.chosen).length,48);
  assert.equal(rows.filter(r=>r.trial.change).length,96);
  const reconsidered=rows.filter(r=>r.trial.probe);
  assert.equal(reconsidered.length,24);
  assert.equal(reconsidered.filter(r=>r.firstDraw===0 && r.prior===1).length,12);
});

test('A forecast does not consume simultaneous skips or double draws and resets with the duel',()=>{
  const effects=createNativeTurnEffects();
  const emit=(type,fields)=>effects.observe({type,...fields},M);
  const resolve=(code,player)=>{
    emit(M.CHAINING,{chain_size:1,code,triggering_controller:player,
      triggering_location:code===10505300?4:8,description:code===19403423?BigInt(code)<<20n:0n});
    emit(M.CHAIN_SOLVED,{chain_size:1});
    emit(M.CHAIN_END);
  };
  const draws=player=>[effects.nextDraw(player,1),effects.nextDraw(player,1,1)];
  emit(M.NEW_TURN,{player:0});
  resolve(19403423,0);
  resolve(10505300,1);
  assert.deepEqual(draws(0),[2,2]);
  assert.deepEqual(draws(1),[2,1]);
  resolve(35316708,0);
  resolve(37576645,0);
  assert.deepEqual(draws(1),[0,1]);
  assert.deepEqual(draws(0),[0,0]);
  assert.equal(effects.nextDraw(0,1,2),2);
  emit(M.NEW_TURN,{player:1});
  assert.deepEqual(draws(1),[1,1]);
  assert.deepEqual(draws(0),[0,0]);
  emit(M.NEW_TURN,{player:0});
  assert.deepEqual(draws(0),[0,2]);
  effects.reset();
  assert.deepEqual(draws(0),[1,1]);
});
