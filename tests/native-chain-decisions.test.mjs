import test from 'node:test';
import assert from 'node:assert/strict';
import { auditNativeChainDecisions } from '../scripts/audit-native-chain-decisions.mjs';
import { auditNativeEffectAttacks } from '../scripts/audit-native-effect-attacks.mjs';
import { createNativeTurnEffects } from '../src/core/native/NativeTurnEffects.js';
import { NativeDuelRuntime } from '../src/core/native/NativeDuelRuntime.js';
import { chooseBattleCommand, chooseBattleTarget, continueNativeAttack } from '../src/core/native/NativeBattleStrategy.js';
import { shouldChainDisruption } from '../src/core/native/NativeDisruptionStrategy.js';
import * as C from '../src/core/native/vendor/ocgcore/index.js';

const { OcgMessageType: M } = C;

test('TCG copy transfers, competing banish redirects and longer simultaneous trigger chains', async () => {
  const rows = await auditNativeChainDecisions();
  assert.deepEqual(rows.filter(row => !row.passed), []);
  assert.equal(rows.filter(row => row.family === 'copy').length, 60);
  assert.equal(rows.filter(row => row.family === 'sanctuary').length, 100);
  const chains = rows.filter(row => row.family === 'chain');
  assert.equal(chains.length, 48);
  // Exclude the opening Dark Hole from the follow-up chain.
  assert.deepEqual([...new Set(chains.map(row => row.links.length - 1))].sort(), [4,5,6,7,8]);
});

test('Mandatory battle effects through Waboku, both target orders and Skill Drain', async () => {
  const rows = await auditNativeEffectAttacks();
  assert.deepEqual(rows.filter(row => !row.passed), []);
  assert.equal(rows.length, 96);
  assert.equal(rows.filter(row => row.removed).length, 32);
});

const phantom = 30312361, spirit = 89604813, onari = 49451215;
const first = {location:4,controller:0,sequence:2,position:1};
const second = {location:4,controller:1,sequence:4,position:4};
function startCopy(tracker, ref) {
  tracker.observe({type:M.CHAINING,code:phantom,...ref,triggering_location:4,
    triggering_controller:ref.controller,description:BigInt(phantom) << 20n,chain_size:1}, M);
}
function resolveCopy(tracker, controller, card) {
  tracker.observe({type:M.CHAIN_SOLVING,chain_size:1}, M);
  tracker.observe({type:M.MOVE,card,from:{controller,location:16,sequence:0},
    to:{controller,location:32,position:5},reason:0x40}, M);
  tracker.observe({type:M.CHAIN_SOLVED,chain_size:1}, M);
  tracker.observe({type:M.CHAIN_END}, M);
}

test('Two Phantoms exchange zones, one with a pending copy. Moving into an overlay loses the copy', () => {
  const tracker = createNativeTurnEffects();
  const active = (ref, alias) => tracker.activeCode({code:phantom,alias},ref.controller,ref.sequence);
  startCopy(tracker,first);
  resolveCopy(tracker,first.controller,spirit);
  startCopy(tracker,second);
  tracker.observe({type:M.SWAP,card1:first,card2:second},M);
  resolveCopy(tracker,second.controller,onari);
  assert.equal(active(first,onari),onari);
  assert.equal(active(second,spirit),spirit);
  assert.equal(active(first,spirit),phantom);
  tracker.observe({type:M.MOVE,from:first,to:{...second,overlay_sequence:0}},M);
  assert.equal(active(first,onari),phantom);
  assert.equal(active(second,spirit),spirit);
  tracker.observe({type:M.NEW_TURN},M);
  assert.equal(active(second,spirit),phantom);
});

test('Face-down moves clear a pending copy without reading the Set identity or reusing its slot', () => {
  const tracker = createNativeTurnEffects();
  startCopy(tracker,first);
  const hidden = {...second,position:8,get code() { assert.fail('Concealed identity'); }};
  tracker.observe({type:M.MOVE,from:first,to:hidden,get card() { assert.fail('Concealed identity'); }},M);
  resolveCopy(tracker,first.controller,onari);
  for (const ref of [first,second]) {
    assert.equal(tracker.activeCode({code:phantom,alias:onari},ref.controller,ref.sequence),phantom);
  }
});

