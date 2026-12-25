import assert from 'node:assert/strict';
import test from 'node:test';
import { auditNativeFieldContinuationF, runNativeDreamMirrorExtra } from '../scripts/native-field-continuation-f.mjs';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';
import { OcgMessageType as M } from '../src/core/native/vendor/ocgcore/index.js';

const report = await auditNativeFieldContinuationF();

test('continuation F adds a third scenario to 140 distinct Fields from the V16 baseline', () => {
  assert.equal(report.baseline.scenarios, 719);
  assert.equal(report.baseline.fieldsWithThreeOrMoreScenarios, 31);
  assert.deepEqual(report.summary, {
    scenarios: 140, passedScenarios: 140, distinctFields: 140, combinedScenarios: 859,
    fieldsWithMultipleScenarios: 339, fieldsWithThreeOrMoreScenarios: 171, catalogue: 339
  });
  assert.equal(new Set(report.fieldCoverage.map(f => f.code)).size, report.scenarios.length);
  for (const field of report.fieldCoverage) {
    assert.equal(field.before, 2);
    assert.equal(field.after, 3);
    assert.equal(field.scenarios.length, 1);
    const row = report.scenarios.find(s => s.id === field.scenarios[0]);
    assert.deepEqual(row.fields, [field.code]);
  }
});

function assertNativeEvidence(scenario) {
  assert.equal(scenario.status, 'passed', scenario.error);
  assert.deepEqual(scenario.errors, []);
  assert.deepEqual(scenario.scriptCorrections, []);
  const field = scenario.fixtureCards.find(card => card.canonicalCode === scenario.fields[0]);
  assert.ok(field?.scriptPath);
  assert.match(field.scriptSha256, /^[a-f0-9]{64}$/);
  assert.equal(field.effectiveScriptSha256, field.scriptSha256);
  const links = scenario.messages.filter(m => m.type === M.CHAINING);
  assert.equal(links[0]?.code, field.sourceCode);
  assert.ok(scenario.messages.some(m => m.type === M.CHAIN_SOLVED));
  assert.ok(scenario.messages.some(m => m.type === M.CHAIN_END));
  assert.ok(!scenario.messages.some(m => m.type === M.RETRY));
  assert.ok(scenario.queries.length >= 2);
  const commands = scenario.decisions.filter(d => d.prompt.type === M.SELECT_IDLECMD);
  // An opposing response to the activation itself can complete the
  // interaction before the player receives another idle command.
  assert.ok(commands.length >= 2 || links.some(m => m.controller === 1 && m.chain_size === 2));
}

for (const scenario of report.scenarios) {
  test(scenario.id, () => assertNativeEvidence(scenario));
}

test('Dream Mirror separately handles a single Special Summon event involving four monsters', async () => {
  const inputs = await loadNativeAuditInputs();
  const core = await inputs.coreModule.default({ ...inputs.initializer, sync: true });
  const [extra, ...others] = await runNativeDreamMirrorExtra(inputs, core);
  assert.equal(others.length, 0);
  assertNativeEvidence(extra);
  assert.deepEqual(extra.fields, [1050355]);
  assert.ok(!report.scenarios.some(row => row.id === extra.id));
  const current = report.scenarios.find(row => row.fields.includes(1050355));
  assert.notDeepEqual(extra.decisions, current.decisions);
  assert.equal(extra.messages.filter(m => m.type === M.SPSUMMONING).length, 4);
  assert.equal(extra.messages.filter(m => m.type === M.SPSUMMONED).length, 1);
  assert.deepEqual(extra.messages.filter(m => m.type === M.DAMAGE), [{ type: M.DAMAGE, player: 1, amount: 300 }]);
});
