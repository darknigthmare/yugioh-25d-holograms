// Bind legacy comparison files to the repository bytes; never infer a provider.
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {loadNativeAuditInputs} from './native-field-audit-inputs.mjs';
import {createNativeCardTemplate} from '../src/core/native/NativeCardCatalogue.js';
import {getNativeCardReferenceArt} from '../src/core/native/NativeCardReferenceArt.js';
import {illustratedModel} from '../src/ui/CombatVisualProfiles.js';
import {galleryPaths} from '../src/ui/GalleryArtwork.js';
const baseline='bf000516d670293ff0163559e96237f1a558e0f5';
const {resources}=await loadNativeAuditInputs(),hashes={},seen=new Set();
for(const id of resources.cards.keys()){
  const card=createNativeCardTemplate(resources,id);
  if(!card||seen.has(card.id)||card.card_type!=='monster'||!illustratedModel(card.id))continue;
  seen.add(card.id);
  for(const path of Object.values(galleryPaths(card.id))){
    if(!path||Object.values(getNativeCardReferenceArt(card.id)??{}).some(entry=>entry?.assetPath===path))continue;
    if(!/^\/cards\/(?:cropped|small|reference)\/\d+\.jpg$/.test(path))throw new Error('Unverified local comparison path');
    const raw=readFileSync(new URL('../public'+path,import.meta.url));
    const original=execFileSync('git',['show',baseline+':public'+path],{maxBuffer:2_000_000});
    if(!raw.equals(original))throw new Error('Legacy comparison asset differs from the baseline: '+path);
    hashes[path]={sha256:createHash('sha256').update(raw).digest('hex'),bytes:raw.length,baselineCommit:baseline};
  }
}
const module=new URL('../src/ui/LocalVisualReferenceHashes.js',import.meta.url);
const serialized='// Local comparison bytes verified against their recorded repository baseline.\nexport const LOCAL_VISUAL_REFERENCE_HASHES=Object.freeze('+JSON.stringify(hashes,null,2)+');\n';
if(process.argv.includes('--check')){
  if(readFileSync(module,'utf8')!==serialized)throw new Error('Regenerate local visual reference hashes');
}else writeFileSync(module,serialized);
console.log(JSON.stringify({individualModels:seen.size,legacyLocalFiles:Object.keys(hashes).length,baseline}));
