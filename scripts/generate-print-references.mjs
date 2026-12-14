// Regenerate from pinned metadata only. No network access or image matching.
import { readFile, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { SEALED_CARD_IDS, getSealedCard } from '../src/sealed/Products.js';
import { FINISHES } from '../src/sealed/Finishes.js';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { createNativeTcgCardTemplate } from '../src/core/native/NativeCardCatalogue.js';

const sources = [
  'field-catalogue-api-2026-10-07.json',
  'multireference-monsters-2026-10-13/cardinfo-original.json',
  'token-duel-card-reference-art-2026-10-11/ygoprodeck-duel-card-api-2026-10-11.json',
  'token-monster-inventory-2026-10-11/ygoprodeck-token-generator-api-2026-10-11.json',
  'multireference-tokens-2026-10-13/ygoprodeck-related-api-2026-10-13.json',
  'sealed-prints-2026-12-14.json'
];
// EN Neuron pages checked on 14 Dec 2026. In the API these are missing,
// labelled "New" instead of a rarity, or identified only by print volume.
const corrections = [
  [78710386, 21638, 'super', 'DUAD-EN095', "Duelist's Advance"],
  [7917970, 22200, 'ultra', 'BLGG-EN015', 'Battles of Legend: Glorious Gallery'],
  [43236494, 21064, 'ultra', 'BLMM-EN036', 'Battles of Legend: Monster Mayhem'],
  [95376428, 11586, 'common', 'SECE-EN066', 'Secrets of Eternity']
];
const names = {
  'common':'common', 'rare':'rare', 'super rare':'super', 'ultra rare':'ultra',
  'secret rare':'secret', 'ultimate rare':'ultimate', 'ghost rare':'ghost',
  'gold rare':'gold', 'prismatic secret rare':'prismatic', "collector's rare":'collector',
  'starlight rare':'starlight', 'ultra parallel rare':'parallel', 'quarter century secret rare':'quarter',
  'platinum rare':'platinum', 'shatterfoil rare':'shatter', 'mosaic rare':'mosaic',
  'starfoil rare':'starfoil', 'starfoil':'starfoil', 'platinum secret rare':'platinumSecret',
  'gold secret rare':'goldSecret', 'premium gold rare':'premiumGold'
};
const data = new Map();
function insert(id, finish, code, name, cid) {
  if (!data.has(id)) data.set(id,new Map());
  const map = data.get(id);
  if (!map.has(finish)) map.set(finish,new Map());
  map.get(finish).set(code, {name,cid});
}
for (const source of sources) {
  const path = new URL('../docs/audits/artifacts/' + source, import.meta.url);
  for (const row of JSON.parse(await readFile(path,'utf8')).data) {
    const card = getSealedCard(row.id);
    if (!card) continue;
    assert.equal(row.name, card.name_en || card.name);
    for (const set of row.card_sets ?? []) {
      const key = set.set_rarity.trim().toLowerCase();
      if (!Object.hasOwn(names,key) || !/^[A-Z0-9]+-[A-Z0-9]+$/.test(set.set_code)) continue;
      insert(row.id,names[key],set.set_code,set.set_name.replaceAll('&apos;',"'").replaceAll('&amp;','&'));
    }
  }
}
for (const [id,cid,finish,code,name] of corrections) {
  assert.equal(getSealedCard(id).fieldRestriction.konamiId,cid);
  insert(id,finish,code,name,cid);
}

const {resources} = await loadNativeAuditInputs();
const sets = [], descriptions = {}, cards = {};
let pairs=0, total=0;
for (const id of SEALED_CARD_IDS.toSorted((a,b) => a-b)) {
  const card = getSealedCard(id);
  const template = createNativeTcgCardTemplate(resources,id);
  assert.ok(template?.tcgCopyLimit && Number(template.id) === id);
  assert.equal(card.name,template.name);
  assert.ok(template.desc);
  if (!card.desc) descriptions[id] = template.desc;
  else assert.equal(card.desc,template.desc);
  assert.ok(data.has(id),'Missing reference for ' + id);
  cards[id] = {};
  for (const key of Object.keys(FINISHES)) {
    const entries = data.get(id).get(key);
    if (!entries) continue;
    pairs++;
    cards[id][key] = [...entries.keys()].sort().map(code => {
      const { name, cid } = entries.get(code);
      if (!sets.includes(name)) sets.push(name);
      total++;
      return [code,sets.indexOf(name),...(cid ? [cid] : [])];
    });
  }
  assert.ok(Object.keys(cards[id]).length);
}
const target = new URL('../src/sealed/PrintReferences.json',import.meta.url);
const serial = obj => Object.entries(obj).map(([key,value]) =>
  '    ' + JSON.stringify(key) + ':' + JSON.stringify(value)).join(',\n');
const json = '{\n  "sets":' + JSON.stringify(sets) + ',\n  "descriptions":{\n' + serial(descriptions) +
  '\n  },\n  "cards":{\n' + serial(cards) + '\n  }\n}\n';
if (process.argv.includes('--write')) await writeFile(target,json);
else assert.ok(await readFile(target,'utf8') === json, 'Run node scripts/generate-print-references.mjs --write');
console.log({cards:data.size, pairs, total, sets:sets.length, addedTexts:Object.keys(descriptions).length});
