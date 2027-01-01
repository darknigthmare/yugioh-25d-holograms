import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { FIELD_SPELL_REFERENCE_ART_SNAPSHOT as snapshot } from '../src/ui/FieldSpellReferenceArtSnapshot.js';
import { FIELD_SPELL_REFERENCE_ART_MANIFEST, getFieldSpellReferenceArtEntry } from '../src/ui/FieldSpellReferenceArtManifest.js';
import { EXPECTED_FIELD_SPELL_ENVIRONMENT_COUNT } from '../src/ui/FieldSpellEnvironmentCatalog.js';
import { getFieldEnvironmentForCardId, FIELD_SPELL_GEOMETRY_LANDMARK_COVERAGE } from '../src/ui/FieldEnvironmentRegistry.js';
import { SUPPLEMENTARY_FIELD_REFERENCE_ART } from '../src/core/native/SupplementaryFieldReferenceArt.js';
import { cardIdentity } from '../src/ui/CardIdentity.js';

function jpegDimensions(buffer) {
  assert.equal(buffer.readUInt16BE(0), 0xffd8, 'missing JPEG start');
  let cursor = 2;
  while (cursor < buffer.length) {
    assert.equal(buffer[cursor++], 0xff, 'invalid JPEG marker');
    while (buffer[cursor] === 0xff) cursor++;
    const marker = buffer[cursor++];
    if (marker === 0xd9 || marker === 0xda) break;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) continue;
    const length = buffer.readUInt16BE(cursor);
    assert.ok(length >= 2 && cursor + length <= buffer.length, 'truncated JPEG segment');
    if ([0xc0, 0xc1, 0xc2].includes(marker)) {
      return { width: buffer.readUInt16BE(cursor + 5), height: buffer.readUInt16BE(cursor + 3) };
    }
    cursor += length;
  }
  throw new Error('missing JPEG dimensions');
}

const publicRoot = new URL('../public/', import.meta.url);
const files = await readdir(new URL('environments/field-art/', publicRoot));
const archivedById = new Map(snapshot.entries.map(entry => [entry.cardId, entry]));
const hashes = new Set();
assert.equal(snapshot.sourceBytesPreserved, true);
assert.equal(snapshot.entries.length, EXPECTED_FIELD_SPELL_ENVIRONMENT_COUNT);
assert.equal(archivedById.size, EXPECTED_FIELD_SPELL_ENVIRONMENT_COUNT);
assert.equal(FIELD_SPELL_REFERENCE_ART_MANIFEST.length, EXPECTED_FIELD_SPELL_ENVIRONMENT_COUNT);
assert.deepEqual(new Set(FIELD_SPELL_REFERENCE_ART_MANIFEST.map(entry => entry.cardId)), new Set(archivedById.keys()));

