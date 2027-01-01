import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { getNativeCardCopyIdentity } from '../src/core/native/NativeCardCatalogue.js';
import { getLocalCardImagePath } from '../src/LocalCardImagePaths.js';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';

const root = new URL('../', import.meta.url);
const folder = 'docs/audits/artifacts/multireference-monsters-2026-10-13/';
const digest = data => createHash('sha256').update(data).digest('hex');

function pinnedJson(filename, expected) {
  const data = readFileSync(new URL(folder + filename, root));
  assert.equal(digest(data), expected, filename);
  return JSON.parse(data);
}

// Compile only the index to memory. Vite resolves the JPEG modules, and Node
// receives ordinary URL strings without writing a dist directory.
async function compileVariants() {
  const { output } = await build({
    root: fileURLToPath(root), configFile: false, envFile: false, publicDir: false, logLevel: 'error',
    build: {
      write: false, assetsInlineLimit: 0,
      rolldownOptions: { input: 'src/ui/ArtworkVariants.js', preserveEntrySignatures: 'strict' }
    }
  });
  const entry = output.find(file => file.isEntry);
  const assets = new Map(output.filter(file => file.type === 'asset').map(file => ['/' + file.fileName, file]));
  const module = await import('data:text/javascript;base64,' + Buffer.from(entry.code).toString('base64'));
  return { variants: module.artworkVariants, assets };
}

test('the library packages 47 verified alternate illustrations for 18 existing cards without changing card IDs', async () => {
  const records = pinnedJson('card-reference-manifest.json',
    'ede90cc75de283c3dd2687bd12f7c6dd05cc49fa8b9eadc9c4b198b4a34540a3').filter(r => !r.canonical);
  const sources = pinnedJson('card-art-sources.json',
    'cad10f950422b06b17bde11d6e5b6f18ea6b7bb5a697ca82aba67fbe32705276');
  const { variants, assets } = await compileVariants();
  const { resources } = await loadNativeAuditInputs();
  const images = new Set();
  assert.equal(Object.keys(variants).length, 18);
  assert.equal(assets.size, 46);
  assert.equal(records.length, 47);
  for (const [cardId, entries] of Object.entries(variants)) {
    assert.ok(getLocalCardImagePath(cardId, 'small'), 'Missing original front ' + cardId);
    const source = sources.find(row => String(row.code) === cardId);
    const card = pinnedJson('api/' + cardId + '.json', source.sha256).data.find(c => String(c.id) === cardId);
    assert.ok(entries.length > 0);
    for (const { id, url, reference } of entries) {
      assert.match(id, /^[1-9]\d+$/);
      assert.notEqual(id, cardId);
      assert.equal(getNativeCardCopyIdentity(resources, id), cardId);
      assert.ok(!images.has(id), 'Repeated illustration ' + id);
      images.add(id);
      const record = records.find(r => String(r.code) === cardId && String(r.artId) === id);
      assert.deepEqual(reference, {cardId, artworkId:id, sourceUrl:record.url,
        sha256:record.sha256, repositoryPath:record.local});
      assert.equal(card.name, record.name);
      assert.ok(card.card_images.some(img => String(img.id) === id && img.image_url_cropped === record.url));
      if (id === '36996508') {
        assert.equal(url, '/artwork/36996508.jpg');
        assert.equal(digest(readFileSync(new URL('public' + url,root))),record.sha256);
        continue;
      }
      const file = assets.get(url);
      assert.ok(file?.originalFileNames.includes(record.local), 'Incorrect URL for ' + id);
      assert.equal(file.source.length, record.bytes);
      assert.equal(digest(file.source), record.sha256, id);
    }
  }
  assert.equal(images.size, records.length);
  // This print has a distant passcode and even a separate native row.
  assert.ok(variants['46986414'].some(art => art.id === '36996508'));
  assert.ok(!Object.hasOwn(variants, '36996508'));
});
