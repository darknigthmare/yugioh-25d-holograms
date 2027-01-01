import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { FIELD_SPELL_COVERAGE, filterFieldSpellCoverage, getFieldSpellCoverageSummary } from '../src/ui/FieldSpellCoverage.js';
import { NATIVE_FIELD_COVERAGE_SNAPSHOT } from '../src/ui/NativeFieldCoverageSnapshot.js';
import { nativeFieldCoverageSnapshot } from '../scripts/generate-native-field-coverage.mjs';
import { FieldSpellAtlas } from '../src/ui/FieldSpellAtlas.js';

test('native atlas availability preserves distinct legacy, initialization, effect and geometry evidence', () => {
  const summary = getFieldSpellCoverageSummary();
  assert.equal(summary.total, 339);
  assert.equal(summary.implementedRules, 29);
  assert.equal(summary.nativeAvailable, 339);
  assert.equal(summary.nativeBundled, 339);
  assert.equal(summary.nativeInitialized, 339);
  assert.equal(summary.nativeEffectTested, 339);
  assert.equal(summary.nativeIntegrationTested, 0);
  assert.equal(summary.dedicatedGeometry, 339);
  assert.equal(summary.inspectedGeometry, 339);
  assert.equal(summary.sourceReconstructedGeometry, 339);
  assert.equal(filterFieldSpellCoverage({ status: 'playable' }).length, 29);
  assert.equal(filterFieldSpellCoverage({ status: 'pending-rules' }).length, 310);
  assert.equal(filterFieldSpellCoverage({ status: 'playable', engine: 'native' }).length, 339);
  assert.equal(filterFieldSpellCoverage({ status: 'pending-rules', engine: 'native' }).length, 0);
  assert.equal(filterFieldSpellCoverage({ status: 'native-effect-tested', engine: 'native' }).length, 339);
  assert.equal(FIELD_SPELL_COVERAGE.some(card => card.nativeInitialized && !card.nativeEffectTested), false);
});

test('compact UI proof agrees with each native audit record rather than declaring all effects tested', async () => {
  const report = JSON.parse(await readFile(new URL('../docs/audits/artifacts/native-field-runtime-continuation-2026-10-08.json', import.meta.url), 'utf8'));
  assert.deepEqual(NATIVE_FIELD_COVERAGE_SNAPSHOT, nativeFieldCoverageSnapshot(report));
  assert.equal(NATIVE_FIELD_COVERAGE_SNAPSHOT.summary.passedScenarios, 406);
  assert.equal(NATIVE_FIELD_COVERAGE_SNAPSHOT.summary.scenarios, 406);
  assert.equal(Object.isFrozen(NATIVE_FIELD_COVERAGE_SNAPSHOT.effectTestedCardIds), true);
  for (const card of FIELD_SPELL_COVERAGE) {
    const row = report.matrix.find(row => String(row.canonicalCode) === card.cardId);
    assert.equal(card.nativeScriptBundled, row.bundled);
    assert.equal(card.nativeInitialized, row.initialized);
    assert.equal(card.nativeEffectTested, row.effectTested);
    assert.equal(card.nativeIntegrationTested, row.integrationTested);
    assert.equal(card.nativeRulesSourceUrl,
      `https://github.com/ProjectIgnis/CardScripts/blob/${report.resources.sources.scripts.commit}/${row.scriptPath}`);
  }
});

test('new releases retain regional publication status independently of engine availability', () => {
  const announced = FIELD_SPELL_COVERAGE.find(card => card.cardId === '12845564');
  assert.equal(announced.publication.status, 'announced');
  assert.equal(announced.gameplayImplemented, false);
  assert.equal(announced.nativeGameplayAvailable, true);
  assert.equal(announced.nativeEffectTested, true,
    'Angelechy has an explicit native opposing-zone placement regression after the core upgrade');
  assert.match(announced.nativeRulesSourceUrl, /pre-release\/c101402095\.lua$/);
  assert.equal(FIELD_SPELL_COVERAGE.some(card => card.cardId.startsWith('101403')), false);
});

function viewStub(engine) {
  const nodes = new Map();
  const node = selector => {
    if (!nodes.has(selector)) nodes.set(selector, { textContent: '', hidden: false, replaceChildren() {},
      querySelector() { return node(`${selector}/option`); } });
    return nodes.get(selector);
  };
  node('#field-atlas-source').parentElement = node('figure');
  return { engine, visible: false, generation: 0, preview: null,
    detail: { querySelectorAll: () => [], classList:{toggle(){}} },
    dialog: { querySelector: node, querySelectorAll: () => [] },
    files:node('#field-atlas-files'), report:node('#field-atlas-report'),
    remove:node('#field-atlas-remove'), upload:node('#field-atlas-import'),
    filter: node('filter'), render() {}, nodes };
}

test('atlas text explains 339 native available cards and 339 scenario-tested fields separately', async () => {
  const view = viewStub('native');
  FieldSpellAtlas.prototype.open.call(view);
  const summary = view.nodes.get('#field-atlas-summary').textContent;
  assert.match(summary, /339 effets disponibles/);
  assert.match(summary, /339 Terrains vérifiés en scénarios/);
  assert.match(summary, /339 illustrations originales/);
  assert.match(summary, /339 cartes complètes/);
  view.visible = false;
  const newField = FIELD_SPELL_COVERAGE.find(card => card.cardId === '12845564');
  await FieldSpellAtlas.prototype.select.call(view, newField);
  assert.equal(view.files.hidden, true, 'the 339 supplied images cannot be replaced');
  assert.match(view.nodes.get('#field-atlas-rule-status').textContent, /initialisation vérifiée/);
  assert.match(view.nodes.get('#field-atlas-rule-status').textContent, /Effet vérifié en scénario/);
  // Retain the weaker-evidence label contract for a future new catalogue entry.
  const initializedOnly = { ...newField, nativeEffectTested: false };
  await FieldSpellAtlas.prototype.select.call(view, initializedOnly);
  assert.match(view.nodes.get('#field-atlas-rule-status').textContent, /Scénarios d’effets à compléter/);
  assert.equal(view.nodes.get('#field-atlas-rules-link').textContent, 'Source de l’effet — Project Ignis');
  await FieldSpellAtlas.prototype.select.call(view, newField);
  assert.match(view.nodes.get('#field-atlas-publication').textContent, /Sortie annoncée/);
  const legacy = viewStub('legacy');
  FieldSpellAtlas.prototype.open.call(legacy);
  assert.match(legacy.nodes.get('#field-atlas-summary').textContent, /29 effets jouables/);
});
