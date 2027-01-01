import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {kingdomCards} from '../src/content/KingdomCards.js';
import {getNativeCardReferenceArt} from '../src/core/native/NativeCardReferenceArt.js';
import {cardIdentity} from '../src/ui/CardIdentity.js';
import {getFieldSpellReferenceArtEntry} from '../src/ui/FieldSpellReferenceArtManifest.js';
import {getFieldEnvironmentForCardId,resolveFieldEnvironmentSelection} from '../src/ui/FieldEnvironmentRegistry.js';
const root=new URL('../',import.meta.url),read=p=>readFileSync(new URL(p,root));
const digest=b=>createHash('sha256').update(b).digest('hex');
function verify(path,count){
  const a=JSON.parse(read(path)),api=read(a.apiSnapshot);
  assert.equal(digest(api),a.apiSha256);assert.equal(a.failure,null);assert.equal(a.validatedCards,count);
  const cards=JSON.parse(api).data;
  for(const entry of a.entries){
    const printed=Number(entry.printedPasscode??entry.cardId),card=cards.find(c=>c.id===printed);
    assert.ok(card);assert.equal(card.name,entry.name);
    const image=card.card_images.find(i=>i.id===printed);
    for(const [kind,field] of [['full','image_url'],['small','image_url_small'],['cropped','image_url_cropped']]){
      const art=entry[kind],raw=read('public'+art.assetPath);
      assert.equal(art.sourceUrl,image[field]);assert.equal(digest(raw),art.sha256);
      assert.equal(raw.length,art.bytes);assert.equal(raw.readUInt16BE(),0xffd8);
      assert.deepEqual(getNativeCardReferenceArt(entry.cardId)[kind],art);
    }
  }
  return a;
}
test('all 25 added Mai and Joey card identities retain their unchanged archived provider faces',()=>{
  const a=verify('docs/audits/artifacts/kingdom-card-art-v48.json',25);
  assert.deepEqual(new Set(a.entries.map(c=>c.cardId)),new Set(Object.keys(kingdomCards)));
  for(const row of a.entries){assert.equal(kingdomCards[row.cardId].name_en,row.name);assert.equal(kingdomCards[row.cardId].image_url,row.full.assetPath);}
});
test('the five OCG Fields use their own checked printed identity and exact source image in perspective',()=>{
  const a=verify('docs/audits/artifacts/supplementary-field-card-art-v48.json',5);
  const identity=JSON.parse(read('docs/audits/artifacts/supplementary-field-image-identities-v48.json'));
  for(const row of a.entries){
    const printed=identity.entries.find(e=>e.nativeId===row.cardId);
    assert.equal(cardIdentity(row.cardId).cid,printed.cid);
    assert.equal(cardIdentity(row.cardId).passcode,printed.printedPasscode);
    const reference=getFieldSpellReferenceArtEntry(row.cardId),environment=getFieldEnvironmentForCardId(row.cardId);
    assert.equal(reference.printedPasscode,printed.printedPasscode);
    assert.equal(environment.backdropUrl,reference.assetPath);assert.equal(environment.backdropFit,'contain');
    assert.equal(environment.backdropFilter,'none');assert.equal(environment.geometryProfile.hasDedicatedLandmark,false);
    assert.equal(digest(read('public'+environment.backdropUrl)),row.cropped.sha256);
    const card={id:row.cardId,isFieldSpell:true,card_type:'spell',type:'Spell Card',race:'Field'};
    const selection=resolveFieldEnvironmentSelection({playerFieldSpell:{card,faceUp:true,resolved:true}});
    assert.equal(selection.sourceCardId,row.cardId);assert.equal(selection.environment.backdropUrl,reference.assetPath);
  }
  assert.equal(getNativeCardReferenceArt('101403062').printedPasscode,'19832229');
  assert.notEqual(getNativeCardReferenceArt('101403062').cropped.assetPath,getNativeCardReferenceArt('1295111')?.cropped.assetPath);
});
