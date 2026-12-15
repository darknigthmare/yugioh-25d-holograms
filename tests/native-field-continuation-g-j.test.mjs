import test from 'node:test';
import assert from 'node:assert/strict';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';
import { collectFieldRuns, countFieldScenarios, distinctFieldRuns } from '../scripts/field-atlas-evidence.mjs';
import { OcgMessageType as M } from '../src/core/native/vendor/ocgcore/index.js';
import atlas from '../src/ui/FieldAtlasEvidence.json' with { type: 'json' };

const inputs = await loadNativeAuditInputs();
const core = await inputs.coreModule.default({ ...inputs.initializer, sync:true });
const { previous, rows, added } = await collectFieldRuns(inputs, core);
const ids = Object.keys(atlas.catalogue);
const sequences = distinctFieldRuns([...rows, ...added]);
const newGroups = added.filter(row => /^continuation-[ghij]-/.test(row.id));

test('all Field sequences are counted once, including an exchange that checks two Fields', () => {
  assert.equal(rows.length, 719);
  assert.equal(previous.length, 718);
  assert.equal(added.length, 309);
  assert.equal(rows.length + added.length, atlas.summary.scenarios);
  assert.equal(sequences.length, previous.length + added.length);
  assert.equal(sequences.length, atlas.summary.distinct);
  const old = countFieldScenarios(ids, previous);
  const next = countFieldScenarios(ids, sequences);
  const all = countFieldScenarios(ids, [...rows, ...added]);
  assert.equal(all.get(1050355), 4);
  assert.equal(next.get(1050355), 3);
  assert.equal(next.get(74665651), 3);
  assert.equal(newGroups.length, 168);
  assert.equal(new Set(newGroups.map(r => r.fields[0])).size, 168);
  for (const [id, n] of next) {
    assert.equal(n, Math.max(3, old.get(id)), 'Unexpected number of distinct sequences on ' + id);
    assert.equal(n, atlas.catalogue[id].scenarios);
  }
});

for (const row of newGroups) {
  test(row.id, () => {
    assert.equal(row.status, 'passed', row.error);
    assert.equal(row.fields.length, 1);
    assert.deepEqual(row.errors, []);
    assert.ok(row.queries.length >= 2 && row.decisions.length > 0);
    const field = row.fixtureCards.find(c => c.canonicalCode === row.fields[0]);
    assert.ok(field?.scriptPath);
    assert.match(field.scriptSha256, /^[a-f0-9]{64}$/);
    const correction = row.scriptCorrections.find(c => c.cardId === field.sourceCode);
    if (correction) {
      assert.ok([43940008,11808215].includes(field.sourceCode));
      assert.equal(correction.upstreamSha256, field.scriptSha256);
    }
    assert.equal(field.effectiveScriptSha256, correction?.correctedSha256 ?? field.scriptSha256);
    assert.ok(!row.messages.some(m => m.type === M.RETRY));
    assert.ok(row.messages.some(m => m.type === M.CHAINING && m.code === field.sourceCode));
    assert.ok(row.messages.some(m => m.type === M.CHAIN_END));
  });
}
