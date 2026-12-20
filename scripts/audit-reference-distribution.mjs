// Check the production distribution, not the archived research assets in public/.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cardIdentity } from '../src/ui/CardIdentity.js';
import { artworkCatalogue } from '../src/ui/ArtworkStorage.js';
import { tokenFace } from '../src/ui/TokenPortraits.js';
import { TOKEN_MONSTER_PROFILES } from '../src/ui/TokenMonsterProfiles.js';
import { FIELD_SPELL_COVERAGE } from '../src/ui/FieldSpellCoverage.js';
import { getLocalCardImagePath } from '../src/LocalCardImagePaths.js';
import { getCardImageUrl, getCardCroppedImageUrl, getInspectionImageUrl } from '../src/cards.js';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import * as toolkit from '../src/core/native/NativeCardCatalogue.js';
import { PRODUCTS } from '../src/sealed/Products.js';
import bundled from '../src/ui/BundledArtwork.json' with { type: 'json' };
import current from '../src/ui/DuelProgressSnapshot.json' with { type: 'json' };

const repo = fileURLToPath(new URL('../', import.meta.url));
const hash = data => createHash('sha256').update(data).digest('hex');
const build = resolve(repo, 'dist');
const manifest = new Map();
const allowed = /^\/(?:(?:cards\/(?:small|reference|cropped)|environments\/field-art|artwork|tokens\/(?:cards|small|reference|commemorative|reviewed|duel-(?:small|cards|cropped)|generators))\/[\w.-]+\.(?:jpg|jpeg|png)|sealed\/marque-fr\.webp|cards\/native-unknown\.png)$/i;
for (const name of (await readdir(build, {recursive:true})).sort()) {
  if (!/\.(?:png|avif|gif|webp|jpg|jpeg|svg)$/i.test(name)) continue;
  const alternate = /^assets\/(\d+)-[\w-]+\.jpg$/.exec(name);
  if (!alternate) assert.match('/'+name, allowed);
  const bytes = await readFile(resolve(build, name));
  const source = alternate
    ? resolve(repo, 'docs/audits/artifacts/multireference-monsters-2026-10-13/references', alternate[1]+'.jpg')
    : resolve(repo, 'public', name);
  assert.equal(hash(bytes), hash(await readFile(source)), name);
  manifest.set('/'+name, hash(bytes));
}
for (const f of await readdir(resolve(build,'assets'))) {
  if (!/\.(?:js|css)$/.test(f)) continue;
  const src = await readFile(resolve(build,'assets',f),'utf8');
  assert.doesNotMatch(src, /show-proxy-art|card-print-sigil|card-print-portrait|\/(?:portraits|sigils)\/[0-9a-f]{16}\.webp|\/sealed\/[0-5]\.webp|\/tokens\/portraits\//, f);
}
const { resources } = await loadNativeAuditInputs();
const cards = artworkCatalogue(resources,toolkit);
const check = (url, label) => assert.ok(manifest.has(url), label+' '+url);
const links=new Map();
let scans=0, crops=0, tcg=0, noCid=0;
for(const [id, row] of cards) {
  const identity=cardIdentity(id);
  assert.ok(identity && (identity.editions.length || identity.unnumbered.length),String(id));
  if (!identity.cid) noCid++;
  if (row.limit !== null) tcg++;
  const front=row.front, crop=bundled[id];
  assert.ok(!front || !crop);
  assert.equal(getInspectionImageUrl(id), front || '', String(id));
  if(front){check(front,id);check(row.thumb,id);scans++;}
  if(crop){check(crop,id);crops++;}
  for(const path of [getCardImageUrl(id),getCardCroppedImageUrl(id)]) {
    if(path!=='/custom-card-back.png') check(path,id);
  }
  links.set(id,{id,cid:identity.cid,source:front?'front':crop?'crop':'text',file:front||crop||null});
}
assert.equal(cards.size,current.catalogue.native);
assert.equal(tcg,current.catalogue.tcg);
assert.equal(scans+crops,current.metrics.find(([key])=>key==='art')[2]);
const tokenArt=TOKEN_MONSTER_PROFILES.filter(t=>{
  const face=tokenFace(t.cardId);
  if (!['token','printed-token'].includes(t.referenceKind)) {
    assert.equal(face,undefined);
    return false;
  }
  assert.equal(face.path,t.referenceArtPath);
  check(face.path,t.cardId);
  return true;
});
for (const field of FIELD_SPELL_COVERAGE) {
  check(field.sourceArtUrl,field.cardId);
  check(getLocalCardImagePath(field.cardId,'small'),field.cardId);
}
for (const p of PRODUCTS) {
  for (const id of [p.artworkId,p.classicArtworkId]) {
    assert.ok(links.has(Number(id)));
    check('/cards/cropped/'+id+'.jpg',id);
  }
}
console.log(JSON.stringify({
  ok:true,entries:cards.size,tcg,scans,crops,textOnly:cards.size-scans-crops,noCid,
  tokenArt:tokenArt.length,tokenTextOnly:TOKEN_MONSTER_PROFILES.length-tokenArt.length,
  fieldPairs:FIELD_SPELL_COVERAGE.length,simulatedProducts:PRODUCTS.length,
  imagesChecked:manifest.size,images:Object.fromEntries(manifest),cards:[...links.values()]
}, null, 2));
