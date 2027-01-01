import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {nativeRidingPrintedCards} from '../src/content/NativeRidingDecks.js';
import {getNativeCardReferenceArt} from '../src/core/native/NativeCardReferenceArt.js';
import {getCardImageUrl,getCardCroppedImageUrl} from '../src/cards.js';
const root=new URL('../',import.meta.url),bytes=p=>readFileSync(new URL(p,root));
const sha=b=>createHash('sha256').update(b).digest('hex');
test('all 32 printed Riding identities retain exact archived full, small and cropped JPEGs',()=>{
  const audit=JSON.parse(bytes('docs/audits/artifacts/riding-card-art-v48.json'));
  const api=bytes(audit.apiSnapshot);assert.equal(sha(api),audit.apiSha256);
  assert.equal(audit.failure,null);assert.equal(audit.validatedCards,32);
  const printed=Object.values(nativeRidingPrintedCards).filter(c=>c.printedPasscode);
  assert.deepEqual(new Set(audit.entries.map(r=>r.cardId)),new Set(printed.map(c=>c.id)));
  const data=JSON.parse(api).data;let total=0;
  for(const row of audit.entries){
    const card=nativeRidingPrintedCards[row.cardId],images=data.find(c=>String(c.id)===row.cardId);
    assert.equal(card.name_en,row.name);assert.equal(images.name,row.name);
    const canonical=images.card_images.find(i=>String(i.id)===row.cardId);
    for(const [kind,field] of [['full','image_url'],['small','image_url_small'],['cropped','image_url_cropped']]){
      const source=row[kind],raw=bytes('public'+source.assetPath);
      assert.equal(source.sourceUrl,canonical[field]);assert.equal(sha(raw),source.sha256);
      assert.equal(raw.length,source.bytes);assert.equal(raw.readUInt16BE(),0xffd8);
      assert.equal(raw.readUInt16BE(raw.length-2),0xffd9);
      assert.deepEqual(getNativeCardReferenceArt(row.cardId)[kind],source);total+=raw.length;
    }
    assert.equal(getCardImageUrl(row.cardId),row.small.assetPath);
    assert.equal(getCardCroppedImageUrl(row.cardId),row.cropped.assetPath);
    assert.equal(card.image_url,row.full.assetPath);assert.equal(card.image_url_cropped,row.cropped.assetPath);
  }
  assert.equal(total,audit.totalBytes);
  for(const card of Object.values(nativeRidingPrintedCards).filter(c=>!c.printedPasscode)){
    assert.equal(card.printedPasscode,null);assert.equal(getNativeCardReferenceArt(card.id),null);
  }
});
