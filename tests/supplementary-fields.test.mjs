import test from 'node:test';
import assert from 'node:assert/strict';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';
import { inspectSupplementaryFields } from '../scripts/audit-supplementary-fields.mjs';
import * as toolkit from '../src/core/native/NativeCardCatalogue.js';
import { FieldSpellAtlas, supplementaryFields, addAtlasField } from '../src/ui/FieldSpellAtlas.js';
import { FIELD_SPELL_COVERAGE, filterFieldSpellCoverage } from '../src/ui/FieldSpellCoverage.js';
import { getLocalCardImagePath } from '../src/LocalCardImagePaths.js';
import { getNativeCardReferenceArt } from '../src/core/native/NativeCardReferenceArt.js';
import { hasArtwork } from '../src/ui/LocalArtwork.js';
import { canAddDeckBuilderCard } from '../src/ui/DeckBuilderRules.js';
import { verifiedPlayableCard } from '../src/core/native/VerifiedCards.js';

const inputs = await loadNativeAuditInputs();
const { resources, coreModule: C } = inputs;
const core = await C.default({ ...inputs.initializer, sync:true });
const extra = supplementaryFields(resources, toolkit);
const all = [...FIELD_SPELL_COVERAGE, ...extra];
const search = (query, status = 'all') => filterFieldSpellCoverage({ query, status, engine:'native' }, all);

test('the 344 Field records cover the local catalogue exactly once with their 344 illustrations', () => {
  const expected = new Set();
  for (const id of resources.cards.keys()) {
    const card = toolkit.createNativeCardTemplate(resources, id);
    if (card?.isFieldSpell) expected.add(card.id);
  }
  assert.equal(expected.size, 344);
  assert.equal(all.length, expected.size);
  assert.deepEqual(new Set(all.map(card => card.cardId)), expected);
  assert.equal(all.filter(card => card.sourceArtUrl).length, 344);
  assert.equal(search('', 'outside').length, 15);
  assert.equal(search('', 'forbidden').length, 2);
  assert.equal(search('', 'eligible').length, 327);
  assert.equal(search('', 'restricted').length, 5);
  assert.equal(search('', 'playable').length, 344);
  assert.equal(search('', 'three-plus').length, 344);
  assert.equal(search('', 'native-effect-tested').length, 344);
  assert.equal(search('', 'modeled').length, 344);
  assert.equal(search('', 'source-reconstructed').length, 344);
  assert.equal(search('', 'pending-model').length, 0);
  assert.equal(search('', 'pending-rules').length, 0);
});

test('each extra entry uses only the linked text, IDs, title and real edition from its exact card', () => {
  assert.equal(extra.length, 5);
  for (const card of extra) {
    const { cardId, identity } = card;
    assert.equal(card.textOnly, false);
    assert.equal(card.hasDedicatedGeometry,true);
    assert.equal(card.hasInspectedGeometry,true);
    assert.equal(card.hasSourceReconstructedGeometry,true);
    assert.ok(card.motifs.length>=2);
    assert.equal(card.tcgLimit, null);
    assert.equal(toolkit.createNativeTcgCardTemplate(resources, cardId), null);
    assert.equal(card.effectText, resources.metadata.get(+cardId).description);
    assert.equal(card.reference.official, true);
    assert.equal(new URL(card.reference.url).searchParams.get('cid'), String(identity.cid));
    assert.equal(card.sourceArtUrl, `/environments/field-art/${cardId}.jpg`);
    assert.equal(getNativeCardReferenceArt(cardId).cardId,cardId);
    assert.equal(getLocalCardImagePath(cardId, 'small'), null);
    assert.equal(hasArtwork(cardId), false);
    assert.match(identity.passcode, /^\d{8}$/);
    for (const query of [cardId, identity.passcode, 'CID ' + identity.cid, ...identity.editions]) {
      assert.deepEqual(search(query).map(c => c.cardId), [cardId], query);
    }
    for (const query of [card.name, card.localizedName, identity.en, identity.announced].filter(Boolean)) {
      assert.ok(search(query).some(c => c.cardId === cardId), query);
    }
  }
  assert.equal(search('06771402')[0].cardId, '101403071');
  assert.equal(search('19954877')[0].localizedName, 'The Deep Forest of the White Crow');
  assert.ok(search('Season Counters').some(c => c.cardId === '101403071'));
});

