// Register every card, including the free-mode collection, in its own duel.
// A successful first prompt is not a test of every effect on the card.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { initializeTcgCatalogueCard } from './audit-tcg-catalogue-initialization.mjs';
import { createNativeCardTemplate, createNativeTcgCardTemplate, getNativeCardCatalogueCount } from '../src/core/native/NativeCardCatalogue.js';
import { createNativeDuelRuntime, createNativeScriptReader } from '../src/core/native/NativeDuelRuntime.js';
import { NATIVE_TCG_DUEL_FLAGS } from '../src/core/native/NativeTCGRuleProfile.js';

const [part, parts] = (process.argv[2] ?? '1/1').split('/').map(Number);
assert.ok(Number.isInteger(parts) && Number.isInteger(part) && part >= 1 && part <= parts && parts <= 32);
const files = [
  'public/native/ocgcore.sync.wasm', 'public/native/scripts.json','public/native/card-data.json',
  'src/core/native/NativeDuelRuntime.js','src/core/native/NativeDuelDecisions.js',
  'src/core/native/NativeCardCatalogue.js','src/core/native/NativeLuaCompatibility.js',
  'src/core/native/NativeTCGRuleProfile.js','src/core/tcg/TcgAdvancedFormat.js',
  'scripts/audit-tcg-catalogue-initialization.mjs','scripts/audit-catalogue-start.mjs'
];
const pins = async () => Object.fromEntries(await Promise.all(files.map(async file =>
  [file,createHash('sha256').update(await readFile(new URL('../'+file,import.meta.url))).digest('hex')])));
const before = await pins();
const {resources, coreModule, initializer} = await loadNativeAuditInputs();
const core = await coreModule.default({...initializer,sync:true});
const entries = new Map();
for (const code of resources.cards.keys()) {
  const card = createNativeCardTemplate(resources,code);
  if (card && !entries.has(+card.id)) entries.set(+card.id,card);
}
assert.equal(entries.size,getNativeCardCatalogueCount(resources));
const cards = [...entries.keys()].sort((a,b) => a-b).filter((_,i) => i%parts === part-1);
const team = { startingLP:8000, startingDrawCount:0, drawCountPerTurn:0 };
const base = await createNativeDuelRuntime({coreModule,createCore:() => core,...resources,
  seed:[1n,2n,3n,4n],team1:{...team},team2:{...team},
  scriptReader:createNativeScriptReader(resources.scripts)});
const options = base.options;
base.close();
assert.equal(options.flags,NATIVE_TCG_DUEL_FLAGS);
const results = [];
for (const id of cards) {
  const tcg = createNativeTcgCardTemplate(resources,id);
  const result = initializeTcgCatalogueCard(core,coreModule,options,tcg ?? entries.get(id));
  assert.equal(result.code,id);
  const {code,nativeCode,initialLocation,ok,queryMatches,handleClosed,promptType,retryCount} = result;
  results.push({code,nativeCode,tcg:!!tcg,initialLocation,ok,queryMatches,handleClosed,promptType,retryCount,
    ...(!ok || !handleClosed ? {failure:result} : {})});
  if (!(results.length % 500)) console.error(part, results.length, '/', cards.length);
}
assert.deepEqual(await pins(),before);
const failures = results.filter(r => !r.ok || !r.handleClosed);
console.log(JSON.stringify({part,parts,total:entries.size,sha256:before,failures:failures.length,results}));
if (failures.length) process.exitCode = 1;