// Five OCG Fields use a copy of the archived crop for projection. Their
// simulator IDs identify local files, their printed passcodes identify the
// provider images. V49 adds independently inspected peripheral geometry without
// changing the historical catalogue or the source-image snapshot.
const artifact = name => readFile(new URL('../docs/audits/artifacts/' + name, import.meta.url));
const supplement = JSON.parse(await artifact('supplementary-field-card-art-v48.json'));
const identities = JSON.parse(await artifact('supplementary-field-image-identities-v48.json')).entries;
const api = await artifact('supplementary-field-card-art-v48-api.json');
assert.equal(createHash('sha256').update(api).digest('hex'), supplement.apiSha256);
const providerCards = JSON.parse(api).data;
assert.equal(supplement.failure, null);
assert.equal(supplement.validatedCards, 5);
assert.equal(supplement.entries.length, 5);
assert.equal(identities.length, 5);
assert.deepEqual(SUPPLEMENTARY_FIELD_REFERENCE_ART, Object.fromEntries(supplement.entries.map(row => [row.cardId, row])));
for (const { nativeId, printedPasscode, imageId, cid, providerName } of identities) {
  assert.ok(!archivedById.has(nativeId), `duplicate Field ID ${nativeId}`);
  const entry = SUPPLEMENTARY_FIELD_REFERENCE_ART[nativeId];
  assert.equal(cardIdentity(nativeId).cid, cid);
  assert.equal(cardIdentity(nativeId).passcode, printedPasscode);
  assert.equal(entry.printedPasscode ?? entry.cardId, printedPasscode);
  assert.equal(imageId, Number(printedPasscode));
  const card = providerCards.find(row => row.id === imageId);
  assert.equal(card.name, providerName);
  assert.equal(entry.name, providerName);
  const crop = entry.cropped;
  assert.equal(crop.sourceUrl, card.card_images.find(image => image.id === imageId).image_url_cropped);
  assert.equal(crop.sourceUrl, `https://images.ygoprodeck.com/images/cards_cropped/${imageId}.jpg`);
  assert.equal(crop.assetPath, `/cards/cropped/${nativeId}.jpg`);
  assert.equal(getFieldSpellReferenceArtEntry(nativeId).printedPasscode, printedPasscode);
  archivedById.set(nativeId, { ...crop, assetPath: `/environments/field-art/${nativeId}.jpg` });
}
assert.deepEqual(new Set(files), new Set(Array.from(archivedById.keys(), id => `${id}.jpg`)));
let totalBytes = 0;
for (const [id, archived] of archivedById) {
  const reference = getFieldSpellReferenceArtEntry(id);
  const environment = getFieldEnvironmentForCardId(id);
  const supplemental = Object.hasOwn(SUPPLEMENTARY_FIELD_REFERENCE_ART, id);
  assert.equal(reference.cardId, id);
  assert.equal(reference.assetPath, `/environments/field-art/${id}.jpg`);
  assert.equal(reference.assetPath, archived.assetPath);
  assert.equal(reference.sourceUrl, archived.sourceUrl);
  if (!supplemental) assert.deepEqual(reference.palette, archived.palette);
  assert.equal(environment.geometryProfile.hasDedicatedLandmark, true);
  assert.ok(environment.geometryProfile.inspectedArt);
  if (supplemental) {
    assert.equal(environment.geometryProfile.inspectedArt.sourceUrl, reference.sourceUrl);
    assert.equal(environment.geometryProfile.inspectedArt.sha256, archived.sha256);
  }
  assert.equal(environment.fieldSpellCardId, id);
  assert.equal(environment.backdropUrl, reference.assetPath);
  assert.equal(environment.backdropFit, 'contain');
  assert.equal(environment.backdropFilter, 'none');
  const buffer = await readFile(new URL(reference.assetPath.slice(1), publicRoot));
  if (supplemental) {
    const crop = await readFile(new URL(`cards/cropped/${id}.jpg`, publicRoot));
    assert.ok(buffer.equals(crop), `${id}: projection differs from source crop`);
  }
  const hash = createHash('sha256').update(buffer).digest('hex');
  assert.equal(hash, archived.sha256, `${reference.cardId}: source bytes changed`);
  assert.equal(buffer.length, archived.bytes);
  assert.deepEqual(jpegDimensions(buffer), { width: archived.width, height: archived.height });
  assert.ok(archived.width >= 150 && archived.height >= 150);
  assert.ok(!hashes.has(hash), `${reference.cardId}: duplicate source illustration`);
  hashes.add(hash);
  totalBytes += buffer.length;
}
console.log(`Field reference art: ${hashes.size}/${archivedById.size} unchanged JPEG illustrations, ${(totalBytes / 1e6).toFixed(2)} MB.`);
assert.equal(FIELD_SPELL_GEOMETRY_LANDMARK_COVERAGE.count, archivedById.size);
assert.equal(FIELD_SPELL_GEOMETRY_LANDMARK_COVERAGE.inspectedReferenceArtCount, archivedById.size);
console.log(`${FIELD_SPELL_GEOMETRY_LANDMARK_COVERAGE.count} dedicated source-informed 3D environments; historical snapshot ${EXPECTED_FIELD_SPELL_ENVIRONMENT_COUNT} plus ${identities.length} supplementary OCG Fields.`);
console.log('All source illustrations select their own local file, preserve aspect ratio and use no color filter.');
