import test from 'node:test';
import assert from 'node:assert/strict';
import { filterFieldSpellCoverage as search } from '../src/ui/FieldSpellCoverage.js';
import { addAtlasField, supplementaryChecks } from '../src/ui/FieldSpellAtlas.js';
import atlas from '../src/ui/FieldAtlasEvidence.json' with { type: 'json' };
import progress from '../src/ui/DuelProgressSnapshot.json' with { type: 'json' };
import { countFieldScenarios, distinctFieldRuns } from '../scripts/field-atlas-evidence.mjs';

test('Field filters separate native free play, forbidden cards and printed TCG limits', () => {
  const count = status => search({ status, engine:'native' }).length;
  assert.equal(count('eligible'), 327);
  assert.equal(count('restricted'), 5);
  assert.equal(count('outside'), 10);
  assert.deepEqual(search({ status:'forbidden' }).map(c => c.name), ['Mystic Mine', 'Secret Village of the Spellcasters']);
  assert.equal(count('outside') + count('forbidden') + count('eligible'), count('playable'));
  assert.ok(search({ query:'Rock monsters' }).some(c => !c.rulesText && /rock monsters/i.test(c.effectText)));
});

test('each field has three distinct effect sequences and replacement checks stay separate', () => {
  const list = search();
  assert.equal(list.length, atlas.summary.total);
  assert.ok(list.every(c => c.scenarioCount >= 3));
  assert.equal(search({ status:'three-plus' }).length, 339);
  assert.equal(atlas.summary.multiple, list.length);
  const metrics = new Map(progress.metrics.map(([id,,n,total]) => [id, [n,total]]));
  const supplement = Object.keys(supplementaryChecks);
  assert.equal(supplement.length,5);
  assert.ok(supplement.every(id => !atlas.catalogue[id]));
  const total = list.length + supplement.length;
  assert.equal(total,344);
  for (const key of ['fieldCatalogue','fieldEffects','fieldSet','fieldMultiple']) {
    assert.deepEqual(metrics.get(key), [total,total],key);
  }
  assert.deepEqual(metrics.get('fieldImages'), [list.length,total]);
  assert.equal(metrics.get('scenarios')[0] + metrics.get('fieldBranches')[0], atlas.summary.scenarios);
  assert.deepEqual(metrics.get('fieldTriple'), [339,339]);
  assert.deepEqual(metrics.get('productGuide'), [1349,1349]);
  assert.equal(atlas.summary.scenarios, 1028);
  assert.equal(atlas.summary.distinct, 1027);
  assert.equal(atlas.summary.triple, 339);
  assert.equal(atlas.catalogue[1050355].scenarios, 3);
});

test('different queries on one native sequence do not inflate Field coverage', () => {
  const a = { messages:[{type:1}], decisions:[{response:0}], queries:[] };
  const b = { ...a, queries:[{lp:7500}] };
  const c = { ...a, decisions:[{response:1}] };
  assert.deepEqual(distinctFieldRuns([a,b,c]), [a,c]);
});

test('do not double count a repeated card, a repeated scenario or a failure', () => {
  const row = { id:'same', status:'passed', fields:[123,123,456] };
  const measure = rows => countFieldScenarios([123,456], rows);
  assert.deepEqual([...measure([row])], [[123,1],[456,1]]);
  assert.throws(() => measure([row,row]), /Duplicate/);
  assert.throws(() => measure([{...row,status:'failed'}]));
  assert.throws(() => measure([{...row,fields:[789]}]), /Unknown/);
});

test('repeated clicks, disappearing entries and a changed selection cannot add an old Field', async () => {
  let complete;
  let calls = 0;
  const view = { generation:1, visible:true, add:{disabled:false}, feedback:{},
    selection:search({status:'eligible'})[0],
    addCard:async (id, current) => {
      calls++;
      await new Promise(resolve => { complete = resolve; });
      assert.equal(current(), false);
      return 'unexpected';
    } };
  const pending = addAtlasField(view);
  await addAtlasField(view);
  view.selection = search({status:'forbidden'})[0];
  view.generation++;
  view.feedback.textContent = '';
  complete();
  await pending;
  assert.equal(view.feedback.textContent, '');
  assert.equal(view.add.disabled, true);
  view.add.disabled = false;
  await addAtlasField(view);
  view.selection = search({status:'outside'})[0];
  await addAtlasField(view);
  assert.equal(calls, 1);
});
