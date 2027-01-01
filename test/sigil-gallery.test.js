import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';
import * as toolkit from '../src/core/native/NativeCardCatalogue.js';
import { getCardImageUrl } from '../src/cards.js';
import {getNativeCardReferenceArt} from '../src/core/native/NativeCardReferenceArt.js';
import { sigilCatalogue, sigilResults, printedId } from '../src/ui/SigilCatalogue.js';
import { createCardPrint } from '../src/ui/CardPrint.js';
import { activationKinds, activationKind, publicActivation, playActivationNotes, animateBoardActivation } from '../src/ui/SpellTrapEffects.js';
import { galleryPaths } from '../src/ui/GalleryArtwork.js';

const { resources } = await loadNativeAuditInputs();
const catalogue = sigilCatalogue(resources,toolkit);
const filter = options => sigilResults(catalogue, options);
const missing = filter({source:'missing'});
const art = filter({source:'front'});
test('printed numbers use the real Konami identity rather than a prerelease simulator code',()=>{
  assert.equal(printedId({id:'101403062'}),'19832229');
  assert.equal(printedId({id:'101403071'}),'06771402');
  assert.equal(printedId({id:'999999999'}),'');
});

test('unillustrated spells and traps keep their printed data and TCG restrictions', () => {
  assert.equal(catalogue.length,14356-9375);
  assert.equal(art.length,380);
  assert.equal(missing.length,4563);
  assert.equal(filter({family:'trap',source:'missing'}).length,2057);
  assert.equal(filter({family:'spell',source:'missing'}).length,2506);
  assert.equal(filter({format:'legal',source:'missing'}).length,4425);
  assert.equal(filter({format:'out',source:'missing'}).length,99);
  assert.equal(filter({format:'banned',source:'missing'}).length,39);
  assert.equal(filter({format:'limited',source:'missing'}).length,44);
  assert.equal(filter({family:'spell',race:'Field',source:'missing'}).length,0);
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
    assert.equal(printedId(card),getNativeCardReferenceArt(card.id)?.printedPasscode??card.id.padStart(8,"0"));
  }
});

test('unillustrated spells and traps have neither a generated image nor a constructed URL', () => {
  for (const {card} of missing) assert.deepEqual(galleryPaths(card.id),{front:null,crop:null});
  assert.equal(filter({source:'proxy'}).length,0);
  assert.equal(filter({source:'emblem'}).length,0);
  for (const file of ['SigilGallery.js','SigilCatalogue.js','GalleryArtwork.js']) {
    const source = readFileSync(new URL('../src/ui/'+file,import.meta.url),'utf8');
    assert.doesNotMatch(source,/ProxySigils|applySigil|proxySigil|\/sigils\//);
  }
});

test('public cards without visuals show only their reference and hidden cards reveal no data', () => {
  const c = { name:'Parallel Teleport', id:'483', card_type:'spell', race:'Quick-Play' };
  const doc = { createElement:()=>({style:{},dataset:{},children:[],setAttribute(){},appendChild(el){this.children.push(el);}}) };
  const visible = createCardPrint(c,null,doc);
  assert.equal(visible.children[1].dataset.reference,'00000483');
  assert.equal(visible.children[0].children.length,0);
  assert.equal(visible.children[1].children.length,0);
  assert.equal(visible.children[2].textContent,c.name);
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
