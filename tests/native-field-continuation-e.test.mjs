import assert from 'node:assert/strict';
import test from 'node:test';
import { auditNativeFieldContinuationE } from '../scripts/native-field-continuation-e.mjs';
import { OcgMessageType as M } from '../src/core/native/vendor/ocgcore/index.js';

const report = await auditNativeFieldContinuationE();

test('continuation E covers the last 131 singly exercised Fields in numeric order after C', () => {
  assert.equal(report.baseline.scenarios, 456);
  assert.equal(report.baseline.fieldsWithMultipleScenarios, 76);
  assert.deepEqual(report.summary, {
    scenarios: 131, passedScenarios: 131, distinctFields: 131, combinedScenarios: 587,
    fieldsWithMultipleScenarios: 207, catalogue: 339
  });
  assert.ok(report.fieldCoverage.every(field => field.code >= 45383307 && field.before === 1 && field.after === 2 && field.scenarios.length === 1));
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
    assert.equal(field.effectiveScriptSha256, field.scriptSha256);
    assert.ok(scenario.messages.some(m => m.type === M.CHAINING && m.code === field.sourceCode));
    assert.ok(scenario.messages.some(m => m.type === M.CHAIN_SOLVED));
    assert.ok(scenario.messages.some(m => m.type === M.CHAIN_END));
    assert.ok(!scenario.messages.some(m => m.type === M.RETRY));
    // One idle command and one query are used to activate and verify the Field.
    // Supplementary branches must exercise gameplay beyond that point.
    assert.ok(scenario.queries.length > 1);
    assert.ok(scenario.decisions.filter(d => d.prompt.type === M.SELECT_IDLECMD).length >= 2);
  });
}
