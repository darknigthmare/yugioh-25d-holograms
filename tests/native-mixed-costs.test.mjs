import test from 'node:test';
import assert from 'node:assert/strict';
import { auditMixedCosts } from '../scripts/audit-native-mixed-costs.mjs';
import { createChainCheckpointTracker, decisionCheckpoint, matchesDecision, sameChainTransition,
  validDecisionCheckpoint } from '../src/core/native/NativeDecisionCheckpoint.js';
import { resumeCheckpointLabel } from '../src/ui/DuelResume.js';
import { OcgMessageType as M } from '../src/core/native/vendor/ocgcore/index.js';

test('Replay mixed costs, including the revealed card before the discard and a countered activation',async()=>{
  const results=await auditMixedCosts();
  assert.equal(results.length,8);
  assert.deepEqual(results.filter(r=>!r.passed),[]);
  assert.equal(results.reduce((sum,r)=>sum+r.count,0),276);
  const steps=results.flatMap(r=>r.steps);
  assert.equal(steps.filter(s=>s[2]==='banish').length,80);
  assert.equal(steps.filter(s=>s[2]==='lp').length,12);
  assert.equal(steps.filter(s=>s[2]==='discard').length,8);
  assert.equal(steps.filter(s=>s[1]==='shown').length,8);
});

test('Generic V38 prompts for showing and banishing remain resumable, private hints remain private',()=>{
  const chain={links:[{}],chainStatus:'building'};
  for (const [id,label] of [[526,'carte à montrer'],[503,'bannissement']]) {
    const marker=decisionCheckpoint({type:M.SELECT_CARD,player:0},0,chain,null,{id,player:0},false);
    assert.ok(validDecisionCheckpoint(marker));
    assert.ok(resumeCheckpointLabel({record:marker}).endsWith(label));
    const legacy={...marker,decision:{...marker.decision,action:'choice'}};
    assert.ok(matchesDecision(legacy,marker));
    assert.ok(!matchesDecision({...legacy,decision:{...legacy.decision,action:'discard'}},marker));
    const other=decisionCheckpoint({type:M.SELECT_CARD,player:0},1,chain,null,{id,player:0},true);
    assert.equal(other.decision.action,'choice');
  }
});

test('The launcher never displays a hand inspection, an opposing cost, an amount or a card identifier',()=>{
  const show={type:M.CONFIRM_CARDS,player:1,cards:[{location:2,controller:0,get code(){assert.fail();}}]};
  for (const player of [0,1]) {
    const mark=createChainCheckpointTracker();
    const send=(message,offset=0)=>mark(message,M,offset,player);
    send({type:M.CHAINING,chain_size:1,triggering_controller:0});
    assert.equal(send({...show,player:0}),null);
    assert.equal(send({...show,cards:[{location:1,controller:0}]}),null);
    const shown=send(show);
    if (player===1) assert.equal(shown,null);
    else assert.deepEqual(shown,{chain:1,link:1,stage:'shown',offset:0});
    const cost=send({type:M.PAY_LPCOST,player:0,amount:1000},1);
    assert.equal(cost.cost,player===1?undefined:'lp');
    assert.doesNotMatch(resumeCheckpointLabel({record:{transition:cost}}),/1000/);
    const legacy={...cost}; delete legacy.cost;
    assert.ok(sameChainTransition(legacy,cost));
    assert.ok(!sameChainTransition({...cost,cost:'discard'},cost));
    for (const patch of [{stage:'shown'},{cost:'other'},{amount:1000},{card:1000},{cost:[]},{player:0}]) {
      assert.equal(validDecisionCheckpoint({transition:{...cost,...patch}}),false);
    }
    send({type:M.CHAINED,chain_size:1});
    assert.equal(send(show),null);
  }
});
