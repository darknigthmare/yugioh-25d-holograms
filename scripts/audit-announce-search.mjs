// Run from the repository with node scripts/audit-announce-search.mjs.
// --full compares each French title against the entire TCG prompt.
// --report-only also emits the baseline when the previous build has gaps.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { createNativeCardTemplate, createNativeTcgCardTemplate, isPublicNativeDeclaration } from '../src/core/native/NativeCardCatalogue.js';
import { translateNativePrompt } from '../src/core/native/NativeDuelDecisions.js';
import { cardIdentity, loadJapaneseNames, normalizeCardSearch } from '../src/ui/CardIdentity.js';
import { findAnnounceCards } from '../src/ui/BoardAnnouncement.js';
import { sideCardEntry } from '../src/ui/MatchSideDeck.js';
import { deckText, parseDeckList } from '../src/ui/DeckExchange.js';
import identities from '../src/ui/CardIdentity.json' with { type: 'json' };

const full = process.argv.includes('--full');
const { resources } = await loadNativeAuditInputs();
assert.ok(await loadJapaneseNames());
const resolve = id => createNativeCardTemplate(resources, id);
const files = [
  'src/ui/BoardAnnouncement.js', 'src/ui/CardIdentity.js', 'src/ui/MatchSideDeck.js',
  'src/ui/DeckExchange.js', 'src/core/native/NativeDuelDecisions.js', 'src/ui/CardIdentity.json',
  'src/ui/JapaneseCardNames.json', 'public/native/card-data.json'
];
const hashes = {};
for (const file of files) {
  const bytes = await readFile(new URL('../' + file, import.meta.url));
  hashes[file] = createHash('sha256').update(bytes).digest('hex');
}
const failures = [];
const tally = (section, metric, success, example) => {
  const row = section[metric] ??= { passed: 0, total: 0 };
  row.total++;
  if (success) row.passed++;
  else if (row.total - row.passed <= 5) failures.push({ metric, example });
};
const values = rows => rows.map(row => row.value);
const normal = text => normalizeCardSearch(text).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const fields = ['fr', 'en', 'announced', 'masterDuel', 'aliasEn', 'ja', 'reading', 'aliasJa', 'aliasReading'];
const ids = Object.keys(identities);
const tcg = new Set(ids.filter(id => createNativeTcgCardTemplate(resources, id)));
const prompts = mode => translateNativePrompt({ type: 142, player: 0, opcodes: [1n] }, {
  metadata: resources.metadata, cardReader: code => resources.cards.get(code),
  isPublicDeclaration: code => isPublicNativeDeclaration(resources, mode, code)
});

// Check all TCG Side Deck labels, including reading aliases without a Japanese print.
const side = {}, ydk = {};
for (const id of ids) {
  const row = cardIdentity(id);
  const number = row.passcode || id;
  const file = '#main\n' + number;
  const deck = parseDeckList(file, resolve);
  const restored = parseDeckList(deckText(deck), resolve);
  const same = Number(deck.mainDeck[0].id) === +id && Number(restored.mainDeck[0].id) === +id;
  tally(ydk, 'references', same, id);
  if (+number !== +id) tally(ydk, 'alternateIds', same, id);
  if (!tcg.has(id)) continue;
  const slot = sideCardEntry(deck.mainDeck[0]);
  for (const key of fields) if (row[key]) tally(side, key, slot.matches(row[key]), id);
  for (const code of row.editions) tally(side, 'editions', slot.matches(code), code);
  for (const p of row.unnumbered) tally(side, 'pid', slot.matches('PID #' + p.pid), p.pid);
  if (row.cid) tally(side, 'cid', slot.matches('CID:' + row.cid), row.cid);
  tally(side, 'numbers', slot.matches(number), id);
}

