import test from 'node:test';
import assert from 'node:assert/strict';
import { auditCounterResume } from '../scripts/audit-native-counter-resume.mjs';
import { createChainCheckpointTracker, validDecisionCheckpoint, sameChainTransition } from '../src/core/native/NativeDecisionCheckpoint.js';
import { resumeCheckpointLabel } from '../src/ui/DuelResume.js';
import { OcgMessageType as M } from '../src/core/native/vendor/ocgcore/index.js';

test('Replay every counter, tribute, interruption and resolution from the native save', async ()=>{
  const rows=await auditCounterResume();
  assert.equal(rows.length,16);
  assert.deepEqual(rows.filter(r=>!r.passed),[]);
  assert.equal(rows.filter(r=>r.trial.crow && r.validTarget).length,6);
  assert.equal(rows.filter(r=>r.trial.jackal).length,4);
  const stages=rows.flatMap(r=>r.stages.map(([stage])=>stage));
  assert.equal(stages.length,130);
  assert.equal(stages.filter(s=>s==='counter').length,22);
  assert.equal(stages.filter(s=>s==='counterEnd').length,12);
});

test('Counter checkpoints disclose neither the card nor the count and exclude removal during resolution',()=>{
  const mark=createChainCheckpointTracker();
  const remove={type:M.REMOVE_COUNTER,controller:1,location:8,sequence:2,counter_type:1,count:3};
  const link={type:M.CHAINING,chain_size:1};
  assert.equal(mark(remove,M,0),null);
  mark(link,M,1);
  assert.equal(mark({...remove,type:M.ADD_COUNTER},M,2),null);
  for (const count of [0,-1,1.5,undefined]) assert.equal(mark({...remove,count},M,3),null);
  const a=mark(remove,M,4);
  assert.deepEqual(a,{stage:'counter',link:1,chain:1,offset:4});
  assert.equal(resumeCheckpointLabel({record:{transition:a}}),'Chaîne 1 · Maillon 1 · Compteurs retirés');
  const b=mark(remove,M,5);
  assert.equal(sameChainTransition(a,b),false);
  assert.ok(validDecisionCheckpoint({transition:b}));
  const end=mark({type:M.CHAINED,chain_size:1},M,0);
  assert.equal(end.stage,'counterEnd');
  assert.match(resumeCheckpointLabel({record:{transition:end}}),/Activation enregistrée après retrait de compteurs/);
  for (const point of [a,end]) {
    for (const patch of [{link:0},{link:256},{count:3},{payments:1},{controller:0},{sequence:1},{counter_type:1}]) {
      assert.equal(validDecisionCheckpoint({transition:{...point,...patch}}),false);
    }
  }
  assert.equal(mark(remove,M,1),null);
  mark({type:M.CHAIN_SOLVING,chain_size:1},M,2);
  assert.equal(mark(remove,M,3),null);
  mark({type:M.CHAIN_END},M,4);
  mark(link,M,5);
  assert.equal(mark({type:M.CHAINED,chain_size:1},M,6),null);
});

test('A mixed cost preserves existing V37 payment ordinals after counter removals',()=>{
  const mark=createChainCheckpointTracker();
  mark({type:M.CHAINING,chain_size:1},M,0);
  for (const count of [1,2]) mark({type:M.REMOVE_COUNTER,count},M,count);
  const move=mark({type:M.MOVE,reason:130},M,3);
  assert.deepEqual(move,{stage:'payment',chain:1,link:1,offset:3,payments:1});
  assert.deepEqual(mark({type:M.CHAINED,chain_size:1},M,4),{...move,stage:'paid',offset:4});
});
