import test from 'node:test';
import assert from 'node:assert/strict';
import { SEALED_CARD_IDS, getSealedCard } from '../src/sealed/Products.js';
import { FINISHES } from '../src/sealed/Finishes.js';
import { printReferences, hasPrintReference, printDescription } from '../src/sealed/PrintReferences.js';
import { readPackLogo } from '../src/sealed/PackPreferences.js';
import { createNativeTcgCardTemplate } from '../src/core/native/NativeCardCatalogue.js';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';

test('each passcode has a matching local TCG identity, full description and at least one reference', async () => {
  const { resources } = await loadNativeAuditInputs();
  const pairs = new Set(), editions = new Set(), finishes = new Set();
  for (const id of SEALED_CARD_IDS) {
    const template = createNativeTcgCardTemplate(resources,id);
    const card = getSealedCard(id);
    assert.equal(template.id,card.id);
    assert.equal(template.name,card.name);
    assert.ok(template.desc);
    assert.equal(printDescription(card),template.desc);
    assert.ok(Object.keys(FINISHES).some(key => hasPrintReference(id,key)));
    for (const key of Object.keys(FINISHES)) {
      const refs = printReferences(id,key);
      assert.ok(Object.isFrozen(refs));
      for (const ref of refs) {
        assert.ok(Object.isFrozen(ref));
        assert.match(ref.code,/^[A-Z0-9]+-[A-Z0-9]+$/);
        assert.ok(ref.expansion.length);
        if (ref.cid) assert.equal(ref.cid, card.fieldRestriction.konamiId);
        pairs.add(id+'/'+key);
        editions.add(id+'/'+key+'/'+ref.code);
        finishes.add(key);
      }
    }
  }
  assert.equal(pairs.size,1057);
  assert.equal(editions.size,2156);
  assert.equal(finishes.size,Object.keys(FINISHES).length);
});

test('references never promote free proxies to a documented printing', () => {
  for (const [id,key,code] of [
    [78710386,'super','DUAD-EN095'],[7917970,'ultra','BLGG-EN015'],
    [43236494,'ultra','BLMM-EN036'],[95376428,'common','SECE-EN066'],
    [89631139,'ghost','GFP2-EN175'],[26202165,'parallel','HL2-EN003'],
    [5318639,'platinum','NKRT-EN040'],[12845564,'common','BETB-EN095']
  ]) assert.ok(printReferences(id,key).some(r => r.code === code));
  for (const id of [0,-1,'89631139',[],{},101402095]) assert.equal(hasPrintReference(id,'common'),false);
  for (const key of ['constructor','toString','ghost','unknown',null]) assert.equal(hasPrintReference(14558127,key),false);
  assert.equal(hasPrintReference(84013237,'parallel'),false);
});

test('logo import rejects URLs, vectors, wrong file signatures and oversized data before decoding', async () => {
  for (const file of [
    null, 'https://example.org/file', new Blob(['<svg/>'],{type:'image/svg+xml'}),
    new Blob(['<svg/>'],{type:'image/png'}),new Blob(['text'],{type:'image/webp'}),
    new Blob([],{type:'image/jpeg'}), {type:'image/jpeg', size:5*1024*1024+1}
  ]) await assert.rejects(readPackLogo(file),/Sélectionnez|maximum/);
});