test('Lancea and Dimension Shifter track resolution, negation, disjoint expiry and full reset', () => {
  const tracker = createNativeTurnEffects();
  const lancea = {code:34267821,description:(34267821n << 20n)+1n,triggering_location:4};
  const shifter = {code:91800273,description:0n,triggering_location:2};
  function effect(ref, failure) {
    tracker.observe({type:M.CHAINING,...ref,triggering_controller:0,chain_size:1},M);
    if (failure) tracker.observe({type:failure,chain_size:1},M);
    tracker.observe({type:M.CHAIN_SOLVED,chain_size:1},M);
  }
  effect(lancea,M.CHAIN_DISABLED);
  effect(shifter,M.CHAIN_NEGATED);
  effect({...lancea,description:34267821n << 20n});
  assert.equal(tracker.lancea(),false);
  assert.equal(tracker.shifter(),false);
  effect(shifter);
  effect(lancea);
  assert.equal(tracker.lancea(),true);
  assert.equal(tracker.shifter(),true);
  tracker.observe({type:M.NEW_TURN},M);
  assert.equal(tracker.lancea(),false);
  assert.equal(tracker.shifter(),true);
  tracker.observe({type:M.NEW_TURN},M);
  assert.equal(tracker.shifter(),false);
  effect(shifter);
  tracker.reset();
  assert.equal(tracker.shifter(),false);
});

test('A public GY cost drops the departed target and compacts other slots across process yields', () => {
  const slot = (controller,sequence) => ({controller,location:16,sequence});
  const messages = [
    {type:M.CHAINING,chain_size:1},
    {type:M.BECOME_TARGET,cards:[slot(0,0),slot(0,2),slot(1,2)]},
    {type:M.CHAINING,chain_size:2},
    {type:M.MOVE,from:slot(0,0),to:{controller:0,location:32,position:5},reason:0x80},
    {type:M.SWAP_GRAVE_DECK,player:0},
    {type:M.CHAIN_SOLVING,chain_size:2}
  ];
  const runtime = new NativeDuelRuntime({duelProcess:()=>C.OcgProcessResult.CONTINUE,
    duelGetMessage:()=>[messages.shift()]}, C, {});
  runtime.handle = 1;
  runtime.started = true;
  runtime.advance({maxSteps:4});
  assert.deepEqual(runtime.graveTargets,[[slot(0,1),slot(1,2)],[]]);
  runtime.advance({maxSteps:1});
  assert.deepEqual(runtime.graveTargets,[[slot(1,2)],[]]);
  runtime.advance({maxSteps:1});
  assert.deepEqual(runtime.graveTargets,[]);
});

test('No second Crow on a reserved slot or across an incomplete target history', () => {
  const crow = {code:24508238,location:2,controller:1,description:24508238n << 20n,client_mode:0};
  const spell = {code:83764718,location:8,triggering_location:8,position:5,controller:0,triggering_controller:0};
  const response = {...crow,location:16,triggering_location:2,position:5,triggering_controller:1};
  const target = {controller:0,location:16,sequence:2};
  const use = graveTargets => shouldChainDisruption(crow,1,{chain:[spell,response],graveTargets});
  assert.equal(use([[target]]),false);
  assert.equal(use([[target],[target]]),false);
  assert.equal(use([[target],[{...target,sequence:1}]]),true);
});

test('Replays through Waboku need an effective attack and never resolve concealed identities', () => {
  const attacker = {nativeCode:16222645,nativeStatus:0x400,currentAtk:500};
  const defender = {position:'defense',isSetFaceDown:true,get nativeCode() {assert.fail('Private code');},
    get currentDef() {assert.fail('Private DEF');},get currentAttribute() {assert.fail('Private attribute');}};
  assert.equal(continueNativeAttack(attacker,[defender],false,'hard',true),true);
  assert.equal(continueNativeAttack(attacker,[],true,'hard',true),false);
  const choices = {selects:[{position:8}]};
  assert.equal(chooseBattleTarget(choices,attacker,()=>assert.fail('Private identity'),'hard',8000,true),0);
  const attack = {attacks:[{}],to_ep:true};
  assert.equal(chooseBattleCommand(attack,()=>attacker,[defender],'hard',8000,true),0);
  assert.equal(chooseBattleCommand(attack,()=>({...attacker,nativeStatus:0x4000400}),[defender],'hard',8000,true),null);
});
