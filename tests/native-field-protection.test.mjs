import test from 'node:test';
import assert from 'node:assert/strict';
import { fieldProtectionState, fieldProtectionChoice } from '../src/core/native/NativeFieldProtection.js';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';
import { fieldProtectionScenarios, playProtectionScenario } from '../scripts/audit-field-protection.mjs';

const inputs = await loadNativeAuditInputs();
const core = await inputs.coreModule.default({ ...inputs.initializer,sync:true });
const flag = 0x1000;
const prompt = { player:1, controller:1, code:885016, location:16, description:96n };

test('only the current status bit is read and no card identity is forwarded', () => {
  const unknown = () => assert.fail('Card identity must remain private');
  for (const [status,targets,expected] of [[0,0,false],[0x400,3,false],[flag,1,true],[flag|16,0,true]]) {
    const field = { get nativeCode() { return unknown(); }, nativeQuery:{ status,get code() { return unknown(); } } };
    const state = fieldProtectionState(field,flag,targets);
    assert.deepEqual(state,{ occupied:true,threatened:expected,targets });
    assert.equal(fieldProtectionChoice(prompt,state),expected);
  }
  assert.equal(fieldProtectionChoice(prompt,fieldProtectionState(null,flag,2)),false);
});

test('missing status data preserves the public-target fallback, and unrelated prompts fall through', () => {
  for (const field of [fieldProtectionState({},flag,1),fieldProtectionState({nativeQuery:{}},flag,1),
    fieldProtectionState({nativeQuery:{ status:0 }},0,1)]) {
    assert.equal(field.threatened,undefined);
    assert.equal(fieldProtectionChoice(prompt,field),false);
    assert.equal(fieldProtectionChoice(prompt,{...field,targets:2}),true);
    assert.equal(fieldProtectionChoice(prompt,{...field,targets:0}),true);
  }
  const state = fieldProtectionState({nativeQuery:{status:0}},flag,0);
  for (const other of [{code:43898403},{description:0n},{location:2},{controller:0},{overlay_sequence:0}]) {
    assert.equal(fieldProtectionChoice({...prompt,...other},state),undefined);
  }
});

for (const trial of fieldProtectionScenarios) {
  test('native Field protection · ' + trial.protection + ' · AI ' + trial.ai + ' · ' + trial.name, async () => {
    const row = await playProtectionScenario(inputs,core,trial);
    assert.equal(row.actual,trial.expected);
    assert.deepEqual(row.fields,trial.fields);
    if (trial.expected !== true && trial.fields[1] !== null) assert.equal(row.recovery,true);
    assert.equal(row.passed,true);
  });
}