test('an offline response can be retried and a stale load cannot reopen a closed Atlas', async () => {
  const view = { generation:3, visible:true, loadCatalogue: async () => { throw Error('offline'); },
    dialog:{ querySelector:() => ({}) }, expand:{ hidden:true }, emptyMessage:{}, render() { this.drawn = true; } };
  await FieldSpellAtlas.prototype.loadSupplement.call(view);
  assert.equal(view.expand.hidden, false);
  assert.match(view.emptyMessage.textContent, /illustré/);
  assert.equal(view.drawn, undefined);
  const local = {...view, scope:{value:'illustrated'}};
  await FieldSpellAtlas.prototype.loadSupplement.call(local);
  assert.equal(local.drawn,true);
  view.loadCatalogue = async () => ({ resources, toolkit });
  const held = FieldSpellAtlas.prototype.loadSupplement.call(view);
  FieldSpellAtlas.prototype.close.call(view);
  await held;
  assert.equal(view.supplement, undefined);
  assert.equal(view.drawn, undefined);
  view.visible = true;
  const loading = FieldSpellAtlas.prototype.loadSupplement.call(view);
  view.generation++; // A search changes the current selection.
  await loading;
  assert.equal(view.drawn, true);
  assert.equal(view.supplement.length, 5);
});

test('the Atlas will only ask for non-TCG cards in free play and rejects an obsolete request', async () => {
  let free = false, calls = 0;
  const view = { selection:extra[0], generation:0, visible:true, add:{disabled:false}, feedback:{},
    isFreeMode:() => free, addCard:async (id, current) => {
      calls++;
      assert.equal(id, extra[0].cardId);
      assert.equal(current(), true);
      free = false;
      assert.equal(current(), false);
      return 'unexpected';
    } };
  await addAtlasField(view);
  assert.equal(calls, 0);
  free = true;
  await addAtlasField(view);
  assert.equal(calls, 1);
  assert.notEqual(view.feedback.textContent, 'unexpected');
});

test('all additional Fields are eligible in free play with a 3-copy limit shared across Deck sections and names', () => {
  const options = {
    native:true, format:'ALL',
    isSupportedCard:(card, section) => toolkit.isSupportedNativeCatalogueCard(resources, card, section),
    resolveCard:id => verifiedPlayableCard(id, toolkit, resources, 'native'),
    getCopyIdentity:card => toolkit.getNativeCardCopyIdentity(resources, card)
  };
  for (const { cardId } of extra) {
    const card = options.resolveCard(cardId);
    const deck = { mainDeck:[card], sideDeck:[card] };
    const canAdd = candidate => canAddDeckBuilderCard(deck, candidate, 'mainDeck', 'native', options);
    assert.equal(verifiedPlayableCard(cardId, toolkit, resources, 'strict'), null);
    assert.equal(canAdd(card).allowed, true);
    deck.mainDeck.push(card);
    for (const candidate of [card, options.resolveCard(options.getCopyIdentity(card))]) {
      const result = canAdd(candidate);
      assert.equal(result.allowed, false);
      assert.equal(result.copyLimit, 3);
    }
  }
});

const audit = await inspectSupplementaryFields(inputs, core);
test('all additional Fields have three different effect sequences and a separate native replacement check', () => {
  assert.ok(audit.ok, JSON.stringify(audit.replacement.failures));
  assert.equal(audit.total, 5);
  assert.equal(audit.distinct, 15);
  assert.equal(audit.replacement.passed, 5);
  for (const card of extra) {
    assert.equal(audit.catalogue[card.cardId], 3);
    const descriptions = audit.scenarios.filter(row => row.fields[0] === +card.cardId).map(row => row.description);
    assert.deepEqual(new Set(descriptions), new Set(card.checks));
    const replacement = audit.replacement.cards.find(row => row.cardId === card.cardId);
    assert.equal(replacement.moves.length, 2);
    assert.ok(replacement.moves.every(move => (move.reason & 0x401) === 0x400));
  }
});

for (const row of audit.scenarios) {
  test(row.id, () => {
    assert.equal(row.status, 'passed', row.error);
    assert.deepEqual(row.errors, []);
    assert.ok(row.decisions.length && row.queries.length);
    assert.ok(!row.messages.some(m => m.type === C.OcgMessageType.RETRY));
    assert.ok(row.messages.some(m => m.type === C.OcgMessageType.CHAINING && m.code === row.fields[0]));
    assert.ok(row.messages.some(m => m.type === C.OcgMessageType.CHAIN_END));
    const script = row.fixtureCards.find(c => c.canonicalCode === row.fields[0]);
    assert.match(script.scriptSha256, /^[a-f0-9]{64}$/);
    assert.equal(script.effectiveScriptSha256, script.scriptSha256);
  });
}
