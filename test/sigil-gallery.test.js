import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';
import * as toolkit from '../src/core/native/NativeCardCatalogue.js';
import { getCardImageUrl } from '../src/cards.js';
import { sigilCatalogue, sigilResults, printedId } from '../src/ui/SigilCatalogue.js';
import { createCardPrint } from '../src/ui/CardPrint.js';
import { proxySigil } from '../src/ui/ProxySigils.js';
import { activationKinds, activationKind, publicActivation, playActivationNotes, animateBoardActivation } from '../src/ui/SpellTrapEffects.js';
import { sigilArt } from '../scripts/sigil-art.mjs';
import index from '../src/ui/ProxySigils.json' with { type: 'json' };

const { resources } = await loadNativeAuditInputs();
const catalogue = sigilCatalogue(resources,toolkit);
const filter = options => sigilResults(catalogue, options);
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const proxy = filter({source:'proxy'});
const art = filter({source:'image'});

test('spell and trap emblems fill precisely the unillustrated catalogue, without changing legality', () => {
  assert.equal(catalogue.length,14356-9375);
  assert.equal(art.length,355);
  assert.equal(proxy.length,4626);
  assert.equal(filter({family:'trap',source:'proxy'}).length,2083);
  assert.equal(filter({family:'spell',source:'proxy'}).length,2543);
  assert.equal(filter({format:'legal',source:'proxy'}).length,4490);
  assert.equal(filter({format:'out',source:'proxy'}).length,105);
  assert.equal(filter({format:'banned',source:'proxy'}).length,31);
  assert.equal(filter({format:'limited',source:'proxy'}).length,46);
  assert.equal(filter({family:'spell',race:'Field',source:'proxy'}).length,5);
  assert.equal(filter({family:'trap',race:'Field'}).length,0);
  assert.equal(filter({query:'00000483'})[0].card.id,'483');
  assert.equal(filter({query:'483'})[0].card.id,'483');
  assert.equal(filter({query:'Parallel Teleport'})[0].card.id,'483');
  assert.ok(filter({query:'piège'}).length > 2000);
  assert.deepEqual(filter({query:'piege continu'}),filter({query:'PIÈGE CONTINU'}));
  assert.ok(filter({query:'special summon psychic'}).some(({card})=>card.id==='483'));
  for (const {card} of art) {
    const path = getCardImageUrl(card.id);
    assert.notEqual(path,'/custom-card-back.png');
    assert.ok(existsSync(new URL('../public'+path,import.meta.url)));
    assert.equal(proxySigil(card.id,card.card_type),undefined);
  }
});

test('indexed sheets are intact and every emblem is stable and tied to the correct type and passcode', () => {
  const ids = new Set(), svg = new Set(), names = new Set();
  for (const { file, type, ids:codes, motifs } of index.sheets) {
    const bytes = readFileSync(new URL('../public/sigils/'+file,import.meta.url));
    assert.equal(bytes.subarray(8,12).toString(),'WEBP');
    assert.equal(digest(bytes).slice(0,16)+'.webp',file);
    assert.equal(codes.length, motifs.length);
    assert.ok(codes.length <= index.cols**2 && codes.length > 0);
    codes.forEach((code,i) => {
      assert.ok(!ids.has(code));
      ids.add(code);
      const ref = proxySigil(code,type);
      assert.equal(ref.path,'/sigils/'+file);
      assert.equal(ref.index,i);
      assert.equal(ref.motif,index.motifs[motifs[i]]);
    });
  }
  assert.equal(ids.size,proxy.length);
  for (const {card} of proxy) {
    assert.ok(ids.has(Number(card.id)));
    const entry = proxySigil(printedId(card),card.card_type);
    assert.equal(proxySigil(card.id,'monster'),undefined);
    assert.equal(proxySigil(card.id,card.card_type==='trap'?'spell':'trap'),undefined);
    assert.equal(proxySigil(card.id+'?','spell'),undefined);
    assert.equal(getCardImageUrl(card.id),'/custom-card-back.png');
    const image = sigilArt(card);
    assert.equal(entry.motif,image.motif);
    if (!names.has(image.motif)) assert.deepEqual(image,sigilArt(card));
    names.add(image.motif);
    svg.add(digest(image.artwork));
  }
  assert.equal(svg.size,proxy.length);
  assert.deepEqual(names,new Set(index.motifs));
});

test('hidden cards cannot disclose an emblem, even through an activation event', () => {
  const c = { name:'Parallel Teleport', id:'483', card_type:'spell', race:'Quick-Play' };
  const doc = { createElement:()=>({style:{},dataset:{},children:[],setAttribute(){},appendChild(el){this.children.push(el);}}) };
  const visible = createCardPrint(c,null,doc);
  assert.equal(visible.children[1].dataset.sigil,'true');
  assert.equal(visible.children[0].children[0].textContent,'Proxy');
  assert.match(visible.children[1].children[0].style.backgroundImage,/^url\("\/sigils\/[a-f0-9]{16}\.webp"\)$/);
  for (const flags of [{hidden:true},{isHidden:true},{private:true},{location:'deck'},{isSetFaceDown:true},
    {location:'hand',controllerId:'opponent'}]) {
    assert.equal(createCardPrint({...c,...flags,get id(){assert.fail('private');}},null,doc),null);
  }
  const event = {type:'activate',nativeChain:true,linkNumber:1,target:'player',zoneType:'spell',zoneIndex:2};
  for (const flags of [{hidden:true},{faceDown:true},{private:true},{zoneType:'hand'},{zoneType:'graveyard'},
    {zoneIndex:5},{zoneIndex:'1'},{target:'other'},{type:'chain-pop'},{nativeChain:false},{linkNumber:0}]) {
    assert.equal(publicActivation({...event,...flags,get card(){assert.fail('unavailable');}}),null);
  }
  assert.equal(publicActivation({...event,card:c}),'quick');
  assert.equal(publicActivation({...event,card:{...c,isSetFaceDown:true}}),null);
  const board={querySelector:()=>({querySelector:()=>({dataset:{id:'484'},querySelector(){assert.fail();}})})};
  animateBoardActivation(board,{...event,card:c},true);
});

test('nine printed spell and trap classes have distinct public sound sequences', () => {
  const signatures = new Set();
  const kinds = new Set(catalogue.map(e => activationKind(e.card)));
  assert.deepEqual(kinds,new Set(activationKinds));
  assert.equal(kinds.size,9);
  for (const kind of kinds) {
    const sequence = [];
    const param = {setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}};
    const ctx = {currentTime:0,createGain:()=>({gain:param,connect(){}}),createOscillator:()=>({
      frequency:{...param,setValueAtTime(v,t){sequence.push([v,t]);}},connect(){},start(){},stop(){}})};
    playActivationNotes(ctx,{},kind);
    assert.ok(sequence.length>=3);
    signatures.add(JSON.stringify(sequence));
  }
  assert.equal(signatures.size,9);
});
