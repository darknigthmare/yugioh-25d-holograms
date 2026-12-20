import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { deckArtwork } from '../src/ui/ArtworkStorage.js';
import { registerArtwork } from '../src/ui/LocalArtwork.js';
import { CLASSIC_FIELD_SPELLS } from '../src/core/ClassicFieldSpellEffects.js';
import { getCardCroppedImageUrl, getCardImageUrl, getInspectionImageUrl } from '../src/cards.js';
import { safeCardBackUrl } from '../src/security.js';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';
import { createNativeCardTemplate } from '../src/core/native/NativeCardCatalogue.js';
import { OcgScope as S } from '../src/core/native/vendor/ocgcore/index.js';
import identities from '../src/ui/CardIdentity.json' with { type: 'json' };

test('all displayed deck identities exclude custom, anime, hidden and video-game-only entries', async () => {
  const { resources } = await loadNativeAuditInputs();
  const unsupported = S.CUSTOM | S.ANIME | S.ILLEGAL | S.VIDEO_GAME | S.HIDDEN | S.RUSH | S.LEGEND;
  assert.ok(S.CUSTOM);
  const indexed = new Set();
  for (const id of resources.cards.keys()) {
    const card = createNativeCardTemplate(resources, id);
    if (!card || indexed.has(card.id)) continue;
    const metadata = resources.metadata.get(Number(card.id)) ?? resources.metadata.get(String(card.id));
    assert.ok(metadata, card.id);
    assert.equal(metadata.ot & unsupported, 0, card.id);
    assert.ok(identities[card.id], card.id);
    indexed.add(card.id);
  }
  assert.equal(indexed.size, Object.keys(identities).length);
});

test('one Deck image per game reference, even across sections and alternate printed numbers', () => {
  const counts = deckArtwork(['00000483',483, 77699839,131313131, 46986414, 36996508, '999999999']);
  assert.deepEqual(counts, {total:5,front:1,bundled:1,personal:0,missing:2,unknown:1});
  assert.deepEqual(deckArtwork([]), {total:0,front:0,bundled:0,personal:0,missing:0,unknown:0});
});

test('a personal image is counted separately and cannot change the shipped coverage', t => {
  t.after(() => registerArtwork([]));
  registerArtwork([{id:483,kind:'scan',width:255,height:370}]);
  const counts = deckArtwork(['00000483',483, 645087, 89631139]);
  assert.deepEqual(counts, {total:3,front:1,bundled:1,personal:1,missing:0,unknown:0});
  registerArtwork([]);
  assert.equal(deckArtwork([483]).missing,1);
});

test('all six classic Field Spells use the included card face and the corresponding Field illustration', async () => {
  for (const {id} of CLASSIC_FIELD_SPELLS) {
    for (const [url, folder] of [[getCardImageUrl(id),'cards/small'], [getCardCroppedImageUrl(id),'environments/field-art']]) {
      assert.equal(url, '/'+folder+'/'+id+'.jpg');
      const bytes = await readFile(new URL('../public'+url, import.meta.url));
      assert.deepEqual([...bytes.subarray(0,3)],[255,216,255]);
    }
  }
});

test('an old preference never reactivates a discontinued card back or generated sheet', () => {
  for (const path of ['/custom-card-back.png?rev=1','/sealed/0.webp','/tokens/portraits/a.webp',
    '/portraits/a.webp', '/sigils/test.webp','/environments/field-spells/old.webp','/playmats/old.webp']) {
    assert.equal(safeCardBackUrl(path),'');
    assert.equal(safeCardBackUrl('http://localhost'+path),'');
  }
  assert.equal(safeCardBackUrl('/cards/small/89631139.jpg'),'http://localhost/cards/small/89631139.jpg');
  assert.equal(safeCardBackUrl('javascript:void(0)'),'');
});

test('inspections select only a supplied front by exact ID and never request an obsolete placeholder', () => {
  for (const id of [null, 0, 'not-a-card', '102380', '645087', '/custom-card-back.png', '89631139.jpg']) {
    assert.equal(getInspectionImageUrl(id), '', String(id));
  }
  assert.equal(getInspectionImageUrl('089631139'), '/cards/small/89631139.jpg');
  assert.equal(getInspectionImageUrl('026905245'), '/cards/reference/26905245.jpg');
  assert.equal(getInspectionImageUrl('04064256'), '/cards/small/4064256.jpg');
});
