import test from 'node:test';
import assert from 'node:assert/strict';
import { fieldProtectionState, fieldProtectionChoice } from '../src/core/native/NativeFieldProtection.js';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';
import { rivalScenarios, playRivalScenario } from '../scripts/audit-field-rivals.mjs';

const inputs = await loadNativeAuditInputs();
const core = await inputs.coreModule.default({ ...inputs.initializer,sync:true });
const flag = 0x1000;
const prompt = { player:1, controller:1, code:885016, location:16, description:96n };

test('a replaced destruction can retain the status bit after its cause is gone', () => {
  for (const [reason,expected] of [[0x40,true],[0x41,true],[0,false],[0x400,false],[0x1000040,false],[undefined,true]]) {
    const field = { nativeQuery:{ status:flag,reason,get code() { assert.fail('Card identity is private'); } } };
    const state = fieldProtectionState(field,flag,3);
    assert.deepEqual(state,{ occupied:true,threatened:expected,targets:3 });
    assert.equal(fieldProtectionChoice(prompt,state),expected);
  }
});

test('Blockout Curtain keeps its own on-field replacement and declines only the GY replacement', () => {
  const code = 53167658;
  const desc = BigInt(code) << 20n;
  const field = { occupied:true,threatened:true,targets:3 };
  const grave = { ...prompt,code,description:desc+1n };
  assert.equal(fieldProtectionChoice(grave,field),false);
  assert.equal(fieldProtectionChoice({...grave,description:Number(desc+1n)},field),false);
  for (const update of [{location:8,description:desc},{description:96n},{controller:0},{overlay_sequence:0}]) {
    assert.equal(fieldProtectionChoice({...grave,...update},field),undefined);
  }
});

test('two protection cards, two controllers, both registration orders and four independent threats', () => {
  assert.equal(rivalScenarios.length,128);
  const keys = rivalScenarios.map(c=>[c.name,c.protection,c.ai,c.reverse].join('/'));
  assert.equal(new Set(keys).size,128);
});

// Full matrix via node scripts/audit-field-rivals.mjs. Include all competing
// replacements in the unit run and a reversed order for each of the four.
for (const trial of rivalScenarios.filter(c => c.ai === Number(c.reverse) &&
  (c.protection === 885016 ? c.kind === 'heavy-storm' : c.kind === 'twin-twisters'))) {
  test('native concurrent replacements · ' + trial.name + ' · AI ' + trial.ai, async () => {
    const row = await playRivalScenario(inputs,core,trial);
    assert.deepEqual(row.actual,row.expected);
    assert.deepEqual(row.final,row.expectedFields);
    assert.deepEqual(row.recovery,row.recoveryExpected);
    assert.equal(row.saved,Boolean(row.recoveryExpected.length));
    assert.equal(row.passed,true);
  });
}
