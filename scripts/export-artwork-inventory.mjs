// Inventaire reproductible du catalogue local. Les portraits 3D et emblèmes
// de substitution n'entrent pas dans le décompte des illustrations fournies.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import {
  createNativeCardTemplate, createNativeTcgCardTemplate,
  getNativeCardCatalogueCount, getNativeTcgCardCatalogueCount
} from '../src/core/native/NativeCardCatalogue.js';
import { TCG_FORMAT_SNAPSHOT_DATE } from '../src/core/tcg/TcgAdvancedFormat.js';
import { getNativeCardReferenceArt } from '../src/core/native/NativeCardReferenceArt.js';
import { getLocalCardImagePath } from '../src/LocalCardImagePaths.js';
import { cardIdentity, cardReference, officialSearch, loadJapaneseNames, releaseDate } from '../src/ui/CardIdentity.js';
import artwork from '../src/ui/BundledArtwork.json' with { type: 'json' };

assert.ok(await loadJapaneseNames(), 'Japanese title index unavailable');
const categories = { monster: 'Monstre', spell: 'Magie', trap: 'Piège' };
const restrictions = ['Interdite', 'Limitée', 'Semi-limitée', 'Non limitée'];
const fields = {
  id: 'Identifiant', passcode: 'Passcode', categorie: 'Catégorie', nom: 'Nom', nomAnglais: 'Nom anglais',
  statutTcg: 'Statut TCG', limiteTcg: 'Exemplaires max. TCG', dateTcg: 'Date du catalogue TCG',
  illustration: 'Illustration', fichierAttendu: 'Fichier attendu', cheminLocal: 'Image fournie', nomFr:'Nom français', nomActuel:'Nom anglais de référence',
  cid:'CID', editions:'Éditions répertoriées', lien:'Type de lien', konami:'Konami', source:'Source de la fiche', fiche:'Fiche de référence',
  aliasFr:'Nom français Master Duel', tiragesSansNumero:'Tirages japonais sans numéro',
  annonceFr:'Nom français annoncé', nomJa:'Titre japonais', lectureJa:'Lecture japonaise', lienAnnonce:'Annonce KONAMI',
  sourceNumero:'Statut du numéro', editionAnnoncee:'Éditions annoncées',
  aliasJa:'Alias japonais communautaire', lectureAliasJa:'Lecture de l’alias japonais'
};

export function artworkInventory(resources) {
  const unique = new Map();
  for (const code of resources.cards.keys()) {
    const card = createNativeCardTemplate(resources, code);
    if (card) unique.set(card.id, card);
  }
  assert.equal(unique.size, getNativeCardCatalogueCount(resources));
  for (const id of Object.keys(artwork)) assert.ok(unique.has(id), 'Illustration sans carte ' + id);
  const cards = [...unique.values()].sort((a, b) => Number(a.id) - Number(b.id)).map(card => {
    const { id } = card;
    assert.match(id, /^[1-9]\d+$/);
    const tcg = createNativeTcgCardTemplate(resources, id);
    // Use a real card front even where the board uses a landscape for a Field.
    const front = getNativeCardReferenceArt(id)?.small.assetPath || getLocalCardImagePath(id, 'small');
    const crop = artwork[id];
    assert.ok(!(front && crop), 'Deux sources prioritaires pour ' + id);
    const path = front || crop || null;
    if (path) {
      const file = statSync(new URL('../public' + path, import.meta.url));
      assert.ok(file.isFile() && file.size > 0, 'Image invalide ' + path);
    }
    const {cid,fr,en,passcode,editions,masterDuel,unnumbered,announced,ja,reading,aliasJa,aliasReading,announcementUrl,numberSource} = cardIdentity(id);
    return {
      id, passcode,
      categorie: categories[card.card_type], nom: card.name, nomAnglais: card.name_en || card.name,
      statutTcg: tcg ? restrictions[tcg.tcgCopyLimit] : 'Hors catalogue TCG',
      limiteTcg: tcg?.tcgCopyLimit ?? null, dateTcg: TCG_FORMAT_SNAPSHOT_DATE,
      illustration: front ? 'Carte complète' : crop ? 'Illustration recadrée' : 'Manquante',
      fichierAttendu: id + '.jpg', cheminLocal: path,
      nomFr:fr, nomActuel:en, cid, editions:editions.join(' · '),
      lien:cid ? 'Fiche' : 'Recherche', konami:officialSearch(card),
      source:cardReference(card).provider, fiche:cardReference(card).url,
      aliasFr:masterDuel, tiragesSansNumero:unnumbered.map(p => p.name).join(' · '),
      annonceFr:announced, nomJa:ja, lectureJa:reading, lienAnnonce:announcementUrl,
      sourceNumero:numberSource, editionAnnoncee:editions.filter(code => releaseDate(id,code)).join(' · '),
      aliasJa, lectureAliasJa:aliasReading
    };
  });
  assert.equal(cards.filter(c => c.limiteTcg !== null).length, getNativeTcgCardCatalogueCount(resources));
  return cards;
}

function csvCell(value) {
  const text = String(value ?? '');
  const safe = /^[\s\uFEFF]*[=+@-]/.test(text) ? "'" + text : text;
  return '"' + safe.replaceAll('"', '""') + '"';
}

export function artworkCsv(rows) {
  const header = Object.values(fields).map(csvCell).join(';');
  const lines = rows.map(row => Object.keys(fields).map(key => csvCell(row[key])).join(';'));
  return '\uFEFF' + [header, ...lines, ''].join('\r\n');
}

export async function exportArtworkInventory(output, cards) {
  const directory = resolve(output);
  // A fresh child protects an existing collection and previous exports.
  await mkdir(dirname(directory), { recursive: true });
  await mkdir(directory);
  const missing = cards.filter(card => !card.cheminLocal);
  for (const [base, rows] of [['cartes', cards], ['manquantes', missing]]) {
    const index = Object.fromEntries(rows.map(row => [row.id, row]));
    await writeFile(resolve(directory, base + '.json'), JSON.stringify(index, null, 2) + '\n', { flag: 'wx' });
    await writeFile(resolve(directory, base + '.csv'), artworkCsv(rows), { flag: 'wx' });
  }
  return { total: cards.length, fournies: cards.length - missing.length, manquantes: missing.length };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const { values } = parseArgs({ options: { output: { type: 'string', short: 'o' }, help: { type: 'boolean', short: 'h' } } });
  if (values.help || !values.output?.trim()) {
    console.log('node scripts/export-artwork-inventory.mjs --output <nouveau-dossier>');
    console.log('Crée cartes.csv, cartes.json, manquantes.csv et manquantes.json à partir du catalogue local.');
    console.log('Importer le CSV en UTF-8 et conserver la colonne Passcode au format texte pour garder les zéros initiaux.');
    if (!values.help) process.exitCode = 1;
  } else {
    const { resources } = await loadNativeAuditInputs();
    const result = await exportArtworkInventory(values.output, artworkInventory(resources));
    console.log(result.total + ' cartes, ' + result.fournies + ' images fournies, ' + result.manquantes + ' à compléter.');
  }
}
