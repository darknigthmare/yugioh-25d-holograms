import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { createNativeTcgCardTemplate } from '../src/core/native/NativeCardCatalogue.js';
import { FIELD_SPELL_ENVIRONMENT_CATALOG } from '../src/ui/FieldSpellEnvironmentCatalog.js';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { runNativeFieldContinuationC } from './native-field-continuation-c.mjs';
import { runNativeFieldContinuationD } from './native-field-continuation-d.mjs';
import { runNativeFieldContinuationE } from './native-field-continuation-e.mjs';

import { runNativeFieldContinuationF, runNativeDreamMirrorExtra } from './native-field-continuation-f.mjs';
import { runNativeFieldContinuationG } from './native-field-continuation-g.mjs';
import { runNativeFieldContinuationH } from './native-field-continuation-h.mjs';
import { runNativeFieldContinuationI } from './native-field-continuation-i.mjs';
import { runNativeFieldContinuationJ } from './native-field-continuation-j.mjs';
const original = new URL('../docs/audits/artifacts/native-field-runtime-continuation-2026-10-08.json', import.meta.url);
const atlas = new URL('../src/ui/FieldAtlasEvidence.json', import.meta.url);

export function countFieldScenarios(ids, rows) {
  const keys = new Set();
  const counts = new Map(ids.map(id => [Number(id), 0]));
  for (const row of rows) {
    assert.ok(row.id && !keys.has(row.id), 'Duplicate Field scenario ' + row.id);
    keys.add(row.id);
    assert.equal(row.status, 'passed', row.id + ' ' + (row.error || ''));
    assert.ok(row.fields.length, row.id);
    for (const code of new Set(row.fields)) {
      assert.ok(counts.has(code), 'Unknown Field ' + code);
      counts.set(code, counts.get(code) + 1);
    }
  }
  return counts;
}

// The baseline has two Dream Mirror runs that observe different queries
// along the same sequence of decisions. Count that sequence only once for
// the number of distinct situations in the Atlas. Keep both raw test results.
export function distinctFieldRuns(rows) {
  const traces = new Map();
  for (const row of rows) {
    const trace = createHash('sha256').update(JSON.stringify([row.messages, row.decisions])).digest('hex');
    const seen = traces.get(trace);
    if (!seen) traces.set(trace, row);
    // One run can also check an effect on a second Field in the same duel.
    else if (row.fields) traces.set(trace, { ...seen, fields:[...new Set([...seen.fields, ...row.fields])] });
  }
  return [...traces.values()];
}

export async function collectFieldRuns(inputs, core) {
  const bytes = await readFile(original);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),
    '420219317a89ab1dc1c7dbd8d766c8e042d972e58176a0d2d4ba2c366ecaa3ac');
  const baseline = JSON.parse(bytes);
  assert.equal(inputs.coreBuild.wasmSha256, baseline.coreWasmSha256);
  assert.deepEqual(core.getVersion(), baseline.nativeApi);
  const rows = [...baseline.scenarios];
  for (const run of [runNativeFieldContinuationC, runNativeFieldContinuationD, runNativeFieldContinuationE]) {
    rows.push(...await run(inputs, core));
  }
  const previous = distinctFieldRuns(rows);
  const added = [];
  for (const run of [runNativeFieldContinuationF, runNativeFieldContinuationG, runNativeFieldContinuationH,
    runNativeFieldContinuationI, runNativeFieldContinuationJ, runNativeDreamMirrorExtra]) {
    added.push(...await run(inputs, core));
  }
  return { historical:baseline.scenarios.length, rows, previous, added };
}

export async function collectFieldEvidence(inputs, core) {
  const { historical, rows, previous, added } = await collectFieldRuns(inputs, core);
  const ids = FIELD_SPELL_ENVIRONMENT_CATALOG.map(f => f.cardId);
  countFieldScenarios(ids, [...rows, ...added]);
  const distinct = distinctFieldRuns([...previous, ...added]);
  assert.equal(distinct.length, previous.length + added.length, 'Duplicate sequence in new Field cases');
  const counts = countFieldScenarios(ids, distinct);
  const catalogue = {};
  for (const [id, scenarios] of counts) {
    const card = createNativeTcgCardTemplate(inputs.resources, id);
    if (card) assert.equal(Number(card.id), id);
    assert.ok(scenarios > 0);
    catalogue[id] = { scenarios, limit:card?.tcgCopyLimit ?? null };
  }
  const summary = {
    scenarios: rows.length + added.length, additional: rows.length + added.length - historical,
    distinct: distinct.length, triple: [...counts.values()].filter(n => n >= 3).length,
    multiple: [...counts.values()].filter(n => n > 1).length,
    total: counts.size
  };
  return { summary, catalogue };
}

export async function verifyFieldEvidence(inputs, core, write = false) {
  const result = await collectFieldEvidence(inputs, core);
  const json = JSON.stringify(result, null, 2) + '\n';
  if (write) await writeFile(atlas, json);
  else assert.equal(await readFile(atlas, 'utf8'), json, 'Refresh the Field Atlas evidence');
  return result.summary;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const inputs = await loadNativeAuditInputs();
  const core = await inputs.coreModule.default({ ...inputs.initializer, sync:true });
  const result = await verifyFieldEvidence(inputs, core, process.argv.includes('--write'));
  console.log(result);
}