function inspect(mode) {
  const prompt = prompts(mode);
  const choices = prompt.request.choices;
  const catalogue = mode === 'strict' ? [...tcg] : ids;
  const records = new Map(), result = {}, editions = new Set();
  const names = new Map();
  for (const choice of choices) {
    const response = prompt.toResponse(choice.value);
    assert.deepEqual(response, { type: 18, card: choice.value });
    const aliases = [choice.name, choice.label, choice.name_fr, choice.name_en, ...(choice.aliases ?? [])];
    for (const raw of [choice.passcode, ...(choice.aliasPasscodes ?? [])]) {
      const id = String(+raw);
      const row = cardIdentity(id);
      assert.ok(row && !records.has(id), 'Unexpected or duplicated public ID ' + id);
      records.set(id, { choice, row });
      for (const field of fields) if (row[field]) aliases.push(row[field]);
      for (const code of row.editions) editions.add(code);
    }
    for (const name of aliases.filter(Boolean)) {
      const key = normal(name);
      if (!names.has(key)) names.set(key, new Set());
      names.get(key).add(choice.value);
    }
  }
  const missing = catalogue.filter(id => !records.has(id));
  assert.equal(records.size + missing.length, catalogue.length);
  for (const id of catalogue) {
    const row = cardIdentity(id), item = records.get(id);
    const number = row.passcode || id;
    const matches = item && findAnnounceCards(choices, number);
    tally(result, 'numbers', matches?.length === 1 && matches[0].value === item.choice.value, id);
  }
  // Restrict each edition run to batches of offered answers. This also keeps
  // exhaustive checks practical for older builds that scan every edition.
  for (let i = 0; i < choices.length; i += 32) {
    const batch = choices.slice(i, i + 32);
    for (const choice of batch) {
      for (const id of [choice.passcode, ...(choice.aliasPasscodes ?? [])]) {
        const row = cardIdentity(id);
        for (const code of row.editions) {
          const answers = findAnnounceCards(batch, code);
          tally(result, 'editions', answers.some(x => x.value === choice.value), code);
        }
      }
    }
  }
  for (const id of missing) for (const code of cardIdentity(id).editions) tally(result, 'editions', false, code);
  const stats = { choices: choices.length, catalogue: catalogue.length, references: records.size,
    distinctEditions: editions.size, missing, checks: result };
  if (mode !== 'strict') return stats;

  // Allow every exact homonym at the head, independently of alphabetical order.
  // Never count a match found only on an unrelated partial title as a success.
  const rank = (domain, name, value) => {
    const exact = names.get(normal(name));
    const matches = findAnnounceCards(domain, name);
    const position = matches.findIndex(item => item.value === value);
    return { position: position + 1, exact: position >= 0 && matches.slice(0, position + 1)
      .every(item => exact.has(item.value)), first: matches[0]?.name };
  };
  stats.examples = [];
  for (const [query, value] of [
    ['7', 67048711], ['Umi', 22702055], ['Océan légendaire', 22702055], ['Magicien sombre', 46986414],
    ['Raigeki', 12580477], ['T.A.D.P.O.L.E.', 10456559], ['F.E.M.', 17427333], ['Ma’at', 18631392],
    ['Été', 97254001], ['Dragon Blanc aux Yeux Bleus', 89631139], ['Pot de Cupidite', 55144522],
    ['Changement de Coeur', 4031928], ['Téléportation Parallèle', 483], ['いだいなるせんしタイラー', 68811206]
  ]) {
    const report = rank(choices, query, value);
    stats.examples.push({ query, value, ...report });
    tally(result, 'exactExamples', report.exact, query);
  }
  for (const query of ['BLAR-FR10K', 'blar en10k', 'BLAREN10K', 'BLAR‑FR10K']) {
    const matches = values(findAnnounceCards(choices, query));
    tally(result, 'alphanumericExamples', matches.length === 1 && matches[0] === 10000, query);
  }
  for (const [key, expected] of names) if (expected.size > 1) {
    const answers = values(findAnnounceCards(choices, key));
    const head = new Set(answers.slice(0, expected.size));
    tally(result, 'homonyms', [...expected].every(id => head.has(id)), key);
  }
  const restricted = choices.filter(c => c.value === 22702055);
  assert.deepEqual(values(findAnnounceCards(restricted, '00295517')), [22702055]);
  for (const key of ['BLAR-FR10K', 'Dragon Dix-Mille', '00010000', 'CID 4007']) {
    assert.deepEqual(values(findAnnounceCards(restricted, key)), []);
  }
  if (full) {
    let laterPages = 0;
    for (const [id, { choice, row }] of records) {
      if (!row.fr) continue;
      const r = rank(choices, row.fr, choice.value);
      if (r.position > 24) laterPages++;
      tally(result, 'frenchTitles', r.exact, [id, row.fr, r.position]);
    }
    stats.frenchBeyondFirstPage = laterPages;
  }
  return stats;
}
const strict = inspect('strict');
const native = inspect('native');
const ok = !failures.length;
console.log(JSON.stringify({ ok, full, hashes, ydk, side, strict, native, failures }, null, 2));
if (!ok && !process.argv.includes('--report-only')) process.exitCode = 1;
