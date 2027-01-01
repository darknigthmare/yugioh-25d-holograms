import test from 'node:test';
import assert from 'node:assert/strict';
import {loadNativeAuditInputs} from '../scripts/native-field-audit-inputs.mjs';
import {pegasusToonProfiles,pegasusToonCardIds,getPegasusToonProfile,getPegasusToonCard,buildPegasusToonDeck} from '../src/content/PegasusToonDecks.js';
import {createNativeTcgCardTemplate,isSupportedNativeCatalogueCard} from '../src/core/native/NativeCardCatalogue.js';
import {createTcgFormatPolicy} from '../src/core/tcg/TcgCardLegality.js';
import {createNativeScriptReader} from '../src/core/native/NativeDuelRuntime.js';
import {validateCustomDeck} from '../src/ui/DeckBuilderRules.js';

test('three adapted Pegasus Decks use genuine local TCG templates and legal quantities',async()=>{
 const {resources}=await loadNativeAuditInputs(),policy=createTcgFormatPolicy(resources);
 assert.equal(pegasusToonProfiles.length,3);assert.equal(pegasusToonCardIds.length,22);
 for(const id of pegasusToonCardIds){
  const actual=getPegasusToonCard(id),expected=createNativeTcgCardTemplate(resources,id);
  assert.deepEqual(actual,expected,id);assert.ok(Object.isFrozen(actual));
  assert.ok(isSupportedNativeCatalogueCard(resources,actual));assert.ok(policy.getCardEligibility(actual).allowed);
  if(actual.type!=='Normal Monster')assert.equal(typeof createNativeScriptReader(resources.scripts)('c'+Number(id)+'.lua'),'string',id+' Lua');
 }
 for(const entry of pegasusToonProfiles){
  const deck=buildPegasusToonDeck(entry.id);assert.equal(deck.mainDeck.length,40);
  assert.deepEqual(deck.mainDeck.map(c=>c.id),entry.opponentDeck);assert.deepEqual(deck.extraDeck.map(c=>c.id),entry.opponentExtraDeck);
  const result=validateCustomDeck(deck,'strict',{native:true,format:'TCG',...policy,isSupportedCard:(c,s)=>isSupportedNativeCatalogueCard(resources,c,s)});assert.equal(result.valid,true,result.message);
  assert.ok(deck.mainDeck.some(c=>c.id==='15259703'));assert.ok(deck.mainDeck.some(c=>/Toon/.test(c.type)));
  assert.equal(deck.extraDeck.length,entry.id==='kaiba'?3:0);
  const copy=buildPegasusToonDeck(entry.id);deck.mainDeck[0].name='changed';assert.notEqual(copy.mainDeck[0].name,'changed');
 }
 assert.equal(getPegasusToonProfile('oc'),null);assert.throws(()=>buildPegasusToonDeck('oc'),RangeError);
});

test('canonical TCG distinctions preserve the continuous World and the ordinary Alligator',()=>{
 const world=getPegasusToonCard('15259703'),alligator=getPegasusToonCard('59383041');
 assert.equal(world.card_type,'spell');assert.equal(world.race,'Continuous');assert.equal(world.isFieldSpell,false);
 assert.equal(alligator.type,'Normal Monster');assert.equal(alligator.isEffectMonster,false);
 assert.equal(getPegasusToonCard('89997728'),null);
 assert.equal(getPegasusToonCard('02964201').name,'Ryu-Ran');
});
