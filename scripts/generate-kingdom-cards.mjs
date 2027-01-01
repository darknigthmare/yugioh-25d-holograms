import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {loadNativeAuditInputs} from './native-field-audit-inputs.mjs';
import {createNativeTcgCardTemplate} from '../src/core/native/NativeCardCatalogue.js';
import {STARTER_CARDS} from '../src/cards.js';
import {kingdomProfiles} from '../src/content/KingdomProfiles.js';

const {resources}=await loadNativeAuditInputs();
const ids=new Set(Object.values(kingdomProfiles).flatMap(d=>[...d.opponentDeck,...d.opponentExtraDeck]));
for(const c of STARTER_CARDS)ids.delete(c.id);
const cards=[...ids].map(id=>{
  const card=createNativeTcgCardTemplate(resources,id);
  assert.ok(card?.tcgCopyLimit>0&&card.supportedInStrict,id);
  assert.ok(card.image_url&&card.image_url_cropped&&!card.image_url.includes('unknown'),id);
  return JSON.stringify(card,(_,v)=>typeof v==='bigint'?String(v):v);
});
await writeFile(new URL('../src/content/KingdomCards.js',import.meta.url),`// Pinned native CDB. Regenerate with node scripts/generate-kingdom-cards.mjs.
const printed=[
${cards.join(',\n')}
];
function freeze(value){
  if(value&&typeof value==='object'){Object.values(value).forEach(freeze);Object.freeze(value);}
  return value;
}
export const kingdomCards=freeze(Object.fromEntries(printed.map(card=>[card.id,{...card,nativeRace:BigInt(card.nativeRace)}])));
`);
console.log(cards.length+' printed cards');
