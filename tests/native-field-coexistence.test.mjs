import test from 'node:test';
import assert from 'node:assert/strict';
import { createFieldTargetTracker, fieldProtectionChoice } from '../src/core/native/NativeFieldProtection.js';
import { chooseNativeAIResponse } from '../src/core/native/NativeDuelDecisions.js';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';
import { allFields, verifyFieldCoexistence } from '../scripts/audit-field-coexistence.mjs';

const inputs = await loadNativeAuditInputs();
const C = inputs.coreModule;
const core = await C.default({ ...inputs.initializer, sync:true });
const { OcgMessageType:M, OcgLocation:L, OcgResponseType:R } = C;
const fields = allFields(inputs.resources);
const target = controller => ({ controller, location:L.SZONE, sequence:5,
  get code() { assert.fail('Face-down contents are private'); } });

test('only public Field Zone coordinates survive until the correct chain link resolves', () => {
  const tracker = createFieldTargetTracker();
  const send = (type, chain_size, cards) => tracker.observe({ type, chain_size, cards }, C);
  send(M.CHAINING,1);
  send(M.BECOME_TARGET,undefined,[target(1),{controller:0,location:L.MZONE,sequence:5},
    {controller:0,location:L.SZONE,sequence:0},{controller:0,location:L.SZONE,sequence:5,overlay_sequence:1}]);
  send(M.CHAINED,1);
  send(M.CHAINING,2);
  send(M.BECOME_TARGET,undefined,[target(0)]);
  send(M.CHAINED,2);
  send(M.CHAIN_SOLVING,2);
  send(M.BECOME_TARGET,undefined,[target(1)]);
  assert.equal(tracker.targets(2),1);
  assert.equal(tracker.targets(1),2);
  send(M.CHAIN_SOLVED,2);
  assert.equal(tracker.targets(2),0);
  assert.equal(tracker.targets(1),2);
  send(M.CHAIN_SOLVING,1);
  send(M.CHAIN_SOLVED,1);
  assert.equal(tracker.targets(1),0);
});

test('both Fields can be targeted, and stale links never cross a new chain, turn or duel boundary', () => {
  for (const type of [M.CHAIN_NEGATED,M.CHAIN_DISABLED,M.CHAIN_END,M.NEW_TURN,M.WIN,M.CHAINING]) {
    const tracker = createFieldTargetTracker();
    tracker.observe({type:M.CHAINING,chain_size:1},C);
    tracker.observe({type:M.BECOME_TARGET,cards:[target(0),target(1)]},C);
    assert.equal(tracker.targets(1),3);
    tracker.observe({type,chain_size:1},C);
    assert.equal(tracker.targets(1),0);
  }
});

for (const code of [885016,101403071]) {
  for (const player of [0,1]) {
    test('protects own Field but will not spend ' + code + ' on the other side alone, controller ' + player, () => {
      const prompt = { type:M.SELECT_EFFECTYN, code, controller:player, player, description:96n,
        location:L.GRAVE, sequence:0, position:5 };
      for (const [occupied,targets,yes] of [[true,1 << player,true],[true,1 << (1-player),false],
        [true,3,true],[false,0,false],[true,0,true]]) {
        const response = chooseNativeAIResponse(prompt, { constants:C, fieldProtection:{occupied,targets} });
        assert.deepEqual(response,{ type:R.SELECT_EFFECTYN, yes });
      }
      const noField = { occupied:false, targets:0 };
      for (const other of [{code:123},{description:0n},{location:L.HAND},{controller:1-player},{overlay_sequence:0}]) {
        assert.equal(fieldProtectionChoice({...prompt,...other},noField), undefined);
      }
    });
  }
}

test('the illustrated and text-only Field sets are audited once per native card', () => {
  assert.equal(fields.length,344);
  assert.equal(new Set(fields.map(f => f.cardId)).size,344);
  assert.equal(fields.filter(f => f.textOnly).length,5);
});

// The full matrix is available via node scripts/audit-field-coexistence.mjs.
// Unit runs cover both baseline directions and each exceptional rule branch.
for (const code of [50913601,59197169,4064256,71650854,57554544,885016,101403071]) {
  const field = fields.find(f => +f.cardId === code);
  test('two native Field Zones, owner and controller transitions, effects and removal · ' + field.name, async () => {
    const row = await verifyFieldCoexistence(inputs,core,field);
    const sets = row.steps.filter(step => step.set);
    assert.equal(sets.length,2);
    assert.ok(sets.every(step => step.survivor === row.steps[0].opposing));
    assert.deepEqual(sets.map(step => step.owner),[code === 71650854 ? null : 1,0]);
    assert.ok(row.steps.some(step => step.bothEffects));
    assert.equal(row.resolutions.length,3);
    if (code === 57554544) assert.deepEqual(sets[0].triggers,[code]);
    if (code === 71650854) assert.ok(row.steps.some(step => step.forbiddenWhileActive));
    if ([885016,101403071].includes(code)) {
      const protectedFields = row.steps.filter(step => step.protected);
      assert.deepEqual(protectedFields.map(step => step.controller),[0,1]);
      assert.equal(protectedFields[1].declinedForRival,true);
    }
  });
}
