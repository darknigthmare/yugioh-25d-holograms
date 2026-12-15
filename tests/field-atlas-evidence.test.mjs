import test from 'node:test';
import assert from 'node:assert/strict';
import { filterFieldSpellCoverage as search } from '../src/ui/FieldSpellCoverage.js';
import { addAtlasField } from '../src/ui/FieldSpellAtlas.js';
import atlas from '../src/ui/FieldAtlasEvidence.json' with { type: 'json' };
import progress from '../src/ui/DuelProgressSnapshot.json' with { type: 'json' };
import { countFieldScenarios } from '../scripts/field-atlas-evidence.mjs';

test('Field filters separate native free play, forbidden cards and printed TCG limits', () => {
  const count = status => search({ status, engine:'native' }).length;
  assert.equal(count('eligible'), 328);
  assert.equal(count('restricted'), 5);
  assert.equal(count('outside'), 10);
  assert.deepEqual(search({ status:'forbidden' }).map(c => c.name), ['Mystic Mine']);
  assert.equal(count('outside') + count('forbidden') + count('eligible'), count('playable'));
  assert.ok(search({ query:'Rock monsters' }).some(c => !c.rulesText && /rock monsters/i.test(c.effectText)));
});

test('each field has a second effect case and replacement checks stay separate', () => {
  const list = search();
  assert.equal(list.length, atlas.summary.total);
  assert.ok(list.every(c => c.scenarioCount >= 2));
  assert.equal(search({ status:'three-plus' }).length, 31);
  assert.equal(atlas.summary.multiple, list.length);
  const metrics = new Map(progress.metrics.map(([id,,n,total]) => [id, [n,total]]));
  assert.deepEqual(metrics.get('fieldSet'), [339,339]);
  assert.deepEqual(metrics.get('fieldMultiple'), [339,339]);
  assert.equal(metrics.get('scenarios')[0] + metrics.get('fieldBranches')[0], atlas.summary.scenarios);
  assert.equal(atlas.summary.scenarios, 719);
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
