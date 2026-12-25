import assert from 'node:assert/strict';
import test from 'node:test';
import { auditNativeFieldContinuationD } from '../scripts/native-field-continuation-d.mjs';
import { OcgMessageType as M } from '../src/core/native/vendor/ocgcore/index.js';

const report = await auditNativeFieldContinuationD();

test('continuation D exercises the first 132 singly tested Fields in numeric order', () => {
  assert.equal(report.baseline.scenarios, 456);
  assert.equal(report.baseline.fieldsWithMultipleScenarios, 76);
  assert.deepEqual(report.summary, {
    scenarios: 132, passedScenarios: 132, distinctFields: 132, combinedScenarios: 588,
    fieldsWithMultipleScenarios: 208, catalogue: 339
  });
  assert.ok(report.fieldCoverage.every(field => field.before === 1 && field.after === 1 + field.scenarios.length));
  assert.equal(new Set(report.fieldCoverage.flatMap(f => f.scenarios)).size, report.scenarios.length);
});

for (const scenario of report.scenarios) {
  test(scenario.id, () => {
    assert.equal(scenario.status, 'passed', scenario.error);
    assert.deepEqual(scenario.errors, []);
    assert.equal(scenario.fields.length, 1);
    const field = scenario.fixtureCards.find(card => card.canonicalCode === scenario.fields[0]);
    assert.ok(field?.scriptPath);
    assert.match(field.scriptSha256, /^[a-f0-9]{64}$/);
    const correction = scenario.scriptCorrections.find(c => c.cardId === field.canonicalCode);
    if (correction) {
      assert.ok([11808215, 43940008].includes(field.canonicalCode));
      assert.equal(correction.upstreamSha256, field.scriptSha256);
    }
    assert.equal(field.effectiveScriptSha256, correction?.correctedSha256 ?? field.scriptSha256);
    assert.ok(scenario.messages.some(m => m.type === M.CHAINING && m.code === field.sourceCode));
    assert.ok(scenario.messages.some(m => m.type === M.CHAIN_SOLVED));
    assert.ok(scenario.messages.some(m => m.type === M.CHAIN_END));
    assert.ok(!scenario.messages.some(m => m.type === M.RETRY));
    // A chain response during activation may exercise an entire branch
    // before returning to the next idle command.
    assert.ok(scenario.queries.length > 1);
    assert.ok(scenario.decisions.length > 1);
  });
}
