import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { pegasusToonCardIds } from '../src/content/PegasusToonProfiles.js';
import { pegasusToonCards } from '../src/content/PegasusToonCards.js';
import { getNativeCardReferenceArt } from '../src/core/native/NativeCardReferenceArt.js';
import { getCardImageUrl, getCardCroppedImageUrl, getInspectionImageUrl } from '../src/cards.js';
import { deckArtwork } from '../src/ui/ArtworkStorage.js';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';
import { createNativeTcgCardTemplate } from '../src/core/native/NativeCardCatalogue.js';

const root = new URL('../', import.meta.url);
const bytes = path => readFileSync(new URL(path, root));
const digest = value => createHash('sha256').update(value).digest('hex');

test('21 Pegasus identities bind to 63 exact source JPEGs and all 22 have a local face', async () => {
  const audit = JSON.parse(bytes('docs/audits/artifacts/pegasus-card-art-v47.json'));
  const snapshot = bytes(audit.apiSnapshot);
  assert.equal(digest(snapshot), audit.apiSha256);
  const api = JSON.parse(snapshot).data;
  assert.equal(audit.failure, null);
  assert.equal(audit.validatedCards, 21);
  assert.deepEqual(new Set(audit.entries.map(r => r.cardId)), new Set(pegasusToonCardIds.filter(id => id !== '24094653')));
  const { resources } = await loadNativeAuditInputs();
  const hashes = new Set();
  let total = 0;
  for (const row of audit.entries) {
    const card = createNativeTcgCardTemplate(resources, row.cardId);
    assert.equal(card.id, row.cardId);
    assert.equal(card.name_en, row.name);
    assert.equal(api.find(c => String(c.id) === row.cardId)?.name, row.name);
    const canonical = api.find(c => String(c.id) === row.cardId).card_images.find(image => image.id === Number(row.cardId));
    const reference = getNativeCardReferenceArt('0' + row.cardId);
    assert.equal(reference.cardId, row.cardId);
    assert.ok(Object.isFrozen(reference));
    for (const [kind, field, remoteFolder, folder] of [
      ['full', 'image_url', 'cards', 'reference'], ['small', 'image_url_small', 'cards_small', 'small'],
      ['cropped', 'image_url_cropped', 'cards_cropped', 'cropped']
    ]) {
      const source = row[kind], raw = bytes('public' + source.assetPath);
      assert.equal(source.sourceUrl, `https://images.ygoprodeck.com/images/${remoteFolder}/${row.cardId}.jpg`);
      assert.equal(source.sourceUrl, canonical[field]);
      assert.equal(source.assetPath, `/cards/${folder}/${row.cardId}.jpg`);
      assert.deepEqual(reference[kind], source);
      assert.equal(raw.readUInt16BE(), 0xffd8);
      assert.equal(raw.readUInt16BE(raw.length - 2), 0xffd9);
      assert.equal(raw.length, source.bytes);
      assert.equal(digest(raw), source.sha256);
      assert.ok(!hashes.has(source.sha256), `${row.cardId} ${kind}: image unexpectedly reused`);
      hashes.add(source.sha256);
      total += raw.length;
    }
    assert.equal(pegasusToonCards[row.cardId].image_url, row.full.assetPath);
    assert.equal(pegasusToonCards[row.cardId].image_url_cropped, row.cropped.assetPath);
    assert.equal(card.image_url, row.full.assetPath);
    assert.equal(getCardImageUrl(row.cardId), row.small.assetPath);
    assert.equal(getCardCroppedImageUrl(row.cardId), row.cropped.assetPath);
    assert.equal(getInspectionImageUrl(row.cardId), row.full.assetPath);
  }
  assert.equal(total, audit.totalBytes);
  assert.equal(hashes.size, 63);
  assert.deepEqual(deckArtwork(pegasusToonCardIds), { total:22, front:22, bundled:0, personal:0, missing:0, unknown:0 });
  assert.equal(getCardImageUrl('24094653'), '/cards/small/24094653.jpg');
  assert.equal(getInspectionImageUrl('24094653'), '/cards/small/24094653.jpg');
});
