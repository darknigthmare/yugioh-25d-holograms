import assert from 'node:assert/strict';
import {writeFile,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {loadNativeAuditInputs} from './native-field-audit-inputs.mjs';
import {createNativeTcgCardTemplate} from '../src/core/native/NativeCardCatalogue.js';
import {pegasusToonCardIds} from '../src/content/PegasusToonProfiles.js';
const {resources}=await loadNativeAuditInputs();
const hash=createHash('sha256').update(await readFile(new URL('../public/native/card-data.json',import.meta.url))).digest('hex');
const rows=Object.fromEntries(pegasusToonCardIds.map(id=>{
 const template=createNativeTcgCardTemplate(resources,id);assert.ok(template,id);assert.ok(template.supportedInStrict);assert.ok(template.tcgCopyLimit>0);
 return [id,template];
}));
const json=JSON.stringify(rows,(_k,v)=>typeof v==='bigint'?v.toString():v,2);
await writeFile(new URL('../src/content/PegasusToonCards.js',import.meta.url),`// Generated from the pinned native CDB and real bundled scripts by\n// scripts/generate-pegasus-toon-cards.mjs. Images use the shared local reference resolver.\nexport const pegasusToonCdbSha256='${hash}';\nconst rows=${json};\nfunction freeze(value){if(value&&typeof value==='object'){Object.values(value).forEach(freeze);Object.freeze(value);}return value;}\nfor(const card of Object.values(rows))if(card.nativeRace!==undefined)card.nativeRace=BigInt(card.nativeRace);\nexport const pegasusToonCards=freeze(rows);\n`);
console.log(JSON.stringify({cards:pegasusToonCardIds.length,cdbSha256:hash}));
