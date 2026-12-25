import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';
import { artworkInventory, artworkCsv, exportArtworkInventory } from '../scripts/export-artwork-inventory.mjs';

test('artwork inventory keeps distinct catalogue IDs, exact artwork and the dated TCG restrictions', async t => {
  const { resources } = await loadNativeAuditInputs();
  const cards = artworkInventory(resources);
  assert.equal(cards.length, 14356);
  assert.equal(new Set(cards.map(c => c.id)).size, cards.length);
  assert.equal(new Set(cards.map(c => c.fichierAttendu)).size, cards.length);
  assert.equal(cards.filter(c => c.illustration === 'Carte complète').length, 406);
  assert.equal(cards.filter(c => c.illustration === 'Illustration recadrée').length, 92);
  const missing = cards.filter(c => c.illustration === 'Manquante');
  assert.deepEqual(['Monstre', 'Magie', 'Piège'].map(kind => missing.filter(c => c.categorie === kind).length),
    [9270, 2520, 2068]);
  assert.deepEqual([null, 0, 1, 2, 3].map(n => cards.filter(c => c.limiteTcg === n).length),
    [507, 156, 93, 7, 13593]);
  const card = id => cards.find(c => c.id === String(id));
  assert.equal(card(483).passcode, '00000483');
  assert.equal(card(483).fichierAttendu, '483.jpg');
  assert.equal(card(100200292).passcode, '68798161');
  assert.equal(card(100200292).cid,6631);
  assert.equal(card(10000100).passcode,null);
  assert.equal(card(483).nomFr,'Téléportation Parallèle');
  assert.equal(card(483).konami,'https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=2&cid=21470&request_locale=fr');
  assert.equal(card(68811206).lien,'Recherche');
  assert.equal(card(100200292).fichierAttendu, '100200292.jpg');
  assert.equal(card(100200292).statutTcg, 'Hors catalogue TCG');
  assert.equal(card(55144522).statutTcg, 'Interdite');
  assert.equal(card(55144522).nomAnglais, 'Pot of Greed');
  assert.equal(card(22702055).cheminLocal, '/cards/small/22702055.jpg');
  assert.equal(card(98978921).cheminLocal, '/tokens/duel-small/98978921.jpg');
  assert.equal(card(14470845).cheminLocal, '/artwork/14470845.jpg');
  assert.equal(card(645087).cheminLocal, '/tokens/generators/645087.jpg');
  assert.equal(card(36996508).cheminLocal, '/artwork/36996508.jpg');
  assert.ok(card(46986414).cheminLocal);

  const folder = await mkdtemp(join(tmpdir(), 'artwork-inventory-'));
  t.after(() => rm(folder, { recursive: true, force: true }));
  const output = join(folder, 'export');
  assert.deepEqual(await exportArtworkInventory(output, cards), { total: 14356, fournies: 498, manquantes: 13858 });
  assert.deepEqual(await readdir(output).then(files => files.sort()),
    ['cartes.csv', 'cartes.json', 'manquantes.csv', 'manquantes.json']);
  for (const [filename, rows] of [['cartes', cards], ['manquantes', missing]]) {
    const index = JSON.parse(await readFile(join(output, filename + '.json'), 'utf8'));
    assert.deepEqual(Object.values(index), rows);
    const csv = await readFile(join(output, filename + '.csv'), 'utf8');
    const records = csv.trimEnd().split('\r\n');
    assert.equal(records.length, rows.length + 1);
    assert.ok(records[0].startsWith('\uFEFF"Identifiant";"Passcode";"Catégorie"'));
    assert.ok(records[1].startsWith('"483";"00000483";"Magie"'));
    assert.ok(csv.includes('"Corruption Cell ""A"""'));
  }
  await assert.rejects(exportArtworkInventory(output, []), { code: 'EEXIST' });
  const saved = JSON.parse(await readFile(join(output, 'cartes.json'), 'utf8'));
  assert.deepEqual(saved['483'], card(483));
});

test('CSV keeps exact quotes, accents and delimiters and does not emit spreadsheet formulas', () => {
  const csv = artworkCsv([{ nom: 'Écho "A";B', nomAnglais: ' =1+1' }]);
  assert.ok(csv.includes('"Écho ""A"";B";"\' =1+1"'));
});
